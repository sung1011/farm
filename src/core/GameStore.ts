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
  private static readonly STORAGE_KEY = 'farm_save_v2';
  private static readonly LEGACY_STORAGE_KEY = 'gameState';

  private state: GameState;
  private observers: Map<EventType, Observer[]>;
  private eventSystem: EventSystem | null = null;
  private autoSaveTimer: number | null = null;
  private autoSaveEnabled: boolean = false;
  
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
      this.state = state;
      this.notifyObservers('state:updated', this.state);
      if (this.autoSaveEnabled) {
        this.scheduleAutoSave();
      }
    });
  }

  /**
   * 启用/暂停自动存档（启动加载或重置时暂避覆盖）
   */
  enableAutoSave(): void {
    this.autoSaveEnabled = true;
  }

  disableAutoSave(): void {
    this.autoSaveEnabled = false;
    if (this.autoSaveTimer !== null) {
      window.clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * 节流调度自动存档
   */
  scheduleAutoSave(delayMs: number = 1200): void {
    if (!this.autoSaveEnabled) return;
    if (this.autoSaveTimer !== null) {
      return;
    }
    this.autoSaveTimer = window.setTimeout(() => {
      this.autoSaveTimer = null;
      this.saveToLocalStorage();
    }, delayMs);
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
  setState(update: any): void {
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
  saveToLocalStorage(): boolean {
    try {
      const snapshot = this.state.createSnapshot();
      const serializedState = JSON.stringify(snapshot);
      localStorage.setItem(GameStore.STORAGE_KEY, serializedState);
      
      this.notifyObservers('state:saved', snapshot);
      return true;
    } catch (error) {
      console.error('Failed to save state to localStorage:', error);
      this.notifyObservers('state:save:error', error);
      return false;
    }
  }
  
  /**
   * 从本地存储加载游戏状态
   * @returns 加载结果与上次保存时间戳
   */
  loadFromLocalStorage(): { loaded: boolean; savedAt: number | null } {
    try {
      const serializedState = localStorage.getItem(GameStore.STORAGE_KEY);
      
      if (serializedState) {
        const loadedState = JSON.parse(serializedState);
        if (loadedState && loadedState.version === 2) {
          this.setState(loadedState);
          this.notifyObservers('state:loaded', this.state);
          return {
            loaded: true,
            savedAt: typeof loadedState.savedAt === 'number' ? loadedState.savedAt : null
          };
        }
      }
      
      return { loaded: false, savedAt: null };
    } catch (error) {
      console.error('Failed to load state from localStorage:', error);
      this.notifyObservers('state:load:error', error);
      return { loaded: false, savedAt: null };
    }
  }

  /**
   * 导出跨设备 Base64 存档码（带 FARM2: 前缀校验）
   */
  exportSaveCode(): string {
    const snapshot = this.state.createSnapshot();
    const json = JSON.stringify(snapshot);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach(b => {
      binary += String.fromCharCode(b);
    });
    return `FARM2:${btoa(binary)}`;
  }

  /**
   * 从跨设备存档码导入并持久化至 localStorage
   */
  importSaveCode(rawCode: string): { ok: boolean; message: string } {
    try {
      const trimmed = (rawCode || '').trim();
      if (!trimmed.startsWith('FARM2:')) {
        return { ok: false, message: '存档码格式无效（需以 FARM2: 开头）' };
      }
      const b64 = trimmed.slice(6).replace(/\s+/g, '');
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.tiles)) {
        return { ok: false, message: '存档内容校验失败，请确认复制完整' };
      }

      this.setState(parsed);
      this.saveToLocalStorage();
      return { ok: true, message: `存档导入成功（Lv.${this.state.farmLevel} · ${this.state.coins} 金币）！` };
    } catch (error) {
      console.error('Failed to import save code:', error);
      return { ok: false, message: '存档码解析失败，请检查是否缺少字符' };
    }
  }

  /**
   * 清除本地存档数据
   */
  clearSavedState(): void {
    try {
      localStorage.removeItem(GameStore.STORAGE_KEY);
      localStorage.removeItem(GameStore.LEGACY_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear localStorage save:', error);
    }
  }
  
  /**
   * 重置游戏状态
   */
  resetState(): void {
    this.clearSavedState();
    this.state.reset();
    this.notifyObservers('state:reset', this.state);
  }
}