import { Stats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';

// 各种水壶的加成效果
const WATER_BOOST = {
  '普通水壶': 1,    // 基础增长率
  '优质水壶': 1.5,  // 增长率提升50%
  '高级水壶': 2,    // 增长率提升100%
  '超级水壶': 3     // 增长率提升200%
};

/**
 * 作物类
 * 表示可以种植的作物，具有生长、收获等功能
 */
export class Crop {
  id: string;
  public quality: number;
  public growthStage: number;
  public growthProgress: number;
  public growthRate: number;
  public isWatered: boolean;
  public stats: Stats;
  
  /**
   * 构造函数
   * @param quality 作物品质，影响成熟后的价值和收获量
   * @param slotLevel 地块等级，影响生长速率
   */
  constructor(quality: number, slotLevel: number = 1) {
    this.id = uuidv4();
    this.quality = quality;
    this.growthStage = 0;
    this.growthProgress = 0;
    
    // 根据品质和地块等级调整生长速率
    // 品质越高生长越慢，但地块等级可以加速
    this.growthRate = (1 / quality) * (1 + (slotLevel - 1) * 0.1);
    
    this.isWatered = false;
    
    // 作物的基本属性，根据品质提升
    this.stats = {
      health: 50 + quality * 10,
      maxHealth: 50 + quality * 10,
      defense: quality * 2
    };
  }
  
  /**
   * 更新作物状态
   * @param deltaTime 时间间隔（秒）
   */
  update(deltaTime: number): void {
    if (!this.isWatered) {
      return; // 未浇水不生长
    }

    // 计算生长进度
    this.growthProgress += deltaTime * this.growthRate;
    
    // 更新生长阶段 (0-4)
    const previousStage = this.growthStage;
    this.growthStage = Math.min(4, Math.floor(this.growthProgress / 25));
    
    // 如果阶段变化，更新属性
    if (previousStage !== this.growthStage) {
      this.updateStats();
    }
  }
  
  /**
   * 浇水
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
    const previousStage = this.growthStage;
    this.growthStage = Math.min(4, Math.floor(this.growthProgress / 25));
    
    // 如果阶段变化，更新属性
    if (previousStage !== this.growthStage) {
      this.updateStats();
    }
  }
  
  /**
   * 受到伤害
   * @param damage 伤害量
   * @returns 实际受到的伤害量
   */
  takeDamage(damage: number): number {
    // 应用防御减伤
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));
    this.stats.health = Math.max(0, this.stats.health - reducedDamage);
    return reducedDamage;
  }
  
  /**
   * 获取生长进度百分比
   * @returns 生长进度百分比（0-100）
   */
  getGrowthProgress(): number {
    return Math.min(100, this.growthProgress);
  }
  
  /**
   * 获取作物得分（用于计算收获价值）
   * @returns 作物得分
   */
  getScore(): number {
    return this.quality * this.growthStage;
  }
  
  /**
   * 更新作物属性
   */
  private updateStats(): void {
    // 随着生长阶段提升，增加健康值
    const healthIncrease = this.quality * 5 * this.growthStage;
    this.stats.maxHealth = 50 + this.quality * 10 + healthIncrease;
    this.stats.health = this.stats.maxHealth;
    
    // 增加防御
    this.stats.defense = this.quality * 2 + this.growthStage;
  }
} 