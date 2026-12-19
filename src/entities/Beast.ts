import { v4 as uuidv4 } from 'uuid';
import { IStats, IPosition, IBeastAbility, IBeastBehavior, } from '../types';
import { BeastType } from '../constants/GameConstants';

/**
 * 野兽行为状态枚举
 * 定义野兽在不同情况下的行为模式
 */
export enum BeastBehaviorMode {
  IDLE = 'idle',        // 空闲状态，不移动不攻击
  WANDER = 'wander',    // 漫游状态，随机移动
  APPROACH = 'approach', // 接近目标状态，向目标移动
  ATTACK = 'attack',    // 攻击状态，攻击目标
  RETREAT = 'retreat',  // 撤退状态，远离威胁
}

/**
 * 野兽类
 * 表示游戏中的敌对生物，会攻击玩家的农场和作物
 * 不同类型的野兽有不同的属性和特殊能力
 */
export class Beast {
  public id: string;                // 野兽唯一标识符
  public type: BeastType;           // 野兽类型（如狼、熊、鼠等）
  public level: number;             // 野兽等级，影响属性强度
  public stats: IStats;              // 野兽属性（生命值、攻击力等）
  public position: IPosition;        // 野兽在地图上的位置
  public targetIndex?: number;      // 当前攻击目标的索引
  public isTrapped: boolean;        // 是否被陷阱困住
  public isFeared: boolean;         // 是否处于恐惧状态
  public isSlowed: boolean;         // 是否被减速
  public abilities: IBeastAbility[]; // 野兽的特殊技能列表
  public behaviorState: IBeastBehavior; // 野兽的行为状态

  // 野兽系统属性
  public satiety: number;           // 饱腹感 (0-100)
  public likability: number;        // 好感度 (0-100)
  public rage: number;              // 怒气值 (0-100)
  public favoriteCombo: string[];   // 偏爱果实组

  // 悬赏与候场倒计时属性（P0 核心正向收益循环）
  public bountyCoins: number;       // 满饱腹感结算悬赏金币
  public bountySeeds: number;       // 满饱腹感结算赠送良种
  public waitDurationMs: number;    // 场外候场限时（毫秒）
  public expiresAt: number;         // 场外过期时间戳（入场后清零为0）

