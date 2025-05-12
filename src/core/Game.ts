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
import { SkillBarRenderer } from '../renderers/SkillBarRenderer';
import { BottomNavRenderer } from '../renderers/BottomNavRenderer';
import { SidePanelRenderer } from '../renderers/SidePanelRenderer';
import { TooltipRenderer } from '../renderers/TooltipRenderer';
import { EffectsRenderer } from '../renderers/EffectsRenderer';
import { BeastBarRenderer } from '../renderers/BeastBarRenderer';
import { GameConfig } from './GameConfig';
import { BattleEvents } from '../constants/EventConstants';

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

  // 游戏系统
  private farmSystem: FarmSystem;
  private beastSpawnSystem: BeastSpawnSystem;
  private beastSystem: BeastSystem;
  private beastCombatSystem: BeastCombatSystem;
  private uiManager: UIManager;

  // 管理器
  private resourceManager: ResourceManager;
  private entityManager: EntityManager;
  private messageManager: MessageManager;

  // 渲染器
  private farmRenderer: FarmRenderer;
  private topBarRenderer: TopBarRenderer;
  private skillBarRenderer: SkillBarRenderer;
  private bottomNavRenderer: BottomNavRenderer;
  private sidePanelRenderer: SidePanelRenderer;
  private tooltipRenderer: TooltipRenderer;
  private effectsRenderer: EffectsRenderer;
  private beastBarRenderer: BeastBarRenderer;

  constructor() {
    console.log('初始化游戏核心组件...');

    // 初始化核心系统
    this.eventSystem = new EventSystem();

    // 初始化游戏配置
    this.gameConfig = new GameConfig();

    // 初始化游戏状态，传入配置
    this.gameState = new GameState(this.eventSystem, this.gameConfig);
    this.gameStore = new GameStore(this.gameState, this.eventSystem);

    // 初始化渲染器
    this.farmRenderer = new FarmRenderer(this.gameStore, this.eventSystem);
    this.topBarRenderer = new TopBarRenderer(this.gameStore, this.eventSystem);
    this.skillBarRenderer = new SkillBarRenderer(this.gameStore, this.eventSystem);
    this.bottomNavRenderer = new BottomNavRenderer(this.gameStore, this.eventSystem);
    this.sidePanelRenderer = new SidePanelRenderer(this.gameStore, this.eventSystem);
    this.tooltipRenderer = new TooltipRenderer();
    this.effectsRenderer = new EffectsRenderer();
    this.beastBarRenderer = new BeastBarRenderer(this.gameState, this.eventSystem);

    // 初始化游戏系统
    this.farmSystem = new FarmSystem(this.eventSystem, this.gameState);
    this.beastSystem = new BeastSystem(this.gameState, this.eventSystem, this.gameStore);
    this.beastCombatSystem = new BeastCombatSystem(this.gameState, this.eventSystem, this.gameStore, 1); // 默认选择1个最近的目标
    this.beastSpawnSystem = new BeastSpawnSystem(this.gameState, this.eventSystem, 10, 5, this.beastSystem); // 每10秒生成一个野兽，最多5个场外野兽
    this.uiManager = new UIManager(this.gameState, this.farmRenderer, this.eventSystem, this.topBarRenderer);

    // 初始化管理器
    this.resourceManager = new ResourceManager();
    this.entityManager = new EntityManager(this.gameStore, this.eventSystem);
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

    // 设置魔力恢复定时器
    // 根据配置的每秒恢复速率计算恢复间隔
    // 公式: 1000毫秒 / (每秒恢复值 / 每次恢复的量)
    // 这里每次恢复1点，所以直接用1000除以每秒恢复率即可
    const manaRegenInterval = 1000 / (this.gameConfig.magicRegenRate / 60);
    setInterval(() => {
      if (this.gameState.mana < this.gameState.maxMana) {
        this.gameState.updateMana(1);
        // 通知状态已更改
        this.gameState.notifyStateChanged();

        this.uiManager.updateUI();

        // 更新魔力相关渲染器
        this.skillBarRenderer.update();
      }
    }, manaRegenInterval);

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
      resources: this.resourceManager,
      entities: this.entityManager,
      messages: this.messageManager,
      render: {
        farm: this.farmRenderer,
        topBar: this.topBarRenderer,
        skillBar: this.skillBarRenderer,
        bottomNav: this.bottomNavRenderer,
        sidePanel: this.sidePanelRenderer,
        beastBar: this.beastBarRenderer
      }
    };

    // 启动游戏主循环
    this.startGameLoop();

    // 确保所有UI渲染器强制渲染一次
    console.log('强制渲染所有UI组件...');
    this.farmRenderer.forceRender();
    this.topBarRenderer.forceRender();
    this.skillBarRenderer.forceRender();
    this.bottomNavRenderer.forceRender();
    this.sidePanelRenderer.forceRender();

    // 确保野兽数据栏被渲染，并且添加了延迟执行，确保在DOM完全加载后渲染
    console.log('强制渲染野兽数据栏...');
    setTimeout(() => {
      console.log('延迟执行野兽数据栏渲染...');
      this.beastBarRenderer.render();
    }, 1000);

    // 发送游戏初始化完成事件
    this.eventSystem.emit(GameEvents.GAME_INITIALIZED, null);

    console.log('游戏启动完成');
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
      this.farmSystem.update(deltaTime);

      // 更新野兽生成系统
      this.beastSpawnSystem.update(deltaTime);

      // 更新野兽战斗系统
      this.beastCombatSystem.update(deltaTime);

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

    // 处理水量增加事件 - 不再需要更新GameState，FarmSystem直接更新
    this.eventSystem.on(GameEvents.WATER_ADDED, (data: { amount: number, total: number }) => {
      // 水量已在GameState中更新，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理资源更新事件（包括显示消息）
    this.eventSystem.on(FarmEvents.RESOURCE_UPDATED, (data: any) => {
      if (data && data.ui && data.ui.type === 'message' && data.ui.message) {
        // 显示消息 - 现在由MessageManager处理
        // this.tooltipRenderer.showMessage(data.ui.message);
      }
      // 更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理物品掉落事件
    this.eventSystem.on(FarmEvents.ITEM_COLLECTED, (data: any) => {
      if (data && data.item) {
        const { type, amount, tileIndex } = data.item;

        // 找到对应的地块元素
        const plotElements = document.querySelectorAll('.plot');
        if (plotElements && plotElements.length > tileIndex) {
          const plotElement = plotElements[tileIndex] as HTMLElement;

          // 根据物品类型显示不同效果
          switch (type) {
            case 'seed':
              this.effectsRenderer.showEffect(plotElement, `+${amount} 种子`, '#4CAF50', 'item-effect');
              this.eventSystem.emit('message:show', {
                type: 'success',
                content: `获得了${amount}个种子`
              });
              break;
            case 'spring':
              this.effectsRenderer.showEffect(plotElement, `+${amount} 水`, '#2196F3', 'item-effect');
              this.eventSystem.emit('message:show', {
                type: 'success',
                content: `获得了${amount}点水`
              });
              break;
            case 'bomb':
              this.effectsRenderer.showEffect(plotElement, '炸弹', '#FF5722', 'item-effect');
              this.eventSystem.emit('message:show', {
                type: 'info',
                content: `获得了炸弹`
              });
              break;
          }
        }

        // 更新UI
        this.uiManager.updateUI();
        this.topBarRenderer.update();
      }
    });

    // 处理农民分配事件
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (data: { farmerId: string, tileIndex: number, duration: number }) => {
      // 农民已在GameState中被分配，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理农民完成工作事件
    this.eventSystem.on(GameEvents.FARMER_FINISHED, () => {
      // 农民状态已在GameState中更新，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
    });

    // 处理作物收获事件
    this.eventSystem.on(GameEvents.CROP_HARVESTED, (data: { tileIndex: number, quality: number }) => {
      // 金币增加和地块状态更新已在GameState中处理，只需更新UI
      this.uiManager.updateUI();
      this.topBarRenderer.update();
      this.sidePanelRenderer.update();
    });

    // 处理技能使用事件
    this.eventSystem.on(GameEvents.SKILL_USED, (data: { skillIndex: number }) => {
      console.log(`技能使用事件: ${data.skillIndex}`);
      // 魔力消耗已在SkillBarRenderer中处理，这里可以添加其他逻辑
    });

    // 处理炸弹爆炸事件
    this.eventSystem.on(FarmEvents.BOMB_EXPLODED, (data: any) => {
      console.log('收到炸弹爆炸事件', data);

      if (data && data.bombExplosion) {
        const { centerTileIndex, affectedTiles } = data.bombExplosion;

        // 找到对应的地块元素
        const plotElements = document.querySelectorAll('.plot');
        console.log('获取到地块元素', plotElements.length, '个，中心索引为', centerTileIndex);

        if (plotElements && plotElements.length > centerTileIndex) {
          // 处理中心爆炸点
          const centerElement = plotElements[centerTileIndex] as HTMLElement;
          console.log('处理中心爆炸点', centerElement);
          this.effectsRenderer.showBigExplosion(centerElement);

          // 处理受影响的周围地块
          affectedTiles.forEach((tileInfo: { index: number, wasWeed: boolean }) => {
            if (tileInfo.index !== centerTileIndex && tileInfo.index < plotElements.length) {
              console.log('处理波及地块', tileInfo.index);
              const element = plotElements[tileInfo.index] as HTMLElement;
              this.effectsRenderer.showSmallExplosion(element);
            }
          });

          // 播放爆炸音效 (如果有音效系统)
          // this.soundManager.playSound('explosion');

          // 添加全局震动效果
          document.body.classList.add('shake');
          setTimeout(() => {
            document.body.classList.remove('shake');
          }, 1000);

          // 显示消息
          this.eventSystem.emit('message:show', {
            type: 'warning',
            content: '轰隆隆！炸弹爆炸了！'
          });
        } else {
          console.error('无法找到中心爆炸点地块元素', centerTileIndex, plotElements.length);
        }

        // 更新UI
        this.uiManager.updateUI();
      } else {
        console.error('炸弹爆炸事件数据无效', data);
      }
    });

    // 从存储转发状态更改事件到事件系统
    this.gameStore.subscribe('state:updated', (data) => {
      this.eventSystem.emit(GameEvents.STATE_UPDATED, data);
    });

    // 处理野兽生成事件
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, (data: { beast: any }) => {
      console.log('野兽生成事件触发:', data);
      // 确保渲染野兽数据栏
      this.beastBarRenderer.render();
    });

    // 处理野兽入场事件
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: { beast: any }) => {
      console.log('Game: 野兽入场事件触发:', data);

      // 使用野兽系统处理野兽入场
      if (data.beast && this.beastSystem) {
        this.beastSystem.placeBeastOnFarm(data.beast);
      }

      // 确保渲染野兽数据栏
      this.beastBarRenderer.render();
    });

    // 处理野兽放置需求事件
    this.eventSystem.on(BattleEvents.BEAST_PLACEMENT_NEEDED, (data: { beasts: any[] }) => {
      console.log('Game: 野兽放置需求事件触发:', data);

      // 使用野兽系统修复没有地块引用的野兽
      if (this.beastSystem) {
        this.beastSystem.fixBeastsWithoutTiles();
      }
    });

    // 处理野兽攻击事件
    this.eventSystem.on('battle:beast_attack_executed', (data: { beast: any, targetIndex: number, damage: number, effect?: string, attackType: string }) => {
      console.log('Game: 野兽攻击事件触发:', data);

      // 找到对应的地块元素
      const plotElements = document.querySelectorAll('.plot');
      if (plotElements && plotElements.length > data.targetIndex) {
        const plotElement = plotElements[data.targetIndex] as HTMLElement;

        // 根据攻击类型显示不同效果
        switch (data.attackType) {
          case 'normal':
            // 普通攻击效果
            this.effectsRenderer.showEffect(plotElement, `-${data.damage}`, '#ff4444', 'attack-effect');
            break;
          case 'skill1':
            // 技能1效果 (2倍普攻)
            this.effectsRenderer.showEffect(plotElement, `-${data.damage} 技能1`, '#ff8800', 'skill-effect');
            break;
          case 'skill2':
            // 技能2效果 (3倍普攻)
            this.effectsRenderer.showEffect(plotElement, `-${data.damage} 技能2`, '#ff0000', 'skill-effect');
            break;
        }
      }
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
}