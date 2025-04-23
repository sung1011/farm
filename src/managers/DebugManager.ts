import { GameStore } from '../core/GameStore';
import { EventSystem, GameEvents } from '../systems/EventSystem';
import { TileType, Tile } from '../types/index.d';

/**
 * 调试管理器
 * 提供各种调试和修复功能
 */
export class DebugManager {
  private store: GameStore;
  private eventSystem: EventSystem;
  
  /**
   * 构造函数
   * @param store 游戏状态存储
   * @param eventSystem 事件系统
   */
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;
    
    console.log('DebugManager已初始化');
  }
  
  /**
   * 检查并修复农场地块
   */
  checkAndFixFarmTiles(): void {
    const state = this.store.getState();
    
    if (!state.farm || !state.farm.tiles || state.farm.tiles.length === 0) {
      console.log('检测到地块数据不存在或为空，尝试修复...');
      this.createDefaultTiles(100);
      return;
    }
    
    console.log(`当前有 ${state.farm.tiles.length} 个地块，无需修复`);
  }
  
  /**
   * 创建默认地块
   * @param size 地块数量
   */
  createDefaultTiles(size: number): void {
    console.log(`开始创建 ${size} 个默认地块`);
    
    const tiles: Tile[] = [];
    
    for (let i = 0; i < size; i++) {
      tiles.push({
        type: TileType.EMPTY,
        index: i,
        health: 100,
        maxHealth: 100,
        attackPower: 10,
        level: 1,
        experience: 0,
        effects: []
      });
    }
    
    try {
      // 直接修改状态中的地块数据
      const state = this.store.getState();
      state.farm.tiles = tiles;
      
      // 发送事件
      this.eventSystem.emit(GameEvents.STATE_UPDATED, state);
      
      console.log(`成功创建了 ${tiles.length} 个默认地块`);
    } catch (error) {
      console.error('创建默认地块时出错:', error);
    }
  }
  
  /**
   * 清空地块数据
   */
  clearTiles(): void {
    try {
      const state = this.store.getState();
      if (state.farm) {
        state.farm.tiles = [];
        this.eventSystem.emit(GameEvents.STATE_UPDATED, state);
        console.log('已清空所有地块数据');
      }
    } catch (error) {
      console.error('清空地块数据时出错:', error);
    }
  }
  
  /**
   * 显示状态摘要
   */
  showStateSummary(): void {
    const state = this.store.getState();
    
    console.log('游戏状态摘要:');
    console.log(`- 玩家: ${state.player?.name || '未知'} (等级 ${state.player?.level || 0})`);
    console.log(`- 金币: ${state.gold || 0}`);
    console.log(`- 分数: ${state.score || 0}`);
    console.log(`- 模式: ${state.mode || '未知'}`);
    console.log(`- 地块数量: ${state.farm?.tiles?.length || 0}`);
    console.log(`- 物品数量: ${Object.keys(state.inventory?.items || {}).length}`);
    console.log(`- 野兽数量: ${Object.keys(state.beasts || {}).length}`);
    console.log(`- 宠物数量: ${Object.keys(state.pets?.owned || {}).length}`);
  }
} 