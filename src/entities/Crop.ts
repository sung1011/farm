import { IStats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';
/**
 * 不同水壶类型的生长加成系数
 * 用于浇水时提升作物生长速度
 */
const WATER_BOOST = {
  '普通水壶': 1,    // 基础增长率
  '优质水壶': 1.5,  // 增长率提升50%
  '高级水壶': 2,    // 增长率提升100%
  '超级水壶': 3     // 增长率提升200%
};

/**
 * 作物类
 * 表示可以种植在地块上的农作物，具有生长、收获等功能
 * 作物需要浇水才能生长，生长到成熟阶段后可以收获
 */
export class Crop {
  id: string;                   // 作物唯一标识符
  public quality: number;       // 作物品质，影响收获价值和属性
  public growthProgress: number; // 作物生长进度（0-100）
  public growthRate: number;    // 作物生长速率，受品质和地块等级影响
  public isWatered: boolean;    // 作物是否已浇水
  public stats: IStats;          // 作物属性（生命值、防御等）
  private lastHealthRegenTime: number; // 上次血量恢复的时间戳
  
  /**
   * 创建一个新的作物实例
   * @param quality 作物品质，影响成熟后的价值和收获量，品质越高生长越慢
   * @param slotLevel 地块等级，影响生长速率，等级越高生长越快
   * @param initialHealth 初始生命值，默认为1
   */
  constructor(quality: number, slotLevel: number = 1, initialHealth: number = 1) {
    this.id = uuidv4();
    this.quality = quality;
    this.growthProgress = 0;
    
    // 根据品质和地块等级调整生长速率
    // 品质越高生长越慢，但地块等级可以加速
    this.growthRate = (1 / quality) * (1 + (slotLevel - 1) * 0.1);
    
    this.isWatered = false;
    
    // 作物的基本属性，根据品质提升
    const maxHealth = 50 + quality * 10;
    this.stats = {
      health: initialHealth, // 初始血量设置为1或指定值
      maxHealth: maxHealth,
      defense: quality * 2
    };
    
    this.lastHealthRegenTime = Date.now();
  }
  
  /**
   * 更新作物状态，推进生长进度和恢复生命值
   * @param deltaTime 时间间隔（秒）
   * @param healthRegenRate 生命值恢复速率（每秒）
   */
  update(deltaTime: number, healthRegenRate: number = 0): void {
    // 处理生长
    if (this.isWatered) {
      // 计算生长进度
      this.growthProgress += deltaTime * this.growthRate;
      
      // 更新生长阶段 (0-4)
      const previousStage = this.getGrowthStage();
      const newStage = this.getGrowthStage();
      
      // 如果阶段变化，更新属性
      if (previousStage !== newStage) {
        this.updateStats();
      }
    }
    
    // 处理血量恢复
    if (healthRegenRate > 0 && this.stats.health < this.stats.maxHealth) {
      // 计算恢复量
      const healthIncrease = deltaTime * healthRegenRate;
      this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + healthIncrease);
    }
  }
  
  /**
   * 恢复作物生命值
   * @param healthRegenRate 生命值恢复速率（每秒）
   * @returns 是否发生了血量变化
   */
  regenerateHealth(healthRegenRate: number): boolean {
    if (healthRegenRate <= 0 || this.stats.health >= this.stats.maxHealth) {
      return false;
    }
    
    const currentTime = Date.now();
    const deltaTime = (currentTime - this.lastHealthRegenTime) / 1000; // 转换为秒
    this.lastHealthRegenTime = currentTime;
    
    // 计算恢复量
    const healthBefore = this.stats.health;
    const healthIncrease = deltaTime * healthRegenRate;
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + healthIncrease);
    
    // 返回是否有变化
    return Math.abs(this.stats.health - healthBefore) > 0.01;
  }
  
  /**
   * 给作物浇水，使其能够生长
   * 不同类型的水壶会提供不同的生长加成
   * @param waterType 水壶类型，影响水分增加效果
   */
  water(waterType: keyof typeof WATER_BOOST = '普通水壶'): void {
    this.isWatered = true;
    
    // 应用水壶加成
    const boost = WATER_BOOST[waterType] || WATER_BOOST['普通水壶'];
    
    // 立即提升一些生长进度
    const instantGrowth = 5 * boost;
    this.growthProgress += instantGrowth;
    
    // 更新生长阶段 (0-4)
    const previousStage = this.getGrowthStage();
    const newStage = this.getGrowthStage();
    
    // 如果阶段变化，更新属性
    if (previousStage !== newStage) {
      this.updateStats();
    }
  }
  
  /**
   * 使作物受到伤害（如野兽攻击）
   * 伤害会受到作物防御值的减免
   * @param damage 原始伤害量
   * @returns 实际受到的伤害量
   */
  takeDamage(damage: number): number {
    // 应用防御减伤
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));
    this.stats.health = Math.max(0, this.stats.health - reducedDamage);
    return reducedDamage;
  }
  
  /**
   * 获取作物当前的生长进度百分比
   * 用于显示生长进度条和判断是否成熟
   * @returns 生长进度百分比（0-100）
   */
  getGrowthProgress(): number {
    return Math.min(100, this.growthProgress);
  }

  /**
   * 获取作物当前的生长阶段
   * @returns 生长阶段（0-4）
   */
  getGrowthStage(): number {
    return Math.min(4, Math.floor(this.growthProgress / 25));
  }
  
  /**
   * 获取作物得分，用于计算收获价值
   * 得分由品质和生长阶段共同决定
   * @returns 作物得分
   */
  getScore(): number {
      return this.quality * this.getGrowthStage();
  }
  
  /**
   * 根据当前生长阶段更新作物属性
   * 随着生长，作物的生命值和防御值会提升
   * 私有方法，在生长阶段变化时自动调用
   */
  private updateStats(): void {
    // 随着生长阶段提升，增加健康值
    const healthIncrease = this.quality * 5 * this.getGrowthStage();
    this.stats.maxHealth = 50 + this.quality * 10 + healthIncrease;
    
    // 不再直接设置当前生命值等于最大生命值
    // 因为我们已经有自动恢复机制，所以让生命值随着时间自然恢复
    
    // 增加防御
    this.stats.defense = this.quality * 2 + this.getGrowthStage();
  }

  /**
   * 是否果实状态
   */
  isFruit(): boolean {
    return this.stats.health > this.stats.maxHealth;
  }
} 