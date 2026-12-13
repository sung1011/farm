import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { GameEvents } from '../constants/EventConstants';
import { IHealingSkill, IHealingSkillSlot, IHealingSystemState } from '../types/index';
import { TileType } from '../constants/GameConstants';
import { healingSkillsData } from '../data/healingSkillsData';
import { EffectsRenderer } from '../renderers/EffectsRenderer';

/**
 * 治疗系统
 * 负责管理治疗技能、魔法值、冷却时间等
 */
export class HealingSystem {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private healingState: IHealingSystemState;
  private effectsRenderer: EffectsRenderer;
  
  // 连锁反应buff跟踪 - Map<地块索引, {分配百分比, 过期时间}>
  private chainReactionBuffs: Map<number, { percentage: number, expirationTime: number }> = new Map();
  
  // 节流施法buff状态 - {减免百分比, 过期时间}
  private manaEfficiencyBuff: { percentage: number, expirationTime: number } | null = null;

  // 薛定谔状态跟踪 - Map<地块索引, {治疗量, 过期时间, 定时器ID}>
  private schrodingerStates: Map<number, { healAmount: number, expirationTime: number, intervalId: NodeJS.Timeout }> = new Map();

  constructor(eventSystem: EventSystem, gameState: GameState, effectsRenderer: EffectsRenderer) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.effectsRenderer = effectsRenderer;

    // 初始化治疗系统状态
    this.healingState = this.initializeHealingState();

