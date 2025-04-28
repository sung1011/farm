import { Tile, Beast, TileType, BeastType, Crop, Item, Effect, SpecialAbility, PetType } from '../types/index.d';
import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';

// 生成唯一ID的辅助函数
function generateUniqueId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

export class EntityManager {
  private store: GameStore;
  private eventSystem: EventSystem;
  
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;
  }
  
  // 初始化农场地块
  initFarmTiles(size: number): void {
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
    
    this.store.dispatch(GameEvents.TILE_INITIALIZED, tiles);
  }
  
  // 创建野兽
  createBeast(type: BeastType, level: number): Beast {
    const baseStats = this.getBeastBaseStats(type, level);
    
    const beast: Beast = {
      id: generateUniqueId(),
      type,
      health: baseStats.health,
      maxHealth: baseStats.health,
      attackPower: baseStats.attackPower,
      speed: baseStats.speed,
      position: -1, // 初始位置，将在战斗开始时设置
      effects: [],
      specialAbilities: baseStats.specialAbilities
    };
    
    this.store.dispatch(GameEvents.BEAST_ATTACKED, beast);
    
    return beast;
  }
  
  // 获取野兽基础属性
  private getBeastBaseStats(type: BeastType, level: number): { 
    health: number; 
    attackPower: number; 
    speed: number;
    specialAbilities: SpecialAbility[]
  } {
    switch (type) {
      case BeastType.WOLF:
        return {
          health: 100 + level * 20,
          attackPower: 10 + level * 2,
          speed: 3,
          specialAbilities: [
            { name: 'howl', cooldown: 10, currentCooldown: 0 }
          ]
        };
      
      case BeastType.BEAR:
        return {
          health: 200 + level * 30,
          attackPower: 15 + level * 3,
          speed: 2,
          specialAbilities: [
            { name: 'charge', cooldown: 15, currentCooldown: 0 }
          ]
        };
        
      case BeastType.SPIDER:
        return {
          health: 80 + level * 15,
          attackPower: 8 + level * 2,
          speed: 4,
          specialAbilities: [
            { name: 'web', cooldown: 8, currentCooldown: 0 }
          ]
        };
        
      case BeastType.SNAKE:
        return {
          health: 120 + level * 18,
          attackPower: 12 + level * 2.5,
          speed: 3,
          specialAbilities: [
            { name: 'poison', cooldown: 12, currentCooldown: 0 }
          ]
        };
        
      default:
        console.warn(`Unknown beast type: ${type}`);
        return {
          health: 100,
          attackPower: 10,
          speed: 2,
          specialAbilities: []
        };
    }
  }
  
  // 创建作物
  createCrop(quality: number): Crop {
    return {
      quality,
      growth: 0,
      maxGrowth: 100 + quality * 20, // 品质越高，需要的生长时间越长
      health: 100 + quality * 30, // 品质越高，初始生命值越高
      maxHealth: 100 + quality * 30,
      waterLevel: 50 // 初始水分
    };
  }
  
  // 创建物品
  createItem(name: string, type: string, quality?: number): Item {
    return {
      id: generateUniqueId(),
      name,
      type,
      quality,
      quantity: 1,
      icon: this.getItemIcon(name, type),
      description: this.getItemDescription(name, type, quality)
    };
  }
  
  // 获取物品图标
  private getItemIcon(name: string, type: string): string {
    switch (name) {
      case '种子': return '🌰';
      case '肥料': return '💩';
      case '水壶': return '🚰';
      case '工具': return '🔧';
      case '宠物': 
        switch (type) {
          case 'dog': return '🐕';
          case 'cat': return '🐈';
          case 'rabbit': return '🐇';
          case 'bird': return '🐦';
          default: return '🐾';
        }
      case '果实':
        return '🍎';
      case '药水':
        return '🧪';
      default: return '❓';
    }
  }
  
  // 获取物品描述
  private getItemDescription(name: string, type: string, quality?: number): string {
    switch (name) {
      case '种子':
        return `品质${quality}的种子，可以种植出作物。品质越高，产出的果实价值越高。`;
      case '肥料':
        return '可以加速作物生长，增加作物的生命值。';
      case '水壶':
        switch (type) {
          case '普通水壶': return '基础浇水工具，可以补充作物水分。';
          case '高级水壶': return '高级浇水工具，补充水分效果更好，并有几率加速生长。';
          case '魔力水壶': return '魔力浇水工具，大幅提升水分，并有较高几率加速生长。';
          default: return '浇水工具，可以补充作物水分。';
        }
      case '宠物':
        switch (type) {
          case 'dog': return '忠诚的狗狗，可以在战斗中减少受到的伤害。';
          case 'cat': return '敏捷的猫咪，可以提高闪避率。';
          case 'rabbit': return '可爱的兔子，可以增加金币获取量。';
          case 'bird': return '聪明的小鸟，可以提高经验获取量。';
          default: return '可爱的宠物，可以在农场工作时提供帮助。';
        }
      default:
        return '一个神秘的物品，不知道有什么用途。';
    }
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
  addEffectToTile(index: number, effect: Effect): void {
    const state = this.store.getState();
    const tile = state.farmTiles[index];
    
    if (!tile) {
      console.warn(`Cannot add effect to tile at index ${index}, tile not found`);
      return;
    }
    
    const updatedEffects = [...tile.effects, effect];
    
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
    
    // 分发更新事件
    this.updateBeast(id, { effects: updatedEffects });
  }
} 