  /**
   * 创建一个新的野兽实例
   * @param type 野兽类型，决定基础属性和特殊能力
   * @param level 野兽等级，影响属性和能力强度
   * @param position 初始位置坐标
   * @param waitDurationSeconds 可选的候场限时（秒），默认 36~45 秒随机
   */
  constructor(
    type: BeastType,
    level: number,
    position: IPosition,
    waitDurationSeconds?: number
  ) {
    this.id = uuidv4();
    this.type = type;
    this.level = level;
    this.position = position;
    this.isTrapped = false;
    this.isFeared = false;
    this.isSlowed = false;

    // 初始化野兽系统属性
    this.satiety = 0;        // 初始饱腹感为0%
    this.likability = 0;     // 初始好感度为0%
    this.rage = 0;           // 初始怒气值为0%
    this.favoriteCombo = this.initializeFavoriteCombo(); // 初始化偏爱果实组

    // 初始化悬赏金额与候场限时
    const bounty = this.computeBounty();
    this.bountyCoins = bounty.coins;
    this.bountySeeds = bounty.seeds;
    const waitSec = waitDurationSeconds !== undefined
      ? Math.max(15, waitDurationSeconds)
      : 36 + Math.floor(Math.random() * 10); // 36~45 秒
    this.waitDurationMs = waitSec * 1000;
    this.expiresAt = Date.now() + this.waitDurationMs;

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
   * 按异兽稀有阶位与等级计算满饱腹悬赏
   */
  private computeBounty(): { coins: number; seeds: number } {
    let baseCoins = 42;
    let baseSeeds = 1;

    switch (this.type) {
      case BeastType.RAT:
      case BeastType.RABBIT:
        baseCoins = 38;
        baseSeeds = 1;
        break;
      case BeastType.CHICKEN:
      case BeastType.FOX:
      case BeastType.WILD_CAT:
        baseCoins = 50;
        baseSeeds = 1;
        break;
      case BeastType.BOAR:
        baseCoins = 64;
        baseSeeds = 2;
        break;
      case BeastType.WATER_BIRD:
      case BeastType.SCORPION:
      case BeastType.GOAT:
      case BeastType.SPIDER:
      case BeastType.BAT:
        baseCoins = 85;
        baseSeeds = 2;
        break;
      case BeastType.BEAR_KING:
      case BeastType.GHOST_OWL:
      case BeastType.SQUIRREL_PACK:
      case BeastType.ANCIENT_TURTLE:
      case BeastType.PEACOCK:
        baseCoins = 150;
        baseSeeds = 3;
        break;
      case BeastType.ANCIENT_BULL:
      case BeastType.MOON_DEER:
      case BeastType.FIRE_BIRD:
      case BeastType.DRAGON:
      case BeastType.TREE_SPIRIT:
        baseCoins = 280;
        baseSeeds = 5;
        break;
      default:
        baseCoins = 45;
        baseSeeds = 1;
    }

    const levelScale = 1 + (Math.max(1, this.level) - 1) * 0.35;
    return {
      coins: Math.round(baseCoins * levelScale),
      seeds: baseSeeds
    };
  }

  /**
   * 获取场外候场剩余秒数
   */
  public getRemainingWaitSeconds(now: number = Date.now()): number {
    if (!this.expiresAt || this.expiresAt <= 0) return 0;
    return Math.max(0, Math.ceil((this.expiresAt - now) / 1000));
  }

  /**
   * 获取场外候场剩余进度比例 (0-1)
   */
  public getWaitProgress(now: number = Date.now()): number {
    if (!this.expiresAt || this.expiresAt <= 0 || this.waitDurationMs <= 0) return 0;
    return Math.max(0, Math.min(1, (this.expiresAt - now) / this.waitDurationMs));
  }

  /**
   * 判断场外候场是否已超时离开
   */
  public isVisitorExpired(now: number = Date.now()): boolean {
    return this.expiresAt > 0 && now >= this.expiresAt;
  }

  /**
   * 初始化偏爱果实组
   * @returns 偏爱果实组
   * @private
   */
  private initializeFavoriteCombo(): string[] {
    // 简化版本：每种野兽有一个随机的偏爱果实组
    // 完整版本应该为每种野兽类型定义特定的偏爱果实组
    // const fruitTypes = ['apple', 'banana', 'watermelon', 'orange', 'grape', 'pear']; // 暂时注释未使用
    const combo = [];

    // 随机生成偏爱组合：1苹果2香蕉1西瓜的结构
    combo.push('apple');
    combo.push('banana');
    combo.push('banana');
    combo.push('watermelon');

    return combo;
  }

  /**
   * 根据野兽类型和等级初始化基础属性
   * 不同类型的野兽有不同的基础属性值
   * @returns 初始化后的属性对象
   * @private
   */
  private initializeStats(): IStats {
    // 基础属性
    let health = 0;
    let attack = 0;
    let defense = 0;
    let speed = 0; // 保留用于配置，虽然目前返回值中未使用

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

    // 注意：speed变量被保留用于未来扩展，但目前未在返回值中使用
    console.debug(`Beast ${this.type} speed: ${speed}`);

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
  private initializeAbilities(): IBeastAbility[] {
    const abilities: IBeastAbility[] = [];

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
   * 处理野兽的冷却时间、行为状态等
   * 根据当前行为模式执行不同的逻辑
   * @param deltaTime 时间间隔（秒）
   */
  update(deltaTime: number): void {
    // 更新冷却时间
    this.updateCooldowns(deltaTime);

    // 如果被困住，无法行动
    if (this.isTrapped) {
      return;
    }

    // 怒气每秒增加5点
    const ragePerSecond = 5;
    this.increaseRage(ragePerSecond * deltaTime);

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
        // 检查是否可以使用特殊技能
        if (this.rage >= 100) {
          this.useSpecialAbility();
        }
        break;
      case BeastBehaviorMode.RETREAT:
        // 撤退逻辑在外部实现
        break;
    }
  }

  /**
   * 更新技能和攻击的冷却时间
   * 随着时间推移减少所有冷却计时器的值
   * @param deltaTime 时间间隔（秒）
   * @private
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
   * 野兽对目标进行普通攻击
   * 计算伤害值，并有几率触发暴击
   * 攻击会触发冷却时间
   * @param targetIndex 攻击目标的索引
   * @returns 包含伤害值和可能的效果的对象
   */
  attack(_targetIndex: number): { damage: number; effect?: string; tileType?: string } {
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

    // 记录要返回的目标地块类型
    let tileType: string | undefined = undefined;

    // 不论该地块是否掉血，都会增加野兽的饱腹感
    const satietyGain = 5; // 每次攻击增加5%饱腹感
    this.increaseSatiety(satietyGain);

    // 每次普攻增加怒气值
    const rageGain = 10; // 每次攻击增加10%怒气值
    this.increaseRage(rageGain);

    return { damage: finalDamage, effect, tileType };
  }

  /**
   * 使用野兽的特殊技能
   * 根据文档要求，简化为2倍普攻和3倍普攻
   * 使用后会触发技能冷却和全局特殊技能冷却
   * @returns 包含使用结果、技能ID和目标的对象
   */
  useSpecialAbility(): { success: boolean; abilityId?: number; targetIndex?: number } {
    // 如果怒气值未满（小于100），无法使用特殊技能
    if (this.rage < 100) {
      return { success: false };
    }

    // 如果处于特殊技能冷却中，无法使用
    if (this.behaviorState.specialCooldown > 0) {
      return { success: false };
    }

    // 简化技能逻辑，不再使用特定的技能
    // 设置全局技能冷却
    this.behaviorState.specialCooldown = 5; // 使用特殊技能后有5秒的全局冷却

    // 使用技能后将怒气值清零
    this.rage = 0;

    return {
      success: true,
      abilityId: 1, // 使用基础攻击ID
      targetIndex: this.targetIndex
    };
  }

  /**
   * 野兽受到伤害
   * 与饱腹感相反，伤害会减少饱腹感
   * @param damage 原始伤害值
   * @returns 实际受到的伤害值
   */
  takeDamage(damage: number): number {
    // 应用防御减伤
    const reducedDamage = Math.max(1, damage - (this.stats.defense || 0));

    // 伤害转化为饱腹感的减少
    this.satiety = Math.max(0, this.satiety - reducedDamage);

    // 如果饱腹感低于30%，有几率切换到撤退模式
    if (this.satiety < 30 && Math.random() < 0.3) {
      this.behaviorState.currentMode = BeastBehaviorMode.RETREAT;
    }

    return reducedDamage;
  }

  /**
   * 设置野兽的行为模式
   * 同时更新目标变更时间戳
   * @param mode 要设置的新行为模式
   */
  setBehaviorMode(mode: BeastBehaviorMode): void {
    this.behaviorState.currentMode = mode;
    this.behaviorState.lastTargetChange = Date.now();
  }

  /**
   * 设置野兽的攻击目标
   * 更新目标索引并切换到接近模式
   * @param targetIndex 目标地块的索引
   */
  setTarget(targetIndex: number): void {
    this.targetIndex = targetIndex;
    this.behaviorState.lastTargetChange = Date.now();

    // 设置为接近模式
    this.behaviorState.currentMode = BeastBehaviorMode.APPROACH;
  }

  /**
   * 检查野兽是否已死亡
   * 现在基于饱腹感判断：当饱腹感达到100%时视为"死亡"（即可以被收服）
   * @returns 是否可以被收服
   */
  isDead(): boolean {
    return this.satiety >= 100;
  }

  /**
   * 对野兽应用陷阱效果
   * 被困住的野兽无法移动和行动
   * 陷阱效果会在外部系统中自动解除
   * @param duration 陷阱持续时间（秒）
   */
  applyTrap(_duration: number): void {
    this.isTrapped = true;

    // 陷阱效果会在外部系统中自动解除
  }

  /**
   * 对野兽应用恐惧效果
   * 恐惧状态下野兽会切换到撤退模式
   * 恐惧效果会在外部系统中自动解除
   * @param duration 恐惧效果持续时间（秒）
   */
  applyFear(_duration: number): void {
    this.isFeared = true;
    this.behaviorState.currentMode = BeastBehaviorMode.RETREAT;

    // 恐惧效果会在外部系统中自动解除
  }

  /**
   * 对野兽应用减速效果
   * 减速会降低野兽的移动速度
   * 减速效果会在外部系统中自动解除
   * @param slowFactor 减速系数（0-1之间，表示速度降低的比例）
   * @param duration 减速效果持续时间（秒）
   */
  applySlow(_slowFactor: number, _duration: number): void {
    this.isSlowed = true;

    // 减速效果会在外部系统中自动解除
  }

  /**
   * 增加野兽饱腹感
   * @param amount 增加的饱腹感数值
   * @returns 当前饱腹感
   */
  public increaseSatiety(amount: number): number {
    this.satiety = Math.min(100, this.satiety + amount);
    return this.satiety;
  }

  /**
   * 增加野兽好感度
   * @param amount 增加的好感度数值
   * @param isFavoriteCombo 是否为偏爱果实组触发的好感度提升
   * @returns 当前好感度
   */
  public increaseLikability(amount: number, isFavoriteCombo = false): number {
    // 如果是偏爱果实组，好感度翻倍
    const actualAmount = isFavoriteCombo ? amount * 2 : amount;
    this.likability = Math.min(100, this.likability + actualAmount);
    return this.likability;
  }

  /**
   * 增加野兽怒气值
   * @param amount 增加的怒气值
   * @returns 当前怒气值
   */
  public increaseRage(amount: number): number {
    this.rage = Math.min(100, this.rage + amount);
    return this.rage;
  }

  /**
   * 检查是否可以被收服
   * 当饱腹感为100%时，根据好感度的概率决定是否被收服
   * @returns {boolean} 是否可以被收服
   */
  public canBeTamed(): boolean {
    // 饱腹感必须为100%
    if (this.satiety < 100) {
      return false;
    }

    // 根据好感度计算收服概率
    // 好感度为likability%
    return Math.random() * 100 < this.likability;
  }

  /**
   * 检查饥饿程度（生命值）
   * 生命值 = 满饱腹感 - 当前饱腹感
   * @returns {number} 剩余生命值百分比
   */
  public getHealthPercentage(): number {
    return 100 - this.satiety;
  }

  /**
   * 检查饱腹感是否已满
   * @returns {boolean} 饱腹感是否已达到100%
   */
  public isSatietyFull(): boolean {
    return this.satiety >= 100;
  }
}