import { GameState } from './GameState';
import { EventSystem } from '../systems/EventSystem';

// 定义事件类型
type EventType = string;

// 定义观察者回调函数类型
type Observer<T = any> = (data: T) => void;

/**
 * 游戏状态管理类
 * 实现观察者模式，仅负责状态存储和观察者机制
 * 通过监听GameState的状态变化来更新自身
 */
export class GameStore {
  private state: GameState;
  private observers: Map<EventType, Observer[]>;
  // private previousState: Partial<GameState>; // 暂时注释未使用的属性
  private eventSystem: EventSystem | null = null;
  
  /**
   * 构造函数
   * @param gameState 游戏状态对象
   * @param eventSystem 事件系统
   * @param initialState 初始游戏状态
   */
  constructor(gameState: GameState, eventSystem?: EventSystem, initialState?: Partial<GameState>) {
    this.state = gameState;
    
    if (initialState) {
      this.state.restoreFromSnapshot(initialState);
    }
    
    this.observers = new Map();
    // this.previousState = this.state.createSnapshot(); // 暂时注释未使用的属性
    
    // 设置事件系统和事件监听
    if (eventSystem) {
      this.eventSystem = eventSystem;
      this.setupEventListeners();
    }
  }
  
  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    if (!this.eventSystem) return;
    
    // 监听GameState发出的状态修改事件
    this.eventSystem.on('state:modified', (state: GameState) => {
      // this.previousState = this.state.createSnapshot(); // 暂时注释未使用的属性
      this.state = state;
      this.notifyObservers('state:updated', this.state);
    });
  }
  
  /**
   * 获取当前游戏状态
   * @returns 当前游戏状态
   */
  getState(): GameState {
    return this.state;
  }
  
  /**
   * 更新游戏状态
   * @param update 状态更新对象
   */
  setState(update: Partial<GameState>): void {
    // 保存更新前的状态
    // this.previousState = this.state.createSnapshot(); // 暂时注释未使用的属性
    
    // 更新状态
    this.state.restoreFromSnapshot(update);
    
    // 通知观察者状态已更新
    this.notifyObservers('state:updated', this.state);
  }
  
  /**
   * 添加观察者
   * @param eventType 事件类型
   * @param observer 观察者回调函数
   * @returns 用于取消订阅的函数
   */
  subscribe(eventType: EventType, observer: Observer): () => void {
    if (!this.observers.has(eventType)) {
      this.observers.set(eventType, []);
    }
    
    const observers = this.observers.get(eventType)!;
    observers.push(observer);
    
    // 返回取消订阅函数
    return () => {
      const index = observers.indexOf(observer);
      if (index !== -1) {
        observers.splice(index, 1);
      }
    };
  }
  
  /**
   * 触发事件
   * @param eventType 事件类型
   * @param data 事件数据
   */
  dispatch(eventType: EventType, data?: any): void {
    this.notifyObservers(eventType, data);
  }
  
  /**
   * 通知特定事件的所有观察者
   * @param eventType 事件类型
   * @param data 事件数据
   */
  private notifyObservers(eventType: EventType, data: any): void {
    const observers = this.observers.get(eventType);
    
    if (observers) {
      for (const observer of observers) {
        observer(data);
      }
    }
  }
  
  /**
   * 保存游戏状态到本地存储
   */
  saveToLocalStorage(): void {
    try {
      const serializedState = JSON.stringify(this.state.createSnapshot());
      localStorage.setItem('gameState', serializedState);
      
      this.notifyObservers('state:saved', null);
    } catch (error) {
      console.error('Failed to save state to localStorage:', error);
      this.notifyObservers('state:save:error', error);
    }
  }
  
  /**
   * 从本地存储加载游戏状态
   * @returns 是否成功加载
   */
  loadFromLocalStorage(): boolean {
    try {
      const serializedState = localStorage.getItem('gameState');
      
      if (serializedState) {
        const loadedState = JSON.parse(serializedState);
        this.setState(loadedState);
        
        this.notifyObservers('state:loaded', this.state);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Failed to load state from localStorage:', error);
      this.notifyObservers('state:load:error', error);
      return false;
    }
  }
  
  /**
   * 重置游戏状态
   */
  resetState(): void {
    // this.previousState = this.state.createSnapshot(); // 暂时注释未使用的属性
    this.state = new GameState();
    // this.previousState = this.state.createSnapshot(); // 暂时注释未使用的属性
    
    this.notifyObservers('state:reset', this.state);
  }
} 