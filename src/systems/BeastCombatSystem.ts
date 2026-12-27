import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { Beast, BeastBehaviorMode } from '../entities/Beast';
import { Tile } from '../entities/Tile';
import { TileType, BeastType } from '../constants/GameConstants';
import { BattleEvents } from '../constants/EventConstants';
import { IPosition } from '../types';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';
import { getBeastTraitProfile } from '../data/beastTraitsData';

/**
 * 野兽战斗系统
 * 负责处理野兽的攻击目标选择、攻击执行和技能释放等逻辑
 */
export class BeastCombatSystem {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private updateInterval: number = 1000; // 每秒更新一次
  private lastUpdateTime: number = 0;
  private skill1UseCount: Map<string, number> = new Map(); // 记录每个野兽使用技能1的次数
  private targetCount: number = 1; // 默认选择1个目标
  private satietyDecreaseInterval: number = 5000; // 饱腹感每5秒减少1
  private lastSatietyDecreaseTime: Map<string, number> = new Map(); // 记录每个野兽上次饱腹感减少的时间
  private survivalStreak: number = 0; // 连续奶住作物不死连击数

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   * @param targetCount 野兽选择的目标数量，默认为1
   */
  constructor(gameState: GameState, eventSystem: EventSystem, targetCount: number = 1) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;
    this.targetCount = targetCount;

