import { GameEvents } from '../constants/EventConstants';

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