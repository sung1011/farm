// 游戏常量定义

// 地块类型常量
export enum TileType {
  EMPTY = 'empty',
  WEED = 'weed',
  ITEM = 'item',
  GROWING_CROP = 'growing_crop',
  MATURE_CROP = 'mature_crop',
  BEAST = 'beast',
}

// 物品图标常量
export const ItemIcon = {
  EMPTY: '⬜',
  WEED: '',
  GROWING_CROP: '🌱',
  MATURE_CROP: '🍎',
  SEED: '🌰',
  ANIMAL: '🐰',
  BOMB: '💣',
  WATER: '🚰',
  RELIC: '🏺',
  POTION: '🧪',
  UNKNOWN: '❓',
};

// 种子品质常量
export enum SeedQuality {
  COMMON = 1,
  UNCOMMON = 2,
  RARE = 3,
  EPIC = 4,
  LEGENDARY = 5,
}

// 品质颜色映射
export const QualityColor = {
  1: '#a0a0a0', // 普通 - 灰色
  2: '#209020', // 优质 - 绿色
  3: '#2020d0', // 稀有 - 蓝色
  4: '#d020d0', // 史诗 - 紫色
  5: '#e0a000', // 传说 - 橙色
};

// 野兽类型常量
export enum BeastType {
  WOLF = 'wolf',
  BEAR = 'bear',
  BOAR = 'boar',
  SNAKE = 'snake',
  SPIDER = 'spider',
  RAT = 'rat',
  BAT = 'bat',
  SCORPION = 'scorpion',
}

// 宠物类型常量
export enum PetType {
  DOG = 'dog',
  CAT = 'cat',
  BIRD = 'bird',
  RABBIT = 'rabbit',
  HAMSTER = 'hamster',
}

// 游戏模式常量
export enum GameMode {
  FARMING = 'farming',
  BATTLE = 'battle',
  MARKET = 'market',
  TALENT = 'talent',
}

// 技能类别常量
export enum SkillCategory {
  SINGLE = 'single',
  AREA = 'area',
  CONTROL = 'control',
  SUPPORT = 'support',
}

// 技能目标类型常量
export enum SkillTargetType {
  SINGLE = 'single',
  AREA = 'area',
  LINE = 'line',
  CROSS = 'cross',
  GLOBAL = 'global',
  BEAST = 'beast',
}

// 游戏配置常量
export const GameConfig = {
  GRID_SIZE: 5, // 5x5 网格
  TILE_SIZE: 80, // 每个地块大小（像素）
  INITIAL_GOLD: 100,
  INITIAL_HEALTH: 100,
  MAX_LEVEL: 100,
  SEASON_DURATION: 86400, // 赛季持续时间（秒）
  GROWTH_INTERVAL: 5, // 作物生长间隔（秒）
  WEED_SPAWN_CHANCE: 0.05, // 杂草生成概率
  ITEM_SPAWN_CHANCE: 0.03, // 物品生成概率
  MAGIC_REGEN_RATE: 10, // 魔法恢复速率（每秒）
  MAX_MAGIC: 100, // 最大魔法值
  BATTLE_DURATION: 60, // 战斗持续时间（秒）
  BEAST_SPAWN_INTERVAL: 5, // 野兽生成间隔（秒）
};

// 奖励常量
export const Rewards = {
  CLEAR_WEED: 1, // 清除杂草奖励金币
  HARVEST_CROP: [0, 2, 5, 10, 20, 50], // 收获作物奖励金币（按品质）
  KILL_BEAST: 10, // 击杀野兽奖励金币
  LEVEL_COMPLETE: 50, // 完成关卡奖励金币
}; 