    // 初始化事件监听
    this.setupEventListeners();
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听野兽入场事件
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: any) => {
      console.log('BeastCombatSystem: 野兽入场事件触发');
      // 初始化该野兽的技能1使用次数
      if (data.beast) {
        this.skill1UseCount.set(data.beast.id, 0);
      }
    });

    // 监听野兽退场事件
    this.eventSystem.on(BattleEvents.BEAST_EXITED, (data: any) => {
      console.log('BeastCombatSystem: 野兽退场事件触发');
      // 清除该野兽的技能1使用次数记录
      if (data.beast) {
        this.skill1UseCount.delete(data.beast.id);
      }
      if ((this.gameState.insideBeasts?.length || 0) <= 1) {
        this.survivalStreak = 0;
      }
    });
  }

  /**
   * 更新系统状态
   * @param deltaTime 时间间隔（毫秒）
   */
  public update(): void {
    const currentTime = Date.now();

    // 每隔一段时间更新一次
    if (currentTime - this.lastUpdateTime < this.updateInterval) {
      return;
    }

    // 计算实际经过的时间（秒）
    const actualDeltaTime = (currentTime - this.lastUpdateTime) / 1000;
    this.lastUpdateTime = currentTime;

    // 更新场内所有野兽的战斗状态
    const insideBeasts = this.gameState.insideBeasts || [];
    for (const beast of insideBeasts) {
      this.updateBeastCombat(beast, actualDeltaTime); // 使用实际经过的时间（秒）
    }
  }

  /**
   * 更新单个野兽的战斗状态
   * @param beast 野兽实例
   * @param deltaTime 时间间隔（秒）
   */
  private updateBeastCombat(beast: Beast, deltaTime: number): void {
    // 如果野兽被困住，无法行动
    if (beast.isTrapped) {
      return;
    }

    // 更新野兽自身状态
    beast.update(deltaTime);

    // 更新饱腹感
    this.updateSatiety(beast);

    // 检查是否已满饱腹感并结算悬赏/收服（结算离场后立即终止本帧后续攻击）
    if (this.checkTaming(beast)) {
      return;
    }

    // 根据当前行为模式执行不同的逻辑
    switch (beast.behaviorState.currentMode) {
      case BeastBehaviorMode.IDLE:
        this.selectTarget(beast);
        break;
      case BeastBehaviorMode.ATTACK:
        // 攻击状态下，执行攻击
        this.executeAttack(beast);
        break;
      case BeastBehaviorMode.RETREAT:
        // 撤退状态下，不执行攻击
        // 将撤退模式改为空闲模式，以便重新选择目标
        beast.setBehaviorMode(BeastBehaviorMode.IDLE);
        break;
      case BeastBehaviorMode.APPROACH:
      case BeastBehaviorMode.WANDER:
        // 如果处于接近或漫游状态，直接改为空闲状态
        beast.setBehaviorMode(BeastBehaviorMode.IDLE);
        break;
    }
  }

  /**
   * 获取当前田内多异兽同场风险收益倍率
   * 1 只 = 1.0x，2 只 = 1.5x，3 只及以上 = 2.0x
   */
  private getMultiBeastMultiplier(): number {
    const count = this.gameState.insideBeasts?.length || 0;
    if (count >= 3) return 2.0;
    if (count === 2) return 1.5;
    return 1.0;
  }

  /**
   * 奶住即爆金：当作物承受异兽攻击（或护盾格挡）后依然存活，即时掉落金币奖励（支持连续奶住连击加成）
   */
  private rewardCropSurvival(
    beast: Beast,
    targetTile: Tile,
    actualDamage: number,
    attackType: 'normal' | 'skill1' | 'skill2'
  ): void {
    if (!targetTile.crop || targetTile.crop.stats.health <= 0) {
      this.survivalStreak = 0;
      return;
    }

    this.survivalStreak += 1;
    const streakMult = this.survivalStreak >= 6 ? 1.35 : this.survivalStreak >= 3 ? 1.2 : 1.0;

    const multiMult = this.getMultiBeastMultiplier();
    const levelMult = 1 + (Math.max(1, beast.level) - 1) * 0.25;
    const skillMult = attackType === 'skill2' ? 1.5 : attackType === 'skill1' ? 1.25 : 1.0;
    const weatherId = this.gameState.currentWeather?.id || 'sunny';
    const weatherGoldMult = 1 + ((this.gameState.currentWeather?.goldBonusPct || 0) / 100);
    const trait = getBeastTraitProfile(beast.type);
    const traitSynergyMult =
      trait.id === 'glutton' && (weatherId === 'golden_breeze' || weatherId === 'dew_rain')
        ? 1.3
        : trait.id === 'mystic' && weatherId === 'beast_moon'
        ? 1.2
        : 1.0;
    const shielded = actualDamage === 0;
    const baseGold = shielded
      ? Math.max(4, (beast.stats.attack || 6) * 0.55)
      : actualDamage * 0.65;
    const coins = Math.max(
      3,
      Math.round(baseGold * levelMult * skillMult * multiMult * streakMult * weatherGoldMult * traitSynergyMult)
    );

    this.gameState.updateCoins(coins);
    this.eventSystem.emit('battle:crop_survived_reward', {
      tileIndex: targetTile.index,
      coins,
      multiMult,
      shielded,
      streak: this.survivalStreak,
      beast
    });
  }

  /**
   * 更新野兽的饱腹感
   * 饱腹感每5秒减少1
   * @param beast 野兽实例
   */
  private updateSatiety(beast: Beast): void {
    const currentTime = Date.now();

    // 获取上次饱腹感减少的时间，如果没有记录则使用当前时间
    const lastDecreaseTime = this.lastSatietyDecreaseTime.get(beast.id) || currentTime;

    // 如果距离上次减少已经过了5秒
    if (currentTime - lastDecreaseTime >= this.satietyDecreaseInterval) {
      // 减少饱腹感
      if (beast.satiety > 0) {
        beast.satiety = Math.max(0, beast.satiety - 1);

        // 触发饱腹感更新事件
        this.eventSystem.emit('beast:satiety_updated', {
          beastId: beast.id,
          satiety: beast.satiety
        });

        console.log(`BeastCombatSystem: 野兽${beast.id}饱腹感减少到${beast.satiety}`);
      }

      // 更新上次减少时间
      this.lastSatietyDecreaseTime.set(beast.id, currentTime);
    }
  }

  /**
   * 检查野兽是否满饱腹感，并结算满额悬赏金币与种子奖励
   * 当饱腹感为100%时，不论是否成功收服，都会发放满饱腹悬赏并离场（收服额外+20%庆典奖励并获得伙伴）
   * @param beast 野兽实例
   * @returns 是否已离场
   */
  private checkTaming(beast: Beast): boolean {
    if (!beast.isSatietyFull()) {
      return false;
    }

    const multiMult = this.getMultiBeastMultiplier();
    const weatherBountyMult = this.gameState.currentWeather?.bountyMultiplier || 1.0;
    const trait = getBeastTraitProfile(beast.type);
    const traitBountyMult = trait.id === 'glutton' ? 1.25 : 1.0;
    const tamed = beast.canBeTamed();
    const bountyBase = beast.bountyCoins || 45;
    const payoutCoins = Math.max(
      15,
      Math.round(bountyBase * multiMult * weatherBountyMult * traitBountyMult * (tamed ? 1.2 : 1.0))
    );
    const payoutSeeds = Math.max(1, beast.bountySeeds || 1);

    const tile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
    const tileIndex = tile ? tile.index : -1;

    // 发放满饱腹悬赏金币与良种
    this.gameState.updateCoins(payoutCoins);
    this.gameState.updateSeeds(payoutSeeds);

    this.eventSystem.emit('beast:bounty_claimed', {
      beast,
      tileIndex,
      coins: payoutCoins,
      seeds: payoutSeeds,
      tamed,
      multiMult
    });

    if (tamed) {
      this.eventSystem.emit('beast:tamed', {
        beast: beast
      });
      console.log(`BeastCombatSystem: 野兽${beast.id}满饱腹收服，悬赏 +${payoutCoins} 金币 +${payoutSeeds} 种子`);
    } else {
      this.eventSystem.emit(BattleEvents.BEAST_EXITED, {
        beast: beast
      });
      console.log(`BeastCombatSystem: 野兽${beast.id}饱腹感已满离场，结算悬赏 +${payoutCoins} 金币 +${payoutSeeds} 种子`);
    }

    // 不论是否被收服，都从场内野兽列表中移除
    const index = this.gameState.insideBeasts.findIndex(b => b.id === beast.id);
    if (index !== -1) {
      this.gameState.insideBeasts.splice(index, 1);

      if (tile) {
        tile.beast = null;
        this.gameState.updateTile(tile.index, tile);
        console.log(`BeastCombatSystem: 已从地块 ${tile.index} 中移除野兽 ${beast.id}`);
      }
    }

    return true;
  }

  /**
   * 为野兽选择攻击目标
   * @param beast 野兽实例
   * @returns 是否成功选择了目标
   */
  private selectTarget(beast: Beast): boolean {
    // 获取野兽所在地块
    const beastTile = this.gameState.tiles.find(tile => tile.beast && tile.beast.id === beast.id);
    if (!beastTile) {
      console.error(`BeastCombatSystem: 找不到野兽${beast.id}所在的地块`);
      return false;
    }

    // 获取野兽的攻击范围
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beast.type,
      beastTile.index,
      cols,
      rows
    );

    console.log(`BeastCombatSystem: 野兽${beast.id}的攻击范围包含${attackRange.length}个地块`);

    // 获取攻击范围内的可攻击地块（有作物的地块）
    const attackableTiles = this.gameState.tiles.filter(tile =>
      tile.crop &&
      tile.crop.stats.health > 0 &&
      !tile.beast &&
      attackRange.includes(tile.index) // 确保地块在攻击范围内
    );

    if (attackableTiles.length === 0) {
      // 没有可攻击的目标，设置为空闲模式
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
    //   console.log(`BeastCombatSystem: 野兽${beast.id}在攻击范围内没有找到可攻击的目标`);
      return false;
    }

    // 计算每个地块到野兽的距离
    const tilesWithDistance = attackableTiles.map(tile => {
      const tilePos = {
        x: tile.index % cols,
        y: Math.floor(tile.index / cols)
      };

      const distance = this.calculateDistance(beast.position, tilePos);

      return {
        tile,
        distance
      };
    });

    // 按距离排序
    tilesWithDistance.sort((a, b) => a.distance - b.distance);

    // 获取最小距离
    const minDistance = tilesWithDistance[0].distance;

    // 筛选出距离相同的目标（与最小距离相同）
    const closestTiles = tilesWithDistance.filter(item => item.distance === minDistance);

    // 如果相同距离的目标数量大于配置的目标数量，则随机选择
    let selectedTiles: typeof closestTiles = [];
    if (closestTiles.length <= this.targetCount) {
      // 如果相同距离的目标数量小于等于配置的目标数量，则全部选择
      selectedTiles = closestTiles;
    } else {
      // 随机选择指定数量的目标
      selectedTiles = this.getRandomElements(closestTiles, this.targetCount);
    }

    // 如果没有选择到目标（理论上不会发生），则返回失败
    if (selectedTiles.length === 0) {
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      console.log(`BeastCombatSystem: 野兽${beast.id}没有找到可攻击的目标`);
      return false;
    }

    // 选择第一个目标（目前野兽只能攻击一个目标，但我们已经实现了选择n个目标的逻辑）
    const target = selectedTiles[0].tile;
    beast.targetIndex = target.index; // 直接设置目标索引，不改变行为模式

    // 直接设置为攻击模式，跳过接近模式
    beast.setBehaviorMode(BeastBehaviorMode.ATTACK);

    console.log(`BeastCombatSystem: 野兽${beast.id}选择了目标${target.index}，距离为${selectedTiles[0].distance}`);

    // 在目标地块上显示视觉效果
    this.showTargetEffect(target.index, beast.type);

    return true;
  }

  /**
   * 在目标地块上显示野兽选择目标的视觉效果
   * @param targetIndex 目标地块索引
   * @param beastType 野兽类型
   */
  private showTargetEffect(targetIndex: number, beastType: BeastType): void {
    // 触发事件，通知Game显示目标选择效果
    this.eventSystem.emit('battle:target_selected', {
      targetIndex: targetIndex,
      beastType: beastType
    });
  }

  /**
   * 从数组中随机选择指定数量的元素
   * @param array 源数组
   * @param count 要选择的元素数量
   * @returns 随机选择的元素数组
   */
  private getRandomElements<T>(array: T[], count: number): T[] {
    // 复制原数组，避免修改原数组
    const shuffled = [...array];
    let currentIndex = shuffled.length;

    // 洗牌算法
    while (currentIndex > 0) {
      // 随机选择一个元素
      const randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;

      // 交换当前元素和随机选择的元素
      [shuffled[currentIndex], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[currentIndex]];
    }

    // 返回前count个元素
    return shuffled.slice(0, count);
  }

  /**
   * 计算两点之间的距离
   * @param pos1 位置1
   * @param pos2 位置2
   * @returns 距离值
   */
  private calculateDistance(pos1: IPosition, pos2: IPosition): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * 检查野兽是否可以攻击目标
   * @param beast 野兽实例
   * @returns 是否可以攻击
   */
  private canAttackTarget(beast: Beast): boolean {
    if (beast.targetIndex === undefined) {
      return false;
    }

    const targetTile = this.gameState.getTile(beast.targetIndex);
    if (!targetTile || !targetTile.crop) {
      return false;
    }

    // 获取野兽所在地块
    const beastTile = this.gameState.tiles.find(tile => tile.beast && tile.beast.id === beast.id);
    if (!beastTile) {
      return false;
    }

    // 获取野兽的攻击范围
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beast.type,
      beastTile.index,
      cols,
      rows
    );

    // 检查目标是否在攻击范围内
    return attackRange.includes(beast.targetIndex);
  }

  /**
   * 执行野兽攻击
   * @param beast 野兽实例
   */
  private executeAttack(beast: Beast): void {
    if (beast.targetIndex === undefined) {
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      return;
    }

    const targetTile = this.gameState.getTile(beast.targetIndex);
    if (!targetTile || !targetTile.crop) {
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      return;
    }

    // 检查目标是否在攻击范围内
    if (!this.canAttackTarget(beast)) {
      console.log(`BeastCombatSystem: 野兽${beast.id}的目标${beast.targetIndex}不在攻击范围内，重新选择目标`);
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      this.selectTarget(beast);
      return;
    }

    // 检查攻击冷却
    if (beast.behaviorState.attackCooldown > 0) {
      return;
    }

    // 根据文档要求，简化野兽攻击行为
    // 检查是否可以使用技能2（需要使用过2次技能1且怒气值满）
    const skill1Count = this.skill1UseCount.get(beast.id) || 0;
    if (skill1Count >= 2 && beast.rage >= 100) {
      this.executeSkill2(beast, targetTile);
      return;
    }

    // 检查是否可以使用技能1（怒气值满）
    if (beast.rage >= 100) {
      this.executeSkill1(beast, targetTile);
      return;
    }

    // 执行普通攻击
    this.executeNormalAttack(beast, targetTile);
  }

  /**
   * 执行普通攻击
   * @param beast 野兽实例
   * @param targetTile 目标地块
   */
  private executeNormalAttack(beast: Beast, targetTile: Tile): void {
    // 执行攻击
    const attackResult = beast.attack(targetTile.index);

    if (attackResult.damage <= 0) {
      return; // 攻击冷却中
    }

    // 获取野兽所在地块
    const beastTile = this.gameState.tiles.find(tile => tile.beast && tile.beast.id === beast.id);
    if (!beastTile) {
      console.error(`BeastCombatSystem: 找不到野兽${beast.id}所在的地块`);
      return;
    }

    // 获取野兽的攻击范围
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beast.type,
      beastTile.index,
      cols,
      rows
    );

    // 对作物造成伤害
    if (targetTile.crop) {
      // 检查目标是否在攻击范围内
      if (!attackRange.includes(targetTile.index)) {
        console.log(`BeastCombatSystem: 野兽${beast.id}的目标${targetTile.index}不在攻击范围内，取消普通攻击`);
        // 重新选择目标
        beast.setBehaviorMode(BeastBehaviorMode.IDLE);
        this.selectTarget(beast);
        return;
      }

      const trait = getBeastTraitProfile(beast.type);
      const dmgMult = 1 - (this.gameState.getFarmBuffSummary().cropDamageReductionPct || 0) / 100;
      const traitDmgMult = trait.id === 'glutton' ? 0.85 : 1.0;
      const computedDmg = Math.max(1, Math.round(attackResult.damage * dmgMult * traitDmgMult));
      const actualDamage = targetTile.crop.takeDamage(computedDmg, beast.targetIndex);

      // 增加野兽饱腹感（只有实际造成伤害时才增加，护盾阻挡的不算；贪食型饱腹涨幅 +35%）
      if (actualDamage > 0) {
        const satietyGain = trait.id === 'glutton' ? Math.round(actualDamage * 1.35) : actualDamage;
        beast.increaseSatiety(satietyGain);

        // 蚀露型特质：无护盾命中时吸走 8% 作物生长进度
        if (trait.id === 'venom' && !targetTile.crop.isFruit() && targetTile.crop.growth > 0) {
          targetTile.crop.growth = Math.max(0, targetTile.crop.growth - 8);
          this.eventSystem.emit('battle:beast_trait_effect', {
            tileIndex: targetTile.index,
            traitId: 'venom',
            text: '☠️ 蚀露 -8%生长'
          });
        }
      }

      // 增加野兽好感度
      beast.increaseLikability(10);

      // 触发好感度更新事件
      this.eventSystem.emit('beast:likability_updated', {
        beastId: beast.id,
        likability: beast.likability
      });

      // 增加野兽怒气值（狂暴突袭型双倍积怒 +12）
      beast.increaseRage(trait.id === 'frenzy' ? 12 : 5);

      // 更新地块状态
      this.gameState.updateTile(targetTile.index, targetTile);

      console.log(`BeastCombatSystem: 野兽${beast.id}对地块${targetTile.index}进行普通攻击，造成${computedDmg}点伤害`);

      // 触发攻击事件
      this.eventSystem.emit('battle:beast_attack_executed', {
        beast: beast,
        targetIndex: targetTile.index,
        damage: computedDmg,
        effect: attackResult.effect,
        attackType: 'normal'
      });

      // 检查作物是否死亡；存活则立即触发「奶住即爆金」金币奖励
      if (targetTile.crop.stats.health <= 0) {
        targetTile.crop = null;
        targetTile.type = TileType.EMPTY;
        this.gameState.updateTile(targetTile.index, targetTile);
      } else {
        this.rewardCropSurvival(beast, targetTile, actualDamage, 'normal');
      }

      // 群袭连掠型特质：45% 概率顺带溅射攻击范围内另一株作物（双倍奶住爆金机会）
      if (trait.id === 'swarm' && Math.random() < 0.45) {
        const splashCandidates = attackRange
          .filter(idx => idx !== targetTile.index)
          .map(idx => this.gameState.tiles[idx])
          .filter(t => t && t.type === TileType.CROP && t.crop && t.crop.stats.health > 0);
        if (splashCandidates.length > 0) {
          const splashTile = splashCandidates[Math.floor(Math.random() * splashCandidates.length)];
          if (splashTile.crop) {
            const splashDmg = Math.max(1, Math.round(computedDmg * 0.5));
            const splashActual = splashTile.crop.takeDamage(splashDmg, splashTile.index);
            this.gameState.updateTile(splashTile.index, splashTile);
            this.eventSystem.emit('battle:beast_attack_executed', {
              beast,
              targetIndex: splashTile.index,
              damage: splashDmg,
              effect: 'swarm_splash',
              attackType: 'normal'
            });
            if (splashTile.crop.stats.health <= 0) {
              splashTile.crop = null;
              splashTile.type = TileType.EMPTY;
              this.gameState.updateTile(splashTile.index, splashTile);
            } else {
              this.rewardCropSurvival(beast, splashTile, splashActual, 'normal');
            }
          }
        }
      }

      // 重新选择目标
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      this.selectTarget(beast);
    }
  }

  /**
   * 执行技能1（2倍普攻；狂暴突袭型满怒额外 +25%）
   * @param beast 野兽实例
   * @param targetTile 目标地块
   */
  private executeSkill1(beast: Beast, targetTile: Tile): void {
    // 执行攻击
    const attackResult = beast.attack(targetTile.index);

    if (attackResult.damage <= 0) {
      return; // 攻击冷却中
    }

    // 获取野兽所在地块
    const beastTile = this.gameState.tiles.find(tile => tile.beast && tile.beast.id === beast.id);
    if (!beastTile) {
      console.error(`BeastCombatSystem: 找不到野兽${beast.id}所在的地块`);
      return;
    }

    // 获取野兽的攻击范围
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beast.type,
      beastTile.index,
      cols,
      rows
    );

    console.log(`BeastCombatSystem: 野兽${beast.id}的攻击范围包含${attackRange.length}个地块`);

    const trait = getBeastTraitProfile(beast.type);
    const frenzyBonus = trait.id === 'frenzy' ? 1.25 : trait.id === 'glutton' ? 0.85 : 1.0;
    const skillDamage = Math.round(attackResult.damage * 2 * frenzyBonus);

    // 对作物造成伤害
    if (targetTile.crop) {
      // 检查目标是否在攻击范围内
      if (!attackRange.includes(targetTile.index)) {
        console.log(`BeastCombatSystem: 野兽${beast.id}的目标${targetTile.index}不在攻击范围内，取消技能1`);
        return;
      }

      const dmgMult = 1 - (this.gameState.getFarmBuffSummary().cropDamageReductionPct || 0) / 100;
      const actualDamage = targetTile.crop.takeDamage(Math.max(1, Math.round(skillDamage * dmgMult)), targetTile.index);

      // 增加野兽饱腹感（只有实际造成伤害时才增加）
      if (actualDamage > 0) {
        beast.increaseSatiety(trait.id === 'glutton' ? Math.round(actualDamage * 1.35) : actualDamage);
      }

      // 增加野兽好感度（每次增加饱腹感时，增加0.1%好感度）
      beast.increaseLikability(0.1);

      // 触发好感度更新事件
      this.eventSystem.emit('beast:likability_updated', {
        beastId: beast.id,
        likability: beast.likability
      });

      // 清空怒气值
      beast.rage = 0;

      // 更新技能1使用次数
      const currentCount = this.skill1UseCount.get(beast.id) || 0;
      this.skill1UseCount.set(beast.id, currentCount + 1);

      // 更新地块状态
      this.gameState.updateTile(targetTile.index, targetTile);

      console.log(`BeastCombatSystem: 野兽${beast.id}对地块${targetTile.index}使用技能1(2倍普攻)，造成${skillDamage}点伤害`);

      // 触发攻击事件
      this.eventSystem.emit('battle:beast_attack_executed', {
        beast: beast,
        targetIndex: targetTile.index,
        damage: skillDamage,
        effect: 'skill1',
        attackType: 'skill1'
      });

      // 检查作物是否死亡；存活则立即触发「奶住即爆金」金币奖励
      if (targetTile.crop.stats.health <= 0) {
        targetTile.crop = null;
        targetTile.type = TileType.EMPTY;
        this.gameState.updateTile(targetTile.index, targetTile);
      } else {
        this.rewardCropSurvival(beast, targetTile, actualDamage, 'skill1');
      }

      // 重新选择目标
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      this.selectTarget(beast);
    }
  }

  /**
   * 执行技能2（3倍普攻；狂暴突袭型满怒额外 +25%）
   * @param beast 野兽实例
   * @param targetTile 目标地块
   */
  private executeSkill2(beast: Beast, targetTile: Tile): void {
    // 执行攻击
    const attackResult = beast.attack(targetTile.index);

    if (attackResult.damage <= 0) {
      return; // 攻击冷却中
    }

    // 获取野兽所在地块
    const beastTile = this.gameState.tiles.find(tile => tile.beast && tile.beast.id === beast.id);
    if (!beastTile) {
      console.error(`BeastCombatSystem: 找不到野兽${beast.id}所在的地块`);
      return;
    }

    // 获取野兽的攻击范围
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      beast.type,
      beastTile.index,
      cols,
      rows
    );

    console.log(`BeastCombatSystem: 野兽${beast.id}的攻击范围包含${attackRange.length}个地块`);

    const trait = getBeastTraitProfile(beast.type);
    const frenzyBonus = trait.id === 'frenzy' ? 1.25 : trait.id === 'glutton' ? 0.85 : 1.0;
    const skillDamage = Math.round(attackResult.damage * 3 * frenzyBonus);

    // 对作物造成伤害
    if (targetTile.crop) {
      // 检查目标是否在攻击范围内
      if (!attackRange.includes(targetTile.index)) {
        console.log(`BeastCombatSystem: 野兽${beast.id}的目标${targetTile.index}不在攻击范围内，取消技能2`);
        return;
      }

      const dmgMult = 1 - (this.gameState.getFarmBuffSummary().cropDamageReductionPct || 0) / 100;
      const actualDamage = targetTile.crop.takeDamage(Math.max(1, Math.round(skillDamage * dmgMult)), targetTile.index);

      // 增加野兽饱腹感（只有实际造成伤害时才增加）
      if (actualDamage > 0) {
        beast.increaseSatiety(actualDamage);
      }

      // 增加野兽好感度（每次增加饱腹感时，增加0.1%好感度）
      beast.increaseLikability(0.1);

      // 触发好感度更新事件
      this.eventSystem.emit('beast:likability_updated', {
        beastId: beast.id,
        likability: beast.likability
      });

      // 清空怒气值
      beast.rage = 0;

      // 重置技能1使用次数
      this.skill1UseCount.set(beast.id, 0);

      // 更新地块状态
      this.gameState.updateTile(targetTile.index, targetTile);

      console.log(`BeastCombatSystem: 野兽${beast.id}对地块${targetTile.index}使用技能2(3倍普攻)，造成${skillDamage}点伤害`);

      // 触发攻击事件
      this.eventSystem.emit('battle:beast_attack_executed', {
        beast: beast,
        targetIndex: targetTile.index,
        damage: skillDamage,
        effect: 'skill2',
        attackType: 'skill2'
      });

      // 检查作物是否死亡；存活则立即触发「奶住即爆金」金币奖励
      if (targetTile.crop.stats.health <= 0) {
        targetTile.crop = null;
        targetTile.type = TileType.EMPTY;
        this.gameState.updateTile(targetTile.index, targetTile);
      } else {
        this.rewardCropSurvival(beast, targetTile, actualDamage, 'skill2');
      }

      // 重新选择目标
      beast.setBehaviorMode(BeastBehaviorMode.IDLE);
      this.selectTarget(beast);
    }
  }
}