    // 设置事件监听
    this.setupEventListeners();
  }

  /**
   * 初始化治疗系统状态
   */
  private initializeHealingState(): IHealingSystemState {
    const initialSkills = this.createInitialSkills();
    const skillSlots = this.createSkillSlots(initialSkills);

    console.log('HealingSystem: 初始化治疗系统状态');
    console.log('初始技能:', initialSkills);
    console.log('技能槽位:', skillSlots);

    // 设置玩家拥有的技能列表
    this.setPlayerOwnedSkills();

    return {
      mana: 100, // 初始魔法值100%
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
   * 设置玩家拥有的技能列表
   */
  private setPlayerOwnedSkills(): void {
    const playerOwnedSkillIds = [
      '1',   // 疗伤
      '2',   // 治疗链  
      '3',   // 安抚
      '4',   // 生命之泉
      '101', // 紧急救治
      '102', // 生命汲取
      '103', // 果实治疗
      '104', // 生命赌博
      '201', // 生命共享
      '202', // 连锁反应
      '203', // 自然之力
      '401', // 治疗大雨
      '402', // 护盾屏障
      '409', // 节流施法
      '411', // 急速冷却
      // 可以根据游戏进度添加更多技能
    ];

    // 发送玩家拥有技能事件给UI
    this.eventSystem.emit('healing:player_skills_updated', {
      ownedSkillIds: playerOwnedSkillIds
    });

    console.log('HealingSystem: 设置玩家拥有技能', playerOwnedSkillIds);
  }

  /**
   * 创建初始技能
   */
  private createInitialSkills(): IHealingSkill[] {
    // 深拷贝技能数据以避免修改原始数据
    const allSkills = JSON.parse(JSON.stringify(healingSkillsData));
    
    // 设置玩家初始拥有的技能ID（包括护盾屏障）
    const playerOwnedSkillIds = [
      1,   // 疗伤 (槽1初始技能)
      2,   // 治疗链 (槽2初始技能)
      3,   // 安抚 (槽3初始技能)
      4,   // 生命之泉 (槽4初始技能)
      201, // 生命共享
      202, // 连锁反应
      203, // 自然之力
      402  // 护盾屏障
    ];
    
    // 设置初始装备的技能
    const equippedSkillIds = [1, 2, 3, 4]; // 槽1-4的初始装备技能
    
    // 更新技能装备状态
    allSkills.forEach((skill: IHealingSkill) => {
      skill.isEquipped = equippedSkillIds.includes(skill.id);
    });
    
    console.log(`HealingSystem: 加载了${allSkills.length}个技能，玩家拥有${playerOwnedSkillIds.length}个技能`);
    console.log('玩家拥有的技能ID:', playerOwnedSkillIds);
    
    return allSkills;
  }

  /**
   * 创建技能槽位
   */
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

  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    // 监听技能装备事件
    this.eventSystem.on(GameEvents.HEALING_SKILL_EQUIPPED, (data: { slotIndex: number, skillId: string | null }) => {
      this.equipSkillToSlot(data.slotIndex, data.skillId);
    });

    // 监听技能卸装事件
    this.eventSystem.on(GameEvents.HEALING_SKILL_UNEQUIPPED, (data: { slotIndex: number }) => {
      this.unequipSkillFromSlot(data.slotIndex);
    });

    // 监听技能槽位点击
    this.eventSystem.on(GameEvents.HEALING_SKILL_ACTIVATED, (data: { 
      slotIndex: number; 
      isDebugMode?: boolean; 
      debugSkill?: any 
    }) => {
      if (data.isDebugMode && data.debugSkill) {
        // 调试模式：临时设置调试技能到对应槽位进行目标选择
        this.handleDebugSkillActivation(data.slotIndex, data.debugSkill);
      } else {
        // 正常模式
        this.activateSkillSlot(data.slotIndex);
      }
    });

    // 监听目标选择
    this.eventSystem.on(GameEvents.TARGET_SELECTED, (data: { tileIndex: number }) => {
      this.handleTargetSelection(data.tileIndex);
    });

    // 监听地块点击（用于槽1技能的直接使用）
    this.eventSystem.on(GameEvents.TILE_CLICKED, (data: { index: number }) => {
      this.handleTileClick(data.index);
    });

    // 监听初始技能槽位请求
    this.eventSystem.on('healing:request_initial_slots', () => {
      this.sendInitialSlotsData();
    });

    // 监听玩家技能请求
    this.eventSystem.on('healing:request_player_skills', () => {
      this.setPlayerOwnedSkills();
    });

    // 监听调试技能使用
    this.eventSystem.on('healing:debug_use_skill', (data: { skillId: string, skillName: string, targetTileIndex: number }) => {
      this.handleDebugSkillUse(data.skillId, data.targetTileIndex);
    });

    // 设置快捷键监听
    this.setupKeyboardListeners();
  }

  /**
   * 设置快捷键监听
   */
  private setupKeyboardListeners(): void {
    document.addEventListener('keydown', (event: KeyboardEvent) => {
      // 检查是否按下数字键1-4
      if (event.key >= '1' && event.key <= '4') {
        const slotIndex = parseInt(event.key);

        // 防止在输入框中触发
        const target = event.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
          return;
        }

        // 防止默认行为
        event.preventDefault();

        // 激活对应槽位
        this.activateSkillSlot(slotIndex);

        console.log(`快捷键激活技能槽位: ${slotIndex}`);
      }
    });
  }

  /**
   * 激活技能槽位
   */
  private activateSkillSlot(slotIndex: number): void {
    const slot = this.healingState.skillSlots.find(s => s.index === slotIndex);
    if (!slot || !slot.skill) return;

    // 检查魔法值和冷却时间
    if (!this.canUseSkill(slot.skill)) return;

    // 如果当前已经在目标选择模式，且点击的是同一个槽位，则退出目标选择模式
    if (this.healingState.targetSelectionMode && this.healingState.activeSlot === slotIndex) {
      this.exitTargetSelectionMode();
      return;
    }

    // 检查技能目标类型，如果是 random_crop、all_crops 或 no_target 类型则直接执行
    if (slot.skill.targetType === 'random_crop' || slot.skill.targetType === 'all_crops' || slot.skill.targetType === 'no_target') {
      this.useSkill(slot.skill, -1); // -1 表示不需要目标地块
      return;
    }

    // 其他类型的技能进入目标选择模式
    this.enterTargetSelectionMode(slotIndex);
  }

  /**
   * 处理地块点击（正常模式下的地块操作）
   */
  private handleTileClick(tileIndex: number): void {
    // 如果在目标选择模式，不处理地块点击事件
    if (this.healingState.targetSelectionMode) return;

    // 现在所有技能都使用目标选择模式，这里不再处理技能使用
    // 此方法保留用于未来可能的扩展
    console.log(`HealingSystem: 正常模式下的地块点击，地块${tileIndex}`);
  }

  /**
   * 进入目标选择模式
   */
  private enterTargetSelectionMode(slotIndex: number): void {
    // 取消之前的激活状态
    this.healingState.skillSlots.forEach(slot => slot.isActive = false);

    // 激活当前槽位
    const slot = this.healingState.skillSlots.find(s => s.index === slotIndex);
    if (slot) {
      slot.isActive = true;
      this.healingState.activeSlot = slotIndex;
      this.healingState.targetSelectionMode = true;

      // 发送目标选择模式事件
      this.eventSystem.emit(GameEvents.TARGET_SELECTION_MODE, {
        slotIndex,
        targetType: slot.skill!.targetType
      });
    }
  }

  /**
   * 处理目标选择
   */
  private handleTargetSelection(tileIndex: number): void {
    if (!this.healingState.targetSelectionMode) return;

    if (this.healingState.isDebugMode && this.healingState.debugSkill) {
      // 调试模式：使用调试技能
      const debugSkill = this.healingState.debugSkill;
      
      // 验证目标是否有效
      if (this.isValidTarget(debugSkill, tileIndex)) {
        this.handleDebugSkillUse(debugSkill.id.toString(), tileIndex);
        this.exitTargetSelectionMode();
      } else {
        // 点击无效目标时，退出目标选择模式
        console.log(`无效目标: 地块${tileIndex}不符合技能${debugSkill.name}的目标类型${debugSkill.targetType}`);
        this.exitTargetSelectionMode();
      }
    } else {
      // 正常模式
      const activeSlot = this.getActiveSlot();
      if (!activeSlot || !activeSlot.skill) return;

      // 验证目标是否有效
      if (this.isValidTarget(activeSlot.skill, tileIndex)) {
        this.useSkill(activeSlot.skill, tileIndex);
        this.exitTargetSelectionMode();
      } else {
        // 点击无效目标时，退出目标选择模式
        console.log(`无效目标: 地块${tileIndex}不符合技能${activeSlot.skill.name}的目标类型${activeSlot.skill.targetType}`);
        this.exitTargetSelectionMode();
      }
    }
  }

  /**
   * 验证目标是否有效
   */
  private isValidTarget(skill: IHealingSkill, tileIndex: number): boolean {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile) return false;

    switch (skill.targetType) {
      case 'specified_crop':
        return tile.type === TileType.CROP;
      case 'specified_fruit':
        return tile.type === TileType.CROP && tile.crop !== null && tile.crop.isFruit();
      case 'specified_empty':
        return tile.type === TileType.EMPTY;
      case 'specified_weed':
        return tile.type === TileType.WEED;
      case 'specified_beast':
        return tile.beast !== null;
      case 'any_tile':
        return true; // 任意地块都可以选择
      default:
        return false;
    }
  }

  /**
   * 使用技能
   */
  private useSkill(skill: IHealingSkill, targetTileIndex: number): void {
    if (!this.canUseSkill(skill)) return;

    // 计算实际魔法消耗（考虑节流施法buff）
    let actualManaCost = skill.manaCost;
    if (this.manaEfficiencyBuff && Date.now() < this.manaEfficiencyBuff.expirationTime) {
      const reduction = actualManaCost * (this.manaEfficiencyBuff.percentage / 100);
      actualManaCost = Math.max(1, actualManaCost - reduction); // 最少消耗1点魔法
      console.log(`节流施法生效: 原本消耗${skill.manaCost}%，减免${reduction.toFixed(1)}%，实际消耗${actualManaCost.toFixed(1)}%`);
    }

    // 消耗魔法值
    this.healingState.mana -= actualManaCost;

    // 设置冷却时间
    skill.currentCooldown = skill.cooldown;

    // 应用技能效果
    this.applySkillEffect(skill, targetTileIndex);

    // 发送技能使用事件
    this.eventSystem.emit(GameEvents.HEALING_SKILL_USED, {
      skillId: skill.id,
      targetTileIndex,
      manaCost: actualManaCost
    });

    // 更新魔法值显示
    this.eventSystem.emit(GameEvents.MANA_UPDATED, {
      mana: this.healingState.mana,
      maxMana: this.healingState.maxMana
    });
  }

  /**
   * 检查是否可以使用技能
   */
  private canUseSkill(skill: IHealingSkill): boolean {
    return this.healingState.mana >= skill.manaCost && skill.currentCooldown <= 0;
  }

  /**
   * 应用技能效果
   */
  private applySkillEffect(skill: IHealingSkill, targetTileIndex: number): void {
    console.log(`应用技能效果: ${skill.name} 在地块 ${targetTileIndex}`);

    // 对于不需要目标的技能，直接处理
    if (skill.targetType === 'random_crop' || skill.targetType === 'all_crops' || skill.targetType === 'no_target') {
      switch (skill.id) {
        case 201: // 生命共享
          this.applyLifeShareEffect();
          break;
        case 203: // 自然之力
          this.applyNatureForceEffect(40, 3); // 40% 血量恢复
          break;
        case 402: // 护盾屏障
          this.applyShieldBarrierEffect(20); // 持续20秒
          break;
        case 409: // 节流施法
          this.applyManaEfficiencyBuff(50, 20); // 50%减免，持续20秒
          break;
        case 411: // 急速冷却
          this.applyRapidCooldownEffect();
          break;
      }
      // 发送治疗效果应用事件
      this.eventSystem.emit(GameEvents.HEALING_EFFECT_APPLIED, {
        skillId: skill.id,
        targetTileIndex: -1,
        success: true
      });
      return;
    }

    // 对于需要目标的技能，检查目标地块
    const tile = this.gameState.tiles[targetTileIndex];
    if (!tile) return;

    switch (skill.id) {
      case 1: // 疗伤
        this.applyHealEffect(targetTileIndex, 50);
        break;
      case 2: // 治疗链
        this.applyHealingChainEffect(targetTileIndex, 30, 4);
        break;
      case 3: // 安抚
        this.applyDebuffBeastEffect(targetTileIndex, 20, 10);
        break;
      case 4: // 生命之泉
        this.applyLifeSpringEffect(targetTileIndex, 10, 3, 30);
        break;
      case 101: // 紧急救治
        this.applyHealWithDebuffEffect(targetTileIndex, 80, 8);
        break;
      case 102: // 生命汲取
        this.applyLifeDrainEffect(targetTileIndex, 20, 2);
        break;
      case 103: // 果实治疗
        // this.applyFruitHealEffect(targetTileIndex, 50, 1);
        console.log('果实治疗技能暂未实现');
        break;
      case 104: // 生命赌博
        this.applyLifeGambleEffect(targetTileIndex, 80, 20);
        break;
      case 202: // 连锁反应
        this.applyChainReactionBuff(targetTileIndex, 50, 20);
        break;
      case 310: // 薛定谔状态
        this.applySchrodingerStateEffect(targetTileIndex, 5, 60);
        break;
      case 401: // 治疗大雨
        this.applyHealAreaOverTimeEffect(targetTileIndex, 20, 2, 15, 2);
        break;
    }

    // 发送治疗效果应用事件
    this.eventSystem.emit(GameEvents.HEALING_EFFECT_APPLIED, {
      skillId: skill.id,
      targetTileIndex,
      effect: skill.effect
    });
  }

  /**
   * 应用治疗效果
   */
  private applyHealEffect(tileIndex: number, healAmount: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const oldHealth = tile.crop.stats.health;
    const wasFruit = tile.crop.isFruit();

    tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
    const actualHeal = tile.crop.stats.health - oldHealth;
    const isFruitNow = tile.crop.isFruit();

    console.log(`治疗作物: 地块${tileIndex}, 恢复${actualHeal}点生命值, 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

    // 显示绿色漂字特效
    if (actualHeal > 0) {
      const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
      if (tileElement) {
        this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
      } else {
        console.error(`❌ 找不到地块${tileIndex}的DOM元素`);
      }
      
      // 触发连锁反应检查
      this.handleChainReactionHealing(tileIndex, actualHeal);
    }

    // 检查是否从作物变为果实
    if (!wasFruit && isFruitNow) {
      console.log(`作物成熟: 地块${tileIndex} 变为果实状态`);
    }

    // 更新地块状态
    this.gameState.updateTile(tileIndex, tile);

    // 强制触发UI更新
    this.eventSystem.emit(GameEvents.TILE_UPDATED, {
      index: tileIndex,
      type: tile.type,
      health: tile.crop.stats.health
    });
  }

  /**
   * 应用紧急救治效果
   * 立即治疗指定血量，但会给作物施加虚弱debuff
   * @param tileIndex 目标地块索引
   * @param healAmount 治疗量
   * @param debuffDuration 虚弱效果持续时间（秒）
   */
  private applyHealWithDebuffEffect(tileIndex: number, healAmount: number, debuffDuration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const oldHealth = tile.crop.stats.health;
    const wasFruit = tile.crop.isFruit();

    // 立即治疗
    tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
    const actualHeal = tile.crop.stats.health - oldHealth;
    const isFruitNow = tile.crop.isFruit();

    console.log(`紧急救治: 地块${tileIndex}, 恢复${actualHeal}点生命值, 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}, 虚弱${debuffDuration}秒`);

    // 触发连锁反应检查
    if (actualHeal > 0) {
      this.handleChainReactionHealing(tileIndex, actualHeal);
    }

    // 施加虚弱debuff（降低作物的攻击力）
    if (tile.crop.stats.attack) {
      const originalAttack = tile.crop.stats.attack;
      const debuffAmount = Math.floor(originalAttack * 0.5); // 攻击力减少50%
      tile.crop.stats.attack = Math.max(1, originalAttack - debuffAmount);
      
      // 设置定时器恢复攻击力
      setTimeout(() => {
        if (tile.crop && tile.crop.stats.attack) {
          tile.crop.stats.attack = originalAttack;
          console.log(`虚弱效果结束: 地块${tileIndex}, 攻击力恢复`);
        }
      }, debuffDuration * 1000);
    }

    // 检查是否从作物变为果实
    if (!wasFruit && isFruitNow) {
      console.log(`紧急救治后作物成熟: 地块${tileIndex} 变为果实状态`);
    }

    // 更新地块状态
    this.gameState.updateTile(tileIndex, tile);

    // 强制触发UI更新
    this.eventSystem.emit(GameEvents.TILE_UPDATED, {
      index: tileIndex,
      type: tile.type,
      health: tile.crop.stats.health
    });
  }

  /**
   * 应用生命汲取效果
   * 从范围内的其他作物汲取生命值转移给目标作物
   * @param targetTileIndex 目标地块索引
   * @param drainAmount 每个作物汲取的生命值
   * @param range 汲取范围
   */
  private applyLifeDrainEffect(targetTileIndex: number, drainAmount: number, range: number): void {
    const targetTile = this.gameState.tiles[targetTileIndex];
    if (!targetTile || !targetTile.crop) return;

    // 获取目标地块的位置
    const targetRow = Math.floor(targetTileIndex / 3);
    const targetCol = targetTileIndex % 3;
    
    let totalDrained = 0;
    const drainedFromTiles: number[] = [];

    console.log(`生命汲取开始: 目标地块${targetTileIndex}, 汲取范围${range}, 每个目标汲取${drainAmount}点`);

    // 遍历所有地块，找到范围内的作物
    this.gameState.tiles.forEach((tile, index) => {
      if (index === targetTileIndex || !tile || !tile.crop) return;

      const tileRow = Math.floor(index / 3);
      const tileCol = index % 3;
      const distance = Math.max(Math.abs(tileRow - targetRow), Math.abs(tileCol - targetCol));

      // 检查是否在范围内
      if (distance <= range && tile.crop.stats.health > drainAmount) {
        // 从当前作物汲取生命值
        const actualDrain = Math.min(drainAmount, tile.crop.stats.health - 1); // 保留至少1点生命值
        tile.crop.stats.health -= actualDrain;
        totalDrained += actualDrain;
        drainedFromTiles.push(index);

        console.log(`生命汲取: 从地块${index}汲取${actualDrain}点生命值, 剩余${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

        // 更新被汲取的地块状态
        this.gameState.updateTile(index, tile);
        this.eventSystem.emit(GameEvents.TILE_UPDATED, {
          index: index,
          type: tile.type,
          health: tile.crop.stats.health
        });
      }
    });

    // 将汲取的生命值转移给目标作物
    if (totalDrained > 0) {
      const oldHealth = targetTile.crop.stats.health;
      const wasFruit = targetTile.crop.isFruit();
      
      targetTile.crop.stats.health = Math.min(
        targetTile.crop.stats.maxHealth, 
        targetTile.crop.stats.health + totalDrained
      );
      
      const actualHeal = targetTile.crop.stats.health - oldHealth;
      const isFruitNow = targetTile.crop.isFruit();

      console.log(`生命汲取完成: 目标地块${targetTileIndex}获得${actualHeal}点生命值, 血量: ${targetTile.crop.stats.health}/${targetTile.crop.stats.maxHealth}`);
      console.log(`共从${drainedFromTiles.length}个作物汲取了${totalDrained}点生命值`);

      // 显示绿色漂字特效
      if (actualHeal > 0) {
        const tileElement = document.querySelector(`[data-index="${targetTileIndex}"]`) as HTMLElement;
        if (tileElement) {
          this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
        }
        // this.handleChainReactionHealing(targetTileIndex, actualHeal);
      }

      // 检查是否从作物变为果实
      if (!wasFruit && isFruitNow) {
        console.log(`生命汲取后作物成熟: 地块${targetTileIndex} 变为果实状态`);
      }

      // 更新目标地块状态
      this.gameState.updateTile(targetTileIndex, targetTile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, {
        index: targetTileIndex,
        type: targetTile.type,
        health: targetTile.crop.stats.health
      });
    } else {
      console.log(`生命汲取失败: 范围${range}内没有足够生命值的作物`);
    }
  }

  /**
   * 应用生命赌博效果
   * 50%几率高治疗量，50%几率低治疗量
   * @param tileIndex 目标地块索引
   * @param highHealAmount 高治疗量
   * @param lowHealAmount 低治疗量
   */
  private applyLifeGambleEffect(tileIndex: number, highHealAmount: number, lowHealAmount: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) return;

    const oldHealth = tile.crop.stats.health;
    const wasFruit = tile.crop.isFruit();
    
    // 50%几率决定是高治疗量还是低治疗量
    const isHighHeal = Math.random() < 0.5;
    const healAmount = isHighHeal ? highHealAmount : lowHealAmount;
    
    // 治疗逻辑
    tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
    const actualHeal = tile.crop.stats.health - oldHealth;
    const isFruitNow = tile.crop.isFruit();

    console.log(`生命赌博 - ${isHighHeal ? '高' : '低'}治疗: 地块${tileIndex}, 恢复${actualHeal}点生命值, 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

    // 显示绿色漂字特效
    if (actualHeal > 0) {
      const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
      if (tileElement) {
        this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
      }
    }

    // 检查是否从作物变为果实
    if (!wasFruit && isFruitNow) {
      console.log(`生命赌博治疗后作物成熟: 地块${tileIndex} 变为果实状态`);
    }

    // 更新地块状态
    this.gameState.updateTile(tileIndex, tile);

    // 强制触发UI更新
    this.eventSystem.emit(GameEvents.TILE_UPDATED, {
      index: tileIndex,
      type: tile.type,
      health: tile.crop.stats.health
    });
  }

  /**
   * 应用治疗链效果
   * 从目标开始，链式治疗最多maxTargets个作物，确保目标不重复
   */
  private applyHealingChainEffect(startTileIndex: number, healAmount: number, maxTargets: number): void {
    const healedTiles = new Set<number>(); // 已治疗的地块索引
    const targetsToHeal: number[] = []; // 待治疗的目标队列
    
    // 检查起始地块是否有作物
    const startTile = this.gameState.tiles[startTileIndex];
    if (startTile && startTile.crop) {
      targetsToHeal.push(startTileIndex);
    }

    console.log(`治疗链开始: 起始地块${startTileIndex}, 最大治疗目标数${maxTargets}`);

    while (targetsToHeal.length > 0 && healedTiles.size < maxTargets) {
      const currentTileIndex = targetsToHeal.shift()!;
      
      // 如果已经治疗过，跳过
      if (healedTiles.has(currentTileIndex)) {
        continue;
      }

      // 治疗当前地块
      const tile = this.gameState.tiles[currentTileIndex];
      if (tile && tile.crop) {
        const oldHealth = tile.crop.stats.health;
        const wasFruit = tile.crop.isFruit();

        tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
        const actualHeal = tile.crop.stats.health - oldHealth;
        const isFruitNow = tile.crop.isFruit();

        console.log(`治疗链(${healedTiles.size + 1}/${maxTargets}): 地块${currentTileIndex}, 恢复${actualHeal}点生命值, 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

        // 显示绿色漂字特效
        console.log(`🔍 治疗链漂字检查: actualHeal=${actualHeal}, 地块${currentTileIndex}`);
        if (actualHeal > 0) {
          const tileElement = document.querySelector(`[data-index="${currentTileIndex}"]`) as HTMLElement;
          console.log(`🔍 治疗链DOM查询: 地块${currentTileIndex}, 元素=${!!tileElement}`);
          if (tileElement) {
            console.log(`🎯 治疗链漂字特效: +${actualHeal} 在地块${currentTileIndex}`);
            this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
            console.log(`✅ 治疗链漂字特效调用完成`);
          } else {
            console.error(`❌ 治疗链找不到地块${currentTileIndex}的DOM元素`);
          }
          
          // 触发连锁反应检查
          this.handleChainReactionHealing(currentTileIndex, actualHeal);
        } else {
          console.log(`⚠️ 治疗链没有实际治疗: actualHeal=${actualHeal}`);
        }

        // 检查是否从作物变为果实
        if (!wasFruit && isFruitNow) {
          console.log(`治疗链作物成熟: 地块${currentTileIndex} 变为果实状态`);
        }

        // 更新地块状态
        this.gameState.updateTile(currentTileIndex, tile);

        // 强制触发UI更新
        this.eventSystem.emit(GameEvents.TILE_UPDATED, {
          index: currentTileIndex,
          type: tile.type,
          health: tile.crop.stats.health
        });

        healedTiles.add(currentTileIndex);

        // 如果还没达到最大目标数，寻找最近的未治疗作物
        if (healedTiles.size < maxTargets) {
          const nearestCropIndex = this.findNearestUntreatedCrop(currentTileIndex, healedTiles, targetsToHeal);
          if (nearestCropIndex !== -1) {
            targetsToHeal.push(nearestCropIndex);
          }
        }
      }
    }

    console.log(`治疗链结束: 共治疗了${healedTiles.size}个作物`);
  }

  /**
   * 应用野兽减益效果
   */
  private applyDebuffBeastEffect(tileIndex: number, debuffPercent: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.beast) return;

    // 减少野兽攻击力
    const originalAttack = tile.beast.stats.attack || 0;
    const debuffAmount = Math.floor(originalAttack * (debuffPercent / 100));
    tile.beast.stats.attack = Math.max(1, originalAttack - debuffAmount);

    console.log(`安抚野兽: 地块${tileIndex}, 攻击力降低${debuffAmount}点, 持续${duration}秒`);

    // 设置定时器恢复攻击力
    setTimeout(() => {
      if (tile.beast) {
        tile.beast.stats.attack = originalAttack;
        console.log(`安抚效果结束: 地块${tileIndex}, 攻击力恢复`);
      }
    }, duration * 1000);

    // 更新地块状态
    this.gameState.updateTile(tileIndex, tile);
  }

  /**
   * 应用范围持续治疗效果
   */
  private applyHealAreaOverTimeEffect(centerTileIndex: number, healAmount: number, interval: number, duration: number, range: number): void {
    const affectedTiles = this.getTilesInRange(centerTileIndex, range);

    console.log(`治疗大雨: 中心地块${centerTileIndex}, 影响${affectedTiles.length}个地块`);
    console.log(`受影响地块: [${affectedTiles.join(', ')}]`);

    // 播放治疗大雨特效
    this.showHealingRainEffects(centerTileIndex, affectedTiles);

    // 显示治疗大雨buff图标（在范围内的地块上）
    console.log(`🌧️ 即将调用showHealingRainBuffIcons`);
    this.effectsRenderer.showHealingRainBuffIcons(affectedTiles, duration);
    console.log(`🌧️ showHealingRainBuffIcons调用完成，持续时间: ${duration}秒`);
    console.log(`🌧️ 预计${duration}秒后(${new Date(Date.now() + duration * 1000).toLocaleTimeString()})图标将被清理`);

    const healInterval = setInterval(() => {
      affectedTiles.forEach(tileIndex => {
        const tile = this.gameState.tiles[tileIndex];
        if (tile && tile.crop) {
          const oldHealth = tile.crop.stats.health;
          const wasFruit = tile.crop.isFruit();

          tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
          const actualHeal = tile.crop.stats.health - oldHealth;
          const isFruitNow = tile.crop.isFruit();

          if (actualHeal > 0) {
            console.log(`治疗大雨: 地块${tileIndex}, 恢复${actualHeal}点生命值, 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

            // 显示绿色漂字特效
            const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
            if (tileElement) {
              this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
            }

            // 触发连锁反应检查
            this.handleChainReactionHealing(tileIndex, actualHeal);

            // 检查是否从作物变为果实
            if (!wasFruit && isFruitNow) {
              console.log(`治疗大雨作物成熟: 地块${tileIndex} 变为果实状态`);
            }

            this.gameState.updateTile(tileIndex, tile);

            // 强制触发UI更新
            this.eventSystem.emit(GameEvents.TILE_UPDATED, {
              index: tileIndex,
              type: tile.type,
              health: tile.crop.stats.health
            });
          }
        }
      });
    }, interval * 1000);

    // 设置定时器停止治疗
    setTimeout(() => {
      clearInterval(healInterval);
      console.log(`治疗大雨效果结束`);
    }, duration * 1000);
  }

  /**
   * 应用自然之力效果
   * 随机选择指定数量的作物进行治疗
   * @param healPercentage 治疗百分比 (例如: 40 表示恢复40%最大血量)
   * @param targetCount 目标数量
   */
  private applyNatureForceEffect(healPercentage: number, targetCount: number): void {
    // 获取所有有作物的地块
    const cropTiles: number[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push(index);
      }
    });

    if (cropTiles.length === 0) {
      console.log(`自然之力: 农场中没有作物可以治疗`);
      return;
    }

    // 随机选择作物进行治疗
    const actualTargetCount = Math.min(targetCount, cropTiles.length);
    const selectedTiles: number[] = [];

    // 随机选择不重复的作物
    for (let i = 0; i < actualTargetCount; i++) {
      let randomIndex: number;
      do {
        randomIndex = cropTiles[Math.floor(Math.random() * cropTiles.length)];
      } while (selectedTiles.includes(randomIndex));
      
      selectedTiles.push(randomIndex);
    }

    console.log(`自然之力: 随机选择了${selectedTiles.length}个作物进行治疗`);

    // 治疗选中的作物
    selectedTiles.forEach(tileIndex => {
      const tile = this.gameState.tiles[tileIndex];
      if (tile && tile.crop) {
        const oldHealth = tile.crop.stats.health;
        const wasFruit = tile.crop.isFruit();

        // 按百分比计算治疗量
        const healAmount = Math.floor(tile.crop.stats.maxHealth * (healPercentage / 100));
        tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
        const actualHeal = tile.crop.stats.health - oldHealth;
        const isFruitNow = tile.crop.isFruit();

        console.log(`自然之力治疗: 地块${tileIndex}, 恢复${actualHeal}点生命值(${healPercentage}%), 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

        // 显示绿色漂字特效
        if (actualHeal > 0) {
          const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
          if (tileElement) {
            this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
          }
          // this.handleChainReactionHealing(tileIndex, actualHeal);
        }

        // 检查是否从作物变为果实
        if (!wasFruit && isFruitNow) {
          console.log(`自然之力作物成熟: 地块${tileIndex} 变为果实状态`);
        }

        // 更新地块状态
        this.gameState.updateTile(tileIndex, tile);

        // 强制触发UI更新
        this.eventSystem.emit(GameEvents.TILE_UPDATED, {
          index: tileIndex,
          type: tile.type,
          health: tile.crop.stats.health
        });
      }
    });
  }

  /**
   * 寻找距离当前地块最近的未治疗作物
   * @param currentTileIndex 当前地块索引
   * @param healedTiles 已治疗的地块集合
   * @param targetsToHeal 待治疗队列
   * @returns 最近的未治疗作物地块索引，如果没有找到返回-1
   */
  private findNearestUntreatedCrop(currentTileIndex: number, healedTiles: Set<number>, targetsToHeal: number[]): number {
    const farmSize = this.gameState.farmSize;
    const currentRow = Math.floor(currentTileIndex / farmSize.cols);
    const currentCol = currentTileIndex % farmSize.cols;
    
    let nearestIndex = -1;
    let nearestDistance = Infinity;

    // 遍历所有地块，寻找最近的未治疗作物
    for (let i = 0; i < this.gameState.tiles.length; i++) {
      const tile = this.gameState.tiles[i];
      
      // 检查是否是作物且未被治疗过且不在待治疗队列中
      if (tile && tile.crop && !healedTiles.has(i) && !targetsToHeal.includes(i)) {
        const tileRow = Math.floor(i / farmSize.cols);
        const tileCol = i % farmSize.cols;
        // 计算曼哈顿距离
        const distance = Math.abs(tileRow - currentRow) + Math.abs(tileCol - currentCol);
        
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }
    }

    return nearestIndex;
  }

  /**
   * 获取指定范围内的地块索引
   */
  private getTilesInRange(centerTileIndex: number, range: number): number[] {
    const farmSize = this.gameState.farmSize;
    const centerRow = Math.floor(centerTileIndex / farmSize.cols);
    const centerCol = centerTileIndex % farmSize.cols;
    const tilesInRange: number[] = [];

    for (let row = 0; row < farmSize.rows; row++) {
      for (let col = 0; col < farmSize.cols; col++) {
        const tileIndex = row * farmSize.cols + col;
        
        // 计算曼哈顿距离
        const distance = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        
        // 只包含距离小于等于range的地块
        if (distance <= range) {
          tilesInRange.push(tileIndex);
        }
      }
    }

    console.log(`范围计算: 中心地块${centerTileIndex}(${centerRow},${centerCol}), 范围${range}, 找到${tilesInRange.length}个地块`);
    return tilesInRange;
  }

  /**
   * 退出目标选择模式
   */
  private exitTargetSelectionMode(): void {
    this.healingState.targetSelectionMode = false;
    this.healingState.activeSlot = null;
    this.healingState.skillSlots.forEach(slot => slot.isActive = false);
    
    // 清除调试模式状态
    this.healingState.isDebugMode = false;
    this.healingState.debugSkill = null;

    // 通知FarmRenderer退出目标选择模式
    this.eventSystem.emit('healing:exit_target_selection', {});
  }

  /**
   * 获取当前激活的槽位
   */
  private getActiveSlot(): IHealingSkillSlot | null {
    return this.healingState.skillSlots.find(slot => slot.isActive) || null;
  }

  /**
   * 更新系统状态（每帧调用）
   */
  public update(deltaTime: number): void {
    // 更新技能冷却时间
    this.updateSkillCooldowns(deltaTime);

    // 恢复魔法值
    this.regenerateMana(deltaTime);

    // 清理过期的连锁反应buff
    this.cleanupExpiredChainReactionBuffs();
    
    // 清理过期的护盾状态
    this.cleanupExpiredShields();
    
    // 清理过期的薛定谔状态
    this.cleanupExpiredSchrodingerStates();
  }

  /**
   * 更新技能冷却时间
   */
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

  /**
   * 恢复魔法值
   */
  private regenerateMana(deltaTime: number): void {
    if (this.healingState.mana < this.healingState.maxMana) {
      // 每秒恢复20%魔法值，提高恢复速度以便更好观察渲染频率
      const regenRate = 5; // 每秒5%
      const oldMana = this.healingState.mana;
      this.healingState.mana = Math.min(
        this.healingState.maxMana,
        this.healingState.mana + (regenRate * deltaTime)
      );

      // 降低触发阈值，使魔法条更新更频繁
      if (Math.abs(this.healingState.mana - oldMana) > 0.1) {
        this.eventSystem.emit(GameEvents.MANA_UPDATED, {
          mana: this.healingState.mana,
          maxMana: this.healingState.maxMana
        });
      }
    }
  }

  /**
   * 获取治疗系统状态
   */
  public getState(): IHealingSystemState {
    return { ...this.healingState };
  }

  /**
   * 获取技能槽位
   */
  public getSkillSlots(): IHealingSkillSlot[] {
    return [...this.healingState.skillSlots];
  }

  /**
   * 获取当前魔法值
   */
  public getMana(): number {
    return this.healingState.mana;
  }

  /**
   * 获取最大魔法值
   */
  public getMaxMana(): number {
    return this.healingState.maxMana;
  }

  // ==================== 调试专用公共方法 ====================
  /**
   * 发送初始技能槽位数据
   */
  private sendInitialSlotsData(): void {
    console.log('HealingSystem: 发送初始技能槽位数据');

    // 发送技能槽位更新事件
    this.eventSystem.emit('healing:slots_updated', {
      skillSlots: this.healingState.skillSlots
    });

    // 发送魔法值更新事件
    this.eventSystem.emit(GameEvents.MANA_UPDATED, {
      mana: this.healingState.mana,
      maxMana: this.healingState.maxMana
    });
  }

  /**
   * 为指定槽位装备技能
   */
  private equipSkillToSlot(slotIndex: number, skillId: string | null): void {
    console.log(`HealingSystem: 装备技能 ${skillId} 到槽位 ${slotIndex}`);
    
    // 如果skillId为null，则清空槽位
    if (!skillId) {
      this.unequipSkillFromSlot(slotIndex);
      return;
    }
    
    // 查找要装备的技能
    const skillToEquip = this.healingState.skills.find(skill => skill.id.toString() === skillId);
    if (!skillToEquip) {
      console.warn(`HealingSystem: 未找到技能 ${skillId}`);
      return;
    }
    
    // 检查技能是否适用于该槽位
    if (skillToEquip.slotIndex !== slotIndex) {
      console.warn(`HealingSystem: 技能 ${skillId} 不适用于槽位 ${slotIndex}`);
      return;
    }
    
    // 如果该技能已经装备在其他槽位，先卸装
    const currentSlot = this.healingState.skillSlots.find(slot => slot.skill?.id === skillToEquip.id);
    if (currentSlot && currentSlot.skill) {
      // 同步更新原始数据
      const originalCurrentSkill = healingSkillsData.find(skill => skill.id === currentSlot.skill!.id);
      if (originalCurrentSkill) {
        originalCurrentSkill.isEquipped = false;
      }
      currentSlot.skill.isEquipped = false;
      currentSlot.skill = null;
    }
    
    // 如果目标槽位已有技能，先卸装
    const targetSlot = this.healingState.skillSlots.find(slot => slot.index === slotIndex);
    if (targetSlot?.skill) {
      // 同步更新原始数据
      const originalTargetSkill = healingSkillsData.find(skill => skill.id === targetSlot.skill!.id);
      if (originalTargetSkill) {
        originalTargetSkill.isEquipped = false;
      }
      targetSlot.skill.isEquipped = false;
    }
    
    // 装备新技能
    if (targetSlot) {
      skillToEquip.isEquipped = true;
      targetSlot.skill = skillToEquip;
      
      // 同步更新原始数据
      const originalSkill = healingSkillsData.find(skill => skill.id === skillToEquip.id);
      if (originalSkill) {
        originalSkill.isEquipped = true;
      }
      
      // 发送更新事件
      this.eventSystem.emit('healing:slots_updated', {
        skillSlots: this.healingState.skillSlots
      });
      
      console.log(`HealingSystem: 技能 ${skillToEquip.name} 已装备到槽位 ${slotIndex}`);
    }
  }
  
  /**
   * 从指定槽位卸装技能
   */
  private unequipSkillFromSlot(slotIndex: number): void {
    console.log(`HealingSystem: 从槽位 ${slotIndex} 卸装技能`);
    
    const slot = this.healingState.skillSlots.find(slot => slot.index === slotIndex);
    if (slot?.skill) {
      // 同步更新原始数据
      const originalSkill = healingSkillsData.find(skill => skill.id === slot.skill!.id);
      if (originalSkill) {
        originalSkill.isEquipped = false;
      }
      
      slot.skill.isEquipped = false;
      slot.skill = null;
      
      // 发送更新事件
      this.eventSystem.emit('healing:slots_updated', {
        skillSlots: this.healingState.skillSlots
      });
      
      console.log(`HealingSystem: 槽位 ${slotIndex} 已清空`);
    }
  }

  /**
   * 显示治疗大雨特效
   */
  private showHealingRainEffects(centerTileIndex: number, affectedTiles: number[]): void {
    try {
      // 获取中心地块的DOM元素
      const centerElement = document.querySelector(`[data-index="${centerTileIndex}"]`) as HTMLElement;
      if (!centerElement) {
        console.warn(`治疗大雨特效: 找不到中心地块${centerTileIndex}的DOM元素`);
        return;
      }

      // 获取所有受影响地块的DOM元素
      const affectedElements: HTMLElement[] = [];
      affectedTiles.forEach(tileIndex => {
        const element = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
        if (element) {
          affectedElements.push(element);
        }
      });

      // 调用特效渲染器显示治疗大雨特效
      this.effectsRenderer.showHealingRainEffect(centerElement, affectedElements);
      
      console.log(`治疗大雨特效: 在中心地块${centerTileIndex}和${affectedElements.length}个受影响地块显示特效`);
    } catch (error) {
      console.error('治疗大雨特效显示失败:', error);
    }
  }

  /**
   * 应用生命共享效果
   * 计算所有作物的平均血量，并将每个作物的血量调整为平均值
   */
  private applyLifeShareEffect(): void {
    // 获取所有有作物的地块
    const cropTiles: { index: number, tile: any }[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push({ index, tile });
      }
    });

    if (cropTiles.length === 0) {
      console.log(`生命共享: 农场中没有作物可以共享生命`);
      return;
    }

    if (cropTiles.length === 1) {
      console.log(`生命共享: 只有一个作物，无需共享生命`);
      return;
    }

    // 计算总血量和平均血量
    let totalHealth = 0;
    cropTiles.forEach(({ tile }) => {
      totalHealth += tile.crop.stats.health;
    });

    const averageHealth = Math.floor(totalHealth / cropTiles.length);
    console.log(`生命共享: ${cropTiles.length}个作物，总血量${totalHealth}，平均血量${averageHealth}`);

    // 将所有作物的血量设置为平均值
    const updatedTiles: number[] = [];
    cropTiles.forEach(({ index, tile }) => {
      const oldHealth = tile.crop.stats.health;
      const wasFruit = tile.crop.isFruit();

      // 确保血量不超过最大血量且不低于1
      tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, Math.max(1, averageHealth));
      const healthChange = tile.crop.stats.health - oldHealth;
      const isFruitNow = tile.crop.isFruit();

      console.log(`生命共享: 地块${index}, 血量变化${healthChange > 0 ? '+' : ''}${healthChange}, 新血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

      // 显示绿色漂字特效（仅对血量增加的作物）
      if (healthChange > 0) {
        const tileElement = document.querySelector(`[data-index="${index}"]`) as HTMLElement;
        if (tileElement) {
          this.effectsRenderer.showHealthRegenerationEffect(tileElement, healthChange);
        }
        // 触发连锁反应检查
        this.handleChainReactionHealing(index, healthChange);
      }

      // 检查是否从作物变为果实，或从果实变为作物
      if (!wasFruit && isFruitNow) {
        console.log(`生命共享后作物成熟: 地块${index} 变为果实状态`);
      } else if (wasFruit && !isFruitNow) {
        console.log(`生命共享后果实退化: 地块${index} 变为作物状态`);
      }

      // 更新地块状态
      this.gameState.updateTile(index, tile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, {
        index: index,
        type: tile.type,
        health: tile.crop.stats.health
      });

      updatedTiles.push(index);
    });

    console.log(`生命共享完成: 共更新了${updatedTiles.length}个作物, 地块: [${updatedTiles.join(', ')}]`);
  }

  /**
   * 应用护盾屏障效果
   * 为所有作物添加护盾，抵挡下一次攻击
   * @param duration 护盾持续时间（秒）
   */
  private applyShieldBarrierEffect(duration: number): void {
    // 获取所有有作物的地块
    const cropTiles: { index: number, tile: any }[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        cropTiles.push({ index, tile });
      }
    });

    if (cropTiles.length === 0) {
      console.log(`护盾屏障: 农场中没有作物可以获得护盾`);
      return;
    }

    console.log(`护盾屏障: 为${cropTiles.length}个作物添加护盾，持续${duration}秒`);

    // 为所有作物添加护盾
    const shieldedTiles: number[] = [];
    cropTiles.forEach(({ index, tile }) => {
      // 给作物添加护盾
      tile.crop.giveShield(duration);
      
      console.log(`护盾屏障: 地块${index}的作物获得护盾保护`);

      // 更新地块状态
      this.gameState.updateTile(index, tile);
      this.eventSystem.emit(GameEvents.TILE_UPDATED, {
        index: index,
        type: tile.type,
        hasShield: true
      });

      shieldedTiles.push(index);

      // 播放护盾效果
      this.effectsRenderer.playShieldEffect(index);
    });

    console.log(`护盾屏障完成: 共为${shieldedTiles.length}个作物添加护盾, 地块: [${shieldedTiles.join(', ')}]`);
  }

  /**
   * 应用连锁反应buff
   * 为目标作物添加连锁反应buff，使其在受到治疗时将部分治疗量分配给其他随机作物
   * @param tileIndex 目标地块索引
   * @param percentage 分配给其他作物的治疗百分比
   * @param duration 持续时间（秒）
   */
  private applyChainReactionBuff(tileIndex: number, percentage: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) {
      console.log(`连锁反应buff失败: 地块${tileIndex}没有作物`);
      return;
    }

    const expirationTime = Date.now() + (duration * 1000);
    this.chainReactionBuffs.set(tileIndex, {
      percentage: percentage,
      expirationTime: expirationTime
    });

    console.log(`连锁反应buff已应用: 地块${tileIndex}, 分配${percentage}%治疗量, 持续${duration}秒`);

    // 显示buff图标
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
    if (tileElement) {
      this.effectsRenderer.addChainReactionBuffIcon(tileElement, duration);
    }

    // 定时清理
    setTimeout(() => {
      if (this.chainReactionBuffs.has(tileIndex)) {
        this.chainReactionBuffs.delete(tileIndex);
        console.log(`连锁反应buff自动过期: 地块${tileIndex}`);
        
        // 移除buff图标
        if (tileElement) {
          this.effectsRenderer.removeBuffIcon(tileElement, 'chain-reaction');
        }
      }
    }, duration * 1000);
  }

  /**
   * 处理连锁反应治疗分配
   * 当拥有连锁反应buff的作物受到治疗时，将部分治疗量分配给其他随机作物
   * @param sourceTileIndex 受到治疗的源地块索引
   * @param healAmount 原始治疗量
   */
  private handleChainReactionHealing(sourceTileIndex: number, healAmount: number): void {
    // 清理过期的buff
    this.cleanupExpiredChainReactionBuffs();
    
    // 检查源地块是否有连锁反应buff
    const buff = this.chainReactionBuffs.get(sourceTileIndex);
    if (!buff) {
      return; // 没有buff，不处理
    }

    // 计算分配的治疗量
    const chainHealAmount = Math.floor(healAmount * buff.percentage / 100);
    if (chainHealAmount <= 0) {
      return;
    }

    // 找到所有可以被治疗的作物（排除源地块）
    const eligibleTiles: number[] = [];
    this.gameState.tiles.forEach((tile, index) => {
      if (index !== sourceTileIndex && 
          tile && 
          tile.type === TileType.CROP && 
          tile.crop && 
          tile.crop.stats.health < tile.crop.stats.maxHealth) {
        eligibleTiles.push(index);
      }
    });

    if (eligibleTiles.length === 0) {
      console.log(`连锁反应无效果: 没有其他作物可以治疗`);
      return;
    }

    // 随机选择一个目标作物
    const targetTileIndex = eligibleTiles[Math.floor(Math.random() * eligibleTiles.length)];
    const targetTile = this.gameState.tiles[targetTileIndex];
    
    if (targetTile && targetTile.crop) {
      const oldHealth = targetTile.crop.stats.health;
      const wasFruit = targetTile.crop.isFruit();

      // 应用连锁治疗
      targetTile.crop.stats.health = Math.min(targetTile.crop.stats.maxHealth, targetTile.crop.stats.health + chainHealAmount);
      const actualHeal = targetTile.crop.stats.health - oldHealth;
      const isFruitNow = targetTile.crop.isFruit();

      console.log(`连锁反应治疗: 地块${sourceTileIndex} → 地块${targetTileIndex}, 治疗${actualHeal}点生命值`);

      // 显示连锁治疗特效
      const targetTileElement = document.querySelector(`[data-index="${targetTileIndex}"]`) as HTMLElement;
      if (targetTileElement && actualHeal > 0) {
        // 显示连锁特效（橙色漂字）
        this.effectsRenderer.showChainReactionEffect(targetTileElement, actualHeal);
      }

      // 检查是否成熟
      if (!wasFruit && isFruitNow) {
        console.log(`连锁反应治疗导致作物成熟: 地块${targetTileIndex} 变为果实状态`);
      }

      // 更新地块状态
      this.gameState.updateTile(targetTileIndex, targetTile);

      // 触发UI更新
      this.eventSystem.emit(GameEvents.TILE_UPDATED, {
        index: targetTileIndex,
        type: targetTile.type,
        health: targetTile.crop.stats.health
      });
    }
  }

  /**
   * 清理过期的连锁反应buff
   */
  private cleanupExpiredChainReactionBuffs(): void {
    const currentTime = Date.now();
    const expiredTiles: number[] = [];

    this.chainReactionBuffs.forEach((buff, tileIndex) => {
      if (currentTime > buff.expirationTime) {
        expiredTiles.push(tileIndex);
      }
    });

    expiredTiles.forEach(tileIndex => {
      this.chainReactionBuffs.delete(tileIndex);
      console.log(`连锁反应buff自动清理: 地块${tileIndex}`);
    });
  }

  /**
   * 清理过期的护盾状态
   */
  private cleanupExpiredShields(): void {
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.type === TileType.CROP && tile.crop) {
        const hadShield = tile.crop.hasShield;
        tile.crop.updateShieldStatus();
        
        // 如果护盾刚刚过期，移除视觉效果
        if (hadShield && !tile.crop.hasShield) {
          this.effectsRenderer.removeShieldEffect(index);
          console.log(`护盾过期: 地块${index}的护盾已移除`);
        }
      }
    });
  }

  /**
   * 处理调试技能使用
   */
  private handleDebugSkillUse(skillId: string, targetTileIndex: number): void {
    console.log(`调试使用技能: ID=${skillId}, 目标地块=${targetTileIndex}`);
    
    // 查找技能
    const skill = this.healingState.skills.find(s => s.id.toString() === skillId);
    if (!skill) {
      console.warn(`未找到技能: ${skillId}`);
      return;
    }

    // 调试模式下跳过魔法值和冷却时间检查
    console.log(`调试模式: 跳过魔法值和冷却时间检查，直接使用技能: ${skill.name}`);
    
    // 对于不需要目标的技能，使用-1作为目标
    let effectiveTargetIndex = targetTileIndex;
    if (skill.targetType === 'random_crop' || skill.targetType === 'all_crops') {
      effectiveTargetIndex = -1;
    } else if (targetTileIndex === -1) {
      // 对于any_tile类型的技能，需要选择一个具体的地块作为目标
      if (skill.targetType === 'any_tile') {
        // 使用农场中心作为默认目标
        const farmSize = this.gameState.farmSize;
        effectiveTargetIndex = Math.floor(farmSize.rows / 2) * farmSize.cols + Math.floor(farmSize.cols / 2);
        console.log(`调试模式: ${skill.name}使用农场中心地块${effectiveTargetIndex}作为目标`);
      } else {
        // 对于需要目标的技能，随机选择一个有作物的地块
        const cropsWithTiles = this.gameState.tiles
          .map((tile, index) => ({ tile, index }))
          .filter(({ tile }) => tile && tile.type === TileType.CROP && tile.crop);
        
        if (cropsWithTiles.length > 0) {
          const randomCrop = cropsWithTiles[Math.floor(Math.random() * cropsWithTiles.length)];
          effectiveTargetIndex = randomCrop.index;
          console.log(`调试模式: 随机选择地块${effectiveTargetIndex}作为目标`);
        } else {
          console.warn('调试模式: 没有可用的作物目标');
          return;
        }
      }
    }

    // 应用技能效果
    this.applySkillEffect(skill, effectiveTargetIndex);

    // 发送技能使用事件
    this.eventSystem.emit(GameEvents.HEALING_SKILL_USED, {
      skillId: skill.id,
      targetTileIndex: effectiveTargetIndex,
      manaCost: skill.manaCost,
      isDebugMode: true
    });

    console.log(`调试技能使用完成: ${skill.name}`);
  }

  /**
   * 处理调试技能激活
   */
  private handleDebugSkillActivation(slotIndex: number, debugSkill: any): void {
    console.log(`调试模式激活技能: ${debugSkill.name} 槽位: ${slotIndex}`);
    
    // 临时存储调试技能信息
    this.healingState.debugSkill = debugSkill;
    
    // 检查技能目标类型，如果是 random_crop 或 all_crops 类型则直接执行
    if (debugSkill.targetType === 'random_crop' || debugSkill.targetType === 'all_crops') {
      this.handleDebugSkillUse(debugSkill.id.toString(), -1);
      return;
    }

    // 其他类型的技能进入目标选择模式
    this.enterDebugTargetSelectionMode(slotIndex, debugSkill);
  }

  /**
   * 进入调试目标选择模式
   */
  private enterDebugTargetSelectionMode(slotIndex: number, debugSkill: any): void {
    // 取消之前的激活状态
    this.healingState.skillSlots.forEach(slot => slot.isActive = false);

    // 激活当前槽位（临时）
    this.healingState.activeSlot = slotIndex;
    this.healingState.targetSelectionMode = true;
    this.healingState.isDebugMode = true;

    // 发送目标选择模式事件
    this.eventSystem.emit(GameEvents.TARGET_SELECTION_MODE, {
      slotIndex,
      targetType: debugSkill.targetType,
      isDebugMode: true,
      skillName: debugSkill.name
    });
  }

  // ==================== 公共调试接口 ====================
  /**
   * 公共调试方法：直接使用技能
   * @param skillId 技能ID
   * @param targetTileIndex 目标地块索引，-1表示不需要目标
   */
  public debugApplySkill(skillId: string, targetTileIndex: number = -1): void {
    this.handleDebugSkillUse(skillId, targetTileIndex);
  }

  /**
   * 调试方法：获取作物状态
   */
  public debugGetCropStatus(): { cropCount: number; crops: Array<{ index: number; health: number; maxHealth: number }> } {
    const crops: Array<{ index: number; health: number; maxHealth: number }> = [];
    
    this.gameState.tiles.forEach((tile, index) => {
      if (tile && tile.crop) {
        crops.push({
          index: index,
          health: tile.crop.stats.health,
          maxHealth: tile.crop.stats.maxHealth
        });
      }
    });

    return {
      cropCount: crops.length,
      crops: crops
    };
  }

  /**
   * 调试方法：基础治疗（调用实际技能效果）
   */
  public debugApplyHeal(tileIndex: number, healAmount: number = 25): void {
    console.log(`调试基础治疗: 地块${tileIndex}, 治疗量${healAmount}`);
    this.debugApplySkill('1', tileIndex); // 使用疗伤技能
  }

  /**
   * 调试方法：治疗链（调用实际技能效果）
   */
  public debugApplyHealingChain(tileIndex: number, healAmount: number = 30, maxTargets: number = 4): void {
    console.log(`调试治疗链: 地块${tileIndex}, 治疗量${healAmount}, 最大目标${maxTargets}`);
    this.debugApplySkill('2', tileIndex); // 使用治疗链技能
  }

  /**
   * 调试方法：自然之力（调用实际技能效果）
   */
  public debugApplyNatureForce(healPercent: number = 40, targetCount: number = 3): void {
    console.log(`调试自然之力: 治疗百分比${healPercent}%, 目标数量${targetCount}`);
    this.debugApplySkill('203', -1); // 使用自然之力技能
  }

  /**
   * 调试方法：生命共享（调用实际技能效果）
   */
  public debugApplyLifeShare(): void {
    console.log(`调试生命共享`);
    this.debugApplySkill('201', -1); // 使用生命共享技能
  }

  /**
   * 调试方法：治疗大雨（调用实际技能效果）
   */
  public debugApplyHealingRain(centerTileIndex: number = -1): void {
    console.log(`调试治疗大雨: 中心地块${centerTileIndex}`);
    this.debugApplySkill('401', centerTileIndex); // 使用治疗大雨技能
  }

  /**
   * 应用生命之泉效果
   * 在指定位置创造治疗泉水，每间隔时间为随机作物治疗指定百分比的最大生命值，持续指定时间
   * @param springTileIndex 生命之泉放置的地块索引
   * @param healPercentage 治疗百分比 (例如: 10 表示恢复10%最大血量)
   * @param interval 治疗间隔（秒）
   * @param duration 持续时间（秒）
   */
  private applyLifeSpringEffect(springTileIndex: number, healPercentage: number, interval: number, duration: number): void {
    console.log(`生命之泉: 在地块${springTileIndex}创造治疗泉水，每${interval}秒治疗随机作物${healPercentage}%最大生命值，持续${duration}秒`);

    // 在生命之泉位置显示特效
    const springElement = document.querySelector(`[data-index="${springTileIndex}"]`) as HTMLElement;
    if (springElement) {
      this.effectsRenderer.showLifeSpringEffect(springElement, duration);
    }

    const healInterval = setInterval(() => {
      // 获取所有有作物的地块
      const cropTiles: number[] = [];
      this.gameState.tiles.forEach((tile, index) => {
        if (tile && tile.type === TileType.CROP && tile.crop) {
          cropTiles.push(index);
        }
      });

      if (cropTiles.length === 0) {
        console.log(`生命之泉: 农场中没有作物可以治疗`);
        return;
      }

      // 随机选择一个作物进行治疗
      const randomTileIndex = cropTiles[Math.floor(Math.random() * cropTiles.length)];
      const tile = this.gameState.tiles[randomTileIndex];
      
      if (tile && tile.crop) {
        const oldHealth = tile.crop.stats.health;
        const wasFruit = tile.crop.isFruit();

        // 按百分比计算治疗量
        const healAmount = Math.floor(tile.crop.stats.maxHealth * (healPercentage / 100));
        tile.crop.stats.health = Math.min(tile.crop.stats.maxHealth, tile.crop.stats.health + healAmount);
        const actualHeal = tile.crop.stats.health - oldHealth;
        const isFruitNow = tile.crop.isFruit();

        if (actualHeal > 0) {
          console.log(`生命之泉治疗: 地块${randomTileIndex}, 恢复${actualHeal}点生命值(${healPercentage}%), 血量: ${tile.crop.stats.health}/${tile.crop.stats.maxHealth}`);

          // 显示绿色漂字特效
          const tileElement = document.querySelector(`[data-index="${randomTileIndex}"]`) as HTMLElement;
          if (tileElement) {
            this.effectsRenderer.showHealthRegenerationEffect(tileElement, actualHeal);
          }

          // 触发连锁反应检查
          this.handleChainReactionHealing(randomTileIndex, actualHeal);

          // 检查是否从作物变为果实
          if (!wasFruit && isFruitNow) {
            console.log(`生命之泉作物成熟: 地块${randomTileIndex} 变为果实状态`);
          }

          // 更新地块状态
          this.gameState.updateTile(randomTileIndex, tile);

          // 强制触发UI更新
          this.eventSystem.emit(GameEvents.TILE_UPDATED, {
            index: randomTileIndex,
            type: tile.type,
            health: tile.crop.stats.health
          });
        }
      }
    }, interval * 1000);

    // 设置定时器停止治疗
    setTimeout(() => {
      clearInterval(healInterval);
      console.log(`生命之泉效果结束`);
    }, duration * 1000);
  }

  /**
   * 应用急速冷却效果
   * 清空除自身外所有技能的冷却时间
   */
  private applyRapidCooldownEffect(): void {
    console.log(`急速冷却: 清空所有其他技能的冷却时间`);

    let resetCount = 0;

    // 重置 healingState.skills 中装备技能的冷却时间
    this.healingState.skills.forEach((skill: IHealingSkill) => {
      // 不重置急速冷却技能自身
      if (skill.id !== 411 && skill.isEquipped && skill.currentCooldown > 0) {
        skill.currentCooldown = 0;
        resetCount++;
        console.log(`急速冷却: 重置技能 ${skill.name} 的冷却时间`);
      }
    });

    // 同步重置 healingSkillsData 中对应技能的冷却时间
    healingSkillsData.forEach((skill: IHealingSkill) => {
      if (skill.id !== 411 && skill.isEquipped && skill.currentCooldown > 0) {
        skill.currentCooldown = 0;
      }
    });

    console.log(`急速冷却: 共重置了 ${resetCount} 个技能的冷却时间`);

    // 发送冷却重置事件，更新UI显示
    this.eventSystem.emit('healing:skills_cooldown_reset', {
      excludeSkillId: 411,
      resetCount: resetCount

    });

    // 发送技能冷却更新事件，强制刷新UI
    this.eventSystem.emit(GameEvents.SKILL_COOLDOWN_UPDATED, {
      skills: this.healingState.skills
    });

    // 显示急速冷却特效
    const farmElement = document.querySelector('.farm-container') as HTMLElement;
    if (farmElement) {
      this.effectsRenderer.showRapidCooldownEffect(farmElement);
    }
  }

  /**
   * 应用节流施法效果
   * 为玩家添加魔法效率buff，在指定时间内使用技能的魔法消耗减少指定百分比
   * @param reductionPercentage 魔法消耗减免百分比 (例如: 50 表示减少50%消耗)
   * @param duration 持续时间（秒）
   */
  private applyManaEfficiencyBuff(reductionPercentage: number, duration: number): void {
    console.log(`节流施法: 激活魔法效率buff，魔法消耗减少${reductionPercentage}%，持续${duration}秒`);

    // 设置节流施法buff状态
    const expirationTime = Date.now() + (duration * 1000);
    this.manaEfficiencyBuff = {
      percentage: reductionPercentage,
      expirationTime: expirationTime
    };

    // 显示节流施法特效 - 在整个农场显示一个魔法效率图标
    const farmElement = document.querySelector('.farm-container') as HTMLElement;
    if (farmElement) {
      this.effectsRenderer.showManaEfficiencyEffect(farmElement, duration);
    }

    // 在魔法条上显示buff图标
    this.eventSystem.emit('healing:mana_efficiency_buff_start', { duration });

    // 持续时间结束后清除buff
    setTimeout(() => {
      this.manaEfficiencyBuff = null;
      this.eventSystem.emit('healing:mana_efficiency_buff_end', {});
      console.log(`节流施法效果结束`);
    }, duration * 1000);
  }

  /**
   * 应用薛定谔状态效果
   * 为目标作物添加薛定谔状态，每秒进行一次判定
   * 99%概率恢复指定生命值，1%概率终止该效果
   * @param tileIndex 目标地块索引
   * @param healAmount 每次治疗量
   * @param duration 持续时间（秒）
   */
  private applySchrodingerStateEffect(tileIndex: number, healAmount: number, duration: number): void {
    const tile = this.gameState.tiles[tileIndex];
    if (!tile || !tile.crop) {
      console.log(`薛定谔状态失败: 地块${tileIndex}没有作物`);
      return;
    }

    console.log(`薛定谔状态: 对地块${tileIndex}的作物施加薛定谔状态，每秒判定，持续${duration}秒`);

    const expirationTime = Date.now() + (duration * 1000);
    
    // 显示薛定谔状态特效图标
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
    if (tileElement) {
      this.effectsRenderer.addSchrodingerStateBuffIcon(tileElement, duration);
    }

    // 设置每秒判定的定时器
    const intervalId = setInterval(() => {
      const currentTime = Date.now();
      
      // 检查状态是否已过期
      if (currentTime > expirationTime) {
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        console.log(`薛定谔状态自然结束: 地块${tileIndex}`);
        
        // 移除视觉效果
        const expiredTileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
        if (expiredTileElement) {
          this.effectsRenderer.removeBuffIcon(expiredTileElement, 'schrodinger-state');
        }
        return;
      }

      // 检查作物是否还存在
      const currentTile = this.gameState.tiles[tileIndex];
      if (!currentTile || !currentTile.crop) {
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        console.log(`薛定谔状态中断: 地块${tileIndex}没有作物`);
        
        // 移除buff图标
        const missingTileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
        if (missingTileElement) {
          this.effectsRenderer.removeBuffIcon(missingTileElement, 'schrodinger-state');
        }
        return;
      }

      // 进行概率判定：99%治疗，1%终止
      const random = Math.random();
      if (random <= 0.99) {
        // 99%概率：治疗作物
        const oldHealth = currentTile.crop.stats.health;
        const wasFruit = currentTile.crop.isFruit();
        
        currentTile.crop.stats.health = Math.min(
          currentTile.crop.stats.maxHealth, 
          currentTile.crop.stats.health + healAmount
        );
        
        const actualHeal = currentTile.crop.stats.health - oldHealth;
        const isFruitNow = currentTile.crop.isFruit();

        if (actualHeal > 0) {
          console.log(`薛定谔状态治疗: 地块${tileIndex}, 恢复${actualHeal}点生命值, 血量: ${currentTile.crop.stats.health}/${currentTile.crop.stats.maxHealth}`);

          // 显示绿色漂字特效（与其他治疗技能一致）
          const currentTileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
          if (currentTileElement) {
            this.effectsRenderer.showHealthRegenerationEffect(currentTileElement, actualHeal);
          }

          // 触发连锁反应检查
          this.handleChainReactionHealing(tileIndex, actualHeal);

          // 检查是否成熟
          if (!wasFruit && isFruitNow) {
            console.log(`薛定谔状态导致作物成熟: 地块${tileIndex} 变为果实状态`);
          }

          // 更新地块状态
          this.gameState.updateTile(tileIndex, currentTile);

          // 触发UI更新
          this.eventSystem.emit(GameEvents.TILE_UPDATED, {
            index: tileIndex,
            type: currentTile.type,
            health: currentTile.crop.stats.health
          });
        }
      } else {
        // 1%概率：终止薛定谔状态
        console.log(`薛定谔状态观测塌缩: 地块${tileIndex}的薛定谔状态提前终止`);
        clearInterval(intervalId);
        this.schrodingerStates.delete(tileIndex);
        
        // 移除视觉效果
        const collapseTileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
        if (collapseTileElement) {
          this.effectsRenderer.removeBuffIcon(collapseTileElement, 'schrodinger-state');
          // 显示塌缩特效
          this.effectsRenderer.showSchrodingerCollapseEffect(collapseTileElement);
        }
      }
    }, 2000); // 每2秒执行一次

    // 存储薛定谔状态信息
    this.schrodingerStates.set(tileIndex, {
      healAmount: healAmount,
      expirationTime: expirationTime,
      intervalId: intervalId
    });
  }

  /**
   * 清理过期或无效的薛定谔状态
   * 注意：正常的持续时间结束和概率终止已在定时器内处理
   * 这里主要处理异常情况（如作物被移除等）
   */
  private cleanupExpiredSchrodingerStates(): void {
    const expiredTiles: number[] = [];

    this.schrodingerStates.forEach((_, tileIndex) => {
      // 检查作物是否还存在（异常情况清理）
      const tile = this.gameState.tiles[tileIndex];
      if (!tile || !tile.crop) {
        expiredTiles.push(tileIndex);
      }
    });

    expiredTiles.forEach(tileIndex => {
      const state = this.schrodingerStates.get(tileIndex);
      if (state) {
        clearInterval(state.intervalId);
        this.schrodingerStates.delete(tileIndex);
        console.log(`薛定谔状态异常清理: 地块${tileIndex}（作物不存在）`);
        
        // 移除视觉效果
        const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
        if (tileElement) {
          this.effectsRenderer.removeBuffIcon(tileElement, 'schrodinger-state');
        }
      }
    });
  }
}