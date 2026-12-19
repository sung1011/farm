import { GameState } from '../core/GameState';
import { BeastType } from '../constants/GameConstants';
import { BeastSystem } from './BeastSystem';

/**
 * 野兽生成系统
 * 负责按照设定的时间间隔在场外生成野兽
 */
export class BeastSpawnSystem {
  private gameState: GameState;
  private beastSystem: BeastSystem | null = null;
  private spawnInterval: number; // 野兽生成间隔，单位：毫秒
  private lastSpawnTime: number;
  private isActive: boolean;
  private maxOutsideBeasts: number;

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param spawnIntervalSeconds 野兽生成间隔（秒）
   * @param maxOutsideBeasts 场外野兽最大数量
   */
  constructor(
    gameState: GameState,
    spawnIntervalSeconds: number = 30,
    maxOutsideBeasts: number = 5,
    beastSystem?: BeastSystem
  ) {
    this.gameState = gameState;
    this.spawnInterval = spawnIntervalSeconds * 1000;
    this.lastSpawnTime = Date.now();
    this.isActive = true;
    this.maxOutsideBeasts = maxOutsideBeasts;
    this.beastSystem = beastSystem || null;

    // 游戏初始化时默认生成一只野兽在场外
    if (this.beastSystem) {
      this.initializeDefaultBeast();
    }
  }

  /**
   * 设置野兽系统
   * @param beastSystem 野兽系统
   */
  public setBeastSystem(beastSystem: BeastSystem): void {
    this.beastSystem = beastSystem;

    // 如果之前没有初始化默认野兽，现在初始化
    if (this.gameState.outsideBeasts.length === 0) {
      this.initializeDefaultBeast();
    }
  }

  /**
   * 初始化时默认生成一只野兽（供新开局或重置存档调用）
   */
  public spawnDefaultBeast(): void {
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

    if (!this.beastSystem) {
      console.error('BeastSpawnSystem: 野兽系统未初始化，无法生成野兽');
      return;
    }

    // 生成默认野兽（选择一个基础类型的野兽，如田鼠，首只访客给足45秒候场时间）
    const beastType = BeastType.RAT;
    const level = 1;
    const beast = this.beastSystem.spawnBeast(beastType, level, 45);
    if (beast) {
      this.lastSpawnTime = Date.now();
    }
  }

  /**
   * 更新系统状态
   */
  public update(): void {
    if (!this.isActive) return;

    const currentTime = Date.now();

    // 清理超时的场外限时悬赏访客
    this.checkExpiredOutsideBeasts(currentTime);

    // 兽潮夜袭等天象加快访客现身节奏
    const speedMult = this.gameState.currentWeather?.spawnSpeedMultiplier || 1.0;
    const effectiveInterval = Math.max(4000, Math.round(this.spawnInterval / speedMult));

    // 检查是否达到生成间隔
    if (currentTime - this.lastSpawnTime >= effectiveInterval) {
      this.spawnBeast();
      this.lastSpawnTime = currentTime;
    }
  }

  /**
   * 检查并移除已超时的场外访客
   */
  private checkExpiredOutsideBeasts(currentTime: number): void {
    const outsideBeasts = this.gameState.outsideBeasts || [];
    if (outsideBeasts.length === 0) return;

    const expired: typeof outsideBeasts = [];
    const remaining: typeof outsideBeasts = [];

    for (const beast of outsideBeasts) {
      if (typeof beast.isVisitorExpired === 'function' && beast.isVisitorExpired(currentTime)) {
        expired.push(beast);
      } else {
        remaining.push(beast);
      }
    }

    if (expired.length > 0) {
      this.gameState.outsideBeasts = remaining;
      this.gameState.notifyStateChanged();
      if (this.beastSystem) {
        expired.forEach(beast => this.beastSystem!.notifyVisitorExpired(beast));
      }
    }
  }

