// 游戏常量定义

// 地块类型常量
export enum TileType {
  EMPTY = 'empty',        // 空白地块
  WEED = 'weed',          // 杂草地块
  CROP = 'crop',          // 作物地块
  CORPSE = 'corpse',      // 尸体地块
  BOMB = 'bomb',          // 炸弹地块
  SPRING = 'spring',      // 水源地块
  RELIC = 'relic',        // 遗迹地块
}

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

// 地块颜色配置
export const TileColors = {
  [TileType.EMPTY]: {
    background: '#F6F2E9',    // 淡米色
    border: '#D4C4A8',        // 深米色边框
    accent: '#E8C07D'         // 金色装饰
  },
  [TileType.WEED]: {
    background: '#AEC3B0',    // 柔和青绿
    border: '#8DA598',        // 深青绿边框
    accent: '#6A8D73'         // 自然绿色装饰
  },
  [TileType.CROP]: {
    background: '#D8E2CF',    // 淡绿色
    border: '#A8B59E',        // 橄榄绿边框
    accent: '#6A8D73'         // 自然绿色装饰
  },
  [TileType.CORPSE]: {
    background: '#D4C4A8',    // 暗淡土色
    border: '#A89B85',        // 棕色边框
    accent: '#8B7355'         // 深棕色装饰
  },
  [TileType.BOMB]: {
    background: '#F9C096',    // 暖橙色
    border: '#E8AD8B',        // 深橙色边框
    accent: '#E35D5B'         // 红色装饰
  },
  [TileType.SPRING]: {
    background: '#95C1D5',    // 淡蓝色
    border: '#7299AA',        // 深蓝色边框
    accent: '#74A4BA'         // 水蓝色装饰
  },
  [TileType.RELIC]: {
    background: '#D7C2EF',    // 淡紫色
    border: '#B39DD1',        // 深紫色边框
    accent: '#9C4DCC'         // 魔法紫色装饰
  }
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
  TELEPORT_SQUIRREL = 'teleportSquirrel', // 传送松鼠
  LIGHT_BUTTERFLY = 'lightButterfly', // 光照蝴蝶
  MOON_FIREFLY = 'moonFirefly',       // 月光萤火虫
  TIME_TURTLE = 'timeTurtle',         // 时间乌龟
  RAIN_FROG = 'rainFrog',             // 雨水青蛙
  TRANSPORT_DONKEY = 'transportDonkey', // 运输驴
  PEST_TOAD = 'pestToad',             // 驱虫蟾蜍
  GOLD_MOUSE = 'goldMouse',           // 金币老鼠
  FARM_TOOL_PIG = 'farmToolPig',      // 农具猪

  // 守卫战斗类宠物
  SHIELD_HEDGEHOG = 'shieldHedgehog', // 护盾刺猬
  BATTLE_ROOSTER = 'battleRooster',   // 战斗公鸡
  ARCHER_FOX = 'archerFox',           // 弓箭狐狸
  ALARM_DOG = 'alarmDog',             // 警报犬
  HEALING_PIGEON = 'healingPigeon',   // 治疗鸽子
  TACTICAL_OWL = 'tacticalOwl',       // 战术猫头鹰
  PROTECTION_TURTLE = 'protectionTurtle', // 防护乌龟
  POISON_SCORPION = 'poisonScorpion', // 毒刺蝎子
  LIGHTNING_GOAT = 'lightningGoat',   // 雷电羊
  FIRE_LIZARD = 'fireLizard',         // 火焰蜥蜴
  ICEBERG_PENGUIN = 'icebergPenguin', // 寒冰企鹅
  REBOUND_PANGOLIN = 'reboundPangolin', // 反弹穿山甲
  TAUNT_BADGER = 'tauntBadger',       // 嘲讽獾
  HEALING_HUMMINGBIRD = 'healingHummingbird', // 治疗蜂鸟
  RAGE_LION = 'rageLion',             // 狂暴狮子
  COMBO_MONKEY = 'comboMonkey',       // 连击猴子
  CRITICAL_LYNX = 'criticalLynx',     // 暴击猞猁
  ENERGY_PARROT = 'energyParrot',     // 能量鹦鹉
  SCOUT_FALCON = 'scoutFalcon',       // 斥候隼
  MORALE_FOX = 'moraleFox',           // 士气狐狸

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

// 奖励常量
export const Rewards = {
  CLEAR_WEED: 1, // 清除杂草奖励金币
  HARVEST_CROP: [0, 2, 5, 10, 20, 50], // 收获作物奖励金币（按品质）
  KILL_BEAST: 10, // 击杀野兽奖励金币
  LEVEL_COMPLETE: 50, // 完成关卡奖励金币
};