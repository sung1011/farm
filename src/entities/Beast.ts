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
    let health = 0;
    let attack = 0;
    let defense = 0;
    let speed = 0;
    
    // 根据类型设置基础属性
    switch (this.type) {
      // 基础野兽
      case BeastType.RAT:
        health = 50;
        attack = 5;
        defense = 3;
        speed = 5;
        break;
      case BeastType.BOAR:
        health = 150;
        attack = 15;
        defense = 10;
        speed = 3;
        break;
      case BeastType.FOX:
        health = 100;
        attack = 10;
        defense = 5;
        speed = 4;
        break;
      case BeastType.RABBIT:
        health = 60;
        attack = 4;
        defense = 2;
        speed = 6;
        break;
      case BeastType.CHICKEN:
        health = 80;
        attack = 8;
        defense = 4;
        speed = 3;
        break;
      case BeastType.WILD_CAT:
        health = 75;
        attack = 12;
        defense = 5;
        speed = 5;
        break;
        
      // 中级野兽
      case BeastType.WATER_BIRD:
        health = 100;
        attack = 12;
        defense = 8;
        speed = 3;
        break;
      case BeastType.SCORPION:
        health = 110;
        attack = 14;
        defense = 9;
        speed = 3;
        break;
      case BeastType.GOAT:
        health = 120;
        attack = 10;
        defense = 12;
        speed = 3;
        break;
      case BeastType.SPIDER:
        health = 90;
        attack = 11;
        defense = 7;
        speed = 4;
        break;
      case BeastType.BAT:
        health = 70;
        attack = 9;
        defense = 4;
        speed = 5.5;
        break;
        
      // 精英野兽
      case BeastType.BEAR_KING:
        health = 300;
        attack = 25;
        defense = 20;
        speed = 2;
        break;
      case BeastType.GHOST_OWL:
        health = 70;
        attack = 18;
        defense = 10;
        speed = 5;
        break;
      case BeastType.SQUIRREL_PACK:
        health = 200; // 群体总血量
        attack = 20; // 群体总攻击
        defense = 10;
        speed = 5;
        break;
      case BeastType.ANCIENT_TURTLE:
        health = 400;
        attack = 15;
        defense = 30;
        speed = 1.5;
        break;
      case BeastType.PEACOCK:
        health = 150;
        attack = 20;
        defense = 15;
        speed = 3;
        break;
        
      // 传说野兽
      case BeastType.ANCIENT_BULL:
        health = 600;
        attack = 35;
        defense = 25;
        speed = 3;
        break;
      case BeastType.MOON_DEER:
        health = 450;
        attack = 30;
        defense = 20;
        speed = 4;
        break;
      case BeastType.FIRE_BIRD:
        health = 500;
        attack = 40;
        defense = 15;
        speed = 3.5;
        break;
      case BeastType.DRAGON:
        health = 500;
        attack = 40;
        defense = 30;
        speed = 3;
        break;
      case BeastType.TREE_SPIRIT:
        health = 400;
        attack = 30;
        defense = 25;
        speed = 1;
        break;
      default:
        console.warn(`未知野兽类型: ${this.type}`);
        health = 100;
        attack = 10;
        defense = 5;
        speed = 3;
    }
    
    // 根据等级缩放属性
    const levelScale = 1 + (this.level - 1) * 0.2; // 每级提升20%
    
    return {
      health: Math.floor(health * levelScale),
      maxHealth: Math.floor(health * levelScale),
      attack: Math.floor(attack * levelScale),
      defense: Math.floor(defense * levelScale),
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
      // 基础野兽
      case BeastType.RAT:
        abilities.push({
          id: 101,
          name: '快速窃取',
          cooldown: 8,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.8,
          range: 1,
          effect: 'healthSteal'
        });
        break;
      case BeastType.BOAR:
        abilities.push({
          id: 102,
          name: '冲撞',
          cooldown: 10,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.3,
          range: 2,
          effect: 'knockback'
        });
        break;
      case BeastType.FOX:
        abilities.push({
          id: 103,
          name: '狡猾伏击',
          cooldown: 15,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 2,
          range: 1,
          effect: 'stealth'
        });
        break;
      case BeastType.RABBIT:
        abilities.push({
          id: 104,
          name: '跳跃',
          cooldown: 5,
          currentCooldown: 0,
          damage: 0,
          range: 3,
          effect: 'jump'
        });
        break;
      case BeastType.CHICKEN:
        abilities.push({
          id: 105,
          name: '尖啄',
          cooldown: 7,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.5,
          range: 1,
          effect: 'precision'
        });
        break;
      case BeastType.WILD_CAT:
        abilities.push({
          id: 106,
          name: '利爪',
          cooldown: 6,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.6,
          range: 1,
          effect: 'multiHit'
        });
        break;
        
      // 中级野兽
      case BeastType.WATER_BIRD:
        abilities.push({
          id: 201,
          name: '水流喷射',
          cooldown: 12,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.8,
          range: 2,
          effect: 'splash'
        });
        break;
      case BeastType.SCORPION:
        abilities.push({
          id: 202,
          name: '毒刺',
          cooldown: 10,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.5,
          range: 1,
          effect: 'poison'
        });
        break;
      case BeastType.GOAT:
        abilities.push({
          id: 203,
          name: '角撞',
          cooldown: 8,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.2,
          range: 1,
          effect: 'stun'
        });
        break;
      case BeastType.SPIDER:
        abilities.push({
          id: 204,
          name: '蛛网',
          cooldown: 12,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.3,
          range: 2,
          effect: 'slow'
        });
        break;
      case BeastType.BAT:
        abilities.push({
          id: 205,
          name: '回声定位',
          cooldown: 15,
          currentCooldown: 0,
          damage: 0,
          range: 4,
          effect: 'reveal'
        });
        break;
        
      // 精英野兽
      case BeastType.BEAR_KING:
        abilities.push({
          id: 301,
          name: '大地震击',
          cooldown: 20,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.2,
          range: 2,
          effect: 'areaEffect'
        });
        break;
      case BeastType.GHOST_OWL:
        abilities.push({
          id: 302,
          name: '灵魂锁链',
          cooldown: 15,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.7,
          range: 3,
          effect: 'drain'
        });
        break;
      case BeastType.SQUIRREL_PACK:
        abilities.push({
          id: 303,
          name: '群体协作',
          cooldown: 10,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.5,
          range: 1,
          effect: 'multiTarget'
        });
        break;
      case BeastType.ANCIENT_TURTLE:
        abilities.push({
          id: 304,
          name: '龟壳防御',
          cooldown: 18,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.5,
          range: 1,
          effect: 'reflect'
        });
        break;
      case BeastType.PEACOCK:
        abilities.push({
          id: 305,
          name: '炫目展示',
          cooldown: 25,
          currentCooldown: 0,
          damage: 0,
          range: 3,
          effect: 'dazzle'
        });
        break;
        
      // 传说野兽
      case BeastType.ANCIENT_BULL:
        abilities.push({
          id: 401,
          name: '大地践踏',
          cooldown: 30,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.5,
          range: 3,
          effect: 'earthquake'
        });
        break;
      case BeastType.MOON_DEER:
        abilities.push({
          id: 402,
          name: '月光祝福',
          cooldown: 40,
          currentCooldown: 0,
          damage: 0,
          range: 4,
          effect: 'bless'
        });
        break;
      case BeastType.FIRE_BIRD:
        abilities.push({
          id: 403,
          name: '凤凰之息',
          cooldown: 35,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 1.8,
          range: 4,
          effect: 'burn'
        });
        break;
      case BeastType.DRAGON:
        abilities.push({
          id: 404,
          name: '龙息',
          cooldown: 30,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 2,
          range: 5,
          effect: 'lineAttack'
        });
        break;
      case BeastType.TREE_SPIRIT:
        abilities.push({
          id: 405,
          name: '生命汲取',
          cooldown: 25,
          currentCooldown: 0,
          damage: (this.stats.attack || 0) * 0.7,
          range: 3,
          effect: 'lifeSteal'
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