  /**
   * 生成野兽
   */
  private spawnBeast(): void {
    // 检查场外野兽数量是否已达上限
    if (this.gameState.outsideBeasts.length >= this.maxOutsideBeasts) {
      console.log('场外野兽已达上限，不生成新野兽');
      return;
    }

    if (!this.beastSystem) {
      console.error('BeastSpawnSystem: 野兽系统未初始化，无法生成野兽');
      return;
    }

    // 记录当前场内和场外野兽类型
    const insideBeastTypes = this.gameState.insideBeasts.map(beast => beast.type);
    const outsideBeastTypes = this.gameState.outsideBeasts.map(beast => beast.type);

    console.log('当前场内野兽类型:', insideBeastTypes.map(type => this.getBeastName(type)).join(', ') || '无');
    console.log('当前场外野兽类型:', outsideBeastTypes.map(type => this.getBeastName(type)).join(', ') || '无');

    // 随机选择野兽类型（避免生成已有的野兽类型）
    const beastType = this.getRandomBeastType();

    // 如果没有可用的野兽类型，则不生成
    if (beastType === null) {
      console.log('没有可用的野兽类型，不生成新野兽');
      return;
    }

    // 确定野兽等级（基于游戏进度或难度）
    const level = this.determineLevel();

    // 使用野兽系统生成野兽
    this.beastSystem.spawnBeast(beastType, level);
  }

  /**
   * 获取随机野兽类型
   * @returns 随机野兽类型，如果所有类型都已存在则返回null
   */
  private getRandomBeastType(): BeastType | null {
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

    // 获取当前场内和场外已有的野兽类型
    const existingBeastTypes = new Set<BeastType>();

    // 添加场内野兽类型
    this.gameState.insideBeasts.forEach(beast => {
      existingBeastTypes.add(beast.type);
    });

    // 添加场外野兽类型
    this.gameState.outsideBeasts.forEach(beast => {
      existingBeastTypes.add(beast.type);
    });

    // 过滤掉已存在的野兽类型
    const availableBeastTypes: BeastType[] = [];
    const availableWeights: number[] = [];

    for (let i = 0; i < beastTypes.length; i++) {
      if (!existingBeastTypes.has(beastTypes[i])) {
        availableBeastTypes.push(beastTypes[i]);
        availableWeights.push(weights[i]);
      }
    }

    // 记录已存在的野兽类型
    if (existingBeastTypes.size > 0) {
      const existingTypes = Array.from(existingBeastTypes).map(type => this.getBeastName(type));
      console.log('已存在的野兽类型:', existingTypes.join(', '));
    }

    // 记录可用的野兽类型
    if (availableBeastTypes.length > 0) {
      const availableTypes = availableBeastTypes.map(type => this.getBeastName(type));
      console.log('可用的野兽类型:', availableTypes.join(', '));
    }

    // 如果没有可用的野兽类型（所有类型都已存在），则返回null表示不生成
    if (availableBeastTypes.length === 0) {
      console.log('所有野兽类型都已存在，不生成新野兽');
      return null;
    }

    // 计算可用野兽类型的权重总和
    const totalAvailableWeight = availableWeights.reduce((sum, weight) => sum + weight, 0);

    // 生成随机数
    const random = Math.random() * totalAvailableWeight;

    // 根据权重选择野兽类型
    let weightSum = 0;
    for (let i = 0; i < availableWeights.length; i++) {
      weightSum += availableWeights[i];
      if (random < weightSum) {
        const selectedType = availableBeastTypes[i];
        console.log(`根据权重选择了新的野兽类型: ${this.getBeastName(selectedType)}`);
        return selectedType;
      }
    }
    return null;
  }

  /**
   * 根据游戏进度确定野兽等级（随农场等级平滑成长）
   * @returns 野兽等级
   */
  private determineLevel(): number {
    const farmLevel = Math.max(1, this.gameState.farmLevel || 1);
    const minLevel = Math.max(1, Math.min(4, Math.floor((farmLevel + 1) / 2)));
    const maxLevel = Math.min(6, minLevel + 1);
    return minLevel + Math.floor(Math.random() * (maxLevel - minLevel + 1));
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽名称
   */
  private getBeastName(type: BeastType | null): string {
    if (type === null) {
      return '未知野兽';
    }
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
