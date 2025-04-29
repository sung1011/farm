import { Stats } from '../types/index.d';
import { TileType } from '../constants/GameConstants';
import { Crop } from './Crop';
import { IItem, IPet, IBeast } from './entityTypes';
import { v4 as uuidv4 } from 'uuid';

// 定义效果接口
export interface TileEffect {
  id: string;
  type: string;
  duration: number;
  remainingTime: number;
  magnitude: number;
  source: string;
}

export class Tile {
  id: string;
  index: number;
  type: TileType;
  crop: Crop | null;
  item: IItem | null;
  beast: IBeast | null;
  pet: IPet | null;
  stats: Stats;
  effects: TileEffect[];
  isLocked: boolean;
  level: number;
  experience: number;
  experienceToNextLevel: number;
  growth: number;
  growthStage: number;

  constructor(index: number) {
    this.id = uuidv4();
    this.index = index;
    this.type = TileType.EMPTY;
    this.crop = null;
    this.item = null;
    this.beast = null;
    this.pet = null;
    this.stats = {
      health: 100,
      maxHealth: 100,
      attack: 10,
      defense: 5,
      level: 1,
      experience: 0
    };
    this.effects = [];
    this.isLocked = false; // 所有地块都解锁，允许满地杂草
    this.level = 1;
    this.experience = 0;
    this.experienceToNextLevel = this.calculateExpToNextLevel();
    this.growth = 0;
    this.growthStage = 0;
  }

  // 清除地块
  clear(): void {
    if (this.type === TileType.WEED) {
      this.type = TileType.EMPTY;
      return;
    }

    if (this.type === TileType.SPRING || this.type === TileType.BOMB || this.type === TileType.RELIC) {
      this.item = null;
      this.type = TileType.EMPTY;
      return;
    }

    if (this.type === TileType.GROWING_CROP || this.type === TileType.MATURE_CROP) {
      this.crop = null;
      this.type = TileType.EMPTY;
      return;
    }
  }

  // 种植作物
  plantCrop(crop: Crop): boolean {
    if (this.type !== TileType.EMPTY) {
      return false;
    }

    this.crop = crop;
    this.type = TileType.GROWING_CROP;
    return true;
  }

  // 收获作物
  harvestCrop(): { success: boolean; quality?: number } {
    if (this.type !== TileType.MATURE_CROP || !this.crop) {
      return { success: false };
    }

    const quality = this.crop.quality;
    this.crop = null;
    this.type = TileType.EMPTY;
    return { success: true, quality };
  }

  // 浇水
  waterCrop(waterType: '普通水壶' | '优质水壶' | '高级水壶' | '超级水壶' = '普通水壶'): boolean {
    if (!this.crop || this.type !== TileType.GROWING_CROP) {
      return false;
    }

    this.crop.water(waterType);
    return true;
  }

  // 更新地块状态
  update(deltaTime: number): void {
    // 更新作物
    if (this.crop && (this.type === TileType.GROWING_CROP || this.type === TileType.MATURE_CROP)) {
      const wasGrowing = this.type === TileType.GROWING_CROP;
      this.crop.update(deltaTime);
      
      // 检查作物是否成熟
      if (wasGrowing && this.crop.getGrowthProgress() >= 100) {
        this.type = TileType.MATURE_CROP;
      }
    }

    // 更新效果
    this.updateEffects(deltaTime);
  }

  // 更新效果
  updateEffects(deltaTime: number): void {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i];
      effect.remainingTime -= deltaTime;

      // 移除过期效果
      if (effect.remainingTime <= 0) {
        this.removeEffect(effect.id);
      }
    }
  }

  // 添加效果
  addEffect(effect: TileEffect): void {
    // 查找是否已存在同类型效果
    const existingEffect = this.effects.find(e => e.type === effect.type);
    if (existingEffect) {
      // 如果存在，更新持续时间和幅度
      existingEffect.remainingTime = Math.max(existingEffect.remainingTime, effect.remainingTime);
      existingEffect.magnitude = Math.max(existingEffect.magnitude, effect.magnitude);
    } else {
      // 如果不存在，添加新效果
      this.effects.push(effect);
    }
  }

  // 移除效果
  removeEffect(effectId: string): void {
    this.effects = this.effects.filter(effect => effect.id !== effectId);
  }

  // 受到伤害
  takeDamage(damage: number): number {
    // 应用防御减伤
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));
    
    // 应用减伤效果
    const damageReductionEffect = this.effects.find(e => e.type === 'damageReduction');
    const finalDamage = damageReductionEffect 
      ? reducedDamage * (1 - damageReductionEffect.magnitude / 100) 
      : reducedDamage;
    
    // 应用护盾效果
    const shieldEffect = this.effects.find(e => e.type === 'shield');
    if (shieldEffect && shieldEffect.magnitude > 0) {
      if (shieldEffect.magnitude >= finalDamage) {
        shieldEffect.magnitude -= finalDamage;
        return 0;
      } else {
        const remainingDamage = finalDamage - shieldEffect.magnitude;
        shieldEffect.magnitude = 0;
        this.stats.health -= remainingDamage;
        return remainingDamage;
      }
    } else {
      // 无护盾，直接扣血
      this.stats.health -= finalDamage;
      return finalDamage;
    }
  }

  // 治疗
  heal(amount: number): number {
    const oldHealth = this.stats.health;
    this.stats.health = Math.min(this.stats.health + amount, this.stats.maxHealth);
    return this.stats.health - oldHealth;
  }

  // 获取攻击力
  getAttackPower(): number {
    // 基础攻击力
    let attack = this.stats.attack || 0;
    
    // 应用增伤效果
    const damageIncreaseEffect = this.effects.find(e => e.type === 'increaseDamage');
    if (damageIncreaseEffect) {
      attack *= (1 + damageIncreaseEffect.magnitude / 100);
    }
    
    return attack;
  }

  // 添加经验值
  addExperience(exp: number): boolean {
    this.experience += exp;
    
    // 检查是否可以升级
    if (this.experience >= this.experienceToNextLevel) {
      this.levelUp();
      return true;
    }
    
    return false;
  }

  // 升级
  private levelUp(): void {
    this.level += 1;
    this.experience -= this.experienceToNextLevel;
    this.experienceToNextLevel = this.calculateExpToNextLevel();
    
    // 提升属性
    this.stats.maxHealth += 20;
    this.stats.health = this.stats.maxHealth; // 升级时回满血
    this.stats.attack = (this.stats.attack || 0) + 5;
    this.stats.defense = (this.stats.defense || 0) + 2;
    this.stats.level = this.level;
  }

  // 计算升级所需经验
  private calculateExpToNextLevel(): number {
    return 100 * Math.pow(1.5, this.level - 1);
  }

  // 获取剩余经验百分比
  getExperiencePercentage(): number {
    return (this.experience / this.experienceToNextLevel) * 100;
  }
} 