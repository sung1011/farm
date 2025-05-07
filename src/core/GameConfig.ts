/**
 * 游戏配置类
 * 包含游戏的各种配置参数
 */
export class GameConfig {
  // 网格尺寸
  gridRows: number = 6;
  gridCols: number = 6;
  
  // 初始金币数量
  initialGold: number = 100;
  
  // 初始生命值
  initialHealth: number = 100;
  
  // 赛季持续时间（秒）
  seasonDuration: number = 86400; // 默认一天
  
  // 杂草清理时间系数（每点血量多少毫秒）
  weedClearTimePerHealth: number = 100; // 每点血量需要100毫秒
  
  // 作物收获金币基础值（每点品质给予的金币）
  cropHarvestCoinBase: number = 5; // 每点品质给予5个金币
  
  // 物品掉落相关概率参数
  seedDropBaseChance: number = 0.5;      // 种子掉落基础概率
  springDropBaseChance: number = 0.3;    // 泉水掉落基础概率
  bombDropChance: number = 0.2;          // 炸弹掉落概率
  springWaterAmount: number = 10;        // 泉水提供的水量
  
  // 杂草生成检查间隔（毫秒）
  weedCheckInterval: number = 5000; // 每秒检查一次杂草生成
  
  // 作物生长间隔（秒）
  cropGrowthInterval: number = 5;
  
  // 作物初始血量
  cropInitialHealth: number = 1;
  
  // 作物血量自动恢复相关
  cropHealthRegenEnabled: boolean = true; // 是否启用作物血量自动恢复
  cropHealthRegenRate: number = 0.05;     // 每秒恢复的血量
  cropHealthRegenInterval: number = 1000; // 恢复检查间隔（毫秒）
  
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
  initialSeeds: number = 20;
  
  // 初始农民数量
  initialFarmers: number = 10;
  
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