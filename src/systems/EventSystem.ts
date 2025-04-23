// 基础事件系统
export class EventSystem {
  private listeners: Map<string, Array<(data: any) => void>> = new Map();
  
  // 注册事件监听器
  on<T>(eventType: string, callback: (data: T) => void): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    
    const callbacks = this.listeners.get(eventType)!;
    callbacks.push(callback as any);
    
    // 返回取消订阅函数
    return () => {
      const index = callbacks.indexOf(callback as any);
      if (index !== -1) {
        callbacks.splice(index, 1);
      }
    };
  }
  
  // 发送事件
  emit<T>(eventType: string, data: T): void {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType)!.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event handler for ${eventType}:`, error);
        }
      });
    }
  }
  
  // 一次性事件监听
  once<T>(eventType: string, callback: (data: T) => void): () => void {
    const onceCallback = ((data: T) => {
      const unsubscribe = this.on(eventType, onceCallback);
      unsubscribe();
      callback(data);
    }) as any;
    
    return this.on(eventType, onceCallback);
  }
  
  // 清除特定事件的所有监听器
  clearListeners(eventType: string): void {
    this.listeners.delete(eventType);
  }
  
  // 清除所有事件监听器
  clearAllListeners(): void {
    this.listeners.clear();
  }
}

// 事件常量
export const GameEvents = {
  // 玩家相关
  PLAYER_UPDATED: 'PLAYER_UPDATED',
  PLAYER_LEVEL_UP: 'PLAYER_LEVEL_UP',
  
  // 地块相关
  TILE_INITIALIZED: 'TILE_INITIALIZED',
  TILE_CLICKED: 'TILE_CLICKED',
  TILE_UPDATED: 'TILE_UPDATED',
  CROP_PLANTED: 'CROP_PLANTED',
  CROP_HARVESTED: 'CROP_HARVESTED',
  
  // 战斗相关
  BATTLE_STARTED: 'BATTLE_STARTED',
  BATTLE_ENDED: 'BATTLE_ENDED',
  BEAST_ATTACKED: 'BEAST_ATTACKED',
  TILE_ATTACKED: 'TILE_ATTACKED',
  
  // 物品相关
  ITEM_COLLECTED: 'ITEM_COLLECTED',
  ITEM_USED: 'ITEM_USED',
  INVENTORY_UPDATED: 'INVENTORY_UPDATED',
  ITEM_ADD: 'ITEM_ADD',
  
  // UI相关
  UI_PANEL_OPENED: 'UI_PANEL_OPENED',
  UI_PANEL_CLOSED: 'UI_PANEL_CLOSED',
  GAME_MODE_CHANGED: 'GAME_MODE_CHANGED',
  
  // 状态相关
  STATE_UPDATED: 'STATE_UPDATED',
  GAME_INITIALIZED: 'GAME_INITIALIZED',
  GAME_SAVED: 'GAME_SAVED',
  GAME_LOADED: 'GAME_LOADED'
}; 