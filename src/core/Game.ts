import { GameState } from './GameState';
import { GameStore } from './GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { FarmEvents } from '../constants/EventConstants';
import { FarmSystem } from '../systems/FarmSystem';
import { BeastSpawnSystem } from '../systems/BeastSpawnSystem';
import { BeastSystem } from '../systems/BeastSystem';
import { BeastCombatSystem } from '../systems/BeastCombatSystem';
import { UIManager } from '../ui/UIManager';
import { ResourceManager } from '../managers/ResourceManager';
import { EntityManager } from '../managers/EntityManager';
import { MessageManager } from '../managers/MessageManager';
import { FarmRenderer } from '../renderers/FarmRenderer';
import { TopBarRenderer } from '../renderers/TopBarRenderer';

import { BottomNavRenderer } from '../renderers/BottomNavRenderer';
import { SidePanelRenderer } from '../renderers/SidePanelRenderer';
import { HealingSystem } from '../systems/HealingSystem';
import { HealingSkillSlotsRenderer } from '../renderers/HealingSkillSlotsRenderer';
import { HealingPanelRenderer } from '../renderers/HealingPanelRenderer';

import { EffectsRenderer } from '../renderers/EffectsRenderer';
import { BeastBarRenderer } from '../renderers/BeastBarRenderer';
import { FarmHudAssistRenderer } from '../renderers/FarmHudAssistRenderer';
import { PetRenderer } from '../renderers/PetRenderer';
import { SeedRenderer } from '../renderers/SeedRenderer';
import { TalentRenderer } from '../renderers/TalentRenderer';
import { getBeastVisualProfile } from '../ui/ArtAssets';
import { AttackRangeRenderer } from '../renderers/AttackRangeRenderer';
import { GameConfig } from './GameConfig';
import { BattleEvents } from '../constants/EventConstants';
import { SoundEngine } from '../utils/SoundEngine';
import { WeatherSystem } from '../systems/WeatherSystem';

/**
 * 游戏核心类
 * 负责初始化和协调所有游戏系统
 */
export class Game {
  // 核心系统
  private gameState: GameState;
  private gameStore: GameStore;
  private eventSystem: EventSystem;
  private gameConfig: GameConfig;
  private soundEngine: SoundEngine;

  // 游戏系统
  private farmSystem: FarmSystem;
  private beastSpawnSystem: BeastSpawnSystem;
  private beastSystem: BeastSystem;
  private beastCombatSystem: BeastCombatSystem;
  private healingSystem: HealingSystem;
  private weatherSystem: WeatherSystem;
  private uiManager: UIManager;

  // 管理器
  private resourceManager: ResourceManager;
  private entityManager: EntityManager;
  private messageManager: MessageManager;

  // 渲染器
  private farmRenderer: FarmRenderer;
  private topBarRenderer: TopBarRenderer;
  private bottomNavRenderer: BottomNavRenderer;
  private sidePanelRenderer: SidePanelRenderer;
  private effectsRenderer: EffectsRenderer;
  private beastBarRenderer: BeastBarRenderer;
  private farmHudAssistRenderer: FarmHudAssistRenderer;
  private petRenderer: PetRenderer;
  private seedRenderer: SeedRenderer;
  private talentRenderer: TalentRenderer;
  private attackRangeRenderer: AttackRangeRenderer;
  private healingSkillSlotsRenderer: HealingSkillSlotsRenderer;
  private healingPanelRenderer: HealingPanelRenderer;

  constructor() {
    console.log('初始化游戏核心组件...');

    // 初始化核心系统
    this.eventSystem = new EventSystem();

    // 初始化游戏配置
    this.gameConfig = new GameConfig();
    this.soundEngine = new SoundEngine();

    // 初始化游戏状态，传入配置
    this.gameState = new GameState(this.eventSystem, this.gameConfig);
    this.gameStore = new GameStore(this.gameState, this.eventSystem);

    // 初始化渲染器
    this.farmRenderer = new FarmRenderer(this.gameStore, this.eventSystem);
    this.topBarRenderer = new TopBarRenderer(this.gameStore, this.eventSystem);
    this.bottomNavRenderer = new BottomNavRenderer(this.gameStore, this.eventSystem);
    this.sidePanelRenderer = new SidePanelRenderer(this.gameStore, this.eventSystem);
    this.effectsRenderer = new EffectsRenderer();
    this.beastBarRenderer = new BeastBarRenderer(this.gameState, this.eventSystem);
    this.farmHudAssistRenderer = new FarmHudAssistRenderer(this.gameStore, this.eventSystem);
    this.petRenderer = new PetRenderer(this.gameStore, this.eventSystem);
    this.seedRenderer = new SeedRenderer(this.gameStore, this.eventSystem);
    this.talentRenderer = new TalentRenderer(this.gameStore, this.eventSystem);
    this.attackRangeRenderer = new AttackRangeRenderer(this.gameState, this.eventSystem);
    this.healingSkillSlotsRenderer = new HealingSkillSlotsRenderer(this.eventSystem, this.gameState);
    this.healingPanelRenderer = new HealingPanelRenderer(this.eventSystem);

    // 初始化游戏系统
    this.farmSystem = new FarmSystem(this.eventSystem, this.gameState);
    this.beastSystem = new BeastSystem(this.gameState, this.eventSystem, this.gameStore);
    this.beastCombatSystem = new BeastCombatSystem(this.gameState, this.eventSystem, 1); // 默认选择1个最近的目标
    this.beastSpawnSystem = new BeastSpawnSystem(this.gameState, 10, 5, this.beastSystem); // 每10秒生成一个野兽，最多5个场外野兽
    this.healingSystem = new HealingSystem(this.eventSystem, this.gameState, this.effectsRenderer);
    this.weatherSystem = new WeatherSystem(this.eventSystem, this.gameState);
    this.uiManager = new UIManager(this.gameState, this.farmRenderer, this.eventSystem, this.topBarRenderer);

    // 初始化管理器
    this.resourceManager = new ResourceManager();
    this.entityManager = new EntityManager(this.gameStore);
    this.messageManager = new MessageManager(this.eventSystem);

    // 注册事件处理器
    this.setupEventHandlers();

    console.log('游戏核心组件初始化完成');
  }

