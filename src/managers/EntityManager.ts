import { TileType, BeastType } from '../constants/GameConstants';
import { Beast } from '../entities/Beast';
import { Tile } from '../entities/Tile';
import { GameStore } from '../core/GameStore';
import { GameEvents } from '../constants/EventConstants';
import { Crop } from '../entities/Crop';
import { Effect, TileEffect } from '../types';

// 生成唯一ID的辅助函数
export class EntityManager {
  private store: GameStore;
  
  constructor(store: GameStore) {
    this.store = store;
  }
  
  // 初始化农场地块
  initFarmTiles(size: number): void {
    const tiles: Tile[] = [];
    
    for (let i = 0; i < size; i++) {
      const tile = new Tile(i);
      tile.type = TileType.EMPTY;
      tiles.push(tile);
    }
    
    this.store.dispatch(GameEvents.TILE_INITIALIZED, tiles);
  }
  
  // 创建野兽
  createBeast(type: BeastType, level: number): Beast {
    // 创建Beast实例，使用构造函数
    const position = { x: -1, y: -1 }; // 初始位置，将在战斗开始时设置
    const beast = new Beast(type, level, position);
    
    // 自定义一些属性（如果需要）
    beast.isTrapped = false;
    beast.isFeared = false;
    beast.isSlowed = false;
    
    this.store.dispatch(GameEvents.BEAST_ATTACKED, beast);
    
    return beast;
  }
  
  // 创建作物
  createCrop(quality: number): Crop {
    return new Crop(quality);
  }
  
  // 更新地块
  updateTile(index: number, data: Partial<Tile>): void {
    this.store.dispatch(GameEvents.TILE_UPDATED, {
      index,
      ...data
    });
  }
  
  // 更新野兽
  updateBeast(id: string, data: Partial<Beast>): void {
    const state = this.store.getState();
    let found = false;
    
    // 无论state.beasts是什么类型，直接使用dispatch更新数据
    // 将类型检查和实际业务处理分离
    if (state.beasts) {
      if (Array.isArray(state.beasts)) {
        found = state.beasts.some((b: any) => b.id === id);
      } else if (typeof state.beasts === 'object') {
        found = id in (state.beasts as any);
      }
    }
    
    if (!found) {
      console.warn(`Cannot update beast with ID ${id}, beast not found`);
      return;
    }
    
    // 直接分发事件，由store处理具体的更新逻辑
    this.store.dispatch(GameEvents.BEAST_ATTACKED, {
      id,
      ...data
    });
  }
  
  // 添加效果到地块
  addEffectToTile(index: number, effect: TileEffect): void {
    const state = this.store.getState();
    const tile = state.tiles[index];
    
    if (!tile) {
      console.warn(`Cannot add effect to tile at index ${index}, tile not found`);
      return;
    }
    
    const updatedEffects = tile.effects ? [...tile.effects, effect] : [effect];
    
    this.updateTile(index, { effects: updatedEffects });
  }
  
  // 添加效果到野兽
  addEffectToBeast(id: string, effect: Effect): void {
    const state = this.store.getState();
    let found = false;
    let currentEffects: Effect[] = [];
    
    // 检查beast是否存在并获取当前effects
    if (state.beasts) {
      if (Array.isArray(state.beasts)) {
        const beast = state.beasts.find((b: any) => b.id === id);
        if (beast) {
          found = true;
          currentEffects = Array.isArray((beast as any).effects) ? (beast as any).effects : [];
        }
      } else if (typeof state.beasts === 'object') {
        const beast = (state.beasts as any)[id];
        if (beast) {
          found = true;
          currentEffects = Array.isArray((beast as any).effects) ? (beast as any).effects : [];
        }
      }
    }
    
    if (!found) {
      console.warn(`Cannot add effect to beast with ID ${id}, beast not found`);
      return;
    }
    
    // 更新效果
    const updatedEffects = [...currentEffects, effect];
    
    // 更新beast，不包括effects字段，由状态管理器处理
    const beastUpdate: Partial<Beast> = {};
    (beastUpdate as any).effects = updatedEffects;
    
    this.updateBeast(id, beastUpdate);
  }
} 