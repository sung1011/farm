import { GameState } from './GameState';
import { GameStore } from './GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { FarmSystem } from '../systems/FarmSystem';
import { UIManager } from '../ui/UIManager';
import { ResourceManager } from '../managers/ResourceManager';
import { EntityManager } from '../managers/EntityManager';
import { FarmRenderer } from '../renderers/FarmRenderer';
import { TopBarRenderer } from '../renderers/TopBarRenderer';
import { SkillBarRenderer } from '../renderers/SkillBarRenderer';
import { BottomNavRenderer } from '../renderers/BottomNavRenderer';
import { SidePanelRenderer } from '../renderers/SidePanelRenderer';

/**
 * 游戏核心类
 * 负责初始化和协调所有游戏系统
 */
export class Game {
  // 核心系统
  private gameState: GameState;
  private gameStore: GameStore;
  private eventSystem: EventSystem;
  
  // 游戏系统
  private farmSystem: FarmSystem;
  private uiManager: UIManager;
  
  // 管理器
  private resourceManager: ResourceManager;
  private entityManager: EntityManager;
  
  // 渲染器
  private farmRenderer: FarmRenderer;
  private topBarRenderer: TopBarRenderer;
  private skillBarRenderer: SkillBarRenderer;
  private bottomNavRenderer: BottomNavRenderer;
  private sidePanelRenderer: SidePanelRenderer;
  
  constructor() {
    console.log('初始化游戏核心组件...');
    
    // 初始化核心系统
    this.eventSystem = new EventSystem();
    this.gameState = new GameState();
    this.gameStore = new GameStore();
    
    // 初始化渲染器
    this.farmRenderer = new FarmRenderer(this.gameStore, this.eventSystem);
    this.topBarRenderer = new TopBarRenderer(this.gameState, this.eventSystem);
    this.skillBarRenderer = new SkillBarRenderer(this.gameState, this.eventSystem);
    this.bottomNavRenderer = new BottomNavRenderer(this.gameState, this.eventSystem);
    this.sidePanelRenderer = new SidePanelRenderer(this.gameState, this.eventSystem);
    
    // 初始化游戏系统
    this.farmSystem = new FarmSystem(this.eventSystem, this.gameState);
    this.uiManager = new UIManager(this.gameState, this.farmRenderer, this.eventSystem, this.topBarRenderer);
    
    // 初始化管理器
    this.resourceManager = new ResourceManager();
    this.entityManager = new EntityManager(this.gameStore, this.eventSystem);
    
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
    setInterval(() => {
      if (this.gameState.mana < this.gameState.maxMana) {
        this.gameState.updateMana(1);
        this.uiManager.updateUI();
        
        // 更新魔力相关渲染器
        this.skillBarRenderer.update();
      }
    }, 1000);
    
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
      resources: this.resourceManager,
      entities: this.entityManager,
      render: {
        farm: this.farmRenderer,
        topBar: this.topBarRenderer,
        skillBar: this.skillBarRenderer,
        bottomNav: this.bottomNavRenderer,
        sidePanel: this.sidePanelRenderer
      }
    };
    
    // 启动游戏主循环
    this.startGameLoop();
    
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
    
    // 设置 GameStore 和 EventSystem 的事件转发
    this.setupEventForwarding();
    
    console.log('事件处理器设置完成');
  }
  
  /**
   * 设置事件转发
   * 用于将 EventSystem 的事件转发到 GameStore，以及 GameStore 的状态变化转发回 EventSystem
   */
  private setupEventForwarding(): void {
    // 监听事件系统中的事件，并将其转发到存储
    this.eventSystem.on(GameEvents.PLAYER_UPDATED, (data) => {
      this.gameStore.dispatch(GameEvents.PLAYER_UPDATED, data);
    });
    
    this.eventSystem.on(GameEvents.ITEM_ADD, (data) => {
      this.gameStore.dispatch(GameEvents.ITEM_ADD, data);
    });
    
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data) => {
      this.gameStore.dispatch(GameEvents.GAME_MODE_CHANGED, data);
    });
    
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (data) => {
      console.log('转发 TILE_INITIALIZED 事件到 GameStore', data);
      this.gameStore.dispatch(GameEvents.TILE_INITIALIZED, data);
    });
    
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data) => {
      console.log('转发 TILE_UPDATED 事件到 GameStore', data);
      this.gameStore.dispatch(GameEvents.TILE_UPDATED, data);
    });
    
    // 添加农民相关事件转发
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (data) => {
      console.log('转发 FARMER_ASSIGNED 事件到 GameStore', data);
      // 同步更新GameStore中的农民状态
      const state = this.gameState.createSnapshot();
      this.gameStore.setState(state);
    });
    
    this.eventSystem.on(GameEvents.FARMER_FINISHED, (data) => {
      console.log('转发 FARMER_FINISHED 事件到 GameStore', data);
      // 同步更新GameStore中的农民状态
      const state = this.gameState.createSnapshot();
      this.gameStore.setState(state);
    });
    
    // 从存储转发状态更改事件到事件系统
    this.gameStore.subscribe('state:updated', (data) => {
      this.eventSystem.emit(GameEvents.STATE_UPDATED, data);
    });
  }
  
  /**
   * 获取游戏存储
   */
  getStore(): GameStore {
    return this.gameStore;
  }
  
  /**
   * 获取事件系统
   */
  getEventSystem(): EventSystem {
    return this.eventSystem;
  }
} 