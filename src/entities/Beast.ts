import { v4 as uuidv4 } from 'uuid';
import { Stats, Position } from '../types/index.d';
import { BeastType } from '../constants/GameConstants';

/**
 * 野兽行为状态
 */
export enum BeastBehaviorMode {
  IDLE = 'idle',
  WANDER = 'wander',
  APPROACH = 'approach',
  ATTACK = 'attack',
  RETREAT = 'retreat',
}

/**
 * 野兽技能接口
 */
export interface BeastAbility {
  id: number;
  name: string;
  cooldown: number;
  currentCooldown: number;
  damage: number;
  range: number;
  effect?: string;
}

/**
 * 野兽行为状态接口
 */
export interface BeastBehavior {
  currentMode: BeastBehaviorMode;
  lastTargetChange: number;
  attackCooldown: number;
  specialCooldown: number;
}

/**
 * 野兽类
 * 表示农场中的敌对生物，会攻击作物
 */
export class Beast {
  public id: string;
  public type: BeastType;
  public level: number;
  public stats: Stats;
  public position: Position;
  public targetIndex?: number;
  public isTrapped: boolean;
  public isFeared: boolean;
  public isSlowed: boolean;
  public abilities: BeastAbility[];
  public behaviorState: BeastBehavior;
  
  /**
   * 构造函数
   * @param type 野兽类型
   * @param level 野兽等级
   * @param position 初始位置
   */
  constructor(
    type: BeastType,
    level: number,
    position: Position
  ) {
    this.id = uuidv4();
    this.type = type;
    this.level = level;
    this.position = position;
    this.isTrapped = false;
    this.isFeared = false;
    this.isSlowed = false;
    
    // 根据类型和等级初始化属性
    this.stats = this.initializeStats();
    
    // 初始化技能
    this.abilities = this.initializeAbilities();
    
    // 初始化行为状态
    this.behaviorState = {
      currentMode: BeastBehaviorMode.IDLE,
      lastTargetChange: Date.now(),
      attackCooldown: 0,
      specialCooldown: 0
    };
  }
  
  /**
   * 初始化属性
   * @returns 初始化后的属性
   */
  private initializeStats(): Stats {
    // 基础属性
    let baseHealth = 0;
    let baseAttack = 0;
    let baseDefense = 0;
    
    // 根据类型设置基础属性
    switch (this.type) {
      case BeastType.WOLF:
        baseHealth = 80;
        baseAttack = 15;
        baseDefense = 5;
        break;
      case BeastType.BEAR:
        baseHealth = 150;
        baseAttack = 20;
        baseDefense = 10;
        break;
      case BeastType.BOAR:
        baseHealth = 100;
        baseAttack = 12;
        baseDefense = 8;
        break;
      case BeastType.SNAKE:
        baseHealth = 60;
        baseAttack = 18;
        baseDefense = 3;
        break;
      case BeastType.SPIDER:
        baseHealth = 50;
        baseAttack = 10;
        baseDefense = 2;
        break;
      case BeastType.RAT:
        baseHealth = 30;
        baseAttack = 8;
        baseDefense = 1;
        break;
      case BeastType.BAT:
        baseHealth = 40;
        baseAttack = 10;
        baseDefense = 2;
        break;
      case BeastType.SCORPION:
        baseHealth = 70;
        baseAttack = 14;
        baseDefense = 4;
        break;
    }
    
    // 根据等级缩放属性
    const levelScale = 1 + (this.level - 1) * 0.2; // 每级提升20%
    
    const health = Math.floor(baseHealth * levelScale);
    const attack = Math.floor(baseAttack * levelScale);
    const defense = Math.floor(baseDefense * levelScale);
    
    return {
      health,
      maxHealth: health,
      attack,
      defense,
      level: this.level
    };
  }
  
  /**
   * 初始化技能
   * @returns 初始化后的技能列表
   */
  private initializeAbilities(): BeastAbility[] {
    const abilities: BeastAbility[] = [];
    
    // 所有野兽都有基础攻击
    abilities.push({
      id: 1,
      name: '基础攻击',
      cooldown: 2,
      currentCooldown: 0,
      damage: this.stats.attack || 0,
      range: 1
    });
    
    // 根据野兽类型添加特殊技能
    switch (this.type) {
      case BeastType.WOLF:
        // 狼群嚎叫：提高周围狼的攻击力
        abilities.push({
          id: 101,
          name: '狼群嚎叫',
          cooldown: 15,
          currentCooldown: 0,
          damage: 0,
          range: 3,
          effect: 'buffAllies'
        });
        break;
      case BeastType.BEAR:
        // 猛烈冲撞：向目标冲锋并造成范围伤害
        abilities.push({
          id: 201,
          name: '猛烈冲撞',
          cooldown: 12,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.5,
          range: 4,
          effect: 'charge'
        });
        break;
      case BeastType.SNAKE:
        // 毒液喷射：造成持续伤害
        abilities.push({
          id: 301,
          name: '毒液喷射',
          cooldown: 10,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.5,
          range: 2,
          effect: 'poison'
        });
        break;
      case BeastType.SPIDER:
        // 蛛网束缚：减速目标
        abilities.push({
          id: 401,
          name: '蛛网束缚',
          cooldown: 8,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.3,
          range: 2,
          effect: 'slow'
        });
        break;
    }
    
    return abilities;
  }
  
