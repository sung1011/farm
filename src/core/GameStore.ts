import { GameState } from './GameState';
import { GameEvents } from '../systems/EventSystem';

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
    this.state = new GameState(initialState);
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
        this.state.farm.tiles = data;
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.TILE_UPDATED:
        const { index, ...tileData } = data;
        if (this.state.farm && this.state.farm.tiles && this.state.farm.tiles[index]) {
          // 更新指定索引的地块
          this.state.farm.tiles[index] = { 
            ...this.state.farm.tiles[index],
            ...tileData
          };
          // 触发状态更新事件
          this.notifyObservers('state:updated', this.state);
        }
        break;
        
      case GameEvents.PLAYER_UPDATED:
        // 更新玩家数据
        this.state.player = {
          ...this.state.player,
          ...data
        };
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.GAME_MODE_CHANGED:
        // 更新游戏模式
        this.state.mode = data;
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BATTLE_STARTED:
        // 更新战斗计时器
        if (!this.state.battle) {
          this.state.battle = { inProgress: true, timer: 0, victory: false };
        }
        this.state.battle.timer = data.timer;
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BATTLE_ENDED:
        // 结束战斗
        if (this.state.battle) {
          this.state.battle.inProgress = false;
          this.state.battle.victory = data.victory;
        }
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.BEAST_ATTACKED:
        // 更新野兽
        if (data.id) {
          // 更新现有野兽
          this.state.beasts[data.id] = {
            ...this.state.beasts[data.id],
            ...data
          };
        } else {
          // 添加新野兽
          this.state.beasts[data.id || Date.now().toString()] = data;
        }
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        break;
        
      case GameEvents.ITEM_ADD:
        // 添加物品到库存
        if (!this.state.inventory) {
          this.state.inventory = { items: {} };
        }
        
        const itemId = data.id || Date.now().toString();
        this.state.inventory.items[itemId] = data;
        
        // 触发状态更新事件
        this.notifyObservers('state:updated', this.state);
        this.notifyObservers(GameEvents.INVENTORY_UPDATED, this.state.inventory);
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
    if (this.state.gold !== this.previousState.gold) {
      this.notifyObservers('gold:changed', {
        current: this.state.gold,
        previous: this.previousState.gold,
        diff: this.state.gold - (this.previousState.gold || 0)
      });
    }
    
    // 检查分数变化
    if (this.state.score !== this.previousState.score) {
      this.notifyObservers('score:changed', {
        current: this.state.score,
        previous: this.previousState.score,
        diff: this.state.score - (this.previousState.score || 0)
      });
    }
    
    // 检查等级变化
    if (this.state.level !== this.previousState.level) {
      this.notifyObservers('level:changed', {
        current: this.state.level,
        previous: this.previousState.level,
        diff: this.state.level - (this.previousState.level || 0)
      });
    }
    
    // 检查模式变化
    if (this.state.mode !== this.previousState.mode) {
      this.notifyObservers('mode:changed', {
        current: this.state.mode,
        previous: this.previousState.mode
      });
    }
    
    // 检查日期变化
    if (this.state.day !== this.previousState.day || 
        this.state.season !== this.previousState.season) {
      this.notifyObservers('date:changed', {
        currentDay: this.state.day,
        currentSeason: this.state.season,
        previousDay: this.previousState.day,
        previousSeason: this.previousState.season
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
    
    this.notifyObservers('state:reset', this.state);
  }
} 