import { IStats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';
/**
 * 作物类
 * 表示可以种植在地块上的农作物，具有独立的生命值（HP）与生长进度（Growth）
 * 生命值用于抗住野兽攻击，生长进度达到100%后成熟为可收获果实
 */
export class Crop {
  id: string;                     // 作物唯一标识符
  public quality: number;         // 作物品质，影响收获价值和属性
  public isWatered: boolean;      // 作物是否已浇水
  public stats: IStats;           // 作物战斗属性（生命值、最大生命值、防御等）
  public growth: number;          // 当前生长进度（0-maxGrowth）
  public maxGrowth: number;       // 成熟所需生长进度
  public lastHealedAt: number;    // 最近一次受到治疗的时间戳（毫秒）
  private lastGrowthTime: number; // 上次生长计算的时间戳
  
  // 护盾相关属性
  public hasShield: boolean;      // 是否拥有护盾
  public shieldExpirationTime: number; // 护盾过期时间戳

  /**
   * 创建一个新的作物实例
   * @param quality 作物品质，影响成熟后的价值和收获量
   * @param initialHealth 初始生命值，默认为100（种下即满血）
   * @param initialGrowth 初始生长进度，默认为0
   */
  constructor(quality: number, initialHealth: number = 100, initialGrowth: number = 0) {
    this.id = uuidv4();
    this.quality = quality;
    this.isWatered = false;

    const maxHealth = 100;
    const clampedHealth = Math.min(maxHealth, Math.max(1, initialHealth));
    this.stats = {
      health: clampedHealth,
      maxHealth: maxHealth,
      defense: quality * 2
    };

    this.maxGrowth = 100;
    this.growth = Math.min(this.maxGrowth, Math.max(0, initialGrowth));
    this.lastHealedAt = 0;
    this.lastGrowthTime = Date.now();
    
    this.hasShield = false;
    this.shieldExpirationTime = 0;
  }

  /**
   * 获取当前血量百分比（0-100）
   */
  getHealthPercentage(): number {
    if (this.stats.maxHealth <= 0) return 0;
    return Math.max(0, Math.min(100, (this.stats.health / this.stats.maxHealth) * 100));
  }

  /**
   * 根据当前血量比例获取生长速度倍率（血量与生长软联动）
   * - HP >= 80%: 健康加速 1.2x
   * - 30% <= HP < 80%: 正常速度 1.0x
   * - HP < 30%: 重伤萎靡 0.25x
   */
  getHealthGrowthMultiplier(): number {
    const hpPercent = this.getHealthPercentage();
    if (hpPercent >= 80) return 1.2;
    if (hpPercent >= 30) return 1.0;
    return 0.25;
  }

  /**
   * 更新作物状态
   */
  update(deltaTime: number, baseGrowthRate: number = 0): void {
    this.updateShieldStatus();
    if (baseGrowthRate > 0 && !this.isFruit()) {
      this.advanceGrowth(baseGrowthRate, deltaTime);
    }
  }

  /**
   * 推进作物生长进度（应用血量健康度软联动）
   */
  advanceGrowth(baseGrowthRate: number, deltaSeconds?: number): number {
    this.updateShieldStatus();

    const currentTime = Date.now();
    const dt = deltaSeconds !== undefined
      ? Math.max(0, deltaSeconds)
      : Math.max(0, (currentTime - this.lastGrowthTime) / 1000);
    this.lastGrowthTime = currentTime;

    if (baseGrowthRate <= 0 || this.growth >= this.maxGrowth || this.stats.health <= 0) {
      return 0;
    }

    const multiplier = this.getHealthGrowthMultiplier();
    const growthIncrease = dt * baseGrowthRate * multiplier;
    return this.addGrowth(growthIncrease);
  }

  /**
   * 直接增加作物生长进度（用于自动生长、加速技能或溢出治疗转化）
   */
  addGrowth(amount: number): number {
    if (amount <= 0 || this.growth >= this.maxGrowth) {
      return 0;
    }

    const growthBefore = this.growth;
    const previousStage = this.getGrowthStage(growthBefore);
    this.growth = Math.min(this.maxGrowth, this.growth + amount);
    const newStage = this.getGrowthStage(this.growth);

    if (previousStage !== newStage) {
      this.updateStats();
    }

    return this.growth - growthBefore;
  }

  /**
   * 治疗作物生命值，并将溢出治疗按比例转化为少量生长进度
   */
  heal(amount: number, overhealToGrowthRatio: number = 0.12): {
    actualHeal: number;
    overhealGrowth: number;
    becameMature: boolean;
  } {
    if (amount <= 0) {
      return { actualHeal: 0, overhealGrowth: 0, becameMature: false };
    }

    const wasFruit = this.isFruit();
    const oldHealth = this.stats.health;
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + amount);
    const actualHeal = this.stats.health - oldHealth;

    const overflow = Math.max(0, amount - actualHeal);
    const overhealGrowth = overflow > 0 && overhealToGrowthRatio > 0 && !this.isFruit()
      ? this.addGrowth(overflow * overhealToGrowthRatio)
      : 0;

    if (actualHeal > 0 || overhealGrowth > 0) {
      this.lastHealedAt = Date.now();
    }

    return {
      actualHeal,
      overhealGrowth,
      becameMature: !wasFruit && this.isFruit()
    };
  }

  /**
   * 兼容旧方法名：改为推进生长进度
   */
  regenerateHealth(baseGrowthRate: number): number {
    return this.advanceGrowth(baseGrowthRate);
  }

  /**
   * 使作物受到伤害（如野兽攻击）
   */
  takeDamage(damage: number, tileIndex?: number): number {
    this.updateShieldStatus();
    
    if (this.hasShield) {
      this.hasShield = false;
      this.shieldExpirationTime = 0;
      if (tileIndex !== undefined) {
        console.log(`护盾被触发: 地块${tileIndex}的作物护盾阻挡了${damage}点伤害`);
      }
      return 0;
    }
    
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));
    this.stats.health = Math.max(0, this.stats.health - reducedDamage);
    return reducedDamage;
  }

  /**
   * 获取作物当前的生长进度百分比（0-100）
   */
  getGrowthProgress(): number {
    if (this.maxGrowth <= 0) return 100;
    return Math.max(0, Math.min(100, (this.growth / this.maxGrowth) * 100));
  }

  /**
   * 获取作物当前的生长阶段（0-3）
   */
  getGrowthStage(growth?: number): number {
    const percent = growth !== undefined
      ? Math.max(0, Math.min(100, (growth / this.maxGrowth) * 100))
      : this.getGrowthProgress();
    if (percent >= 100) return 3;
    if (percent >= 60) return 2;
    if (percent >= 25) return 1;
    return 0;
  }

  getScore(): number {
    return this.quality * (this.getGrowthStage() + 1);
  }

  private updateStats(): void {
    this.stats.defense = this.quality * 2 + this.getGrowthStage();
  }

  /**
   * 是否成熟为可收获果实状态（仅由生长进度决定）
   */
  isFruit(): boolean {
    return this.growth >= this.maxGrowth;
  }

  isInjured(): boolean {
    return this.stats.health < this.stats.maxHealth;
  }

  isCritical(): boolean {
    return this.getHealthPercentage() < 30;
  }

  /**
   * 判断当前是否应展示底部高对比血条（满血安全时隐藏）
   */
  shouldShowHealthBar(
    inDangerZone: boolean,
    now: number = Date.now(),
    healDisplayDurationMs: number = 1500
  ): boolean {
    if (this.stats.health < this.stats.maxHealth) {
      return true;
    }
    if (inDangerZone) {
      return true;
    }
    if (this.lastHealedAt > 0 && (now - this.lastHealedAt) < healDisplayDurationMs) {
      return true;
    }
    return false;
  }

  giveShield(duration: number): void {
    this.hasShield = true;
    this.shieldExpirationTime = Date.now() + (duration * 1000);
  }

  removeShield(): void {
    this.hasShield = false;
    this.shieldExpirationTime = 0;
  }

  updateShieldStatus(): void {
    if (this.hasShield && Date.now() > this.shieldExpirationTime) {
      this.removeShield();
    }
  }

  hasValidShield(): boolean {
    this.updateShieldStatus();
    return this.hasShield;
  }
}