  /**
   * 启动游戏
   */
  start(): void {
    console.log('启动游戏...');

    // 启动前先尝试从本地加载 v2 存档并结算离线生长/扩建进度
    const loadResult = this.gameStore.loadFromLocalStorage();
    let offlineSummary: { elapsedSeconds: number; grewCount: number; maturedCount: number; leveledUp: boolean } | null = null;
    if (loadResult.loaded) {
      if (loadResult.savedAt) {
        offlineSummary = this.gameState.applyOfflineProgress(loadResult.savedAt);
      }
      // 读档后确保场外有初始限时访客，避免空等
      if (this.gameState.outsideBeasts.length === 0) {
        this.beastSpawnSystem.spawnDefaultBeast();
      }
    }

    // 开启事件节流自动存档，并附加 10 秒定期存档与离开页面保底存档
    this.gameStore.enableAutoSave();
    window.setInterval(() => {
      this.gameStore.saveToLocalStorage();
    }, 10000);
    window.addEventListener('beforeunload', () => {
      this.gameStore.saveToLocalStorage();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.gameStore.saveToLocalStorage();
      }
    });

    // 设置魔力恢复定时器（实时叠加天赋、宠物与森境天象的回灵加成）
    const baseManaPerSec = this.gameConfig.magicRegenRate / 60;
    let manaCarry = 0;
    setInterval(() => {
      if (this.gameState.mana < this.gameState.maxMana) {
        const buffs = this.gameState.getFarmBuffSummary();
        const rate = baseManaPerSec * (1 + (buffs.manaRegenPct || 0) / 100);
        manaCarry += rate * 0.5;
        const whole = Math.floor(manaCarry);
        if (whole >= 1) {
          manaCarry -= whole;
          this.gameState.updateMana(whole);
          this.gameState.notifyStateChanged();
          this.uiManager.updateUI();
        }
      } else {
        manaCarry = 0;
      }
    }, 500);

    // 预加载资源
    this.resourceManager.preloadGameResources(
      (percent) => console.log(`资源加载进度: ${percent.toFixed(0)}%`),
      () => console.log('资源加载完成')
    );

    // 将游戏实例挂载到全局变量，方便调试
    (window as any).game = {
      state: this.gameState,
      store: this.gameStore,
      ui: this.uiManager,
      events: this.eventSystem,
      farm: this.farmSystem,
      beast: this.beastSystem,
      beastCombat: this.beastCombatSystem,
      healing: this.healingSystem,
      weather: this.weatherSystem,
      resources: this.resourceManager,
      entities: this.entityManager,
      messages: this.messageManager,
      render: {
        farm: this.farmRenderer,
        topBar: this.topBarRenderer,
        bottomNav: this.bottomNavRenderer,
        sidePanel: this.sidePanelRenderer,
        beastBar: this.beastBarRenderer,
        hudAssist: this.farmHudAssistRenderer,
        pet: this.petRenderer,
        seed: this.seedRenderer,
        talent: this.talentRenderer,
        attackRange: this.attackRangeRenderer,
        healingSlots: this.healingSkillSlotsRenderer,
        healingPanel: this.healingPanelRenderer
      }
    };

    // 启动游戏主循环
    this.startGameLoop();

    // 牧灵伙伴定时田间协助循环（每 12 秒：优先疗愈受伤作物，其次滋养加速生长）
    window.setInterval(() => {
      this.runCompanionPetAid();
    }, 12000);

    // 确保所有UI渲染器立即渲染
    this.farmRenderer.forceRender();
    this.topBarRenderer.forceRender();
    this.bottomNavRenderer.forceRender();
    this.sidePanelRenderer.forceRender();
    this.petRenderer.forceRender();
    this.seedRenderer.forceRender();
    this.talentRenderer.forceRender();
    this.healingSkillSlotsRenderer.forceRender();
    this.beastBarRenderer.render();
    this.farmHudAssistRenderer.forceRender();

    // 发送游戏初始化完成事件
    this.eventSystem.emit(GameEvents.GAME_INITIALIZED, null);

