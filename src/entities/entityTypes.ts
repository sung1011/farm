/**
 * 实体类型定义文件
 * 用于解决循环依赖问题
 */

// 从已有的其他实体文件中导入类型
import { ItemType } from './Item';
import { PetType } from '../constants/GameConstants';
import { BeastType } from '../constants/GameConstants';

// Item 接口
export interface IItem {
  id: string;
  name: string;
  type: ItemType;
  quality: number;
  quantity: number;
  value: number;
  effect?: string;
  usable: boolean;
  icon: string;
  description: string;
}

// Pet 接口
export interface IPet {
  id: string;
  type: PetType;
  level: number;
  stats: {
    health: number;
    maxHealth: number;
    attack?: number;
    defense?: number;
    level?: number;
  };
  ability: {
    id: number;
    name: string;
    description: string;
    cooldown: number;
    currentCooldown: number;
    effect: string;
    magnitude: number;
  };
  isActive: boolean;
  name: string;
}

// Beast 接口
export interface IBeast {
  id: string;
  type: BeastType;
  level: number;
  stats: {
    health: number;
    maxHealth: number;
    attack?: number;
    defense?: number;
    level?: number;
  };
  position: {
    x: number;
    y: number;
  };
  targetIndex?: number;
  isTrapped: boolean;
  isFeared: boolean;
  isSlowed: boolean;
}

// Crop 接口
export interface ICrop {
  id: string;
  quality: number;
  growthStage: number;
  growthProgress: number;
  growthRate: number;
  isWatered: boolean;
  stats: {
    health: number;
    maxHealth: number;
    defense?: number;
  };
  getGrowthProgress(): number;
  water(waterType: string): void;
} 