/**
 * 游戏配置类
 * 包含游戏的各种配置参数
 */
export class GameConfig {
  // 网格尺寸
  gridRows: number;
  gridCols: number;
  
  // 方块尺寸（像素）
  tileSize: number;
  
  // 初始金币数量
  initialGold: number;
  
  // 初始生命值
  initialHealth: number;
  
  // 赛季持续时间（秒）
  seasonDuration: number;
  
  // 难度级别
  difficultyLevel: number;
  
  // 动物生成概率
  beastSpawnChance: number;
  
  // 杂草生成概率
  weedSpawnChance: number;
  
  // 作物生长间隔（秒）
  cropGrowthInterval: number;
  
  // 最大宠物数量
  maxPets: number;
  
  // 初始解锁的地块数量
  initialUnlockedTiles: number;
  
  // 技能槽位数量
  skillSlots: number;
  
  // 最大魔力值
  maxMagic: number;
  
  // 魔力恢复速率（每秒）
  magicRegenRate: number;
  
  // 初始魔力值
  initialMagic: number;
  
  // 初始水量
  initialWater: number;
  
  // 初始种子数量
  initialSeeds: number;
  
  // 初始农民数量
  initialFarmers: number;
  
  /**
   * 构造函数
   * @param config 可选配置参数对象
   */
  constructor(config?: Partial<GameConfig>) {
    // 设置默认值
    this.tileSize = 80;
    this.gridRows = 9;
    this.gridCols = 6;
    this.initialGold = 100;
    this.initialHealth = 100;
    this.seasonDuration = 86400; // 默认一天
    this.difficultyLevel = 1;
    this.beastSpawnChance = 0.05;
    this.weedSpawnChance = 0.1;
    this.cropGrowthInterval = 5;
    this.maxPets = 5;
    this.initialUnlockedTiles = 9;
    this.skillSlots = 4;
    this.maxMagic = 100;
    this.magicRegenRate = 10;
    this.initialMagic = Math.floor(this.maxMagic / 3);
    this.initialWater = 100;
    this.initialSeeds = 20;
    this.initialFarmers = 10;
    
    // 覆盖默认值
    if (config) {
      Object.assign(this, config);
    }
  }
  
  /**
   * 获取基于难度的参数调整
   * @returns 调整后的配置
   */
  getWithDifficultyAdjustment(): GameConfig {
    const adjustedConfig = { ...this };
    
    // 根据难度级别调整参数
    switch (this.difficultyLevel) {
      case 1: // 简单
        adjustedConfig.beastSpawnChance *= 0.7;
        adjustedConfig.weedSpawnChance *= 0.8;
        adjustedConfig.initialGold = 150;
        adjustedConfig.magicRegenRate *= 1.2;
        adjustedConfig.initialWater = 150;
        adjustedConfig.initialSeeds = 30;
        break;
        
      case 2: // 普通
        // 使用默认值
        break;
        
      case 3: // 困难
        adjustedConfig.beastSpawnChance *= 1.3;
        adjustedConfig.weedSpawnChance *= 1.2;
        adjustedConfig.initialGold = 80;
        adjustedConfig.magicRegenRate *= 0.9;
        adjustedConfig.initialWater = 80;
        adjustedConfig.initialSeeds = 15;
        break;
        
      case 4: // 噩梦
        adjustedConfig.beastSpawnChance *= 1.8;
        adjustedConfig.weedSpawnChance *= 1.5;
        adjustedConfig.initialGold = 50;
        adjustedConfig.magicRegenRate *= 0.8;
        adjustedConfig.initialUnlockedTiles = 4;
        adjustedConfig.initialWater = 60;
        adjustedConfig.initialSeeds = 10;
        break;
    }
    
    return new GameConfig(adjustedConfig);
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