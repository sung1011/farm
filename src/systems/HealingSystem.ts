import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { GameEvents } from '../constants/EventConstants';
import { IHealingSkill, IHealingSkillSlot, IHealingSystemState } from '../types/index';
import { TileType } from '../constants/GameConstants';
import { healingSkillsData } from '../data/healingSkillsData';
import { EffectsRenderer } from '../renderers/EffectsRenderer';
import { Crop } from '../entities/Crop';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';
import { getBeastTraitProfile, doesSkillCounterBeast } from '../data/beastTraitsData';

/**
 * 方案 A 升级版：草本四象灵愈法术系统 (HealingSystem)
 * - 完整实现全部 34 项单体/群体/控制/增益灵术机制（修复旧版 6×6 坐标错误与未实现技能）
 * - 与 2.5D 箱庭特效引擎 EffectsRenderer 深度联动：逐跳水光治疗链、虹吸光束、涌泉抛物水滴、圣果甘霖、时空钟盘等
 * - 提供目标悬停 AoE / 弹跳链范围预览数据与节流灵耗实时联动
 */
export class HealingSystem {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private healingState: IHealingSystemState;
  private effectsRenderer: EffectsRenderer;

  private chainReactionBuffs: Map<number, { percentage: number; expirationTime: number }> = new Map();
  private quantumEntangledTile: { tileIndex: number; percentage: number; expirationTime: number } | null = null;
  private manaEfficiencyBuff: { percentage: number; expirationTime: number } | null = null;
  private luckTwistBuff: { bonusPercent: number; remainingCasts: number } | null = null;
  private fertilizedTiles: Set<number> = new Set();
  private schrodingerStates: Map<number, { healAmount: number; expirationTime: number; intervalId: ReturnType<typeof setInterval> }> = new Map();

  constructor(eventSystem: EventSystem, gameState: GameState, effectsRenderer: EffectsRenderer) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.effectsRenderer = effectsRenderer;

