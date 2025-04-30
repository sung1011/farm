import { TileType, BeastType, PetType, GameMode } from '../constants/GameConstants';

// 重新导出枚举供类型系统使用
export { TileType, BeastType, PetType, GameMode };

/**
 * 游戏类型定义文件
 * 包含所有游戏类型的统一定义
 */

// ----------------- 基础类型定义 -----------------

// 坐标类型
export interface IPosition {
  x: number;
  y: number;
}

// 通用属性类型
export interface IStats {
  health: number;
  maxHealth: number;
  attack?: number;
  defense?: number;
  level?: number;
  experience?: number;
}

// ----------------- 实体类型定义 -----------------

// 野兽技能接口
export interface IBeastAbility {
  id: number;
  name: string;
  cooldown: number;
  currentCooldown: number;
  damage: number;
  range: number;
  effect?: string;
}

// 玩家技能接口
export interface IPlayerSkill {
  id: number;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  manaCost: number;
  targetType: 'single' | 'line' | 'cross' | 'area' | 'beast' | 'global';
  category: 'single' | 'area' | 'control' | 'support';
  isSelected: boolean;
}

// 野兽行为接口
export interface IBeastBehavior {
  currentMode: 'idle' | 'wander' | 'approach' | 'attack' | 'retreat';
  lastTargetChange: number;
  attackCooldown: number;
  specialCooldown: number;
}

// 宠物技能接口
export interface IPetAbility {
  id: number;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  effect: string;
  magnitude: number;
}

// ----------------- 事件类型定义 -----------------

// 事件数据接口
// 事件数据类型定义
export interface IEventData {
    // 资源更新事件数据
    resourceUpdate?: {
        type: 'mana' | 'water' | 'seeds' | 'coins';
        amount: number;
        total: number;
    };

    // 地块更新事件数据
    tileUpdate?: {
        index: number;
        type: string;
        changes: Record<string, any>;
    };

    // 作物操作事件数据
    cropAction?: {
        type: 'plant' | 'water' | 'harvest';
        tileIndex: number;
        success: boolean;
        message?: string;
        details?: Record<string, any>;
    };

    // 农民相关事件数据
    farmer?: {
        farmerId: string;
        tileIndex: number;
        action: string;
        duration?: number;
    };

    // 物品相关事件数据
    item?: {
        type: string;
        amount: number;
        tileIndex?: number;
    };

    // UI相关事件数据
    ui?: {
        type: string;
        message?: string;
        duration?: number;
        position?: { x: number; y: number };
    };
    
    // 炸弹爆炸事件数据
    bombExplosion?: {
        centerTileIndex: number;
        affectedTiles: Array<{
            index: number;
            wasWeed: boolean;
        }>;
        range: number;
    };
}

// ----------------- 配置类型定义 -----------------

// 配置类型
export interface IGameConfig {
  gridSize: number;
  tileSize: number;
  initialGold: number;
  initialHealth: number;
  seasonDuration: number; // 以秒为单位
  difficultyLevel: number;
  beastSpawnChance: number;
  weedSpawnChance: number;
  cropGrowthInterval: number;
  maxPets: number;
  initialUnlockedTiles: number;
  skillSlots: number;
  maxMagic: number;
  magicRegenRate: number;
}

// ----------------- 缺失类型定义 -----------------

// 特殊能力接口
export interface ISpecialAbility {
  name: string;
  cooldown: number;
  currentCooldown: number;
}

// 效果接口
export interface Effect {
  type: string;
  duration: number;
  magnitude: number;
  startTime: number;
}

// 地块效果接口
export interface TileEffect {
  id: string;
  type: string;
  duration: number;
  magnitude: number;
  remainingTime: number;
  source: string;
}