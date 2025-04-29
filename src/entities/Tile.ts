import { Stats } from '../types/index.d';
import { TileType } from '../constants/GameConstants';
import { Crop } from './Crop';
import { IPet, IBeast } from './entityTypes';
import { v4 as uuidv4 } from 'uuid';

/**
 * 定义地块效果接口
 * 用于表示应用于地块的各种效果，如护盾、减伤、增伤等
 */
export interface TileEffect {
  id: string;           // 效果唯一标识符
  type: string;         // 效果类型，如 'shield', 'damageReduction', 'increaseDamage' 等
  duration: number;     // 效果持续时间（毫秒）
  remainingTime: number; // 效果剩余时间（毫秒）
  magnitude: number;    // 效果强度或数值
  source: string;       // 效果来源，如技能名称或道具名称
}

/**
 * 地块类
 * 表示游戏世界中的一个地块单元，可以种植作物、放置炸弹等特殊物品
 * 地块是玩家与游戏世界交互的基本单位
 */
export class Tile {
  id: string;             // 地块唯一ID
  index: number;          // 地块在网格中的索引位置
  type: TileType;         // 地块类型（空地、杂草、作物等）
  crop: Crop | null;      // 地块上的作物
  beast: IBeast | null;   // 地块上的野兽
  pet: IPet | null;       // 地块上的宠物
  stats: Stats;           // 地块基础属性（生命值、攻击力等）
  effects: TileEffect[];  // 地块上的效果列表
  isLocked: boolean;      // 地块是否被锁定
  growth: number;         // 地块生长值
  growthStage: number;    // 地块生长阶段

  /**
   * 创建一个新的地块实例
   * @param index 地块在网格中的索引位置
   */
  constructor(index: number) {
    this.id = uuidv4();
    this.index = index;
    this.type = TileType.EMPTY;
    this.crop = null;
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
    this.growth = 0;
    this.growthStage = 0;
  }

  /**
   * 清除地块上的内容，将地块恢复为空地
   * 根据不同的地块类型有不同的清除逻辑
   */
  clear(): void {
    if (this.type === TileType.WEED) {
      this.type = TileType.EMPTY;
      return;
    }

    if (this.type === TileType.SPRING || this.type === TileType.BOMB || this.type === TileType.RELIC) {
      this.type = TileType.EMPTY;
      return;
    }

    if (this.type === TileType.GROWING_CROP || this.type === TileType.MATURE_CROP) {
      this.crop = null;
      this.type = TileType.EMPTY;
      return;
    }
  }

  /**
   * 在地块上种植作物
   * @param crop 要种植的作物实例
   * @returns 种植是否成功
   */
  plantCrop(crop: Crop): boolean {
    if (this.type !== TileType.EMPTY) {
      return false;
    }

    this.crop = crop;
    this.type = TileType.GROWING_CROP;
    return true;
  }

  /**
   * 收获地块上成熟的作物
   * @returns 包含收获成功状态和作物品质的对象
   */
  harvestCrop(): { success: boolean; quality?: number } {
    if (this.type !== TileType.MATURE_CROP || !this.crop) {
      return { success: false };
    }

    const quality = this.crop.quality;
    this.crop = null;
    this.type = TileType.EMPTY;
    return { success: true, quality };
  }

  /**
   * 为地块上的作物浇水，促进生长
   * @param waterType 浇水使用的水壶类型，不同水壶有不同的效果
   * @returns 浇水是否成功
   */
  waterCrop(waterType: '普通水壶' | '优质水壶' | '高级水壶' | '超级水壶' = '普通水壶'): boolean {
    if (!this.crop || this.type !== TileType.GROWING_CROP) {
      return false;
    }

    this.crop.water(waterType);
    return true;
  }

  /**
   * 更新地块状态，包括作物生长和效果持续时间
   * @param deltaTime 时间增量（毫秒）
   */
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

  /**
   * 更新地块上的所有效果
   * @param deltaTime 时间增量（毫秒）
   */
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

  /**
   * 为地块添加效果
   * 如果已存在同类型效果，则更新持续时间和强度
   * @param effect 要添加的效果
   */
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

  /**
   * 移除地块上的指定效果
   * @param effectId 要移除的效果ID
   */
  removeEffect(effectId: string): void {
    this.effects = this.effects.filter(effect => effect.id !== effectId);
  }

  /**
   * 使地块受到伤害
   * 会考虑防御值和各种减伤效果
   * @param damage 原始伤害值
   * @returns 实际造成的伤害
   */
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

  /**
   * 治疗地块，恢复生命值
   * @param amount 治疗量
   * @returns 实际恢复的生命值
   */
  heal(amount: number): number {
    const oldHealth = this.stats.health;
    this.stats.health = Math.min(this.stats.health + amount, this.stats.maxHealth);
    return this.stats.health - oldHealth;
  }

  /**
   * 获取地块的攻击力，包括基础攻击力和各种增伤效果
   * @returns 最终计算的攻击力
   */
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
} 