    this.healingState = this.initializeHealingState();
    this.setupEventListeners();
  }

  private isDirectCastTargetType(targetType: string): boolean {
    return (
      targetType === 'random_crop' ||
      targetType === 'all_crops' ||
      targetType === 'no_target' ||
      targetType === 'random_beast' ||
      targetType === 'random_weed'
    );
  }

  private initializeHealingState(): IHealingSystemState {
    const initialSkills = this.createInitialSkills();
    const skillSlots = this.createSkillSlots(initialSkills);
    this.setPlayerOwnedSkills();

    return {
      mana: 100,
      maxMana: 100,
      skills: initialSkills,
      skillSlots: skillSlots,
      activeSlot: null,
      targetSelectionMode: false,
      isDebugMode: false,
      debugSkill: null
    };
  }

  /**
   * 为全部 4 个槽位解锁丰富可玩的代表性灵术（解决旧版槽位 3 无法换技能的问题）
   */
  private setPlayerOwnedSkills(): void {
    const playerOwnedSkillIds = [
      // 槽 1 · 单体
      '1', '101', '102', '103', '104', '105',
      // 槽 2 · 群体
      '2', '201', '202', '203', '204', '207', '401',
      // 槽 3 · 控制
      '3', '303', '304', '305', '306', '307', '310',
      // 槽 4 · 增益
      '4', '402', '403', '404', '405', '406', '409', '411'
    ];

    this.eventSystem.emit('healing:player_skills_updated', {
      ownedSkillIds: playerOwnedSkillIds
    });
  }

  private createInitialSkills(): IHealingSkill[] {
    const allSkills: IHealingSkill[] = JSON.parse(JSON.stringify(healingSkillsData));
    const equippedSkillIds = [1, 2, 3, 4];

    allSkills.forEach((skill: IHealingSkill) => {
      skill.isEquipped = equippedSkillIds.includes(skill.id);
    });

    return allSkills;
  }

  private createSkillSlots(skills: IHealingSkill[]): IHealingSkillSlot[] {
    const slots: IHealingSkillSlot[] = [];
    for (let i = 1; i <= 4; i++) {
      const equippedSkill = skills.find(skill => skill.slotIndex === i && skill.isEquipped);
      slots.push({
        index: i,
        skill: equippedSkill || null,
        isActive: false
      });
    }
    return slots;
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.HEALING_SKILL_EQUIPPED, (data: { slotIndex: number; skillId: string | null }) => {
      this.equipSkillToSlot(data.slotIndex, data.skillId);
    });

    this.eventSystem.on(GameEvents.HEALING_SKILL_UNEQUIPPED, (data: { slotIndex: number }) => {
      this.unequipSkillFromSlot(data.slotIndex);
    });

    this.eventSystem.on(GameEvents.HEALING_SKILL_ACTIVATED, (data: {
      slotIndex: number;
      isDebugMode?: boolean;
      debugSkill?: IHealingSkill;
    }) => {
      if (data.isDebugMode && data.debugSkill) {
        this.handleDebugSkillActivation(data.slotIndex, data.debugSkill);
      } else {
        this.activateSkillSlot(data.slotIndex);
      }
    });

    this.eventSystem.on(GameEvents.TARGET_SELECTED, (data: { tileIndex: number }) => {
      this.handleTargetSelection(data.tileIndex);
    });

    // 监听空地播种：若该地块曾施放「魔法肥料」，立即强化新作物血量上限并赠送初始生长进度
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data?: { index?: number }) => {
      if (typeof data?.index === 'number' && this.fertilizedTiles.has(data.index)) {
        const tile = this.gameState.tiles[data.index];
        if (tile && tile.type === TileType.CROP && tile.crop) {
          this.fertilizedTiles.delete(data.index);
          tile.crop.stats.maxHealth = Math.round(tile.crop.stats.maxHealth * 1.5);
          tile.crop.stats.health = tile.crop.stats.maxHealth;
          tile.crop.addGrowth(35);
          tile.crop.quality = Math.min(10, (tile.crop.quality || 1) + 1);
          this.effectsRenderer.playSingleHealBurst(data.index, 35, 'gamble_jackpot');
        }
      }
    });

    this.eventSystem.on('healing:request_initial_slots', () => {
      this.sendInitialSlotsData();
    });

    this.eventSystem.on('healing:request_player_skills', () => {
      this.setPlayerOwnedSkills();
    });

    this.eventSystem.on('healing:debug_use_skill', (data: { skillId: string; skillName: string; targetTileIndex: number }) => {
      this.handleDebugSkillUse(data.skillId, data.targetTileIndex);
    });

    this.eventSystem.on('healing:cancel_target_selection', () => {
      this.exitTargetSelectionMode();
    });

    this.eventSystem.on('healing:refill_mana', () => {
      this.healingState.mana = this.healingState.maxMana;
      this.eventSystem.emit(GameEvents.MANA_UPDATED, {
        mana: this.healingState.mana,
        maxMana: this.healingState.maxMana
      });
    });

    // 与异兽召唤选位互斥：进入异兽召唤预览或切换子页面时自动退出灵术选目标模式
    this.eventSystem.on('beast:preview_attack_range', () => {
      if (this.healingState.targetSelectionMode) {
        this.exitTargetSelectionMode();
      }
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode?: string } | string) => {
      const mode = typeof data === 'string' ? data : data?.mode;
      if (mode && mode !== 'farm' && this.healingState.targetSelectionMode) {
        this.exitTargetSelectionMode();
      }
    });
  }

  private getEffectiveManaCost(skill: IHealingSkill): number {
    let cost = skill.manaCost;
    if (this.manaEfficiencyBuff && Date.now() < this.manaEfficiencyBuff.expirationTime) {
      const reduction = cost * (this.manaEfficiencyBuff.percentage / 100);
      cost = Math.max(1, Math.round(cost - reduction));
    }
    return cost;
  }

  private consumeHealBonusMultiplier(baseAmount: number): number {
    if (!this.luckTwistBuff || this.luckTwistBuff.remainingCasts <= 0) {
      return baseAmount;
    }
    const boosted = Math.round(baseAmount * (1 + this.luckTwistBuff.bonusPercent / 100));
    this.luckTwistBuff.remainingCasts -= 1;
    if (this.luckTwistBuff.remainingCasts <= 0) {
      this.luckTwistBuff = null;
    }
    return boosted;
  }

  private getMissingTargetHint(skill: IHealingSkill): string {
    switch (skill.targetType) {
      case 'specified_empty':
        return `「${skill.name}」需要空白泥垄，请先点击「除草」或采摘成熟仙果腾出空地！`;
      case 'specified_beast':
        return `田间暂无异兽，先点击下方卷轴引入异兽后再施放「${skill.name}」！`;
      case 'specified_crop':
        return `田间暂无作物，先点击「补种」播撒良种后再施放「${skill.name}」！`;
      case 'specified_fruit':
        return `田间暂无成熟仙果，待作物结果后再施放「${skill.name}」！`;
      case 'specified_weed':
        return `田间当前没有杂草，无需施放「${skill.name}」！`;
      default:
        return `当前没有可对「${skill.name}」生效的目标地块`;
    }
  }

  private hasAnyValidTarget(skill: IHealingSkill): boolean {
    if (this.isDirectCastTargetType(skill.targetType) || skill.targetType === 'any_tile') {
      return true;
    }
    return this.gameState.tiles.some((_, idx) => this.isValidTarget(skill, idx));
  }

  private activateSkillSlot(slotIndex: number): void {
    const slot = this.healingState.skillSlots.find(s => s.index === slotIndex);
    if (!slot || !slot.skill) return;

    if (!this.canUseSkill(slot.skill)) return;

    // 激活灵术时清除可能残留的异兽召唤选位横幅，避免两个模式重叠遮挡
    this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });

    if (this.healingState.targetSelectionMode && this.healingState.activeSlot === slotIndex) {
      this.exitTargetSelectionMode();
      return;
    }

    if (this.isDirectCastTargetType(slot.skill.targetType)) {
      this.effectsRenderer.playSlotCastPulse(slotIndex);
      this.useSkill(slot.skill, -1);
      return;
    }

    if (!this.hasAnyValidTarget(slot.skill)) {
      this.eventSystem.emit('message:show', {
        type: 'warning',
        content: this.getMissingTargetHint(slot.skill)
      });
      return;
    }

    this.enterTargetSelectionMode(slotIndex);
  }

  private enterTargetSelectionMode(slotIndex: number): void {
    this.healingState.skillSlots.forEach(slot => (slot.isActive = false));

    const slot = this.healingState.skillSlots.find(s => s.index === slotIndex);
    if (slot && slot.skill) {
      slot.isActive = true;
      this.healingState.activeSlot = slotIndex;
      this.healingState.targetSelectionMode = true;

      this.eventSystem.emit(GameEvents.TARGET_SELECTION_MODE, {
        slotIndex,
        targetType: slot.skill.targetType,
        skillId: slot.skill.id,
        skillName: slot.skill.name,
        skillEffect: slot.skill.effect
      });
    }
  }

  private handleTargetSelection(tileIndex: number): void {
    if (!this.healingState.targetSelectionMode) return;

    if (this.healingState.isDebugMode && this.healingState.debugSkill) {
      const debugSkill = this.healingState.debugSkill;
      if (this.isValidTarget(debugSkill, tileIndex)) {
        this.effectsRenderer.playSlotCastPulse(debugSkill.slotIndex);
        this.handleDebugSkillUse(debugSkill.id.toString(), tileIndex);
      }
      this.exitTargetSelectionMode();
    } else {
      const activeSlot = this.getActiveSlot();
      if (!activeSlot || !activeSlot.skill) return;

      if (this.isValidTarget(activeSlot.skill, tileIndex)) {
        this.effectsRenderer.playSlotCastPulse(activeSlot.index);
        this.useSkill(activeSlot.skill, tileIndex);
      }
      this.exitTargetSelectionMode();
    }
  }

  private isValidTarget(skill: IHealingSkill, tileIndex: number): boolean {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile) return false;

    switch (skill.targetType) {
      case 'specified_crop':
        return tile.type === TileType.CROP;
      case 'specified_fruit':
        return tile.type === TileType.CROP && tile.crop !== null && tile.crop.isFruit();
      case 'specified_empty':
        return tile.type === TileType.EMPTY && !tile.beast;
      case 'specified_weed':
        return tile.type === TileType.WEED;
      case 'specified_beast':
        return tile.beast !== null;
      case 'any_tile':
        return true;
      default:
        return false;
    }
  }

  private useSkill(skill: IHealingSkill, targetTileIndex: number): void {
    if (!this.canUseSkill(skill)) return;

    const actualManaCost = this.getEffectiveManaCost(skill);
    this.healingState.mana = Math.max(0, this.healingState.mana - actualManaCost);
    skill.currentCooldown = skill.cooldown;

    this.applySkillEffect(skill, targetTileIndex);
    this.evaluateTacticalCounterplay(skill, targetTileIndex, actualManaCost);

    this.eventSystem.emit(GameEvents.HEALING_SKILL_USED, {
      skillId: skill.id,
      skillName: skill.name,
      slotIndex: skill.slotIndex,
      targetTileIndex,
      manaCost: actualManaCost
    });

    this.eventSystem.emit(GameEvents.MANA_UPDATED, {
      mana: this.healingState.mana,
      maxMana: this.healingState.maxMana
    });
  }

  /**
   * 评估四象灵术是否命中场内异兽的战术克制特质，触发差异化战略奖励
   */
  public evaluateTacticalCounterplay(skill: IHealingSkill, targetTileIndex: number, actualManaCost: number): boolean {
    const insideBeasts = this.gameState.insideBeasts || [];
    if (insideBeasts.length === 0) return false;

    const { rows, cols } = this.gameState.farmSize;
    let matchedBeast = null as (typeof insideBeasts)[number] | null;
    let matchedBeastTileIdx = -1;

    // 优先匹配目标格上的异兽，其次匹配攻击范围覆盖目标格的异兽，最后匹配任意符合克制条件的场内异兽
    for (const beast of insideBeasts) {
      if (!doesSkillCounterBeast(skill.slotIndex, beast.type)) continue;
      const bTile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
      const bIdx = bTile ? bTile.index : -1;

      if (bIdx === targetTileIndex) {
        matchedBeast = beast;
        matchedBeastTileIdx = bIdx;
        break;
      }

      if (targetTileIndex >= 0 && bIdx >= 0) {
        const range = BeastAttackRangeHelper.getAttackRange(beast.type, bIdx, cols, rows);
        if (range.includes(targetTileIndex)) {
          matchedBeast = beast;
          matchedBeastTileIdx = bIdx;
          break;
        }
      }

      if (!matchedBeast) {
        matchedBeast = beast;
        matchedBeastTileIdx = bIdx;
      }
    }

    if (!matchedBeast) return false;

    const trait = getBeastTraitProfile(matchedBeast.type);
    const lv = Math.max(1, matchedBeast.level || 1);
    const badgeTileIdx = targetTileIndex >= 0 ? targetTileIndex : matchedBeastTileIdx;
    let coinsAwarded = 0;
    let manaRefunded = 0;
    let badgeText = '';

    switch (trait.id) {
      case 'frenzy': {
        matchedBeast.rage = 0;
        matchedBeast.increaseLikability(20);
        coinsAwarded = 18 + lv * 10;
        this.gameState.updateCoins(coinsAwarded);
        this.eventSystem.emit('beast:likability_updated', {
          beastId: matchedBeast.id,
          likability: matchedBeast.likability
        });
        badgeText = `⚡ ${trait.counterTitle} +${coinsAwarded}金 · 怒气清零`;
        break;
      }
      case 'swarm': {
        coinsAwarded = 16 + lv * 8;
        manaRefunded = 10;
        this.gameState.updateCoins(coinsAwarded);
        this.healingState.mana = Math.min(this.healingState.maxMana, this.healingState.mana + manaRefunded);
        badgeText = `⚡ ${trait.counterTitle} +${coinsAwarded}金 · +${manaRefunded}灵力`;
        break;
      }
      case 'venom': {
        coinsAwarded = 14 + lv * 8;
        this.gameState.updateCoins(coinsAwarded);
        const targetTile = targetTileIndex >= 0 ? this.gameState.tiles[targetTileIndex] : null;
        if (targetTile?.crop && !targetTile.crop.isFruit()) {
          targetTile.crop.addGrowth(14);
          this.gameState.updateTile(targetTileIndex, targetTile);
        }
        badgeText = `⚡ ${trait.counterTitle} +14%生长 +${coinsAwarded}金`;
        break;
      }
      case 'glutton': {
        matchedBeast.increaseLikability(25);
        coinsAwarded = 20 + lv * 10;
        this.gameState.updateCoins(coinsAwarded);
        this.eventSystem.emit('beast:likability_updated', {
          beastId: matchedBeast.id,
          likability: matchedBeast.likability
        });
        badgeText = `⚡ ${trait.counterTitle} +${coinsAwarded}金 · 好感+25%`;
        break;
      }
      case 'mystic': {
        manaRefunded = Math.max(8, Math.round(actualManaCost * 0.3));
        matchedBeast.increaseLikability(15);
        this.healingState.mana = Math.min(this.healingState.maxMana, this.healingState.mana + manaRefunded);
        this.eventSystem.emit('beast:likability_updated', {
          beastId: matchedBeast.id,
          likability: matchedBeast.likability
        });
        badgeText = `⚡ ${trait.counterTitle} +${manaRefunded}灵力 · 好感+15%`;
        break;
      }
    }

    this.eventSystem.emit('battle:tactical_counter', {
      traitId: trait.id,
      traitTitle: trait.counterTitle,
      beastId: matchedBeast.id,
      tileIndex: badgeTileIdx,
      coins: coinsAwarded,
      manaRefunded,
      badgeText
    });

    return true;
  }

  private canUseSkill(skill: IHealingSkill): boolean {
    return this.healingState.mana >= this.getEffectiveManaCost(skill) && skill.currentCooldown <= 0;
  }

  /**
   * 完整执行全部 34 项灵术效果并触发对应 2.5D 箱庭视觉演出
   */
  private applySkillEffect(skill: IHealingSkill, targetTileIndex: number): void {
    // 1. 直接释放类技能（无需点击单个目标地块）
    if (this.isDirectCastTargetType(skill.targetType)) {
      switch (skill.id) {
        case 201:
          this.applyLifeShareEffect();
          break;
        case 203:
          this.applyNatureForceEffect(40, 3);
          break;
        case 302:
          this.applyChaosCurseEffect(50, 8);
          break;
        case 309:
          this.applyFourthWallEffect(10);
          break;
        case 402:
          this.applyShieldBarrierEffect(20);
          break;
        case 403:
          this.applyTimeAccelerationEffect(10);
          break;
        case 405:
          this.applyNatureBlessingEffect(3, 15);
          break;
        case 406:
          this.applyThornsBarrierEffect(12);
          break;
        case 409:
          this.applyManaEfficiencyBuff(50, 20);
          break;
        case 411:
          this.applyRapidCooldownEffect();
          break;
        case 413:
          this.applyEntropyReversalEffect(3);
          break;
      }

      this.eventSystem.emit(GameEvents.HEALING_EFFECT_APPLIED, {
        skillId: skill.id,
        skillName: skill.name,
        targetTileIndex: -1,
        success: true
      });
      return;
    }

    // 2. 指定地块类技能
    const tile = this.gameState.tiles[targetTileIndex];
    if (!tile) return;

    const affectedIndices: number[] = [targetTileIndex];

    switch (skill.id) {
      case 1:
        this.applyHealEffect(targetTileIndex, this.consumeHealBonusMultiplier(50));
        break;
      case 2: {
        const chain = this.applyHealingChainEffect(targetTileIndex, this.consumeHealBonusMultiplier(30), 4);
        affectedIndices.push(...chain);
        break;
      }
      case 3:
        this.applyDebuffBeastEffect(targetTileIndex, 20, 10);
        break;
      case 4:
        this.applyLifeSpringEffect(targetTileIndex, 10, 3, 30);
        break;
      case 101:
        this.applyHealWithDebuffEffect(targetTileIndex, this.consumeHealBonusMultiplier(80), 8);
        break;
      case 102:
        this.applyLifeDrainEffect(targetTileIndex, 20, 2);
        break;
      case 103:
        affectedIndices.push(...this.applyFruitHealEffect(targetTileIndex, this.consumeHealBonusMultiplier(50), 1));
        break;
      case 104:
        this.applyLifeGambleEffect(targetTileIndex, 80, 20);
        break;
      case 105:
        this.applyMurphyLawEffect(targetTileIndex, 40, 10);
        break;
      case 202:
        this.applyChainReactionBuff(targetTileIndex, 50, 20);
        break;
      case 204:
        affectedIndices.push(...this.applyElementalExplosionEffect(targetTileIndex, 70, 2));
        break;
      case 205:
        affectedIndices.push(...this.applyLifeSacrificeEffect(targetTileIndex));
        break;
      case 206:
        this.applyElementalFusionEffect(targetTileIndex);
        break;
      case 207:
        this.applyFateDiceEffect();
        break;
      case 208:
        this.applyQuantumEntanglementEffect(targetTileIndex, 40, 25);
        break;
      case 209:
        this.applyQuantumLeapEffect(targetTileIndex, 40);
        break;
      case 301:
        this.applyEnrageBeastEffect(targetTileIndex, 30, 20);
        break;
      case 303:
        this.applyTameAllyBeastEffect(targetTileIndex, 5);
        break;
      case 304:
        this.applyPurifyRageEffect(targetTileIndex);
        break;
      case 305:
        this.applyWeedTransformEffect(targetTileIndex);
        break;
      case 306:
        affectedIndices.push(...this.applyMatterReconstructionEffect(targetTileIndex, 30, 1));
        break;
      case 307:
        this.applyTimePauseEffect(5);
        break;
      case 308:
        this.applyDimensionGateEffect(targetTileIndex);
        break;
      case 310:
        this.applySchrodingerStateEffect(targetTileIndex, 5, 60);
        break;
      case 401:
        affectedIndices.push(...this.applyHealAreaOverTimeEffect(targetTileIndex, 20, 2, 15, 2));
        break;
      case 404:
        this.applyMagicFertilizerEffect(targetTileIndex);
        break;
      case 407:
        this.applyTimeCapsuleEffect(targetTileIndex, 10);
        break;
      case 408:
        this.applyTimeRewindEffect();
        break;
      case 410:
        this.applyChaosHealEffect();
        break;
      case 412:
        this.applyLuckTwistEffect();
        break;
    }

    this.eventSystem.emit(GameEvents.HEALING_EFFECT_APPLIED, {
      skillId: skill.id,
      skillName: skill.name,
      targetTileIndex,
      affectedTileIndices: Array.from(new Set(affectedIndices)),
      effect: skill.effect
    });
  }

  // ==================== 辅助治疗结算（统一触发溢出转化生长、量子纠缠、连锁反应与满血血条 1.5s 淡出） ====================
  private healCropOnTile(tileIndex: number, rawAmount: number, triggerPassives: boolean = true): number {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop || rawAmount <= 0) return 0;

    const healMult = 1 + (this.gameState.getFarmBuffSummary().healPowerPct || 0) / 100;
    const boostedAmount = Math.max(1, Math.round(rawAmount * healMult));
    const config = this.gameState.getGameConfig();
    const overhealRatio = config?.cropOverhealToGrowthRatio ?? 0.12;
    const fadeDurationMs = config?.cropHealBarDisplayDuration ?? 1500;

    const { actualHeal: rawHeal, overhealGrowth } = tile.crop.heal(boostedAmount, overhealRatio);
    const actualHeal = rawHeal > 0 ? Math.max(1, Math.round(rawHeal)) : 0;

    this.gameState.updateTile(tileIndex, tile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, {
      index: tileIndex,
      type: tile.type,
      health: tile.crop.stats.health
    });

    if (actualHeal === 0 && overhealGrowth >= 0.5) {
      this.effectsRenderer.spawnFloatingBadge(
        tileIndex,
        `✨ +${Math.max(1, Math.round(overhealGrowth))}% 生长`,
        'nature',
        60
      );
    }

    if (actualHeal > 0 || overhealGrowth > 0) {
      setTimeout(() => {
        this.eventSystem.emit('farm:tiles_visual_refresh', { indices: [tileIndex] });
      }, fadeDurationMs + 80);
    }

    if (actualHeal > 0 && triggerPassives) {
      this.handleChainReactionHealing(tileIndex, actualHeal);
      this.handleQuantumEntanglementHealing(tileIndex, actualHeal);
    }

    return actualHeal;
  }

  private handleQuantumEntanglementHealing(sourceTileIndex: number, healAmount: number): void {
    if (!this.quantumEntangledTile) return;
    if (Date.now() > this.quantumEntangledTile.expirationTime) {
      this.quantumEntangledTile = null;
      return;
    }
    const targetIdx = this.quantumEntangledTile.tileIndex;
    if (targetIdx === sourceTileIndex) return;

    const bonus = Math.max(1, Math.round(healAmount * (this.quantumEntangledTile.percentage / 100)));
    const healed = this.healCropOnTile(targetIdx, bonus, false);
    if (healed > 0) {
      this.effectsRenderer.playArcBeamBetweenTiles(sourceTileIndex, targetIdx, 'aqua');
      this.effectsRenderer.spawnFloatingBadge(targetIdx, `🔮 共振 +${healed}`, 'quantum', 110);
    }
  }

  // ==================== 槽 1：单体系列 ====================

  private applyHealEffect(tileIndex: number, healAmount: number): void {
    const actualHeal = this.healCropOnTile(tileIndex, healAmount);
    this.effectsRenderer.playSingleHealBurst(tileIndex, actualHeal > 0 ? actualHeal : healAmount, 'leaf');
  }

  private applyHealWithDebuffEffect(tileIndex: number, healAmount: number, debuffDuration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const actualHeal = this.healCropOnTile(tileIndex, healAmount);
    this.effectsRenderer.playSingleHealBurst(tileIndex, actualHeal > 0 ? actualHeal : healAmount, 'emergency');

    const tileEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (tileEl) {
      this.effectsRenderer.addBuffIcon(tileEl, 'emergency-weak', 'weak', debuffDuration);
    }
  }

  /**
   * 生命汲取（修复 6×6 行列坐标计算 + 翠红虹吸光束动画）
   */
  private applyLifeDrainEffect(targetTileIndex: number, drainAmount: number, range: number): void {
    const targetTile = this.gameState.tiles[targetTileIndex];
    if (!targetTile || !targetTile.crop) return;

    const cols = this.gameState.farmSize.cols || 6;
    const targetRow = Math.floor(targetTileIndex / cols);
    const targetCol = targetTileIndex % cols;

    let totalDrained = 0;

    this.gameState.tiles.forEach((tile, index) => {
      if (index === targetTileIndex || !tile || !tile.crop) return;

      const tileRow = Math.floor(index / cols);
      const tileCol = index % cols;
      const distance = Math.max(Math.abs(tileRow - targetRow), Math.abs(tileCol - targetCol));

      if (distance <= range && tile.crop.stats.health > 5) {
        const actualDrain = Math.min(drainAmount, Math.floor(tile.crop.stats.health - 5));
        if (actualDrain > 0) {
          tile.crop.stats.health -= actualDrain;
          totalDrained += actualDrain;
          this.gameState.updateTile(index, tile);
          this.eventSystem.emit(GameEvents.TILE_UPDATED, {
            index,
            type: tile.type,
            health: tile.crop.stats.health
          });

          this.effectsRenderer.playArcBeamBetweenTiles(index, targetTileIndex, 'siphon');
          this.effectsRenderer.spawnFloatingBadge(index, `-${actualDrain}`, 'damage');
        }
      }
    });

    if (totalDrained > 0) {
      const healed = this.healCropOnTile(targetTileIndex, totalDrained);
      setTimeout(() => {
        this.effectsRenderer.playSingleHealBurst(targetTileIndex, healed > 0 ? healed : totalDrained, 'emergency');
      }, 150);
    } else {
      this.effectsRenderer.spawnFloatingBadge(targetTileIndex, '周围无可汲取植株', 'control');
    }
  }

  /**
   * 果实治疗（补齐完整实现：消耗果实精华转化为新生植株，向周围 8 邻格喷涌圣果甘霖 +50）
   */
  private applyFruitHealEffect(targetTileIndex: number, healAmount: number, range: number): number[] {
    const centerTile = this.gameState.tiles[targetTileIndex];
    if (!centerTile || !centerTile.crop || !centerTile.crop.isFruit()) return [];

    // 消耗成熟仙果精华：生长进度回退至 45%，不扣血量
    centerTile.crop.growth = Math.round(centerTile.crop.maxGrowth * 0.45);
    this.gameState.updateTile(targetTileIndex, centerTile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, {
      index: targetTileIndex,
      type: centerTile.type,
      health: centerTile.crop.stats.health
    });

    this.effectsRenderer.playAlchemyOrBurstVfx(targetTileIndex, 'fruit_burst', '🍯 圣果甘霖');

    const cols = this.gameState.farmSize.cols || 6;
    const cRow = Math.floor(targetTileIndex / cols);
    const cCol = targetTileIndex % cols;
    const healedNeighbors: number[] = [];

    this.gameState.tiles.forEach((tile, idx) => {
      if (idx === targetTileIndex || !tile || !tile.crop) return;
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      if (Math.max(Math.abs(r - cRow), Math.abs(c - cCol)) <= range) {
        const actual = this.healCropOnTile(idx, healAmount);
        healedNeighbors.push(idx);
        this.effectsRenderer.playArcBeamBetweenTiles(targetTileIndex, idx, 'gold');
        this.effectsRenderer.spawnFloatingBadge(idx, `🍯 +${actual > 0 ? actual : healAmount}`, 'crit', 130);
      }
    });

    return healedNeighbors;
  }

  private applyLifeGambleEffect(tileIndex: number, highHealAmount: number, lowHealAmount: number): void {
    const isJackpot = Math.random() < 0.5;
    const rawAmount = this.consumeHealBonusMultiplier(isJackpot ? highHealAmount : lowHealAmount);
    const actualHeal = this.healCropOnTile(tileIndex, rawAmount);
    this.effectsRenderer.playSingleHealBurst(
      tileIndex,
      actualHeal > 0 ? actualHeal : rawAmount,
      isJackpot ? 'gamble_jackpot' : 'gamble_low'
    );
  }

  private applyMurphyLawEffect(tileIndex: number, pct: number, durationSec: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const initialHp = tile.crop.stats.health;
    const tileEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (tileEl) {
      this.effectsRenderer.addBuffIcon(tileEl, 'quantum-murphy', 'quantum', durationSec);
    }
    this.effectsRenderer.spawnFloatingBadge(tileIndex, `⚖ 墨菲印记 ${durationSec}s`, 'quantum');

    setTimeout(() => {
      const curTile = this.gameState.tiles[tileIndex];
      if (!curTile || !curTile.crop) return;
      const delta = Math.round(curTile.crop.stats.maxHealth * (pct / 100));
      if (curTile.crop.stats.health < initialHp) {
        const healed = this.healCropOnTile(tileIndex, delta);
        this.effectsRenderer.playSingleHealBurst(tileIndex, healed > 0 ? healed : delta, 'gamble_jackpot');
      } else {
        curTile.crop.stats.health = Math.max(5, curTile.crop.stats.health - Math.round(delta * 0.5));
        this.gameState.updateTile(tileIndex, curTile);
        this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: curTile.type, health: curTile.crop.stats.health });
        this.effectsRenderer.spawnFloatingBadge(tileIndex, `⚖ 墨菲反噬`, 'damage');
      }
    }, durationSec * 1000);
  }

  // ==================== 槽 2：群体系列 ====================

  /**
   * 治疗链（逐跳光弧弹射演出 + 完整返回所有命中地块供翡翠光涡点亮）
   */
  public computeHealingChainPath(startTileIndex: number, maxTargets: number = 4): number[] {
    const visited = new Set<number>();
    const path: number[] = [];
    let current = startTileIndex;

    const startTile = this.gameState.tiles[current];
    if (!startTile || !startTile.crop) return path;

    while (current !== -1 && path.length < maxTargets) {
      visited.add(current);
      path.push(current);
      if (path.length < maxTargets) {
        current = this.findNearestUntreatedCrop(current, visited, []);
      }
    }
    return path;
  }

  private applyHealingChainEffect(startTileIndex: number, healAmount: number, maxTargets: number): number[] {
    const path = this.computeHealingChainPath(startTileIndex, maxTargets);
    const steps: Array<{ tileIndex: number; heal: number }> = [];

    path.forEach(tileIdx => {
      const actualHeal = this.healCropOnTile(tileIdx, healAmount);
      steps.push({ tileIndex: tileIdx, heal: actualHeal > 0 ? actualHeal : healAmount });
    });

    this.effectsRenderer.playHealingChainSequence(steps);
    return path;
  }

  private applyLifeShareEffect(): void {
    const cropTiles: { index: number; tile: any }[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push({ index, tile });
      }
    });

    if (cropTiles.length === 0) return;

    const totalHealth = cropTiles.reduce((sum, item) => sum + item.tile.crop.stats.health, 0);
    const averageHealth = Math.min(100, Math.max(10, Math.round(totalHealth / cropTiles.length) + 8));

    this.effectsRenderer.playCenterShowcaseBanner('life_share', `💚 生命共享 · 均衡至 ${averageHealth}`);

    const hubIndex = cropTiles[Math.floor(cropTiles.length / 2)].index;
    const fadeDurationMs = this.gameState.getGameConfig()?.cropHealBarDisplayDuration ?? 1500;
    cropTiles.forEach(({ index, tile }, i) => {
      const oldHp = tile.crop.stats.health;
      tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, averageHealth);
      const diff = Math.round(tile.crop.stats.health - oldHp);
      if (diff > 0) {
        tile.crop.lastHealedAt = Date.now();
        setTimeout(() => {
          this.eventSystem.emit('farm:tiles_visual_refresh', { indices: [index] });
        }, fadeDurationMs + 80);
      }
      this.gameState.updateTile(index, tile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, { index, type: tile.type, health: tile.crop.stats.health });

      if (index !== hubIndex) {
        this.effectsRenderer.playArcBeamBetweenTiles(hubIndex, index, 'emerald', i * 45);
      }
      if (diff !== 0) {
        this.effectsRenderer.spawnFloatingBadge(index, diff > 0 ? `+${diff}` : `${diff}`, diff > 0 ? 'heal' : 'control', 120 + i * 35);
      }
    });
  }

  private applyChainReactionBuff(tileIndex: number, percentage: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    this.chainReactionBuffs.set(tileIndex, {
      percentage,
      expirationTime: Date.now() + duration * 1000
    });

    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (tileElement) {
      this.effectsRenderer.addChainReactionBuffIcon(tileElement, duration);
    }
    this.effectsRenderer.spawnFloatingBadge(tileIndex, `🔗 连锁共鸣 ${duration}s`, 'crit');
  }

  private handleChainReactionHealing(sourceTileIndex: number, healAmount: number): void {
    this.cleanupExpiredChainReactionBuffs();
    const buff = this.chainReactionBuffs.get(sourceTileIndex);
    if (!buff) return;

    const chainHealAmount = Math.floor((healAmount * buff.percentage) / 100);
    if (chainHealAmount <= 0) return;

    const eligibleTiles: number[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (
        index !== sourceTileIndex &&
        tile &&
        tile.type === TileType.CROP &&
        tile.crop &&
        tile.crop.stats.health < tile.crop.stats.maxHealth
      ) {
        eligibleTiles.push(index);
      }
    });

    if (eligibleTiles.length === 0) return;

    const targetTileIndex = eligibleTiles[Math.floor(Math.random() * eligibleTiles.length)];
    const actualHeal = this.healCropOnTile(targetTileIndex, chainHealAmount, false);
    const targetTileElement = document.querySelector(`[data-index="${targetTileIndex}"]`) as HTMLElement | null;
    if (targetTileElement && actualHeal > 0) {
      this.effectsRenderer.showChainReactionEffect(targetTileElement, actualHeal, sourceTileIndex);
    }
  }

  private applyNatureForceEffect(healPercentage: number, targetCount: number): void {
    const cropTiles: number[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push(index);
      }
    });
    if (cropTiles.length === 0) return;

    const shuffled = [...cropTiles].sort(() => Math.random() - 0.5).slice(0, Math.min(targetCount, cropTiles.length));
    shuffled.forEach((tileIndex, idx) => {
      const tile = this.gameState.tiles[tileIndex];
      if (!tile || !tile.crop) return;
      const healAmount = this.consumeHealBonusMultiplier(Math.floor(tile.crop.stats.maxHealth * (healPercentage / 100)));
      setTimeout(() => {
        const actual = this.healCropOnTile(tileIndex, healAmount);
        this.effectsRenderer.playSingleHealBurst(tileIndex, actual > 0 ? actual : healAmount, 'leaf');
      }, idx * 130);
    });
  }

  private applyElementalExplosionEffect(centerTileIndex: number, power: number, range: number): number[] {
    this.effectsRenderer.playAlchemyOrBurstVfx(centerTileIndex, 'nova', '💥 元素新星');
    const inRange = this.getTilesInRange(centerTileIndex, range);

    inRange.forEach((idx, i) => {
      const tile = this.gameState.tiles[idx];
      if (!tile) return;

      if (tile.beast) {
        tile.beast.stats.health = Math.max(10, (tile.beast.stats.health || 100) - power);
        tile.beast.isSlowed = true;
        this.gameState.updateTile(idx, tile);
        this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: idx, type: tile.type });
        this.effectsRenderer.spawnFloatingBadge(idx, `💥 -${power}`, 'damage', i * 30);
      } else if (tile.crop) {
        const actual = this.healCropOnTile(idx, power);
        this.effectsRenderer.spawnFloatingBadge(idx, `✦ +${actual > 0 ? actual : power}`, 'heal', i * 30);
      }
    });

    return inRange;
  }

  private applyLifeSacrificeEffect(targetTileIndex: number): number[] {
    const sacrificeTile = this.gameState.tiles[targetTileIndex];
    if (!sacrificeTile || !sacrificeTile.crop) return [];

    const giftHp = Math.max(25, Math.round(sacrificeTile.crop.stats.health));
    sacrificeTile.clear();
    this.gameState.updateTile(targetTileIndex, sacrificeTile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: targetTileIndex, type: TileType.EMPTY });

    this.effectsRenderer.playAlchemyOrBurstVfx(targetTileIndex, 'sacrifice', `🔥 献祭转化 +${giftHp}`);

    const recipients: number[] = [];
    this.gameState.tiles.forEach((tile, idx) => {
      if (idx !== targetTileIndex && tile && tile.crop) {
        recipients.push(idx);
        const actual = this.healCropOnTile(idx, giftHp);
        this.effectsRenderer.playArcBeamBetweenTiles(targetTileIndex, idx, 'emerald');
        this.effectsRenderer.spawnFloatingBadge(idx, `+${actual > 0 ? actual : giftHp}`, 'heal', 140);
      }
    });

    return recipients;
  }

  private applyElementalFusionEffect(targetTileIndex: number): void {
    const targetTile = this.gameState.tiles[targetTileIndex];
    if (!targetTile || !targetTile.crop) return;

    const neighbors = this.getTilesInRange(targetTileIndex, 1).filter(
      idx => idx !== targetTileIndex && this.gameState.tiles[idx]?.crop
    );

    if (neighbors.length === 0) {
      const actual = this.healCropOnTile(targetTileIndex, 50);
      this.effectsRenderer.playSingleHealBurst(targetTileIndex, actual > 0 ? actual : 50, 'gamble_jackpot');
      return;
    }

    const donorIdx = neighbors[0];
    const donorTile = this.gameState.tiles[donorIdx];
    const donorHp = donorTile.crop ? donorTile.crop.stats.health : 40;
    donorTile.clear();
    this.gameState.updateTile(donorIdx, donorTile);

    targetTile.crop.stats.maxHealth = 180;
    targetTile.crop.stats.health = Math.min(180, targetTile.crop.stats.health + donorHp + 40);
    targetTile.crop.quality = Math.min(10, (targetTile.crop.quality || 1) + 2);
    this.gameState.updateTile(targetTileIndex, targetTile);

    this.effectsRenderer.playArcBeamBetweenTiles(donorIdx, targetTileIndex, 'gold');
    this.effectsRenderer.playAlchemyOrBurstVfx(targetTileIndex, 'fusion', '🌟 超阶融合');
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: targetTileIndex, type: targetTile.type });
  }

  private applyFateDiceEffect(): void {
    const roll = Math.floor(Math.random() * 5) + 1;
    const labels: Record<number, string> = {
      1: '🎲 命运点数 1 · 全场甘霖 +35',
      2: '🎲 命运点数 2 · 生长爆发 +45',
      3: '🎲 命运点数 3 · 万兽震慑 6s',
      4: '🎲 命运点数 4 · 全体金晶圣盾',
      5: '🎲 命运点数 5 · 丰收神迹直熟'
    };
    this.effectsRenderer.playCenterShowcaseBanner('dice', labels[roll]);

    if (roll === 1 || roll === 2) {
      const amt = roll === 1 ? 35 : 45;
      this.gameState.tiles.forEach((t, idx) => {
        if (t?.crop) {
          this.healCropOnTile(idx, amt);
        }
      });
    } else if (roll === 3) {
      this.applyTimePauseEffect(6);
    } else if (roll === 4) {
      this.applyShieldBarrierEffect(18);
    } else {
      const crops = this.gameState.tiles
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => t?.crop && !t.crop.isFruit())
        .slice(0, 2);
      crops.forEach(({ t, idx }) => {
        if (t.crop) {
          t.crop.addGrowth(t.crop.maxGrowth);
          this.healCropOnTile(idx, t.crop.stats.maxHealth);
          this.effectsRenderer.playSingleHealBurst(idx, 100, 'gamble_jackpot');
        }
      });
    }
  }

  private applyQuantumEntanglementEffect(tileIndex: number, percentage: number, durationSec: number): void {
    this.quantumEntangledTile = {
      tileIndex,
      percentage,
      expirationTime: Date.now() + durationSec * 1000
    };
    const el = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (el) {
      this.effectsRenderer.addBuffIcon(el, 'quantum-entangle', 'quantum', durationSec);
    }
    this.effectsRenderer.spawnFloatingBadge(tileIndex, `🔮 量子纠缠 ${durationSec}s`, 'quantum');
  }

  private applyQuantumLeapEffect(tileIndex: number, pct: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const ratio = tile.crop.stats.health / tile.crop.stats.maxHealth;
    const delta = Math.round(tile.crop.stats.maxHealth * (pct / 100));
    if (ratio < 0.5) {
      const actual = this.healCropOnTile(tileIndex, delta * 1.5);
      this.effectsRenderer.playSingleHealBurst(tileIndex, actual > 0 ? actual : delta, 'gamble_jackpot');
    } else {
      const actual = this.healCropOnTile(tileIndex, Math.round(delta * 0.5));
      this.effectsRenderer.spawnFloatingBadge(tileIndex, `🔮 跃迁稳态 +${actual}`, 'quantum');
    }
  }

  private applyHealAreaOverTimeEffect(
    centerTileIndex: number,
    healAmount: number,
    interval: number,
    duration: number,
    range: number
  ): number[] {
    const affectedTiles = this.getTilesInRange(centerTileIndex, range);
    this.showHealingRainEffects(centerTileIndex, affectedTiles);
    this.effectsRenderer.showHealingRainBuffIcons(affectedTiles, duration);

    const healInterval = setInterval(() => {
      affectedTiles.forEach(tileIndex => {
        const tile = this.gameState.tiles[tileIndex];
        if (tile && tile.crop) {
          const actual = this.healCropOnTile(tileIndex, healAmount);
          if (actual > 0) {
            this.effectsRenderer.spawnFloatingBadge(tileIndex, `💧 +${actual}`, 'mana');
          }
        }
      });
    }, interval * 1000);

    setTimeout(() => {
      clearInterval(healInterval);
    }, duration * 1000);

    return affectedTiles;
  }

  // ==================== 槽 3：控制与转化系列 ====================

  private applyDebuffBeastEffect(tileIndex: number, debuffPercent: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.beast) return;

    const buffs = this.gameState.getFarmBuffSummary();
    const effectiveDuration = Math.round(duration * (1 + buffs.pacifyDurationPct / 100));
    const likabilityGain = Math.round(10 * (1 + buffs.beastAffinityPct / 100));

    const originalAttack = tile.beast.stats.attack || 10;
    const debuffAmount = Math.max(1, Math.floor(originalAttack * (debuffPercent / 100)));
    tile.beast.stats.attack = Math.max(1, originalAttack - debuffAmount);
    tile.beast.rage = Math.max(0, (tile.beast.rage || 0) - 15);
    tile.beast.likability = Math.min(100, (tile.beast.likability || 0) + likabilityGain);

    this.effectsRenderer.playBeastControlVfx(tileIndex, 'pacify', `🛡️ 安抚 攻-${debuffPercent}%`, effectiveDuration);

    setTimeout(() => {
      if (tile.beast) {
        tile.beast.stats.attack = originalAttack;
      }
    }, effectiveDuration * 1000);

    this.gameState.updateTile(tileIndex, tile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: tile.type });
  }

  private applyEnrageBeastEffect(tileIndex: number, buffPercent: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.beast) return;

    const originalAttack = tile.beast.stats.attack || 10;
    tile.beast.stats.attack = Math.round(originalAttack * (1 + buffPercent / 100));
    this.effectsRenderer.playBeastControlVfx(tileIndex, 'enrage', `🔥 激怒 攻+${buffPercent}%`, duration);

    setTimeout(() => {
      if (tile.beast) {
        tile.beast.stats.attack = originalAttack;
      }
    }, duration * 1000);

    this.gameState.updateTile(tileIndex, tile);
  }

  private applyChaosCurseEffect(debuffPercent: number, duration: number): void {
    const beastTiles = this.gameState.tiles
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t?.beast !== null);

    if (beastTiles.length === 0) return;

    const pick = beastTiles[Math.floor(Math.random() * beastTiles.length)];
    const beast = pick.t.beast!;
    const orig = beast.stats.attack || 10;
    beast.stats.attack = Math.max(1, Math.round(orig * (1 - debuffPercent / 100)));
    this.effectsRenderer.playBeastControlVfx(pick.idx, 'curse', `💫 混乱诅咒 -${debuffPercent}%`, duration);

    setTimeout(() => {
      beast.stats.attack = orig;
    }, duration * 1000);
  }

  private applyTameAllyBeastEffect(tileIndex: number, durationSec: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.beast) return;

    const beast = tile.beast;
    beast.isTrapped = true;
    beast.likability = Math.min(100, (beast.likability || 0) + 25);
    this.effectsRenderer.playBeastControlVfx(tileIndex, 'tame_ally', `💗 感化助战 +25好感`, durationSec);

    // 感化期间立即帮忙清理周围至多 2 处杂草
    const weeds = this.gameState.tiles
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t?.type === TileType.WEED)
      .slice(0, 2);

    weeds.forEach(({ t, idx }, i) => {
      setTimeout(() => {
        t.clear();
        this.gameState.updateTile(idx, t);
        this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: idx, type: TileType.EMPTY });
        this.effectsRenderer.playArcBeamBetweenTiles(tileIndex, idx, 'gold');
        this.effectsRenderer.spawnFloatingBadge(idx, '🐾 助战除草', 'nature');
      }, 220 + i * 240);
    });

    setTimeout(() => {
      beast.isTrapped = false;
    }, durationSec * 1000);
  }

  private applyPurifyRageEffect(tileIndex: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.beast) return;

    tile.beast.rage = 0;
    tile.beast.likability = Math.min(100, (tile.beast.likability || 0) + 18);
    this.gameState.updateTile(tileIndex, tile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: tile.type });
    this.effectsRenderer.playBeastControlVfx(tileIndex, 'purify', '✨ 怒气清零 · 好感+18');
  }

  private applyWeedTransformEffect(tileIndex: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || tile.type !== TileType.WEED) return;

    tile.clear();
    const newCrop = new Crop(Math.min(5, (this.gameState.farmLevel || 1) + 1), 36);
    newCrop.isWatered = true;
    tile.plantCrop(newCrop);
    this.gameState.updateTile(tileIndex, tile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: TileType.CROP, health: 36 });

    this.effectsRenderer.playAlchemyOrBurstVfx(tileIndex, 'weed_sprout', '🌱 化草为苗');
  }

  private applyMatterReconstructionEffect(tileIndex: number, healAmount: number, range: number): number[] {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || tile.type !== TileType.WEED) return [];

    tile.clear();
    this.gameState.updateTile(tileIndex, tile);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: TileType.EMPTY });
    this.effectsRenderer.playAlchemyOrBurstVfx(tileIndex, 'weed_sprout', '♻️ 物质重组');

    const cols = this.gameState.farmSize.cols || 6;
    const r0 = Math.floor(tileIndex / cols);
    const c0 = tileIndex % cols;
    const healedList: number[] = [];

    this.gameState.tiles.forEach((t, idx) => {
      if (idx === tileIndex || !t?.crop) return;
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      if (Math.max(Math.abs(r - r0), Math.abs(c - c0)) <= range) {
        const actual = this.healCropOnTile(idx, healAmount);
        healedList.push(idx);
        this.effectsRenderer.playArcBeamBetweenTiles(tileIndex, idx, 'emerald');
        this.effectsRenderer.spawnFloatingBadge(idx, `+${actual > 0 ? actual : healAmount}`, 'heal', 120);
      }
    });

    return healedList;
  }

  private applyTimePauseEffect(durationSec: number): void {
    this.effectsRenderer.playCenterShowcaseBanner('clock', `⏳ 暂停时空 · 万兽定格 ${durationSec}s`);
    this.gameState.tiles.forEach((t, idx) => {
      if (t?.beast) {
        t.beast.isTrapped = true;
        this.effectsRenderer.playBeastControlVfx(idx, 'portal', `⏳ 定格 ${durationSec}s`, durationSec);
        setTimeout(() => {
          if (t.beast) t.beast.isTrapped = false;
        }, durationSec * 1000);
      }
    });
  }

  private applyDimensionGateEffect(tileIndex: number): void {
    const originTile = this.gameState.tiles[tileIndex];
    if (!originTile || !originTile.beast) return;

    const emptySlots = this.gameState.tiles
      .map((t, idx) => ({ t, idx }))
      .filter(({ t, idx }) => idx !== tileIndex && t?.type === TileType.EMPTY && !t.beast);

    if (emptySlots.length === 0) {
      originTile.beast.isTrapped = true;
      this.effectsRenderer.playBeastControlVfx(tileIndex, 'portal', '🌀 空间禁锢', 4);
      setTimeout(() => {
        if (originTile.beast) originTile.beast.isTrapped = false;
      }, 4000);
      return;
    }

    const dest = emptySlots[Math.floor(Math.random() * emptySlots.length)];
    const movingBeast = originTile.beast;
    const cols = this.gameState.farmSize.cols || 6;
    movingBeast.position = { x: dest.idx % cols, y: Math.floor(dest.idx / cols) };

    originTile.beast = null;
    dest.t.beast = movingBeast;
    this.gameState.updateTile(tileIndex, originTile);
    this.gameState.updateTile(dest.idx, dest.t);
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: originTile.type });
    this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: dest.idx, type: dest.t.type });

    this.effectsRenderer.playArcBeamBetweenTiles(tileIndex, dest.idx, 'aqua');
    this.effectsRenderer.playBeastControlVfx(dest.idx, 'portal', '🌀 维度跃迁');
  }

  private applyFourthWallEffect(durationSec: number): void {
    const crops = this.gameState.tiles.map((t, idx) => ({ t, idx })).filter(({ t }) => t?.crop);
    if (crops.length === 0) return;

    const pick = crops[Math.floor(Math.random() * crops.length)];
    pick.t.crop!.giveShield(durationSec);
    this.effectsRenderer.playShieldEffect(pick.idx);
    this.effectsRenderer.spawnFloatingBadge(pick.idx, `👁 觉醒闪避 ${durationSec}s`, 'quantum');
  }

  // ==================== 槽 4：增益与法则系列 ====================

  private applyLifeSpringEffect(springTileIndex: number, healPercentage: number, interval: number, duration: number): void {
    const springElement = document.querySelector(`[data-index="${springTileIndex}"]`) as HTMLElement | null;
    if (springElement) {
      this.effectsRenderer.showLifeSpringEffect(springElement, duration);
    }

    const healInterval = setInterval(() => {
      const cropTiles: number[] = [];
      this.gameState.tiles.forEach((tile, index) => {
        if (tile && tile.type === TileType.CROP && tile.crop) {
          cropTiles.push(index);
        }
      });

      if (cropTiles.length === 0) return;

      // 优先挑选尚未满血的作物
      const injuredCrops = cropTiles.filter(idx => {
        const c = this.gameState.tiles[idx]?.crop;
        return c && c.stats.health < c.stats.maxHealth;
      });
      const pool = injuredCrops.length > 0 ? injuredCrops : cropTiles;
      const randomTileIndex = pool[Math.floor(Math.random() * pool.length)];
      const tile = this.gameState.tiles[randomTileIndex];

      if (tile && tile.crop) {
        const healAmount = Math.max(8, Math.floor(tile.crop.stats.maxHealth * (healPercentage / 100)));
        const actualHeal = this.healCropOnTile(randomTileIndex, healAmount);
        // 涌泉向目标作物发射高抛晶莹水珠光弧！
        this.effectsRenderer.playArcBeamBetweenTiles(springTileIndex, randomTileIndex, 'aqua');
        this.effectsRenderer.spawnFloatingBadge(
          randomTileIndex,
          `💧 +${actualHeal > 0 ? actualHeal : healAmount}`,
          'mana',
          140
        );
      }
    }, interval * 1000);

    setTimeout(() => {
      clearInterval(healInterval);
    }, duration * 1000);
  }

  private applyShieldBarrierEffect(duration: number): void {
    const cropTiles: { index: number; tile: any }[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push({ index, tile });
      }
    });

    this.effectsRenderer.playCenterShowcaseBanner('shield_all', `🛡️ 黄金圣盾屏障 (${duration}s)`);

    cropTiles.forEach(({ index, tile }, i) => {
      tile.crop.giveShield(duration);
      this.gameState.updateTile(index, tile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, {
        index,
        type: tile.type,
        hasShield: true
      });
      setTimeout(() => {
        this.effectsRenderer.playShieldEffect(index);
      }, i * 30);
    });
  }

  private applyTimeAccelerationEffect(durationSec: number): void {
    this.effectsRenderer.playCenterShowcaseBanner('clock', `⏩ 时间加速 · 生长倍增 (${durationSec}s)`);
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      const updated: number[] = [];
      this.gameState.tiles.forEach((tile, idx) => {
        if (tile?.crop && !tile.crop.isFruit()) {
          const gained = tile.crop.addGrowth(10);
          if (gained > 0) {
            this.gameState.updateTile(idx, tile);
            updated.push(idx);
            if (ticks % 2 === 1) {
              this.effectsRenderer.spawnFloatingBadge(idx, `⏩ +${Math.round(gained)}%`, 'nature');
            }
          }
        }
      });
      if (updated.length > 0) {
        this.eventSystem.emit('farm:tiles_visual_refresh', { indices: updated });
      }
      if (ticks >= durationSec) {
        clearInterval(timer);
      }
    }, 1000);
  }

  private applyMagicFertilizerEffect(tileIndex: number): void {
    this.fertilizedTiles.add(tileIndex);
    this.effectsRenderer.playAlchemyOrBurstVfx(tileIndex, 'fertilizer', '✨ 黄金沃土 · 上限+50%');
  }

  private applyNatureBlessingEffect(count: number, durationSec: number): void {
    const cropTiles = this.gameState.tiles
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t?.crop)
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    cropTiles.forEach(({ t, idx }, i) => {
      setTimeout(() => {
        t.crop!.giveShield(durationSec);
        const actual = this.healCropOnTile(idx, 35);
        this.effectsRenderer.playShieldEffect(idx);
        this.effectsRenderer.playSingleHealBurst(idx, actual > 0 ? actual : 35, 'gamble_jackpot');
      }, i * 140);
    });
  }

  private applyThornsBarrierEffect(durationSec: number): void {
    this.effectsRenderer.playCenterShowcaseBanner('thorns_all', `🌿 反伤荆棘护甲 (${durationSec}s)`);
    this.gameState.tiles.forEach((t, idx) => {
      if (t?.crop) {
        const el = document.querySelector(`[data-index="${idx}"]`) as HTMLElement | null;
        if (el) {
          this.effectsRenderer.attachThornsProp(el, durationSec);
        }
      }
    });
  }

  private applyTimeCapsuleEffect(tileIndex: number, delaySec: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const savedHp = Math.max(tile.crop.stats.health, 60);
    const savedQuality = tile.crop.quality;
    const el = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (el) {
      this.effectsRenderer.addBuffIcon(el, 'shield-capsule', 'shield', delaySec);
    }
    this.effectsRenderer.spawnFloatingBadge(tileIndex, `⏳ 时间胶囊已铭刻`, 'shield');

    setTimeout(() => {
      const curTile = this.gameState.tiles[tileIndex];
      if (!curTile) return;
      if (!curTile.crop) {
        const restored = new Crop(savedQuality, savedHp);
        restored.isWatered = true;
        curTile.clear();
        curTile.plantCrop(restored);
      } else {
        curTile.crop.stats.health = Math.min(curTile.crop.stats.maxHealth, Math.max(curTile.crop.stats.health + 25, savedHp));
      }
      this.gameState.updateTile(tileIndex, curTile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: tileIndex, type: curTile.type });
      this.effectsRenderer.playSingleHealBurst(tileIndex, 25, 'gamble_jackpot');
    }, delaySec * 1000);
  }

  private applyTimeRewindEffect(): void {
    this.effectsRenderer.playCenterShowcaseBanner('clock', '⏪ 时光倒流 · 农场生机回溯');
    this.gameState.tiles.forEach((tile, idx) => {
      if (tile?.crop) {
        const actual = this.healCropOnTile(idx, 35, false);
        if (actual > 0) {
          this.effectsRenderer.spawnFloatingBadge(idx, `⏪ +${actual}`, 'mana', (idx % 6) * 45);
        }
      }
    });
  }

  private applyChaosHealEffect(): void {
    this.effectsRenderer.playCenterShowcaseBanner('dice', '🌀 混沌洪流 · 随机洗礼');
    this.gameState.tiles.forEach((tile, idx) => {
      if (tile?.crop) {
        const lucky = Math.random() < 0.72;
        if (lucky) {
          const actual = this.healCropOnTile(idx, 40, false);
          this.effectsRenderer.spawnFloatingBadge(idx, `+${actual > 0 ? actual : 40}`, 'heal');
        } else {
          tile.crop.stats.health = Math.max(10, tile.crop.stats.health - 15);
          this.gameState.updateTile(idx, tile);
          this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: idx, type: tile.type });
          this.effectsRenderer.spawnFloatingBadge(idx, `-15`, 'damage');
        }
      } else if (tile?.beast) {
        tile.beast.stats.health = Math.max(10, (tile.beast.stats.health || 100) - 35);
        this.effectsRenderer.spawnFloatingBadge(idx, `⚡ -35`, 'damage');
      }
    });
  }

  private applyLuckTwistEffect(): void {
    const highRoll = Math.random() < 0.5;
    this.luckTwistBuff = highRoll
      ? { bonusPercent: 80, remainingCasts: 2 }
      : { bonusPercent: 20, remainingCasts: 8 };
    this.effectsRenderer.playCenterShowcaseBanner(
      'dice',
      highRoll ? '🍀 幸运扭转 · 下2次治疗+80%' : '🍀 幸运绵延 · 下8次治疗+20%'
    );
  }

  private applyEntropyReversalEffect(weedCount: number): void {
    const weeds = this.gameState.tiles
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t?.type === TileType.WEED)
      .sort(() => Math.random() - 0.5)
      .slice(0, weedCount);

    this.effectsRenderer.playCenterShowcaseBanner('mana_prism', `✨ 熵增逆转 · 净化 ${weeds.length} 处杂草`);
    weeds.forEach(({ t, idx }, i) => {
      setTimeout(() => {
        t.clear();
        this.gameState.updateTile(idx, t);
        this.gameState.updateSeeds(1);
        this.eventSystem.emit(GameEvents.TILE_UPDATED, { index: idx, type: TileType.EMPTY });
        this.effectsRenderer.playAlchemyOrBurstVfx(idx, 'weed_sprout', '✨ 净土 +1良种');
      }, i * 150);
    });
  }

  private applyRapidCooldownEffect(): void {
    let resetCount = 0;

    this.healingState.skills.forEach((skill: IHealingSkill) => {
      if (skill.id !== 411 && skill.currentCooldown > 0) {
        skill.currentCooldown = 0;
        resetCount++;
      }
    });

    healingSkillsData.forEach((skill: IHealingSkill) => {
      if (skill.id !== 411 && skill.currentCooldown > 0) {
        skill.currentCooldown = 0;
      }
    });

    this.eventSystem.emit('healing:skills_cooldown_reset', {
      excludeSkillId: 411,
      resetCount
    });

    this.eventSystem.emit(GameEvents.SKILL_COOLDOWN_UPDATED, {
      skills: this.healingState.skills
    });

    this.effectsRenderer.showRapidCooldownEffect(null);
  }

  private applyManaEfficiencyBuff(reductionPercentage: number, duration: number): void {
    this.manaEfficiencyBuff = {
      percentage: reductionPercentage,
      expirationTime: Date.now() + duration * 1000
    };

    this.effectsRenderer.showManaEfficiencyEffect(null, duration);
    this.eventSystem.emit('healing:mana_efficiency_buff_start', {
      duration,
      percentage: reductionPercentage
    });

    setTimeout(() => {
      this.manaEfficiencyBuff = null;
      this.eventSystem.emit('healing:mana_efficiency_buff_end', {});
    }, duration * 1000);
  }

  private applySchrodingerStateEffect(tileIndex: number, healAmount: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const existing = this.schrodingerStates.get(tileIndex);
    if (existing) {
      clearInterval(existing.intervalId);
    }

    const expirationTime = Date.now() + duration * 1000;
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
    if (tileElement) {
      this.effectsRenderer.addSchrodingerStateBuffIcon(tileElement, duration);
    }
    this.effectsRenderer.spawnFloatingBadge(tileIndex, `🔮 薛定谔叠加态`, 'quantum');

    const intervalId = setInterval(() => {
      if (Date.now() > expirationTime) {
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        const el = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
        if (el) this.effectsRenderer.removeBuffIcon(el, 'schrodinger-state');
        return;
      }

      const currentTile = this.gameState.tiles[tileIndex];
      if (!currentTile || !currentTile.crop) {
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        return;
      }

      if (Math.random() <= 0.99) {
        const actualHeal = this.healCropOnTile(tileIndex, healAmount);
        if (actualHeal > 0) {
          const curEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
          if (curEl) {
            this.effectsRenderer.showSchrodingerHealEffect(curEl, actualHeal);
          }
        }
      } else {
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        const collapseEl = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
        if (collapseEl) {
          this.effectsRenderer.removeBuffIcon(collapseEl, 'schrodinger-state');
          this.effectsRenderer.showSchrodingerCollapseEffect(collapseEl);
        }
      }
    }, 2000);

    this.schrodingerStates.set(tileIndex, {
      healAmount,
      expirationTime,
      intervalId
    });
  }

  // ==================== 几何与生命周期辅助 ====================

  private findNearestUntreatedCrop(currentTileIndex: number, healedTiles: Set<number>, targetsToHeal: number[]): number {
    const farmSize = this.gameState.farmSize;
    const currentRow = Math.floor(currentTileIndex / farmSize.cols);
    const currentCol = currentTileIndex % farmSize.cols;

    let nearestIndex = -1;
    let nearestDistance = Infinity;

    for (let i = 0; i < this.gameState.tiles.length; i++) {
      const tile = this.gameState.tiles[i];
      if (tile && tile.crop && !healedTiles.has(i) && !targetsToHeal.includes(i)) {
        const tileRow = Math.floor(i / farmSize.cols);
        const tileCol = i % farmSize.cols;
        const distance = Math.abs(tileRow - currentRow) + Math.abs(tileCol - currentCol);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }
    }

    return nearestIndex;
  }

  public getTilesInRange(centerTileIndex: number, range: number): number[] {
    const farmSize = this.gameState.farmSize;
    const centerRow = Math.floor(centerTileIndex / farmSize.cols);
    const centerCol = centerTileIndex % farmSize.cols;
    const tilesInRange: number[] = [];

    for (let row = 0; row < farmSize.rows; row++) {
      for (let col = 0; col < farmSize.cols; col++) {
        const tileIndex = row * farmSize.cols + col;
        const distance = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        if (distance <= range) {
          tilesInRange.push(tileIndex);
        }
      }
    }

    return tilesInRange;
  }

  private exitTargetSelectionMode(): void {
    this.healingState.targetSelectionMode = false;
    this.healingState.activeSlot = null;
    this.healingState.skillSlots.forEach(slot => (slot.isActive = false));
    this.healingState.isDebugMode = false;
    this.healingState.debugSkill = null;
    this.eventSystem.emit('healing:exit_target_selection', {});
  }

  private getActiveSlot(): IHealingSkillSlot | null {
    return this.healingState.skillSlots.find(slot => slot.isActive) || null;
  }

  public update(deltaTime: number): void {
    this.updateSkillCooldowns(deltaTime);
    this.regenerateMana(deltaTime);
    this.cleanupExpiredChainReactionBuffs();
    this.cleanupExpiredShields();
    this.cleanupExpiredSchrodingerStates();
  }

  private updateSkillCooldowns(deltaTime: number): void {
    let cooldownUpdated = false;
    this.healingState.skills.forEach(skill => {
      if (skill.currentCooldown > 0) {
        skill.currentCooldown = Math.max(0, skill.currentCooldown - deltaTime);
        cooldownUpdated = true;
      }
    });

    if (cooldownUpdated) {
      this.eventSystem.emit(GameEvents.SKILL_COOLDOWN_UPDATED, {
        skills: this.healingState.skills
      });
    }
  }

  private regenerateMana(deltaTime: number): void {
    if (this.healingState.mana < this.healingState.maxMana) {
      const buffs = this.gameState.getFarmBuffSummary();
      const regenRate = 5 * (1 + buffs.manaRegenPct / 100);
      const oldMana = this.healingState.mana;
      this.healingState.mana = Math.min(
        this.healingState.maxMana,
        this.healingState.mana + regenRate * deltaTime
      );

      if (Math.abs(this.healingState.mana - oldMana) > 0.1) {
        this.eventSystem.emit(GameEvents.MANA_UPDATED, {
          mana: this.healingState.mana,
          maxMana: this.healingState.maxMana
        });
      }
    }
  }

  public getState(): IHealingSystemState {
    return { ...this.healingState };
  }

  public getSkillSlots(): IHealingSkillSlot[] {
    return [...this.healingState.skillSlots];
  }

  public getMana(): number {
    return this.healingState.mana;
  }

  public getMaxMana(): number {
    return this.healingState.maxMana;
  }

  private sendInitialSlotsData(): void {
    this.eventSystem.emit('healing:slots_updated', {
      skillSlots: this.healingState.skillSlots
    });
    this.eventSystem.emit(GameEvents.MANA_UPDATED, {
      mana: this.healingState.mana,
      maxMana: this.healingState.maxMana
    });
  }

  private equipSkillToSlot(slotIndex: number, skillId: string | null): void {
    if (!skillId) {
      this.unequipSkillFromSlot(slotIndex);
      return;
    }

    const skillToEquip = this.healingState.skills.find(skill => skill.id.toString() === skillId);
    if (!skillToEquip || skillToEquip.slotIndex !== slotIndex) return;

    const currentSlot = this.healingState.skillSlots.find(slot => slot.skill?.id === skillToEquip.id);
    if (currentSlot && currentSlot.skill) {
      const orig = healingSkillsData.find(skill => skill.id === currentSlot.skill!.id);
      if (orig) orig.isEquipped = false;
      currentSlot.skill.isEquipped = false;
      currentSlot.skill = null;
    }

    const targetSlot = this.healingState.skillSlots.find(slot => slot.index === slotIndex);
    if (targetSlot?.skill) {
      const orig = healingSkillsData.find(skill => skill.id === targetSlot.skill!.id);
      if (orig) orig.isEquipped = false;
      targetSlot.skill.isEquipped = false;
    }

    if (targetSlot) {
      skillToEquip.isEquipped = true;
      targetSlot.skill = skillToEquip;
      const orig = healingSkillsData.find(skill => skill.id === skillToEquip.id);
      if (orig) orig.isEquipped = true;

      this.eventSystem.emit('healing:slots_updated', {
        skillSlots: this.healingState.skillSlots
      });
    }
  }

  private unequipSkillFromSlot(slotIndex: number): void {
    const slot = this.healingState.skillSlots.find(s => s.index === slotIndex);
    if (slot?.skill) {
      const orig = healingSkillsData.find(skill => skill.id === slot.skill!.id);
      if (orig) orig.isEquipped = false;
      slot.skill.isEquipped = false;
      slot.skill = null;
      this.eventSystem.emit('healing:slots_updated', {
        skillSlots: this.healingState.skillSlots
      });
    }
  }

  private showHealingRainEffects(centerTileIndex: number, affectedTiles: number[]): void {
    const centerElement = document.querySelector(`[data-index="${centerTileIndex}"]`) as HTMLElement | null;
    if (!centerElement) return;

    const affectedElements: HTMLElement[] = [];
    affectedTiles.forEach(tileIndex => {
      const element = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
      if (element) affectedElements.push(element);
    });

    this.effectsRenderer.showHealingRainEffect(centerElement, affectedElements);
  }

  private cleanupExpiredChainReactionBuffs(): void {
    const now = Date.now();
    this.chainReactionBuffs.forEach((buff, tileIndex) => {
      if (now > buff.expirationTime) {
        this.chainReactionBuffs.delete(tileIndex);
      }
    });
  }

  private cleanupExpiredShields(): void {
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        const hadShield = tile.crop.hasShield;
        tile.crop.updateShieldStatus();
        if (hadShield && !tile.crop.hasShield) {
          this.effectsRenderer.removeShieldEffect(index);
        }
      }
    });
  }

  private cleanupExpiredSchrodingerStates(): void {
    this.schrodingerStates.forEach((state, tileIndex) => {
      const tile = this.gameState.tiles[tileIndex];
      if (!tile || !tile.crop) {
        clearInterval(state.intervalId);
        this.schrodingerStates.delete(tileIndex);
        const el = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement | null;
        if (el) this.effectsRenderer.removeBuffIcon(el, 'schrodinger-state');
      }
    });
  }

  private handleDebugSkillUse(skillId: string, targetTileIndex: number): void {
    const skill = this.healingState.skills.find(s => s.id.toString() === skillId);
    if (!skill) return;

    let effectiveTargetIndex = targetTileIndex;
    if (this.isDirectCastTargetType(skill.targetType)) {
      effectiveTargetIndex = -1;
    } else if (targetTileIndex === -1) {
      if (skill.targetType === 'any_tile') {
        const farmSize = this.gameState.farmSize;
        effectiveTargetIndex = Math.floor(farmSize.rows / 2) * farmSize.cols + Math.floor(farmSize.cols / 2);
      } else {
        const matching = this.gameState.tiles
          .map((_, idx) => idx)
          .filter(idx => this.isValidTarget(skill, idx));
        if (matching.length > 0) {
          effectiveTargetIndex = matching[Math.floor(Math.random() * matching.length)];
        } else {
          return;
        }
      }
    }

    this.applySkillEffect(skill, effectiveTargetIndex);

    this.eventSystem.emit(GameEvents.HEALING_SKILL_USED, {
      skillId: skill.id,
      skillName: skill.name,
      slotIndex: skill.slotIndex,
      targetTileIndex: effectiveTargetIndex,
      manaCost: skill.manaCost,
      isDebugMode: true
    });
  }

  private handleDebugSkillActivation(slotIndex: number, debugSkill: IHealingSkill): void {
    this.healingState.debugSkill = debugSkill;

    if (this.isDirectCastTargetType(debugSkill.targetType)) {
      this.effectsRenderer.playSlotCastPulse(slotIndex);
      this.handleDebugSkillUse(debugSkill.id.toString(), -1);
      return;
    }

    this.healingState.skillSlots.forEach(slot => (slot.isActive = false));
    this.healingState.activeSlot = slotIndex;
    this.healingState.targetSelectionMode = true;
    this.healingState.isDebugMode = true;

    this.eventSystem.emit(GameEvents.TARGET_SELECTION_MODE, {
      slotIndex,
      targetType: debugSkill.targetType,
      isDebugMode: true,
      skillId: debugSkill.id,
      skillName: debugSkill.name,
      skillEffect: debugSkill.effect
    });
  }

  // ==================== 公共调试接口（保持 100% 向后兼容） ====================
  public debugApplySkill(skillId: string, targetTileIndex: number = -1): void {
    this.handleDebugSkillUse(skillId, targetTileIndex);
  }

  public debugGetCropStatus(): { cropCount: number; crops: Array<{ index: number; health: number; maxHealth: number }> } {
    const crops: Array<{ index: number; health: number; maxHealth: number }> = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.crop) {
        crops.push({
          index,
          health: tile.crop.stats.health,
          maxHealth: tile.crop.stats.maxHealth
        });
      }
    });
    return { cropCount: crops.length, crops };
  }

  public debugApplyHeal(tileIndex: number): void {
    this.debugApplySkill('1', tileIndex);
  }

  public debugApplyHealingChain(tileIndex: number): void {
    this.debugApplySkill('2', tileIndex);
  }

  public debugApplyNatureForce(): void {
    this.debugApplySkill('203', -1);
  }

  public debugApplyLifeShare(): void {
    this.debugApplySkill('201', -1);
  }

  public debugApplyHealingRain(centerTileIndex: number = -1): void {
    this.debugApplySkill('401', centerTileIndex);
  }
}