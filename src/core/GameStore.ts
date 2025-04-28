import { GameState } from './GameState';
import { GameEvents } from '../constants/EventConstants';

// 定义事件类型
type EventType = string;

// 定义观察者回调函数类型
type Observer<T = any> = (data: T) => void;

/**
 * 游戏状态管理类
 * 实现观察者模式，管理游戏状态，并通知观察者状态变化
 */
export class GameStore {
  private state: GameState;
  private observers: Map<EventType, Observer[]>;
  private previousState: Partial<GameState>;
  
  /**
   * 构造函数
   * @param initialState 初始游戏状态
   */
  constructor(initialState?: Partial<GameState>) {
    this.state = new GameState();
    if (initialState) {
      this.state.restoreFromSnapshot(initialState);
    }
    this.observers = new Map();
    this.previousState = this.state.createSnapshot();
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
    this.previousState = this.state.createSnapshot();
    
    // 更新状态
    this.state.restoreFromSnapshot(update);
    
    // 通知观察者
    this.notifyObservers('state:updated', this.state);
    
    // 检查特定属性的变化并触发相应事件
    this.checkForSpecificChanges();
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
   * 手动触发事件
   * @param eventType 事件类型
   * @param data 事件数据
   */
  dispatch(eventType: EventType, data?: any): void {
    // 处理特殊事件类型
    switch (eventType) {
      case GameEvents.TILE_INITIALIZED:
        // 更新状态中的地块数据
        this.state.farmTiles = data;
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.TILE_UPDATED:
        const { index, ...tileData } = data;
        if (this.state && this.state.farmTiles && this.state.farmTiles[index]) {
          // 更新指定索引的地块
          this.state.farmTiles[index] = { 
            ...this.state.farmTiles[index],
            ...tileData
          };
          // 触发状态更新事件
          this.notifyObservers('state:updated', this.state);
        }
        break;
        
      case GameEvents.PLAYER_UPDATED:
        if (!('player' in this.state)) {
          (this.state as any).player = {};
        }
        (this.state as any).player = {
          ...(this.state as any).player,
          ...data
        };
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.GAME_MODE_CHANGED:
        this.state.setActivePage(data);
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BATTLE_STARTED:
        if (!('battle' in this.state)) {
          (this.state as any).battle = { inProgress: true, timer: 0, victory: false };
        }
        (this.state as any).battle.timer = data.timer;
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BATTLE_ENDED:
        if ('battle' in this.state) {
          (this.state as any).battle.inProgress = false;
          (this.state as any).battle.victory = data.victory;
        }
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BEAST_ATTACKED:
        // 由于GameState中beasts是数组类型，我们需要特殊处理
        if (Array.isArray(this.state.beasts)) {
          // 如果有id，尝试更新现有野兽
          if (data.id) {
            const beastIndex = this.state.beasts.findIndex(b => b.id === data.id);
            if (beastIndex !== -1) {
              // 更新现有野兽
              const updatedBeasts = [...this.state.beasts];
              updatedBeasts[beastIndex] = { ...updatedBeasts[beastIndex], ...data };
              this.state.beasts = updatedBeasts;
            } else {
              // 如果找不到，添加新野兽
              this.state.beasts = [...this.state.beasts, data];
            }
          } else {
            // 没有id，直接添加新野兽
            const newBeast = { ...data, id: Date.now().toString() };
            this.state.beasts = [...this.state.beasts, newBeast];
          }
        } else {
          // beasts不是数组，可能是对象或其他类型，使用类型断言处理
          const beastsObj = (this.state as any).beasts || {};
          const beastId = data.id || Date.now().toString();
          
          // 更新或添加野兽
          (this.state as any).beasts = {
            ...beastsObj,
            [beastId]: { ...data, id: beastId }
          };
        }
        
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.ITEM_ADD:
        if (!('inventory' in this.state)) {
          (this.state as any).inventory = { items: {} };
        }
        
        const itemId = data.id || Date.now().toString();
        (this.state as any).inventory.items[itemId] = data;
        
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        this.notifyObservers(GameEvents.INVENTORY_UPDATED, (this.state as any).inventory);
        break;
    }
    
    // 通知特定事件的观察者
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
   * 检查特定属性的变化并触发相应事件
   */
  private checkForSpecificChanges(): void {
    // 检查金币变化
    if (this.state.coins !== (this.previousState as any).coins) {
      this.notifyObservers('coins:changed', {
        current: this.state.coins,
        previous: (this.previousState as any).coins,
        diff: this.state.coins - ((this.previousState as any).coins || 0)
      });
    }
    
    // GameState可能没有score属性
    const currentScore = (this.state as any).score;
    const previousScore = (this.previousState as any).score;
    if (currentScore !== previousScore) {
      this.notifyObservers('score:changed', {
        current: currentScore,
        previous: previousScore,
        diff: (currentScore || 0) - (previousScore || 0)
      });
    }
    
    // GameState可能没有level属性
    const currentLevel = (this.state as any).level;
    const previousLevel = (this.previousState as any).level;
    if (currentLevel !== previousLevel) {
      this.notifyObservers('level:changed', {
        current: currentLevel,
        previous: previousLevel,
        diff: (currentLevel || 0) - (previousLevel || 0)
      });
    }
    
    // 使用activePage替代mode
    if (this.state.activePage !== this.previousState.activePage) {
      this.notifyObservers('mode:changed', {
        current: this.state.activePage,
        previous: this.previousState.activePage
      });
    }
    
    // GameState可能没有day和season属性
    const currentDay = (this.state as any).day;
    const previousDay = (this.previousState as any).day;
    const currentSeason = (this.state as any).season;
    const previousSeason = (this.previousState as any).season;
    
    if (currentDay !== previousDay || currentSeason !== previousSeason) {
      this.notifyObservers('date:changed', {
        currentDay: currentDay,
        currentSeason: currentSeason,
        previousDay: previousDay,
        previousSeason: previousSeason
      });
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
    this.previousState = this.state.createSnapshot();
    this.state = new GameState();
    this.previousState = this.state.createSnapshot();
    
    this.notifyObservers('state:reset', this.state);
  }
} 