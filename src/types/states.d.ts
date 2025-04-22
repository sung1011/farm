// 游戏状态类型定义

import { EntityBase, Position, Stats } from './index.d';

// 农场状态
export interface FarmState {
  tiles: TileState[];
  activeCrops: number;
  level: number;
  maxTiles: number;
}

// 地块状态
export interface TileState {
  id: string;
  index: number;
  type: string;
  crop?: CropState;
  item?: ItemState;
  beast?: BeastState;
  pet?: PetState;
  stats: Stats;
  effects: EffectState[];
  isLocked: boolean;
}

// 作物状态
export interface CropState {
  id: string;
  quality: number;
  growthStage: number;
  growthProgress: number;
  growthRate: number;
  isWatered: boolean;
  stats: Stats;
}

// 野兽状态
export interface BeastState {
  id: string;
  type: string;
  level: number;
  stats: Stats;
  position: Position;
  targetIndex?: number;
  isTrapped: boolean;
  isFeared: boolean;
  isSlowed: boolean;
  abilities: BeastAbility[];
  behaviorState: BeastBehaviorState;
}

// 野兽行为状态
export interface BeastBehaviorState {
  currentMode: 'idle' | 'wander' | 'approach' | 'attack' | 'retreat';
  lastTargetChange: number;
  attackCooldown: number;
  specialCooldown: number;
}

// 野兽技能
export interface BeastAbility {
  id: number;
  name: string;
  cooldown: number;
  currentCooldown: number;
  damage: number;
  range: number;
  effect?: string;
}

// 宠物状态
export interface PetState {
  id: string;
  type: string;
  level: number;
  stats: Stats;
  ability: PetAbility;
  isActive: boolean;
}

// 宠物技能
export interface PetAbility {
  id: number;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  effect: string;
  magnitude: number;
}

// 物品状态
export interface ItemState {
  id: string;
  name: string;
  type: string;
  quality?: number;
  quantity: number;
  value: number;
  effect?: string;
  usable: boolean;
}

// 效果状态
export interface EffectState {
  id: string;
  type: string;
  duration: number;
  remainingTime: number;
  magnitude: number;
  source: string;
}

// 库存状态
export interface InventoryState {
  items: ItemState[];
  maxCapacity: number;
  gold: number;
}

// 天赋状态
export interface TalentState {
  availablePoints: number;
  usedPoints: number;
  highestLevel: number;
  trees: {
    [key: string]: TalentTreeState;
  };
}

// 天赋树状态
export interface TalentTreeState {
  id: string;
  name: string;
  talents: TalentNodeState[];
}

// 天赋节点状态
export interface TalentNodeState {
  id: number;
  name: string;
  description: string;
  tier: number;
  maxLevel: number;
  currentLevel: number;
  effect: string;
  currentEffect: string;
  prerequisite?: {
    id: number;
    points: number;
  };
}

// 技能状态
export interface SkillState {
  id: number;
  name: string;
  description: string;
  type: string;
  targetType: 'single' | 'area' | 'line' | 'cross' | 'global' | 'beast';
  category: string;
  cooldown: number;
  currentCooldown: number;
  magicCost: number;
  isSelected: boolean;
}

// 赛季状态
export interface SeasonState {
  currentSeason: number;
  remainingTime: number;
  players: PlayerRankingState[];
  currentPlayerRank: number;
}

// 玩家排名状态
export interface PlayerRankingState {
  id: string;
  name: string;
  avatar: string;
  score: number;
  rank: number;
  reward: string;
} 