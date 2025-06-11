import { IStats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';
/**
 * 作物类
 * 表示可以种植在地块上的农作物，具有生长、收获等功能
 * 作物需要浇水才能生长，生长到成熟阶段后可以收获
 */
export class Crop {
  id: string;                   // 作物唯一标识符
  public quality: number;       // 作物品质，影响收获价值和属性
  public isWatered: boolean;    // 作物是否已浇水
  public stats: IStats;          // 作物属性（生命值、防御等，生命值即为生长度）
  private lastHealthRegenTime: number; // 上次血量恢复的时间戳
  
  // 护盾相关属性
  public hasShield: boolean;    // 是否拥有护盾
  public shieldExpirationTime: number; // 护盾过期时间戳

  /**
   * 创建一个新的作物实例
   * @param quality 作物品质，影响成熟后的价值和收获量
   * @param slotLevel 地块等级，影响生长速率，等级越高生长越快
   * @param initialHealth 初始生命值/生长度，默认为1
   */
  constructor(quality: number, initialHealth: number = 1) {
    this.id = uuidv4();
    this.quality = quality;
    this.isWatered = false;

    // 作物的基本属性，根据品质提升
    const maxHealth = 100; // 最大生长度为100
    this.stats = {
      health: initialHealth, // 初始生长度设置为1或指定值
      maxHealth: maxHealth,
      defense: quality * 2
    };

    this.lastHealthRegenTime = Date.now();
    
    // 初始化护盾状态
    this.hasShield = false;
    this.shieldExpirationTime = 0;
  }

  /**
   * 更新作物状态，恢复生命值（生长度）
   * @param deltaTime 时间间隔（秒）
   * @param healthRegenRate 生命值恢复速率（每秒）
   */
  update(deltaTime: number, healthRegenRate: number = 0): void {
    // 更新护盾状态
    this.updateShieldStatus();
    
    // 处理生长度恢复
    if (this.isWatered && healthRegenRate > 0 && this.stats.health < this.stats.maxHealth) {
      // 计算恢复量
      const healthIncrease = deltaTime * healthRegenRate;
      const oldHealth = this.stats.health;
      this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + healthIncrease);

      // 更新生长阶段 (0-4)
      const previousStage = this.getGrowthStage(oldHealth);
      const newStage = this.getGrowthStage(this.stats.health);

      // 如果阶段变化，更新属性
      if (previousStage !== newStage) {
        this.updateStats();
      }
    }
  }

  /**
   * 恢复作物生命值（生长度）
   * @param healthRegenRate 生命值恢复速率（每秒）
   * @returns 实际恢复的血量，如果没有恢复则返回0
   */
  regenerateHealth(healthRegenRate: number): number {
    if (healthRegenRate <= 0 || this.stats.health >= this.stats.maxHealth) {
      return 0;
    }

    const currentTime = Date.now();
    const deltaTime = (currentTime - this.lastHealthRegenTime) / 1000; // 转换为秒
    this.lastHealthRegenTime = currentTime;

    // 计算恢复量
    const healthBefore = this.stats.health;
    const healthIncrease = deltaTime * healthRegenRate;
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + healthIncrease);

    // 更新生长阶段
    const previousStage = this.getGrowthStage(healthBefore);
    const newStage = this.getGrowthStage(this.stats.health);

    // 如果阶段变化，更新属性
    if (previousStage !== newStage) {
      this.updateStats();
    }

    // 返回实际恢复的血量
    const actualRegenAmount = this.stats.health - healthBefore;
    return actualRegenAmount > 0.01 ? Math.round(actualRegenAmount) : 0;
  }



  /**
   * 使作物受到伤害（如野兽攻击）
   * 伤害会受到作物防御值的减免，护盾会完全阻挡下一次攻击
   * @param damage 原始伤害量
   * @param tileIndex 可选的地块索引，用于护盾破碎特效
   * @returns 实际受到的伤害量
   */
  takeDamage(damage: number, tileIndex?: number): number {
    // 检查护盾状态
    this.updateShieldStatus();
    
    // 如果有护盾，完全阻挡这次攻击
    if (this.hasShield) {
      this.hasShield = false;
      this.shieldExpirationTime = 0;
      
      // 如果提供了地块索引，可以在这里触发护盾破碎特效
      if (tileIndex !== undefined) {
        console.log(`护盾被触发: 地块${tileIndex}的作物护盾阻挡了${damage}点伤害`);
      }
      
      return 0; // 护盾完全阻挡伤害
    }
    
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
    return this.stats.health;
  }

  /**
   * 获取作物当前的生长阶段
   * @param health 可选，指定的生命值，默认使用当前生命值
   * @returns 生长阶段（0-4）
   */
  getGrowthStage(health?: number): number {
    const currentHealth = health !== undefined ? health : this.stats.health;
    return Math.min(4, Math.floor(currentHealth / 25));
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
   * 随着生长，作物的防御值会提升
   * 私有方法，在生长阶段变化时自动调用
   */
  private updateStats(): void {
    // 增加防御
    this.stats.defense = this.quality * 2 + this.getGrowthStage();
  }

  /**
   * 是否果实状态
   */
  isFruit(): boolean {
    return this.stats.health >= this.stats.maxHealth;
  }

  /**
   * 给作物添加护盾
   * @param duration 护盾持续时间（秒）
   */
  giveShield(duration: number): void {
    this.hasShield = true;
    this.shieldExpirationTime = Date.now() + (duration * 1000);
  }

  /**
   * 移除护盾
   */
  removeShield(): void {
    this.hasShield = false;
    this.shieldExpirationTime = 0;
  }

  /**
   * 更新护盾状态，检查护盾是否过期
   */
  updateShieldStatus(): void {
    if (this.hasShield && Date.now() > this.shieldExpirationTime) {
      this.removeShield();
    }
  }

  /**
   * 检查是否有护盾保护
   * @returns 是否有有效护盾
   */
  hasValidShield(): boolean {
    this.updateShieldStatus();
    return this.hasShield;
  }
}