    // 若存在离线收益，欢迎回归并汇总结算结果
    if (offlineSummary && (offlineSummary.maturedCount > 0 || offlineSummary.grewCount > 0 || offlineSummary.leveledUp)) {
      const parts: string[] = [];
      if (offlineSummary.maturedCount > 0) {
        parts.push(`${offlineSummary.maturedCount} 株仙果已成熟`);
      } else if (offlineSummary.grewCount > 0) {
        parts.push(`${offlineSummary.grewCount} 株作物茁壮成长`);
      }
      if (offlineSummary.leveledUp) {
        parts.push(`果园已晋升至 Lv.${this.gameState.farmLevel}`);
      }
      const mins = Math.floor(offlineSummary.elapsedSeconds / 60);
      const timeLabel = mins >= 1 ? `离开 ${mins} 分钟` : `离开 ${offlineSummary.elapsedSeconds} 秒`;
      this.eventSystem.emit('message:show', {
        type: 'success',
        content: `欢迎回到农场（${timeLabel}）：${parts.join('，')}！`
      });
    }

    console.log('游戏启动完成');
  }

  /**
   * 已拥有牧灵伙伴的定时主动田间照料：
   * - 场内有受伤作物时自动触发一次伙伴疗愈
   * - 否则为成长中作物注入一缕生长滋养
   */
  private runCompanionPetAid(): void {
    const pets = this.gameState.player?.pets?.filter(p => p && p.isActive !== false) || [];
    if (pets.length === 0) return;

    const totalPetLevels = pets.reduce((sum, p) => sum + Math.max(1, p.level || 1), 0);

    // 1. 优先疗愈受伤作物
    const injuredTile = this.gameState.tiles.find(
      t => t.type === 'crop' && t.crop && t.crop.stats.health > 0 && t.crop.stats.health < t.crop.stats.maxHealth
    );
    if (injuredTile && injuredTile.crop) {
      const healAmount = Math.min(45, 6 + totalPetLevels * 3);
      const res = injuredTile.crop.heal(healAmount, this.gameConfig.cropOverhealToGrowthRatio);
      if (res.actualHeal > 0) {
        this.gameState.updateTile(injuredTile.index, injuredTile);
        this.eventSystem.emit('farm:tiles_visual_refresh', { indices: [injuredTile.index] });
        this.effectsRenderer.spawnFloatingBadge(
          injuredTile.index,
          `🐾 伙伴疗愈 +${Math.round(res.actualHeal)}`,
          'heal'
        );
      }
      return;
    }

    // 2. 无受伤作物时，滋养一株正在成长的作物
    const growingTile = this.gameState.tiles.find(
      t => t.type === 'crop' && t.crop && !t.crop.isFruit() && t.crop.stats.health > 0
    );
    if (growingTile && growingTile.crop) {
      const growthBoost = Math.min(18, 3 + totalPetLevels * 1.5);
      const added = growingTile.crop.addGrowth(growthBoost);
      if (added > 0) {
        this.gameState.updateTile(growingTile.index, growingTile);
        this.eventSystem.emit('farm:tiles_visual_refresh', { indices: [growingTile.index] });
        this.effectsRenderer.spawnFloatingBadge(
          growingTile.index,
          `🐾 伙伴照料 +${Math.round(added)}%`,
          'nature'
        );
      }
    }
  }

  /**
   * 启动游戏主循环
   * 使用requestAnimationFrame实现游戏循环
   */
  private startGameLoop(): void {
    let lastTime = performance.now();

    const gameLoop = (currentTime: number) => {
      // 计算时间增量（毫秒）
      const deltaTime = currentTime - lastTime;
      lastTime = currentTime;

      // 更新农场系统
      this.farmSystem.update();

      // 更新野兽生成系统
      this.beastSpawnSystem.update();

      // 更新野兽战斗系统
      this.beastCombatSystem.update();

      // 更新治疗系统
      this.healingSystem.update(deltaTime / 1000); // 转换为秒

      // 更新森境天象系统
      this.weatherSystem.update();

      // 继续下一帧
      requestAnimationFrame(gameLoop);
    };

    // 启动游戏循环
    requestAnimationFrame(gameLoop);
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    console.log('设置事件处理器...');

    // 注册地块点击事件处理
    this.eventSystem.on(GameEvents.TILE_CLICKED, (data: { index: number }) => {
      console.log(`地块点击事件: ${data.index}`);
      this.farmSystem.handleTileClick(data.index);
    });

    // 处理种子获取事件
    this.eventSystem.on(GameEvents.SEED_OBTAINED, (data: { seeds: number }) => {
      console.log(`获得了${data.seeds}个种子`);
      // 更新UI - 种子数量已在GameState中更新
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });



    // 处理资源更新事件（转发田间操作提示至顶部浮动笺条）
    this.eventSystem.on(FarmEvents.RESOURCE_UPDATED, (data: any) => {
      if (data?.ui?.type === 'message' && data.ui.message) {
        this.eventSystem.emit('message:show', {
          type: 'warning',
          content: data.ui.message
        });
      }
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理田间播种与采摘反馈特效
    this.eventSystem.on(FarmEvents.CROP_ACTION, (data: any) => {
      const action = data?.cropAction;
      if (!action || !action.success) return;

      if (action.type === 'harvest') {
        const coinsGained = action.details?.coinsGained ?? 20;
        this.gameState.recordHarvestStat(1);
        this.effectsRenderer.playHarvestBurst(action.tileIndex, coinsGained);
        this.soundEngine.playHarvest();
      } else if (action.type === 'plant') {
        this.effectsRenderer.playPlantSproutPop(action.tileIndex);
        this.soundEngine.playPlant();
        const q = action.details?.cropQuality ?? 1;
        if (q >= 2) {
          const tierLabels = ['凡品', '良品', '优品', '珍品', '灵品', '仙品', '圣品', '神品', '天品', '传说'];
          const label = tierLabels[Math.min(tierLabels.length - 1, q - 1)] || `${q}星`;
          this.effectsRenderer.spawnFloatingBadge(action.tileIndex, `✨ ${label}幼苗`, q >= 3 ? 'crit' : 'nature', 120);
        }
      }

      this.topBarRenderer.update();
      this.sidePanelRenderer.update();
    });

    // 处理一键采摘全部成熟仙果事件（来自快捷栏或田间生长卷宗）
    this.eventSystem.on('farm:harvest_all_ripe', () => {
      let harvestedCount = 0;
      const coinsBefore = this.gameState.coins;
      this.gameState.tiles.forEach((tile, idx) => {
        if (tile.type === 'crop' && tile.crop?.isFruit() && !tile.beast) {
          this.farmSystem.handleTileClick(idx);
          harvestedCount++;
        }
      });
      if (harvestedCount > 0) {
        const gained = Math.max(0, this.gameState.coins - coinsBefore);
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `✨ 丰收满篓：一键采摘 ${harvestedCount} 株成熟仙果，入账 +${gained} 金币！`
        });
      }
    });

    // 处理一键除草事件（自动派遣空闲农夫清理杂草）
    this.eventSystem.on('farm:clear_all_weeds_workers', () => {
      const assigned = this.farmSystem.clearAllWeedsWithFarmers();
      if (assigned > 0) {
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `🌿 已一键派遣 ${assigned} 名农夫前往除草！`
        });
      }
      this.topBarRenderer.update();
      this.farmHudAssistRenderer.forceRender();
    });

    // 处理一键补种事件（为空地播撒当季良种）
    this.eventSystem.on('farm:plant_all_empty', () => {
      const planted = this.farmSystem.plantAllEmptyTiles();
      if (planted > 0) {
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `🌱 已一键播下 ${planted} 株当季良种！`
        });
      }
      this.topBarRenderer.update();
      this.sidePanelRenderer.update();
      this.farmHudAssistRenderer.forceRender();
    });

    // 处理物品掉落事件
    this.eventSystem.on(FarmEvents.ITEM_COLLECTED, (data: any) => {
      if (data && data.item) {
        const { type, amount, tileIndex } = data.item;
        if (type === 'seed' && typeof tileIndex === 'number' && tileIndex >= 0) {
          this.effectsRenderer.spawnFloatingBadge(tileIndex, `🌱 +${amount} 良种`, 'nature');
          this.eventSystem.emit('message:show', {
            type: 'success',
            content: `除草惊喜：拾获 +${amount} 枚天然良种`
          });
        }
        this.uiManager.updateUI();
        this.topBarRenderer.update();
      }
    });

    // 处理农民分配事件
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (_data: { farmerId: string, tileIndex: number, duration: number }) => {
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理农民完成工作事件
    this.eventSystem.on(GameEvents.FARMER_FINISHED, () => {
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理作物收获事件
    this.eventSystem.on(GameEvents.CROP_HARVESTED, (_data: { tileIndex: number, quality: number }) => {
      this.uiManager.updateUI();
      this.topBarRenderer.update();
      this.sidePanelRenderer.update();
    });

    // 处理技能使用事件
    this.eventSystem.on(GameEvents.SKILL_USED, (data: { skillIndex: number }) => {
      console.log(`技能使用事件: ${data.skillIndex}`);
    });

    // 从存储转发状态更改事件到事件系统
    this.gameStore.subscribe('state:updated', (data) => {
      this.eventSystem.emit(GameEvents.STATE_UPDATED, data);
    });

    // 处理野兽生成事件
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => {
      this.beastBarRenderer.render();
    });

    // 处理野兽入场事件（同步收录图鉴并发出新异兽发现提示）
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: any) => {
      this.gameState.recordBeastHostedStat();
      this.beastBarRenderer.render();
      this.soundEngine.playBeastHit();
      if (data?.beast?.type && this.gameState.recordDiscoveredBeast(data.beast.type)) {
        const beastName = getBeastVisualProfile(data.beast.type).name;
        this.eventSystem.emit('codex:updated', { beastType: data.beast.type });
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `📖 图鉴新收录异兽：「${beastName}」（可前往「宠物」领取里程碑奖励）`
        });
      }
    });

    this.eventSystem.on(BattleEvents.BEAST_PLACEMENT_NEEDED, () => {});

    // 处理野兽攻击事件（2.5D 爪痕冲击特效 + 轻击音效）
    this.eventSystem.on('battle:beast_attack_executed', (data: { beast: any, targetIndex: number, damage: number, effect?: string, attackType: string }) => {
      if (typeof data?.targetIndex === 'number' && data.targetIndex >= 0) {
        this.effectsRenderer.playBeastAttackSlash(data.targetIndex, data.damage, data.attackType);
      }
      this.soundEngine.playBeastHit();
    });

    // 奶住即爆金：作物顶住异兽攻击存活后的即时金币飘字反馈（支持连击奶住加成显示）
    this.eventSystem.on(
      'battle:crop_survived_reward',
      (data: { tileIndex: number; coins: number; multiMult?: number; shielded?: boolean; streak?: number }) => {
        if (data?.streak && data.streak > 0) {
          this.gameState.recordSurvivalStreakStat(data.streak);
        }
        if (typeof data?.tileIndex === 'number' && data.tileIndex >= 0 && data.coins > 0) {
          const streakTag = data.streak && data.streak >= 3 ? `${data.streak}连` : '';
          const prefix = data.shielded ? '🛡️ 护盾格挡 ' : `💰 ${streakTag}奶住 `;
          const multSuffix = data.multiMult && data.multiMult > 1 ? ` (×${data.multiMult})` : '';
          this.effectsRenderer.spawnFloatingBadge(
            data.tileIndex,
            `${prefix}+${data.coins}金${multSuffix}`,
            'crit',
            180
          );
          this.soundEngine.playCoinPop();
        }
        this.topBarRenderer.update();
      }
    );

    // 战术克制触发反馈（四象灵术命中异兽弱点特质时的金色破防飘字 + 音效）
    this.eventSystem.on(
      'battle:tactical_counter',
      (data: { tileIndex: number; badgeText: string; coins?: number }) => {
        if (typeof data?.tileIndex === 'number' && data.tileIndex >= 0 && data.badgeText) {
          this.effectsRenderer.spawnFloatingBadge(data.tileIndex, data.badgeText, 'crit', 80);
        }
        this.soundEngine.playCoinPop();
        this.topBarRenderer.update();
      }
    );

    // 异兽特质战斗效果反馈（如蚀露减生长、群袭溅射提示）
    this.eventSystem.on(
      'battle:beast_trait_effect',
      (data: { tileIndex: number; text: string }) => {
        if (typeof data?.tileIndex === 'number' && data.tileIndex >= 0 && data.text) {
          this.effectsRenderer.spawnFloatingBadge(data.tileIndex, data.text, 'control', 220);
        }
      }
    );

    // 满饱腹悬赏结算反馈（金币 + 良种 + 庆典音效）
    this.eventSystem.on(
      'beast:bounty_claimed',
      (data: { beast: any; tileIndex: number; coins: number; seeds: number; tamed: boolean; multiMult?: number }) => {
        const beastName = data?.beast ? getBeastVisualProfile(data.beast.type).name : '森林异兽';
        if (typeof data?.tileIndex === 'number' && data.tileIndex >= 0) {
          this.effectsRenderer.spawnFloatingBadge(
            data.tileIndex,
            `🏆 悬赏 +${data.coins}金 · +${data.seeds}种`,
            'crit',
            60
          );
        }
        const multTag = data?.multiMult && data.multiMult > 1 ? `（多兽×${data.multiMult}）` : '';
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: data.tamed
            ? `收服「${beastName}」悬赏加成${multTag}：+${data.coins} 金币，+${data.seeds} 枚良种！`
            : `「${beastName}」满腹而归，结算悬赏${multTag}：+${data.coins} 金币，+${data.seeds} 枚良种！`
        });
        this.soundEngine.playFanfare();
        this.topBarRenderer.update();
        this.sidePanelRenderer.update();
      }
    );

    // 监听音频开关、果园晋升、灵术施放与图鉴里程碑领奖音效
    this.eventSystem.on('audio:toggled', (data: { enabled?: boolean }) => {
      if (data?.enabled) {
        this.soundEngine.playClick();
      }
    });
    this.eventSystem.on('farm:levelup', () => {
      this.soundEngine.playFanfare();
    });
    this.eventSystem.on('codex:updated', (data?: { milestoneId?: string }) => {
      if (data?.milestoneId) {
        this.soundEngine.playFanfare();
      }
    });
    this.eventSystem.on(GameEvents.HEALING_SKILL_USED, () => {
      this.gameState.recordHealCastStat();
      this.soundEngine.playHeal();
    });

    // 处理野兽目标选择事件
    this.eventSystem.on('battle:target_selected', (data: { targetIndex: number, beastType: string }) => {
      const plotElements = document.querySelectorAll('.plot');
      if (plotElements && plotElements.length > data.targetIndex) {
        const plotElement = plotElements[data.targetIndex] as HTMLElement;
        this.effectsRenderer.showTargetSelectedEffect(plotElement, data.beastType);
      }
    });

    // 处理点击生长中作物的轻量状态探查气泡（同时清晰展示品质、生长进度与血量状态）
    this.eventSystem.on(
      'farm:crop_inspected',
      (data: { tileIndex: number; growth?: number; health: number; maxHealth: number; quality: number; hasShield: boolean }) => {
        const growthPct = Math.max(0, Math.min(99, Math.round(data.growth ?? 0)));
        const hpCur = Math.round(data.health);
        const hpMax = Math.max(1, Math.round(data.maxHealth));
        const stage = growthPct < 25 ? '萌芽' : growthPct < 60 ? '幼苗' : '成长';
        const tierNames = ['凡品', '良品', '优品', '珍品', '灵品', '仙品', '圣品', '神品', '天品', '传说'];
        const q = Math.max(1, data.quality || 1);
        const qPrefix = q >= 2 ? `${tierNames[Math.min(tierNames.length - 1, q - 1)]}·` : '';
        const fruit =
          this.gameConfig?.farmLevelDetails?.[Math.max(0, (this.gameState.farmLevel || 1) - 1)]?.fruit || '作物';
        const shieldPrefix = data.hasShield ? '🛡️ ' : '🌱 ';
        const hpSuffix = hpCur < hpMax ? ` · 血量 ${hpCur}/${hpMax}` : '';
        this.soundEngine.playClick();
        this.effectsRenderer.spawnFloatingBadge(
          data.tileIndex,
          `${shieldPrefix}${qPrefix}${fruit}${stage} ${growthPct}%${hpSuffix}`,
          hpCur < hpMax * 0.3 ? 'control' : q >= 3 ? 'crit' : 'nature'
        );
      }
    );

    // 处理玩家主动投喂异兽事件（来自 BeastDetailUI，叠加万兽亲和天赋）
    this.eventSystem.on(
      'beast:feed',
      (data: { beastId: string; cost: number; satietyGain: number; likabilityGain: number; instantTame?: boolean }) => {
        const beast = this.gameState.insideBeasts.find(b => b.id === data.beastId);
        if (!beast) {
          this.eventSystem.emit('message:show', { type: 'warning', content: '该异兽已离开田间' });
          return;
        }
        if (this.gameState.coins < data.cost) {
          this.eventSystem.emit('message:show', {
            type: 'error',
            content: `金币不足，投喂需要 ${data.cost} 金币`
          });
          return;
        }

        const buffs = this.gameState.getFarmBuffSummary();
        const actualLikeGain = data.instantTame
          ? 100
          : Math.round(data.likabilityGain * (1 + buffs.beastAffinityPct / 100));

        this.gameState.updateCoins(-data.cost);
        beast.satiety = Math.min(100, Math.round((beast.satiety || 0) + data.satietyGain));
        beast.likability = data.instantTame
          ? 100
          : Math.min(100, Math.round((beast.likability || 0) + actualLikeGain));
        beast.rage = Math.max(0, Math.round((beast.rage || 0) - 25));

        const beastTile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
        if (beastTile) {
          this.effectsRenderer.playBeastControlVfx(
            beastTile.index,
            'tame_ally',
            `🍯 饱腹+${data.satietyGain}% · 好感+${actualLikeGain}%`
          );
        }

        this.eventSystem.emit('beast:satiety_updated', { beastId: beast.id, satiety: beast.satiety });
        this.eventSystem.emit('beast:likability_updated', { beastId: beast.id, likability: beast.likability });
        this.uiManager.updateUI();
        this.topBarRenderer.update();
      }
    );

    // 处理野兽被收服事件（2.5D 黏土手办金章庆典）
    this.eventSystem.on('beast:tamed', (data: { beast: any }) => {
      this.gameState.recordBeastTamedStat();
      this.convertBeastToPet(data.beast);

      this.eventSystem.emit('message:show', {
        type: 'success',
        content: `成功收服了「${getBeastVisualProfile(data.beast.type).name}」！`
      });

      this.effectsRenderer.playBeastTamedShowcase(data.beast?.type);
      this.beastBarRenderer.render();
      this.farmRenderer.forceRender();
    });

    // 处理饱腹感更新事件
    this.eventSystem.on('beast:satiety_updated', () => {
      this.beastBarRenderer.render();
      this.uiManager.updateUI();
    });

    // 处理好感度更新事件
    this.eventSystem.on('beast:likability_updated', () => {
      this.beastBarRenderer.render();
      this.uiManager.updateUI();
    });

    // 处理治疗系统事件
    this.eventSystem.on(GameEvents.HEALING_SKILL_USED, () => {
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.MANA_UPDATED, () => {
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.SKILL_COOLDOWN_UPDATED, () => {
      this.healingSkillSlotsRenderer.updateSkillSlots(this.healingSystem.getSkillSlots());
    });

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, () => {});

    // 灵愈技能特效已由 HealingSystem -> EffectsRenderer 专属 2.5D 舞台精确呈现，此处仅同步 UI 状态
    this.eventSystem.on(GameEvents.HEALING_EFFECT_APPLIED, () => {
      this.uiManager.updateUI();
    });

    // 处理页面切换事件，更新治疗面板显示
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode: string }) => {
      if (data.mode === 'rescue') {
        this.healingPanelRenderer.update(
          this.healingSystem.getSkillSlots(),
          this.healingSystem.getState().skills
        );
      }
    });

    // 处理宠物获得事件
    this.eventSystem.on('pet:obtained', (data: { pet: any, source: string, beastType?: string }) => {
      let message = '';
      if (data.source === 'tamed' && data.beastType) {
        message = `「${getBeastVisualProfile(data.beastType).name}」已化为牧灵伙伴加入陈列馆！`;
      } else if (data?.pet) {
        message = `结识了新牧灵伙伴！`;
      }

      if (message) {
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: message
        });
      }

      this.petRenderer.render();
    });

    // 手动保存进度
    this.eventSystem.on('game:manual_save', () => {
      const ok = this.gameStore.saveToLocalStorage();
      this.eventSystem.emit('message:show', {
        type: ok ? 'success' : 'error',
        content: ok ? '💾 当前田园进度已保存至本地' : '保存进度失败，请检查浏览器存储权限'
      });
    });

    // 导入跨设备 Base64 存档码
    this.eventSystem.on('game:import_save_code', (data: { code?: string }) => {
      this.gameStore.disableAutoSave();
      const result = this.gameStore.importSaveCode(data?.code || '');
      this.gameStore.enableAutoSave();

      if (result.ok) {
        if (this.gameState.outsideBeasts.length === 0) {
          this.beastSpawnSystem.spawnDefaultBeast();
        }
        this.soundEngine.playFanfare();
        this.farmRenderer.forceRender();
        this.topBarRenderer.forceRender();
        this.bottomNavRenderer.forceRender();
        this.sidePanelRenderer.forceRender();
        this.petRenderer.forceRender();
        this.seedRenderer.forceRender();
        this.talentRenderer.forceRender();
        this.healingSkillSlotsRenderer.forceRender();
        this.beastBarRenderer.render();
        this.farmHudAssistRenderer.forceRender();
        this.uiManager.updateUI();

        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `📥 ${result.message}`
        });
      } else {
        this.eventSystem.emit('message:show', {
          type: 'error',
          content: `导入失败：${result.message}`
        });
      }
    });

    // 重置存档（清空本地存储并还原干净初始开局）
    this.eventSystem.on('game:reset_save', () => {
      this.gameStore.disableAutoSave();
      this.gameStore.clearSavedState();
      this.gameState.reset();
      this.weatherSystem.resetToSunny();
      this.beastSpawnSystem.spawnDefaultBeast();
      this.gameStore.enableAutoSave();
      this.gameStore.saveToLocalStorage();

      // 全量刷新所有渲染器与 UI 状态
      this.farmRenderer.forceRender();
      this.topBarRenderer.forceRender();
      this.bottomNavRenderer.forceRender();
      this.sidePanelRenderer.forceRender();
      this.petRenderer.forceRender();
      this.seedRenderer.forceRender();
      this.talentRenderer.forceRender();
      this.healingSkillSlotsRenderer.forceRender();
      this.beastBarRenderer.render();
      this.farmHudAssistRenderer.forceRender();
      this.uiManager.updateUI();

      this.eventSystem.emit('message:show', {
        type: 'success',
        content: '🗑️ 存档已重置，开启全新田园旅程！'
      });
    });

    console.log('事件处理器设置完成');
  }

  /**
   * 获取游戏存储
   */
  getStore(): GameStore {
    return this.gameStore;
  }

  /**
   * 获取事件系统
   * @returns EventSystem 事件系统实例
   */
  getEventSystem(): EventSystem {
    return this.eventSystem;
  }

  /**
   * 将野兽转化为宠物
   * 根据野兽类型创建对应的宠物
   * @param beast 被收服的野兽
   */
  private convertBeastToPet(beast: any): void {
    console.log(`Game: 开始将野兽 ${beast.id} (${beast.type}) 转化为宠物...`);

    // 根据野兽类型确定宠物类型
    const petType = this.getBeastToPetType(beast.type);

    if (!petType) {
      console.error(`Game: 无法将野兽类型 ${beast.type} 转化为宠物类型`);
      return;
    }

    console.log(`Game: 野兽类型 ${beast.type} 对应的宠物类型为 ${petType}`);

    // 确保从地块中移除野兽引用
    if (this.beastSystem) {
      this.beastSystem.removeBeastFromTile(beast);
      console.log(`Game: 已从农场地块中移除野兽 ${beast.id}`);
    } else {
      console.warn(`Game: 无法从农场地块中移除野兽，beastSystem不存在`);

      // 如果beastSystem不存在，尝试手动从地块中移除野兽引用
      const tile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
      if (tile) {
        tile.beast = null;
        this.gameState.updateTile(tile.index, tile);
        console.log(`Game: 已手动从地块 ${tile.index} 中移除野兽 ${beast.id}`);
      }
    }

    // 添加宠物到玩家的宠物列表
    if (this.gameState.player) {
      try {
        // 检查玩家的宠物列表
        console.log(`Game: 玩家当前拥有 ${this.gameState.player.pets.length} 只宠物`);

        // 添加宠物
        const pet = this.gameState.player.addPet(petType as any);
        console.log(`Game: 野兽 ${beast.id} (${beast.type}) 被成功转化为宠物 ${pet.id} (${pet.type})`);
        console.log(`Game: 宠物详情: ${pet.getDescription()}`);
        console.log(`Game: 玩家现在拥有 ${this.gameState.player.pets.length} 只宠物`);

        // 触发宠物获得事件
        this.eventSystem.emit('pet:obtained', {
          pet: pet,
          source: 'tamed',
          beastType: beast.type
        });

        // 确保玩家状态更新
        this.gameState.notifyStateChanged();
      } catch (error) {
        console.error(`Game: 添加宠物时发生错误:`, error);
      }
    } else {
      console.error('Game: 无法添加宠物，玩家对象不存在');
    }
  }

  /**
   * 获取野兽类型对应的宠物类型
   * @param beastType 野兽类型
   * @returns 对应的宠物类型
   */
  private getBeastToPetType(beastType: string): string | null {
    // 野兽类型到宠物类型的映射
    const beastToPetMap: Record<string, string> = {
      // 基础野兽
      'rat': 'diligentDog',           // 田鼠 -> 勤劳小狗
      'rabbit': 'gardenerRabbit',     // 野兔 -> 园丁兔子
      'waterbird': 'weatherDuck',     // 水鸟 -> 天气鸭
      'water_bird': 'weatherDuck',
      'wildcat': 'fertilizerCat',     // 草原猫 -> 肥料猫
      'wild_cat': 'fertilizerCat',
      'bat': 'waterMouse',            // 蝙蝠 -> 水桶鼠
      'squirrelpack': 'seedSquirrel', // 松鼠群 -> 种子松鼠
      'squirrel_pack': 'seedSquirrel',
      'chicken': 'guardianBird',      // 山鸡 -> 看护鸟
      'bear': 'basketBear',           // 熊 -> 果篮熊
      'spider': 'soilWorm',           // 蜘蛛 -> 土壤蚯蚓
      'scorpion': 'compassBee',       // 蝎子 -> 指南针蜜蜂
      'fox': 'archerFox',             // 狐狸 -> 弓箭狐狸
      'goat': 'shieldHedgehog',       // 山羊 -> 护盾刺猬
      'boar': 'battleRooster',        // 野猪 -> 战斗公鸡
      'wolf': 'alarmDog',             // 狼 -> 警报犬
      'snake': 'healingPigeon',       // 蛇 -> 治疗鸽子

      // 精英野兽
      'bearking': 'shieldHedgehog',   // 熊王 -> 护盾刺猬
      'bear_king': 'shieldHedgehog',
      'ghostowl': 'tacticalOwl',      // 幽灵猫头鹰 -> 战术猫头鹰
      'ghost_owl': 'tacticalOwl',
      'peacock': 'decorPeacock',      // 孔雀 -> 装饰孔雀
      'ancientturtle': 'shieldHedgehog', // 远古乌龟 -> 护盾刺猬
      'ancient_turtle': 'shieldHedgehog',

      // 传说野兽
      'ancientbull': 'farmGodCow',    // 远古公牛 -> 农神牛
      'ancient_bull': 'farmGodCow',
      'moondeer': 'harvestDeer',      // 月光鹿 -> 丰收鹿
      'moon_deer': 'harvestDeer',
      'firebird': 'waterGodWhale',    // 火鸟王 -> 水神鲸
      'fire_bird': 'waterGodWhale',
      'dragon': 'warGodTiger',        // 古龙 -> 战神虎
      'treespirit': 'earthGodPig',    // 魔树精 -> 大地神猪
      'tree_spirit': 'earthGodPig',

      // 确保所有BeastType枚举值都有映射
      'RAT': 'diligentDog',
      'BOAR': 'battleRooster',
      'FOX': 'archerFox',
      'RABBIT': 'gardenerRabbit',
      'CHICKEN': 'guardianBird',
      'WILD_CAT': 'fertilizerCat',
      'WATER_BIRD': 'weatherDuck',
      'SCORPION': 'compassBee',
      'GOAT': 'shieldHedgehog',
      'BAT': 'waterMouse',
      'BEAR_KING': 'shieldHedgehog',
      'GHOST_OWL': 'tacticalOwl',
      'SQUIRREL_PACK': 'seedSquirrel',
      'ANCIENT_TURTLE': 'shieldHedgehog',
      'PEACOCK': 'decorPeacock',
      'ANCIENT_BULL': 'farmGodCow',
      'MOON_DEER': 'harvestDeer',
      'FIRE_BIRD': 'waterGodWhale',
      'DRAGON': 'warGodTiger',
      'TREE_SPIRIT': 'earthGodPig',

      // 兼容BeastType枚举中的基础类型
      'WOLF': 'alarmDog',
      'BEAR': 'basketBear',
      'SPIDER': 'soilWorm',
      'SNAKE': 'healingPigeon'
    };

    // 如果找不到映射，使用默认宠物类型
    const result = beastToPetMap[beastType];
    if (!result) {
      console.warn(`未找到野兽类型 ${beastType} 的宠物映射，使用默认宠物类型 diligentDog`);
      return 'diligentDog'; // 默认使用勤劳小狗
    }

    return result;
  }
}