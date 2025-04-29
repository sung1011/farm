import { TileType, BeastType, PetType, GameMode } from '../constants/GameConstants';

// 重新导出枚举供类型系统使用
export { TileType, BeastType, PetType, GameMode };

/**
 * 游戏类型定义文件
 * 包含所有游戏类型的统一定义
 */

// ----------------- 基础类型定义 -----------------

// 坐标类型
export interface Position {
  x: number;
  y: number;
}

// 尺寸类型
export interface Size {
  width: number;
  height: number;
}

// 通用属性类型
export interface Stats {
  health: number;
  maxHealth: number;
  attack?: number;
  defense?: number;
  level?: number;
  experience?: number;
}

// ----------------- 实体类型定义 -----------------

// 地块效果接口
export interface TileEffect {
  id: string;                 // 效果唯一标识符
  type: string;               // 效果类型
  duration: number;           // 效果持续时间（秒）
  remainingTime: number;      // 剩余持续时间
  magnitude: number;          // 效果强度
  source: string;             // 效果来源
}

// 野兽技能接口
export interface BeastAbility {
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
export interface BeastBehavior {
  currentMode: 'idle' | 'wander' | 'approach' | 'attack' | 'retreat';
  lastTargetChange: number;
  attackCooldown: number;
  specialCooldown: number;
}

// 宠物技能接口
export interface PetAbility {
  id: number;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  effect: string;
  magnitude: number;
}

// 宠物接口
export interface IPet {
  id: number;
  name: string;
  type: PetType;
  level: number;
  experience: number;
  experienceToNextLevel: number;
  stats: Stats;
  abilities: PetAbility[];
  position: Position;
  isActive: boolean;
  loyaltyLevel: number;
  specialEffect?: string;
  icon: string;
  description: string;
  unlockCost?: number;
  isUnlocked: boolean;
}

// 野兽接口
export interface IBeast {
  id: number;
  type: BeastType;
  name: string;
  stats: Stats;
  position: Position;
  abilities: BeastAbility[];
  behavior: BeastBehavior;
  loot: { type: string; chance: number; amount: number }[];
  spawnRate: number;
  territory: { center: Position; radius: number };
  aggression: number; // 0-10, 敌意程度
  moveSpeed: number;
  icon: string;
  isHostile: boolean;
}

// ----------------- 事件类型定义 -----------------

// 事件数据接口
// 事件数据类型定义
export interface EventData {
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
}

// ----------------- 配置类型定义 -----------------

// 配置类型
export interface GameConfig {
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