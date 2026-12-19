/**
 * 农场等级详情接口
 */
export interface FarmLevelDetail {
  level: number;
  quality: string;
  color: string;
  fruit: string;
  orders: number;
  coins: number;
  time: string;
  weights: string;
  colorHex: string;
}

/**
 * 游戏配置类
 * 包含游戏的各种配置参数
 */
export class GameConfig {
  // 网格尺寸
  gridRows: number = 6;
  gridCols: number = 6;

  // 初始金币数量
  initialGold: number = 120;

  // 初始生命值
  initialHealth: number = 100;

  // 赛季持续时间（秒）
  seasonDuration: number = 86400; // 默认一天

  // 杂草清理时间系数（每点血量多少毫秒）
  weedClearTimePerHealth: number = 100; // 每点血量需要100毫秒

  // 作物收获金币基础值（每点品质给予的基础金币，随农场等级额外加成）
  cropHarvestCoinBase: number = 12;

  // 物品掉落相关概率参数
  seedDropBaseChance: number = 0.5;      // 种子掉落基础概率

  // 杂草生成检查间隔（毫秒）
  weedCheckInterval: number = 5000; // 每秒检查一次杂草生成

  // 作物生长间隔（秒）
  cropGrowthInterval: number = 5;

  // 作物初始血量（种下即满血，与生长进度解耦）
  cropInitialHealth: number = 100;

  // 作物生长系统配置（独立于血量，受血量健康度软联动）
  cropGrowthEnabled: boolean = true;      // 是否启用作物自动生长
  cropBaseGrowthRate: number = 2.0;       // 基础每秒生长进度（%）
  cropGrowthTickInterval: number = 1000;  // 生长检查间隔（毫秒）
  cropOverhealToGrowthRatio: number = 0.12; // 满血溢出治疗转化为生长进度的比例
  cropHealBarDisplayDuration: number = 1500; // 受治疗后满血血条停留时长（毫秒）

  // 兼容旧配置字段（保留避免外部引用报错）
  cropHealthRegenEnabled: boolean = true;
  cropHealthRegenRate: number = 0.05;
  cropHealthRegenInterval: number = 1000;

  // 最大宠物数量
  maxPets: number = 5;

  // 初始解锁的地块数量
  initialUnlockedTiles: number = 9;

  // 技能槽位数量
  skillSlots: number = 4;

  // 最大魔力值
  maxMagic: number = 100;

  // 魔力恢复速率（每秒）
  magicRegenRate: number = 10;

  // 初始魔力值
  initialMagic: number = 0;

  // 初始水量
  initialWater: number = 100;

  // 初始种子数量
  initialSeeds: number = 15;

  // 初始农民数量
  initialFarmers: number = 10;

  // 农场等级详情配置（平滑休闲成长曲线：前几阶秒级反馈，高阶分钟级沉淀）
  farmLevelDetails: FarmLevelDetail[] = [
    { level: 1, quality: '低级果实', color: '灰色', fruit: '萝卜', orders: 1, coins: 80, time: '10秒', weights: '79,15,5,1', colorHex: '#a0a0a0' },
    { level: 2, quality: '优质果实', color: '绿色', fruit: '西瓜', orders: 2, coins: 150, time: '25秒', weights: '30,40,19,10,1', colorHex: '#209020' },
    { level: 3, quality: '高级果实', color: '蓝色', fruit: '蓝莓', orders: 2, coins: 320, time: '45秒', weights: '10,20,30,19,10,1', colorHex: '#2020d0' },
    { level: 4, quality: '精品果实', color: '紫色', fruit: '葡萄', orders: 3, coins: 600, time: '1分钟', weights: '0,10,20,25,20,10,5', colorHex: '#d020d0' },
    { level: 5, quality: '稀有果实', color: '橙色', fruit: '橙子', orders: 3, coins: 1200, time: '2分钟', weights: '0,0,5,10,20,25,10,5', colorHex: '#e0a000' },
    { level: 6, quality: '珍稀果实', color: '金色', fruit: '柠檬', orders: 4, coins: 2200, time: '3分钟', weights: '0,0,0,5,10,20,25,10,5', colorHex: '#ffd700' },
    { level: 7, quality: '超级果实', color: '红色', fruit: '苹果', orders: 4, coins: 4000, time: '5分钟', weights: '0,0,0,0,5,10,20,25,10,5', colorHex: '#ff0000' },
    { level: 8, quality: '魔法果实', color: '粉色', fruit: '桃子', orders: 4, coins: 7500, time: '7分钟', weights: '0,0,0,0,0,5,10,20,25,10', colorHex: '#ffc0cb' },
    { level: 9, quality: '神奇果实', color: '蓝绿色', fruit: '奇异果', orders: 5, coins: 12000, time: '10分钟', weights: '0,0,0,0,0,0,5,10,20,25,10', colorHex: '#20b2aa' },
    { level: 10, quality: '传说果实', color: '亮金色', fruit: '菠萝', orders: 5, coins: 25000, time: '15分钟', weights: '0,0,0,0,0,0,0,5,10,20,25,10', colorHex: '#ffd700' }
  ];

  /**
   * 构造函数
   * @param config 可选配置参数对象
   */
  constructor(config?: Partial<GameConfig>) {
    // 覆盖默认值
    if (config) {
      Object.assign(this, config);
    }
  }

  /**
   * 获取可解锁地块总数
   * @returns 总地块数
   */
  getTotalTiles(): number {
    return this.gridRows * this.gridCols;
  }

  /**
   * 获取解锁新地块所需的金币
   * @param currentUnlocked 当前已解锁的地块数量
   * @returns 解锁下一块地块所需的金币
   */
  getUnlockCost(currentUnlocked: number): number {
    const base = 50;
    const factor = 1.5;
    const unlockNumber = currentUnlocked - this.initialUnlockedTiles + 1;

    if (unlockNumber <= 0) {
      return 0; // 已经初始解锁的地块不需要花费
    }

    return Math.floor(base * Math.pow(factor, unlockNumber - 1));
  }
}