  /**
   * 更新野兽状态
   * @param deltaTime 时间间隔（秒）
   */
  update(deltaTime: number): void {
    // 更新冷却时间
    this.updateCooldowns(deltaTime);
    
    // 如果被困住，无法行动
    if (this.isTrapped) {
      return;
    }
    
    // 根据当前行为状态执行不同的逻辑
    switch (this.behaviorState.currentMode) {
      case BeastBehaviorMode.IDLE:
        // 空闲状态不执行任何操作
        break;
      case BeastBehaviorMode.WANDER:
        // 随机移动逻辑在外部实现
        break;
      case BeastBehaviorMode.APPROACH:
        // 接近目标逻辑在外部实现
        break;
      case BeastBehaviorMode.ATTACK:
        // 攻击逻辑在外部实现
        break;
      case BeastBehaviorMode.RETREAT:
        // 撤退逻辑在外部实现
        break;
    }
  }
  
  /**
   * 更新技能冷却时间
   * @param deltaTime 时间间隔（秒）
   */
  private updateCooldowns(deltaTime: number): void {
    // 更新攻击冷却
    if (this.behaviorState.attackCooldown > 0) {
      this.behaviorState.attackCooldown = Math.max(0, this.behaviorState.attackCooldown - deltaTime);
    }
    
    // 更新特殊技能冷却
    if (this.behaviorState.specialCooldown > 0) {
      this.behaviorState.specialCooldown = Math.max(0, this.behaviorState.specialCooldown - deltaTime);
    }
    
    // 更新所有技能的冷却时间
    for (const ability of this.abilities) {
      if (ability.currentCooldown > 0) {
        ability.currentCooldown = Math.max(0, ability.currentCooldown - deltaTime);
      }
    }
  }
  
  /**
   * 野兽攻击
   * @param targetIndex 目标索引
   * @returns 攻击结果
   */
  attack(targetIndex: number): { damage: number; effect?: string } {
    // 如果处于攻击冷却中，返回零伤害
    if (this.behaviorState.attackCooldown > 0) {
      return { damage: 0 };
    }
    
    // 设置攻击冷却
    this.behaviorState.attackCooldown = 2; // 2秒基础攻击冷却
    
    // 计算伤害
    const baseDamage = this.stats.attack || 0;
    let finalDamage = baseDamage;
    let effect = undefined;
    
    // 有20%几率触发暴击，造成1.5倍伤害
    if (Math.random() < 0.2) {
      finalDamage = Math.floor(baseDamage * 1.5);
      effect = 'critical';
    }
    
    return { damage: finalDamage, effect };
  }
  
  /**
   * 使用特殊技能
   * @returns 使用结果
   */
  useSpecialAbility(): { success: boolean; abilityId?: number; targetIndex?: number } {
    // 如果处于特殊技能冷却中，无法使用
    if (this.behaviorState.specialCooldown > 0) {
      return { success: false };
    }
    
    // 找出可用的特殊技能（ID > 100的为特殊技能）
    const specialAbilities = this.abilities.filter(a => a.id > 100 && a.currentCooldown <= 0);
    
    if (specialAbilities.length === 0) {
      return { success: false };
    }
    
    // 随机选择一个可用的特殊技能
    const randomIndex = Math.floor(Math.random() * specialAbilities.length);
    const selectedAbility = specialAbilities[randomIndex];
    
    // 设置技能冷却
    selectedAbility.currentCooldown = selectedAbility.cooldown;
    this.behaviorState.specialCooldown = 5; // 使用特殊技能后有5秒的全局冷却
    
    return {
      success: true,
      abilityId: selectedAbility.id,
      targetIndex: this.targetIndex
    };
  }
  
  /**
   * 受到伤害
   * @param damage 伤害量
   * @returns 实际受到的伤害
   */
  takeDamage(damage: number): number {
    // 应用防御减伤
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));
    
    // 扣除生命值
    this.stats.health = Math.max(0, this.stats.health - reducedDamage);
    
    // 如果生命值低于最大生命值的30%，有几率切换到撤退模式
    if (this.stats.health < this.stats.maxHealth * 0.3 && Math.random() < 0.3) {
      this.behaviorState.currentMode = BeastBehaviorMode.RETREAT;
    }
    
    return reducedDamage;
  }
  
  /**
   * 设置行为模式
   * @param mode 行为模式
   */
  setBehaviorMode(mode: BeastBehaviorMode): void {
    this.behaviorState.currentMode = mode;
    this.behaviorState.lastTargetChange = Date.now();
  }
  
  /**
   * 设置目标
   * @param targetIndex 目标索引
   */
  setTarget(targetIndex: number): void {
    this.targetIndex = targetIndex;
    this.behaviorState.lastTargetChange = Date.now();
    
    // 设置为接近模式
    this.behaviorState.currentMode = BeastBehaviorMode.APPROACH;
  }
  
  /**
   * 检查是否死亡
   * @returns 是否死亡
   */
  isDead(): boolean {
    return this.stats.health <= 0;
  }
  
  /**
   * 应用陷阱效果
   * @param duration 持续时间（秒）
   */
  applyTrap(duration: number): void {
    this.isTrapped = true;
    
    // 陷阱效果会在外部系统中自动解除
  }
  
  /**
   * 应用恐惧效果
   * @param duration 持续时间（秒）
   */
  applyFear(duration: number): void {
    this.isFeared = true;
    this.behaviorState.currentMode = BeastBehaviorMode.RETREAT;
    
    // 恐惧效果会在外部系统中自动解除
  }
  
  /**
   * 应用减速效果
   * @param slowFactor 减速因子
   * @param duration 持续时间（秒）
   */
  applySlow(slowFactor: number, duration: number): void {
    this.isSlowed = true;
    
    // 减速效果会在外部系统中自动解除
  }
} 