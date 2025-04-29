// 地块类型枚举
export enum TileType {
  EMPTY = 'empty',
  WEED = 'weed',
  GROWING_CROP = 'growing_crop',
  MATURE_CROP = 'mature_crop',
  ITEM = 'item',
  BEAST = 'beast'
}

// 物品类型枚举
export enum ItemType {
  SEED = 'seed',
  FERTILIZER = 'fertilizer',
  TOOL = 'tool',
  WATER_POT = 'waterPot',
  PET = 'pet',
  EXPLOSIVE = 'explosive',
  POTION = 'potion',
  RELIC = 'relic',
  FRUIT = 'fruit'
}

// 地块接口
export interface Tile {
  id: string;
  index: number;
  type: TileType | undefined;
  crop: Crop | null;
  item: {
    type: ItemType;
    [key: string]: any;
  } | null;
  beast: Beast | null;
  pet: Pet | null;
  stats: Stats;
  effects: Effect[];
  isLocked: boolean;
  level: number;
  experience: number;
  experienceToNextLevel: number;
  growth: number;
  growthStage: number;
}

// 作物接口
export interface Crop {
  quality: number;
  growth: number;
  maxGrowth: number;
  health: number;
  maxHealth: number;
  waterLevel: number;
  effects?: Effect[];
}

// 野兽类型枚举
export enum BeastType {
  WOLF = 'wolf',
  BEAR = 'bear',
  SPIDER = 'spider',
  SNAKE = 'snake'
}

// 野兽接口
export interface Beast {
  id: string;
  type: BeastType;
  health: number;
  maxHealth: number;
  attackPower: number;
  speed: number;
  position: number;
  effects: Effect[];
  specialAbilities: SpecialAbility[];
}

// 特殊能力接口
export interface SpecialAbility {
  name: string;
  cooldown: number;
  currentCooldown: number;
}

// 效果接口
export interface Effect {
  id: string;
  type: string;
  duration: number;
  remainingTime: number;
  magnitude: number;
  source: string;
}

// 物品接口
export interface Item {
  id: string;
  name: string;
  type: string;
  quality?: number;
  quantity: number;
  icon: string;
  description: string;
}

// 宠物类型枚举
export enum PetType {
  DOG = 'dog',
  CAT = 'cat',
  RABBIT = 'rabbit',
  BIRD = 'bird'
}

// 宠物接口
export interface Pet {
  type: PetType;
  level: number;
  abilities: PetAbility[];
}

// 宠物能力接口
export interface PetAbility {
  name: string;
  description: string;
  effect: (gameState: GameState) => void;
}

// 玩家接口
export interface Player {
  name: string;
  level: number;
  gold: number;
  score: number;
  staminaMax: number;
  staminaCurrent: number;
  talentPoints: number;
}

// 游戏模式枚举
export enum GameMode {
  PLANTING = 'planting',
  BATTLE = 'battle',
  MARKET = 'market',
  INVENTORY = 'inventory'
}

// 消息接口
export interface Message {
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: number;
}

// 游戏状态接口
export interface GameState {
  player: Player;
  farm: {
    tiles: Tile[];
    size: number;
    maxCrops: number;
    activeCrops: number;
    level: number;
  };
  inventory: {
    items: Record<string, any>;
  };
  beasts: Record<string, Beast>;
  pets: {
    owned: Record<string, Pet>;
    active: PetType | null;
  };
  battle: {
    inProgress: boolean;
    timer: number;
    victory: boolean;
  };
  talents: {
    availablePoints: number;
    usedPoints: number;
    trees: Record<string, TalentTree>;
  };
  season: {
    current: string;
    timeRemaining: number;
    leaderboard: LeaderboardEntry[];
  };
  ui: {
    currentMode: GameMode;
    activePanel: string | null;
    messages: Message[];
  };
  score: number;
  gold: number;
  level: number;
  mode: GameMode;
  day: number;
  isPaused: boolean;
  lastUpdateTimestamp: number;
}

// 天赋树接口
export interface TalentTree {
  name: string;
  talents: Talent[];
}

// 天赋接口
export interface Talent {
  id: number;
  name: string;
  description: string;
  tier: number;
  maxLevel: number;
  currentLevel: number;
  currentEffect: string;
  prerequisite?: {
    id: number;
    points: number;
  };
}

// 排行榜条目接口
export interface LeaderboardEntry {
  rank: number;
  name: string;
  level: number;
  reward: string;
}

// 操作类型
export interface Action {
  type: string;
  payload?: any;
}

// 基础类型定义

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

// 属性类型
export interface Stats {
  health: number;
  maxHealth: number;
  attack?: number;
  defense?: number;
  level?: number;
  experience?: number;
}

// 实体基础类型
export interface EntityBase {
  id: string;
  type: string;
  position?: Position;
  stats?: Stats;
}

// 资源类型
export interface Resource {
  id: string;
  type: 'image' | 'sound' | 'json' | 'other';
  url: string;
  data?: any;
}

// 配置类型
export interface GameConfig {
  gridSize: number;
  tileSize: number;
  initialGold: number;
  initialHealth: number;
  seasonDuration: number; // 以秒为单位
  difficultyLevel: number;
}

// 用户交互事件
export interface GameEvent {
  type: string;
  payload?: any;
  timestamp?: number;
}

// 游戏状态接口，用于 GameStore
export interface GameStateInterface {
  player: {
    name: string;
    level: number;
    gold: number;
    score: number;
    staminaMax: number;
    staminaCurrent: number;
    talentPoints: number;
  };
  farm: {
    level: number;
    tiles: Tile[];
  };
  beasts: { [id: string]: Beast };
  inventory: {
    items: { [id: string]: Item };
  };
  battle: {
    inProgress: boolean;
    timer: number;
    victory: boolean;
  };
  ui: {
    currentMode: GameMode;
    activePanels: string[];
  };
  mode: GameMode;
  gold: number;
  score: number;
  level: number;
  day: number;
  season: string;
  pets: {
    owned: { [id: string]: any };
  };
} 