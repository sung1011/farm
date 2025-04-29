// 游戏常量定义

// 地块类型常量
export enum TileType {
  EMPTY = 'empty',
  WEED = 'weed',
  GROWING_CROP = 'growing_crop',
  MATURE_CROP = 'mature_crop',
  SPRING = 'spring',
  BOMB = 'bomb',
  RELIC = 'relic',
}

// 物品类型常量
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
  // 基础类型（兼容index.d.ts的定义）
  WOLF = 'wolf',
  BEAR = 'bear',
  SPIDER = 'spider',
  SNAKE = 'snake',
  
  // 基础野兽
  RAT = 'rat',                  // 田鼠
  BOAR = 'boar',                // 野猪
  FOX = 'fox',                  // 狐狸
  RABBIT = 'rabbit',            // 野兔
  CHICKEN = 'chicken',          // 山鸡
  WILD_CAT = 'wildCat',         // 草原猫
  
  // 中级野兽
  WATER_BIRD = 'waterBird',     // 水鸟
  SCORPION = 'scorpion',        // 蝎子
  GOAT = 'goat',                // 山羊
  BAT = 'bat',                  // 蝙蝠
  
  // 精英野兽
  BEAR_KING = 'bearKing',       // 森林熊王
  GHOST_OWL = 'ghostOwl',       // 幽灵猫头鹰
  SQUIRREL_PACK = 'squirrelPack', // 野松鼠群
  ANCIENT_TURTLE = 'ancientTurtle', // 远古乌龟
  PEACOCK = 'peacock',          // 华丽孔雀
  
  // 传说野兽
  ANCIENT_BULL = 'ancientBull', // 远古公牛
  MOON_DEER = 'moonDeer',       // 月光鹿
  FIRE_BIRD = 'fireBird',       // 火鸟王
  DRAGON = 'dragon',            // 古龙
  TREE_SPIRIT = 'treeSpirit',   // 魔树精
}

// 宠物类型常量
export enum PetType {
  // 基础类型（兼容index.d.ts的定义）
  DOG = 'dog',
  CAT = 'cat',
  RABBIT = 'rabbit',
  BIRD = 'bird',
  
  // 农场助手类宠物
  DILIGENT_DOG = 'diligentDog',       // 勤劳小狗
  GARDENER_RABBIT = 'gardenerRabbit', // 园丁兔子
  WEATHER_DUCK = 'weatherDuck',       // 天气鸭
  FERTILIZER_CAT = 'fertilizerCat',   // 肥料猫
  WATER_MOUSE = 'waterMouse',         // 水桶鼠
  SEED_SQUIRREL = 'seedSquirrel',     // 种子松鼠
  GUARDIAN_BIRD = 'guardianBird',     // 看护鸟
  BASKET_BEAR = 'basketBear',         // 果篮熊
  SOIL_WORM = 'soilWorm',             // 土壤蚯蚓
  COMPASS_BEE = 'compassBee',         // 指南针蜜蜂
  
  // 守卫战斗类宠物
  SHIELD_HEDGEHOG = 'shieldHedgehog', // 护盾刺猬
  BATTLE_ROOSTER = 'battleRooster',   // 战斗公鸡
  ARCHER_FOX = 'archerFox',           // 弓箭狐狸
  ALARM_DOG = 'alarmDog',             // 警报犬
  HEALING_PIGEON = 'healingPigeon',   // 治疗鸽子
  TACTICAL_OWL = 'tacticalOwl',       // 战术猫头鹰
  
  // 特殊能力类宠物
  EXPLORER_SQUIRREL = 'explorerSquirrel', // 探险松鼠
  DECOR_PEACOCK = 'decorPeacock',     // 装饰孔雀
  FARMING_COW = 'farmingCow',         // 耕作牛
  HARVEST_DEER = 'harvestDeer',       // 收割鹿
  
  // 传说级宠物
  FARM_GOD_COW = 'farmGodCow',        // 农神牛
  WATER_GOD_WHALE = 'waterGodWhale',  // 水神鲸
  EARTH_GOD_PIG = 'earthGodPig',      // 大地神猪
  WAR_GOD_TIGER = 'warGodTiger',      // 战神虎
  WISDOM_GOD_MONKEY = 'wisdomGodMonkey', // 智慧神猴
}

// 游戏模式常量
export enum GameMode {
  // 兼容index.d.ts的定义
  PLANTING = 'planting',
  INVENTORY = 'inventory',
  
  // 原有定义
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
  MAGIC_REGEN_RATE: 10, // 魔力恢复速率（每秒）
  MAX_MAGIC: 100, // 最大魔力值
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