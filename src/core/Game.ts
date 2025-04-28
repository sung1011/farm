import { GameState } from './GameState';
import { GameStore } from './GameStore';
import { EventSystem, GameEvents } from '../systems/EventSystem';
import { FarmSystem } from '../systems/FarmSystem';
import { UIManager } from '../ui/UIManager';
import { ResourceManager } from '../managers/ResourceManager';
import { EntityManager } from '../managers/EntityManager';
import { RenderManager } from '../managers/RenderManager';
import { DebugManager } from '../managers/DebugManager';
import { TileType } from '../constants/GameConstants';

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
  private renderManager: RenderManager;
  private debugManager: DebugManager;
  
  constructor() {
    console.log('初始化游戏核心组件...');
    
    // 初始化核心系统
    this.eventSystem = new EventSystem();
    this.gameState = new GameState();
    this.gameStore = new GameStore();
    
    // 初始化游戏系统
    this.farmSystem = new FarmSystem(this.eventSystem);
    this.uiManager = new UIManager(this.gameState);
    
    // 初始化管理器
    this.resourceManager = new ResourceManager();
    this.entityManager = new EntityManager(this.gameStore, this.eventSystem);
    this.renderManager = new RenderManager(this.gameStore, this.eventSystem);
    this.debugManager = new DebugManager(this.gameStore, this.eventSystem);
    
    // 注册事件处理器
    this.setupEventHandlers();
    
    console.log('游戏核心组件初始化完成');
  }
  
  /**
   * 启动游戏
   */
  start(): void {
    console.log('启动游戏...');
    
    // 初始化农场系统
    this.farmSystem.initialize(54); // 6x9的网格，共54个地块
    
    // 设置魔力恢复定时器
    setInterval(() => {
      if (this.gameState.mana < this.gameState.maxMana) {
        this.gameState.updateMana(1);
        this.uiManager.updateUI();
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
      render: this.renderManager,
      debug: this.debugManager
    };
    
    // 发送游戏初始化完成事件
    this.eventSystem.emit(GameEvents.GAME_INITIALIZED, null);
    
    console.log('游戏启动完成');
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
    this.eventSystem.on(GameEvents.FARM_SEED_OBTAINED, (data: { seeds: number }) => {
      console.log(`获得了${data.seeds}个种子`);
    });
    
    // 处理水量增加事件
    this.eventSystem.on(GameEvents.FARM_WATER_ADDED, (data: { amount: number, total: number }) => {
      this.gameState.updateWater(data.amount);
      this.uiManager.updateUI();
    });
    
    // 处理农民分配事件
    this.eventSystem.on(GameEvents.FARM_FARMER_ASSIGNED, (data: { farmerId: string, tileIndex: number, duration: number }) => {
      this.gameState.updateBusyFarmers(1);
      this.uiManager.updateUI();
    });
    
    // 处理农民完成工作事件
    this.eventSystem.on(GameEvents.FARM_FARMER_FINISHED, () => {
      this.gameState.updateBusyFarmers(-1);
      this.uiManager.updateUI();
    });
    
    // 处理作物收获事件
    this.eventSystem.on(GameEvents.FARM_CROP_HARVESTED, (data: { tileIndex: number, quality: number }) => {
      // 根据品质增加金币
      const coins = data.quality * 5; // 简单的品质乘以5的收益
      this.gameState.updateCoins(coins);
      
      // 更新地块状态
      this.gameState.changeTileType(data.tileIndex, TileType.EMPTY);
      
      this.uiManager.updateUI();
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