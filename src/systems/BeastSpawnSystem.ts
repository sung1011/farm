import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { BeastType } from '../constants/GameConstants';
import { EventSystem } from '../systems/EventSystem';
import { BattleEvents } from '../constants/EventConstants';
import { IPosition } from '../types';

/**
 * 野兽生成系统
 * 负责按照设定的时间间隔在场外生成野兽
 */
export class BeastSpawnSystem {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private spawnInterval: number; // 野兽生成间隔，单位：毫秒
  private lastSpawnTime: number;
  private isActive: boolean;
  private maxOutsideBeasts: number;

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   * @param spawnIntervalSeconds 野兽生成间隔（秒）
   * @param maxOutsideBeasts 场外野兽最大数量
   */
  constructor(
    gameState: GameState,
    eventSystem: EventSystem,
    spawnIntervalSeconds: number = 30,
    maxOutsideBeasts: number = 5
  ) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;
    this.spawnInterval = spawnIntervalSeconds * 1000;
    this.lastSpawnTime = Date.now();
    this.isActive = true;
    this.maxOutsideBeasts = maxOutsideBeasts;

    // 确保状态对象中有存储场内和场外野兽的数组
    // 注意：现在GameState已经有了这些属性，不需要在此处初始化

    // 游戏初始化时默认生成一只野兽在场外
    this.initializeDefaultBeast();
  }

  /**
   * 初始化时默认生成一只野兽
   * @private
   */
  private initializeDefaultBeast(): void {
    console.log('初始化默认野兽...');
    console.log('当前场外野兽数量:', this.gameState.outsideBeasts?.length || 0);
    
    // 检查场外野兽数量是否已达上限
    if (this.gameState.outsideBeasts.length >= this.maxOutsideBeasts) {
      console.log('场外野兽已达上限，不生成新野兽');
      return;
    }

    // 生成默认野兽（选择一个基础类型的野兽，如田鼠）
    const beastType = BeastType.RAT;
    
    // 默认等级为1
    const level = 1;

    // 生成野兽初始位置（场外）
    const position: IPosition = { x: -1, y: -1 }; // 场外位置使用特殊坐标

    // 创建野兽实例
    const beast = new Beast(beastType, level, position);
    
    // 添加到场外野兽列表
    this.gameState.outsideBeasts.push(beast);
    
    // 发布野兽生成事件
    this.eventSystem.emit(BattleEvents.BEAST_SPAWNED, { beast });
    
    console.log(`初始化生成了一只${this.getBeastName(beastType)}，等级${level}`);
    console.log('生成后场外野兽数量:', this.gameState.outsideBeasts.length);
  }

  /**
   * 更新系统状态
   * @param deltaTime 时间间隔（毫秒）
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;

    const currentTime = Date.now();
    
    // 检查是否达到生成间隔
    if (currentTime - this.lastSpawnTime >= this.spawnInterval) {
      this.spawnBeast();
      this.lastSpawnTime = currentTime;
    }
  }

  /**
   * 生成野兽
   */
  private spawnBeast(): void {
    // 检查场外野兽数量是否已达上限
    if (this.gameState.outsideBeasts.length >= this.maxOutsideBeasts) {
      return;
    }

    // 随机选择野兽类型
    const beastType = this.getRandomBeastType();
    
    // 确定野兽等级（基于游戏进度或难度）
    const level = this.determineLevel();

    // 生成野兽初始位置（场外）
    const position: IPosition = { x: -1, y: -1 }; // 场外位置使用特殊坐标

    // 创建野兽实例
    const beast = new Beast(beastType, level, position);
    
    // 添加到场外野兽列表
    this.gameState.outsideBeasts.push(beast);
    
    // 发布野兽生成事件
    this.eventSystem.emit(BattleEvents.BEAST_SPAWNED, { beast });
    
    console.log(`生成了一只${this.getBeastName(beastType)}，等级${level}`);
  }

  /**
   * 获取随机野兽类型
   * @returns 随机野兽类型
   */
  private getRandomBeastType(): BeastType {
    const beastTypes = [
      BeastType.RAT,
      BeastType.BOAR,
      BeastType.FOX,
      BeastType.RABBIT,
      BeastType.CHICKEN,
      BeastType.WILD_CAT,
      BeastType.WATER_BIRD,
      BeastType.SCORPION,
      BeastType.GOAT,
      BeastType.BAT,
      BeastType.BEAR_KING,
      BeastType.GHOST_OWL,
      BeastType.SQUIRREL_PACK,
      BeastType.ANCIENT_TURTLE,
      BeastType.PEACOCK
    ];

    // 按照稀有度给不同类型分配权重
    // 基础野兽权重高，稀有野兽权重低
    const weights = [
      30, // RAT
      25, // BOAR
      25, // FOX
      30, // RABBIT
      25, // CHICKEN
      25, // WILD_CAT
      20, // WATER_BIRD
      15, // SCORPION
      15, // GOAT
      20, // BAT
      5,  // BEAR_KING
      5,  // GHOST_OWL
      5,  // SQUIRREL_PACK
      5,  // ANCIENT_TURTLE
      5   // PEACOCK
    ];

    // 计算权重总和
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

    // 生成随机数
    const random = Math.random() * totalWeight;

    // 根据权重选择野兽类型
    let weightSum = 0;
    for (let i = 0; i < weights.length; i++) {
      weightSum += weights[i];
      if (random < weightSum) {
        return beastTypes[i];
      }
    }

    // 默认返回最常见的野兽类型
    return BeastType.RAT;
  }

  /**
   * 根据游戏进度确定野兽等级
   * @returns 野兽等级
   */
  private determineLevel(): number {
    // 这里可以根据游戏进度、当前关卡等因素决定野兽等级
    // 简单起见，返回1-3的随机整数
    return Math.floor(Math.random() * 3) + 1;
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽名称
   */
  private getBeastName(type: BeastType): string {
    switch (type) {
      case BeastType.RAT:
        return '田鼠';
      case BeastType.BOAR:
        return '野猪';
      case BeastType.FOX:
        return '狐狸';
      case BeastType.RABBIT:
        return '野兔';
      case BeastType.CHICKEN:
        return '山鸡';
      case BeastType.WILD_CAT:
        return '草原猫';
      case BeastType.WATER_BIRD:
        return '水鸟';
      case BeastType.SCORPION:
        return '蝎子';
      case BeastType.GOAT:
        return '山羊';
      case BeastType.BAT:
        return '蝙蝠';
      case BeastType.BEAR_KING:
        return '熊王';
      case BeastType.GHOST_OWL:
        return '幽灵猫头鹰';
      case BeastType.SQUIRREL_PACK:
        return '松鼠群';
      case BeastType.ANCIENT_TURTLE:
        return '远古乌龟';
      case BeastType.PEACOCK:
        return '孔雀';
      case BeastType.ANCIENT_BULL:
        return '远古公牛';
      case BeastType.MOON_DEER:
        return '月光鹿';
      case BeastType.FIRE_BIRD:
        return '火鸟王';
      case BeastType.DRAGON:
        return '古龙';
      case BeastType.TREE_SPIRIT:
        return '魔树精';
      default:
        return '未知野兽';
    }
  }

  /**
   * 设置野兽生成间隔
   * @param seconds 间隔秒数
   */
  public setSpawnInterval(seconds: number): void {
    this.spawnInterval = seconds * 1000;
  }

  /**
   * 开始生成野兽
   */
  public start(): void {
    this.isActive = true;
  }

  /**
   * 停止生成野兽
   */
  public stop(): void {
    this.isActive = false;
  }

  /**
   * 设置场外野兽最大数量
   * @param max 最大数量
   */
  public setMaxOutsideBeasts(max: number): void {
    this.maxOutsideBeasts = max;
  }
} 