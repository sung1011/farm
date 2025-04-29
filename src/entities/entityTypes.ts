/**
 * 实体类型定义文件
 * 用于解决循环依赖问题，提供各实体类的接口定义
 * 这些接口可以被其他类引用，而不必直接依赖实体类，避免循环引用
 */

// 从已有的其他实体文件中导入类型
import { PetType } from '../constants/GameConstants';
import { BeastType } from '../constants/GameConstants';

/**
 * 宠物接口
 * 描述玩家可拥有的宠物实体的结构
 * 宠物可以被激活并提供特殊能力辅助玩家
 */
export interface IPet {
  id: string;                 // 宠物唯一标识符
  type: PetType;              // 宠物类型，如猫、狗、兔等
  level: number;              // 宠物等级，影响能力强度
  stats: {                    // 宠物属性
    health: number;           // 当前生命值
    maxHealth: number;        // 最大生命值
    attack?: number;          // 攻击力（可选）
    defense?: number;         // 防御力（可选）
    level?: number;           // 等级（可选，用于显示）
  };
  ability: {                  // 宠物特殊能力
    id: number;               // 能力ID
    name: string;             // 能力名称
    description: string;      // 能力描述
    cooldown: number;         // 冷却时间（秒）
    currentCooldown: number;  // 当前冷却剩余时间
    effect: string;           // 效果类型
    magnitude: number;        // 效果强度
  };
  isActive: boolean;          // 是否处于激活状态
  name: string;               // 宠物名称（可自定义）
}

/**
 * 野兽接口
 * 描述游戏中敌对生物的结构
 * 野兽会攻击玩家的农场和作物
 */
export interface IBeast {
  id: string;                 // 野兽唯一标识符
  type: BeastType;            // 野兽类型，如狼、熊、鹿等
  level: number;              // 野兽等级，影响属性强度
  stats: {                    // 野兽属性
    health: number;           // 当前生命值
    maxHealth: number;        // 最大生命值
    attack?: number;          // 攻击力（可选）
    defense?: number;         // 防御力（可选）
    level?: number;           // 等级（可选，用于显示）
  };
  position: {                 // 野兽在地图上的位置
    x: number;                // X坐标
    y: number;                // Y坐标
  };
  targetIndex?: number;       // 目标地块索引（可选）
  isTrapped: boolean;         // 是否被陷阱困住
  isFeared: boolean;          // 是否被恐惧
  isSlowed: boolean;          // 是否被减速
}

/**
 * 作物接口
 * 描述可种植作物的结构和行为
 * 作物可以生长、收获，并提供资源
 */
export interface ICrop {
  id: string;                 // 作物唯一标识符
  quality: number;            // 作物品质，影响收获价值
  growthStage: number;        // 生长阶段（0-4）
  growthProgress: number;     // 生长进度（0-100）
  growthRate: number;         // 生长速率，受品质和地块影响
  isWatered: boolean;         // 是否已浇水
  stats: {                    // 作物属性
    health: number;           // 当前生命值
    maxHealth: number;        // 最大生命值
    defense?: number;         // 防御力（可选）
  };
  
  /**
   * 获取作物当前生长进度百分比
   * @returns 生长进度（0-100）
   */
  getGrowthProgress(): number;
  
  /**
   * 给作物浇水，促进生长
   * @param waterType 水壶类型
   */
  water(waterType: string): void;
} 