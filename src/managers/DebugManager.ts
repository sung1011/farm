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
      this.eventSystem.emit('STATE_UPDATED', state);
      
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
        this.eventSystem.emit('STATE_UPDATED', state);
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

  /**
   * 测试地块初始化事件流程
   * @param size 地块数量
   */
  testInitFarmTiles(size: number = 100): void {
    console.log(`===== 开始测试INIT_FARM_TILES事件流程 =====`);
    console.log(`1. 准备创建 ${size} 个测试地块`);
    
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
    
    console.log(`2. 创建了 ${tiles.length} 个地块对象`);
    console.log(`3. 向EventSystem发送INIT_FARM_TILES事件`);
    
    // 直接通过事件系统发送事件
    this.eventSystem.emit('INIT_FARM_TILES', tiles);
    
    console.log(`4. 事件已发送，检查状态`);
    
    // 延迟检查状态
    setTimeout(() => {
      const state = this.store.getState();
      console.log(`5. 状态中地块数量: ${state.farm?.tiles?.length || 0}`);
      
      if (state.farm?.tiles?.length > 0) {
        console.log(`6. 测试成功: 地块数据已更新到状态中`);
      } else {
        console.log(`6. 测试失败: 状态中没有地块数据，事件处理可能存在问题`);
      }
      
      console.log(`===== INIT_FARM_TILES事件流程测试结束 =====`);
    }, 100);
  }
} 