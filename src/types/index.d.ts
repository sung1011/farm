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

// 治疗技能目标类型
export type HealingTargetType =
  | 'specified_crop'      // 指定作物
  | 'specified_fruit'     // 指定果实
  | 'specified_weed'      // 指定杂草
  | 'specified_empty'     // 指定空白
  | 'specified_beast'     // 指定野兽
  | 'random_crop'         // 随机作物
  | 'random_fruit'        // 随机果实
  | 'random_weed'         // 随机杂草
  | 'random_empty'        // 随机空白
  | 'random_beast'        // 随机野兽
  | 'all_crops'           // 所有作物
  | 'all_fruits'          // 所有果实
  | 'all_weeds'           // 所有杂草
  | 'all_empty'           // 所有空白
  | 'all_beasts';         // 所有野兽

// 治疗技能接口
export interface IHealingSkill {
  id: number;
  name: string;
  description: string;
  effect: string;
  manaCost: number;        // 魔法消耗（百分比，0-100）
  cooldown: number;        // 冷却时间（秒）
  currentCooldown: number; // 当前冷却时间
  targetType: HealingTargetType;
  slotIndex: number;       // 所属槽位（1-4）
  isEquipped: boolean;     // 是否已装备
}

// 治疗技能槽位
export interface IHealingSkillSlot {
  index: number;           // 槽位索引（1-4）
  skill: IHealingSkill | null; // 装备的技能
  isActive: boolean;       // 是否激活状态
}

// 治疗系统状态
export interface IHealingSystemState {
  mana: number;            // 当前魔法值（0-100）
  maxMana: number;         // 最大魔法值
  skills: IHealingSkill[]; // 所有拥有的技能
  skillSlots: IHealingSkillSlot[]; // 技能槽位
  activeSlot: number | null; // 当前激活的槽位
  targetSelectionMode: boolean; // 是否处于目标选择模式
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

// 宠物羁绊接口
export interface IPetBond {
  id: string;
  name: string;
  description: string;
  requiredPets: PetType[];
  effect: {
    type: string;
    magnitude: number;
  };
  isActivated: boolean;
  displayOrder: number; // 显示顺序，用于羁绊轮换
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