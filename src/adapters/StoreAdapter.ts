import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';

/**
 * 状态存储适配器类
 * 用于连接 EventSystem 和 GameStore
 */
export class StoreAdapter {
  private store: GameStore;
  private eventSystem: EventSystem;
  
  /**
   * 构造函数
   * @param eventSystem 事件系统
   */
  constructor(eventSystem: EventSystem) {
    this.store = new GameStore({}); // 使用空对象初始化 GameStore
    this.eventSystem = eventSystem;
    
    // 将事件系统的事件转发到存储
    this.setupEventForwarding();
  }
  
  /**
   * 设置事件系统和存储之间的事件转发
   */
  private setupEventForwarding(): void {
    // 监听事件系统中的事件，并将其转发到存储
    this.eventSystem.on('UPDATE_PLAYER', (data) => {
      this.store.dispatch('UPDATE_PLAYER', data);
    });
    
    this.eventSystem.on('ADD_ITEM', (data) => {
      this.store.dispatch('ADD_ITEM', data);
    });
    
    this.eventSystem.on('SET_GAME_MODE', (data) => {
      this.store.dispatch('SET_GAME_MODE', data);
    });
    
    this.eventSystem.on('UPDATE_BATTLE_TIMER', (data) => {
      this.store.dispatch('UPDATE_BATTLE_TIMER', data);
    });
    
    this.eventSystem.on('END_BATTLE', (data) => {
      this.store.dispatch('END_BATTLE', data);
    });
    
    this.eventSystem.on('ADD_MESSAGE', (data) => {
      this.store.dispatch('ADD_MESSAGE', data);
    });
    
    // 添加对INIT_FARM_TILES事件的监听
    this.eventSystem.on('INIT_FARM_TILES', (data) => {
      console.log('StoreAdapter接收到INIT_FARM_TILES事件', data);
      this.store.dispatch('INIT_FARM_TILES', data);
    });
    
    // 添加对UPDATE_TILE事件的监听
    this.eventSystem.on('UPDATE_TILE', (data) => {
      console.log('StoreAdapter接收到UPDATE_TILE事件', data);
      this.store.dispatch('UPDATE_TILE', data);
    });
    
    // 从存储转发状态更改事件到事件系统
    this.store.subscribe('state:updated', (data) => {
      this.eventSystem.emit('STATE_UPDATED', data);
    });
  }
  
  /**
   * 获取存储实例
   * @returns GameStore 实例
   */
  getStore(): GameStore {
    return this.store;
  }
  
  /**
   * 获取当前游戏状态
   * @returns 当前游戏状态
   */
  getState(): any {
    return this.store.getState();
  }
  
  /**
   * 分派事件到存储
   * @param eventType 事件类型
   * @param data 事件数据
   */
  dispatch(eventType: string, data?: any): void {
    this.store.dispatch(eventType, data);
  }
} 