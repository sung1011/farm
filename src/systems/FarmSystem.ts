import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { TileType } from '../constants/GameConstants';
import { FarmEvents } from '../constants/EventConstants';
import { Crop } from '../entities/Crop';
import { IEventData } from '../types/index.d';
import { GameConfig } from '../core/GameConfig';
import { GameEvents } from '../constants/EventConstants';

/**
 * 农场系统类
 * 处理所有农场相关的业务逻辑
 */
export class FarmSystem {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private lastWeedCheck: number = 0;
  private gameConfig: GameConfig;
  private lastCropRegenTime: number = Date.now();

  constructor(eventSystem: EventSystem, gameState: GameState) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.gameConfig = gameState.getGameConfig() || new GameConfig();
    
    // 设置调试事件监听器
    this.setupDebugEventListeners();
  }

  /**
   * 设置调试事件监听器
   */
  private setupDebugEventListeners(): void {
    // 添加金币
    this.eventSystem.on('debug:add_coins', (data: any) => {
      this.gameState.updateCoins(data.amount);
      console.log(`Debug: 添加了 ${data.amount} 金币`);
    });

    // 添加种子
    this.eventSystem.on('debug:add_seeds', (data: any) => {
      this.gameState.updateSeeds(data.amount);
      console.log(`Debug: 添加了 ${data.amount} 种子`);
    });

    // 清除所有杂草
    this.eventSystem.on('debug:clear_all_weeds', () => {
      this.gameState.tiles.forEach(tile => {
        if (tile.type === TileType.WEED) {
          tile.type = TileType.EMPTY;
          this.gameState.updateTile(tile.index, tile);
        }
      });
      this.forceUpdateTiles();
      console.log('Debug: 清除了所有杂草');
    });

    // 成熟所有作物
    this.eventSystem.on('debug:mature_all_crops', () => {
      this.gameState.tiles.forEach(tile => {
        if (tile.type === TileType.CROP && tile.crop) {
          tile.crop.growth = tile.crop.maxGrowth;
          this.gameState.updateTile(tile.index, tile);
        }
      });
      this.forceUpdateTiles();
      console.log('Debug: 所有作物已成熟');
    });
  }

  /**
   * 更新函数，每帧调用
   * @param deltaTime 时间增量（毫秒）
   */
  public update(): void {
    this.updateFarmers();
    this.tryGenerateWeed();
    this.updateCropGrowth();
  }

  /**
   * 更新所有作物的生长进度（叠加古树天赋/羁绊加成 + 血量健康度软联动）
   */
  private updateCropGrowth(): void {
    if (!this.gameConfig.cropGrowthEnabled) {
      return;
    }

    const currentTime = Date.now();
    const tickInterval = this.gameConfig.cropGrowthTickInterval || 1000;
    if (currentTime - this.lastCropRegenTime < tickInterval) {
      return;
    }

    this.lastCropRegenTime = currentTime;

    const cropTiles = this.gameState.tiles.filter(tile =>
      tile.type === TileType.CROP && tile.crop
    );

    const updatedIndices: number[] = [];

    // 叠加古树天赋与宠物羁绊生长速度加成
    const buffs = this.gameState.getFarmBuffSummary();
    const effectiveGrowthRate = this.gameConfig.cropBaseGrowthRate * (1 + buffs.growthSpeedPct / 100);
    cropTiles.forEach(tile => {
      if (tile.crop) {
        const hadShield = tile.crop.hasShield;
        const actualGrowth = tile.crop.advanceGrowth(effectiveGrowthRate);
        const shieldExpired = hadShield && !tile.crop.hasShield;
        if (actualGrowth > 0 || shieldExpired) {
          this.gameState.updateTile(tile.index, tile);
          updatedIndices.push(tile.index);
        }
      }
    });

    if (updatedIndices.length > 0) {
      this.eventSystem.emit('farm:tiles_visual_refresh', { indices: updatedIndices });
      this.gameState.notifyStateChanged();
    }
  }

  /**
   * 处理地块点击事件
   */
  public handleTileClick(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;

    switch (tile.type) {
      case TileType.WEED:
        this.handleWeedClick(tileIndex);
        break;
      case TileType.EMPTY:
        this.handleEmptyTileClick(tileIndex);
        break;
      case TileType.CROP:
        if (tile.crop?.isFruit()) {
          this.handleMatureCropClick(tileIndex);
        } else if (tile.crop) {
          this.eventSystem.emit('farm:crop_inspected', {
            tileIndex,
            growth: tile.crop.getGrowthProgress(),
            health: tile.crop.stats.health,
            maxHealth: tile.crop.stats.maxHealth,
            quality: tile.crop.quality,
            hasShield: tile.crop.hasShield
          });
        }
        break;
    }
  }

  /**
   * 一键派遣全部空闲农夫清理场内杂草（遵守真实农夫数量与无野兽规则）
   */
  public clearAllWeedsWithFarmers(): number {
    const busySet = new Set(
      this.gameState.farmers
        .filter(f => f.status === 'working' && f.targetTileIndex !== null)
        .map(f => f.targetTileIndex as number)
    );
    const weedTiles = this.gameState.tiles.filter(
      tile => tile.type === TileType.WEED && !tile.beast && !busySet.has(tile.index)
    );
    if (weedTiles.length === 0) return 0;

    let assigned = 0;
    for (const tile of weedTiles) {
      if (this.gameState.getAvailableFarmers() <= 0) break;
      this.handleWeedClick(tile.index);
      assigned++;
    }
    return assigned;
  }

  /**
   * 一键在所有无野兽的空地块上播种（受当前持有种子数限制，逐株按品阶权重抽取品质）
   */
  public plantAllEmptyTiles(): number {
    if (this.gameState.seeds <= 0) {
      this.emitMessage('没有种子了，可点击顶部种子槽或前往「种子」补给');
      return 0;
    }

    const emptyTiles = this.gameState.tiles.filter(
      tile => tile.type === TileType.EMPTY && !tile.beast
    );
    if (emptyTiles.length === 0) return 0;

    let planted = 0;
    for (const tile of emptyTiles) {
      if (this.gameState.seeds <= 0) break;
      this.handleEmptyTileClick(tile.index);
      planted++;
    }
    return planted;
  }

  /**
   * 处理杂草地块点击
   */
  private handleWeedClick(tileIndex: number): void {

    // 检查该地块是否已有农民正在工作
    const isTileBeingWorkedOn = this.gameState.farmers.some(
      farmer => farmer.status === 'working' && farmer.targetTileIndex === tileIndex
    );

    if (isTileBeingWorkedOn) {
      this.emitMessage("正在清理中");
      return;
    }

    // 检查是否有空闲农民
    if (this.gameState.getAvailableFarmers() <= 0) {
      this.emitMessage("没有空闲农民");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;

    // 检查地块上是否有野兽
    if (tile.beast) {
      this.emitMessage("地块上有野兽，无法清理杂草");
      return;
    }

    // 计算清理时间，使用配置的每点血量清理时间
    const clearTime = tile.stats.health * this.gameConfig.weedClearTimePerHealth;

    // 分配农民
    const farmer = this.gameState.farmers.find(f => f.status === 'idle');
    if (farmer) {
      this.gameState.updateFarmer(farmer.id, {
        status: 'working',
        targetTileIndex: tileIndex,
        workStartTime: Date.now(),
        workDuration: clearTime
      });

      this.eventSystem.emit<IEventData>(FarmEvents.FARMER_ASSIGNED, {
        farmer: {
          farmerId: farmer.id,
          tileIndex: tileIndex,
          action: 'clear_weed',
          duration: clearTime
        }
      });

      // 强制更新所有地块显示
      this.forceUpdateTiles();
    }
  }

  /**
   * 处理空地块点击
   */
  private handleEmptyTileClick(tileIndex: number): void {
    // 检查种子数量
    if (this.gameState.seeds <= 0) {
      this.emitMessage("没有种子了，可点击顶部种子槽或前往「种子」补给");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;

    // 检查地块上是否有野兽
    if (tile.beast) {
      this.emitMessage("地块上有野兽，无法种植");
      return;
    }

    // 根据当前农场等级的品质权重随机抽取作物品质
    const rolledQuality = this.rollCropQuality();
    // 创建新作物：种下即满血（100 HP），生长进度从 0 开始
    const crop = new Crop(rolledQuality, this.gameConfig.cropInitialHealth, 0);
    tile.type = TileType.CROP;
    tile.crop = crop;

    // 更新状态
    this.gameState.updateSeeds(-1);
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<IEventData>(FarmEvents.CROP_ACTION, {
      cropAction: {
        type: 'plant',
        tileIndex: tileIndex,
        success: true,
        details: {
          cropQuality: crop.quality,
          remainingSeeds: this.gameState.seeds
        }
      }
    });

    // 强制更新所有地块显示
    this.forceUpdateTiles();
  }

  /**
   * 根据当前农场等级的 weights 配置抽取新作物品质（1 起步）
   */
  private rollCropQuality(): number {
    const levelDetails = this.gameConfig.farmLevelDetails || [];
    const currentLevel = Math.max(1, Math.min(levelDetails.length, this.gameState.farmLevel || 1));
    const detail = levelDetails[currentLevel - 1];
    if (!detail || !detail.weights) {
      return 1;
    }

    const weights = detail.weights
      .split(',')
      .map(part => Math.max(0, parseFloat(part.trim()) || 0));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    if (totalWeight <= 0) {
      return 1;
    }

    let roll = Math.random() * totalWeight;
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] <= 0) continue;
      roll -= weights[i];
      if (roll <= 0) {
        return i + 1;
      }
    }

    return Math.max(1, weights.length);
  }

  /**
   * 处理成熟作物点击
   */
  private handleMatureCropClick(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.crop) return;

    // 检查地块上是否有野兽
    if (tile.beast) {
      this.emitMessage("地块上有野兽，无法收获作物");
      return;
    }

    // 计算收获结果（品质 × 农场品阶倍率 × 古树/羁绊丰收收益加成）
    const quality = tile.crop.quality;
    const buffs = this.gameState.getFarmBuffSummary();
    const levelMultiplier = 1 + (Math.max(1, this.gameState.farmLevel || 1) - 1) * 0.35;
    const baseCoins = quality * this.gameConfig.cropHarvestCoinBase * levelMultiplier;
    const coins = Math.max(1, Math.round(baseCoins * (1 + buffs.harvestBonusPct / 100)));

    // 更新状态
    this.gameState.updateCoins(coins);
    tile.type = TileType.EMPTY;
    tile.crop = null;
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<IEventData>(FarmEvents.CROP_ACTION, {
      cropAction: {
        type: 'harvest',
        tileIndex: tileIndex,
        success: true,
        details: {
          quality: quality,
          coinsGained: coins
        }
      }
    });

    // 强制更新所有地块显示
    this.forceUpdateTiles();
  }

  /**
   * 更新农民状态
   */
  private updateFarmers(): void {
    const currentTime = Date.now();

    this.gameState.farmers.forEach(farmer => {
      if (farmer.status === 'working' &&
          farmer.workStartTime !== null &&
          farmer.workDuration !== null &&
          farmer.targetTileIndex !== null) {

        // 获取地块
        const tile = this.gameState.getTile(farmer.targetTileIndex);
        if (tile && tile.type === TileType.WEED) {
          // 计算当前进度
          const elapsedTime = currentTime - farmer.workStartTime;
          const progressPercent = Math.min(1, elapsedTime / farmer.workDuration);

          // 更新杂草血量，随着时间线性减少
          const newHealth = Math.max(0, tile.stats.maxHealth * (1 - progressPercent));

          // 更新地块血量
          if (Math.abs(tile.stats.health - newHealth) > 0.5) {
            tile.stats.health = newHealth;
            this.gameState.updateTile(farmer.targetTileIndex, tile);
            // 不需要触发显式强制更新，因为updateTile已经会触发状态更新了
          }
        }

        // 检查是否完成工作
        if (currentTime - farmer.workStartTime >= farmer.workDuration) {
          // 完成工作
          this.completeFarmerWork(farmer);
        }
      }
    });
  }

  /**
   * 完成农民工作
   */
  private completeFarmerWork(farmer: { id: string, targetTileIndex: number | null }): void {
    if (farmer.targetTileIndex === null) return;

    const tile = this.gameState.getTile(farmer.targetTileIndex);
    if (!tile) return;

    // 清理杂草
    if (tile.type === TileType.WEED) {
      // 确保杂草血量为0，使其在转变为空地前血条显示为空
      tile.stats.health = 0;
      // 更新地块，但暂不改变类型
      this.gameState.updateTile(farmer.targetTileIndex, tile);

      // 延迟一小段时间以显示血量归零效果，然后再改变地块类型
      setTimeout(() => {
        if (farmer.targetTileIndex !== null) {
          const tileAfterDelay = this.gameState.getTile(farmer.targetTileIndex);
          if (tileAfterDelay && tileAfterDelay.type === TileType.WEED) {
            // 将地块类型改为空地
            tileAfterDelay.type = TileType.EMPTY;
            this.gameState.updateTile(farmer.targetTileIndex, tileAfterDelay);

            // 触发随机掉落逻辑
            this.handleWeedClearingDrops(farmer.targetTileIndex);
          }
        }
      }, 300); // 300ms延迟，让用户能看到血条为0

      return;
    }

    // 重置农民状态
    this.gameState.updateFarmer(farmer.id, {
      status: 'idle',
      targetTileIndex: null,
      workStartTime: null,
      workDuration: null
    });

    // 发送事件
    this.eventSystem.emit(FarmEvents.FARMER_FINISHED, {
      farmer: {
        farmerId: farmer.id,
        tileIndex: farmer.targetTileIndex,
        action: 'work_completed'
      }
    });

    // 强制更新所有地块显示
    this.forceUpdateTiles();
  }

  /**
   * 处理杂草清理后的掉落物
   * @param tileIndex 地块索引
   */
  private handleWeedClearingDrops(tileIndex: number): void {
    // 随机掉落种子，基础概率加农场等级与沃土生机天赋加成
    const buffs = this.gameState.getFarmBuffSummary();
    const seedDropChance =
      this.gameConfig.seedDropBaseChance + (this.gameState.farmLevel - 1) * 0.01 + buffs.seedDropPct / 100;
    if (Math.random() < seedDropChance) {
      this.gameState.updateSeeds(1);
      this.eventSystem.emit<IEventData>(FarmEvents.ITEM_COLLECTED, {
        item: {
          type: 'seed',
          amount: 1,
          tileIndex: tileIndex
        }
      });
    }

    // 完成农民工作
    const farmer = this.gameState.farmers.find(f =>
      f.status === 'working' && f.targetTileIndex === tileIndex
    );

    if (farmer) {
      this.gameState.updateFarmer(farmer.id, {
        status: 'idle',
        targetTileIndex: null,
        workStartTime: null,
        workDuration: null
      });

      // 发送事件
      this.eventSystem.emit(FarmEvents.FARMER_FINISHED, {
        farmer: {
          farmerId: farmer.id,
          tileIndex: tileIndex,
          action: 'work_completed'
        }
      });
    }

    // 强制更新所有地块显示
    this.forceUpdateTiles();
  }

  /**
   * 尝试生成杂草
   */
  private tryGenerateWeed(): void {
    const currentTime = Date.now();
    if (currentTime - this.lastWeedCheck < this.gameConfig.weedCheckInterval) {
      return;
    }

    this.lastWeedCheck = currentTime;

    // 找出空地块，且该地块上没有野兽
    const emptyTiles = this.gameState.tiles.filter(tile =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (emptyTiles.length === 0) return;

    // 随机选择一个空地块生成杂草
    const randomTile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
    randomTile.type = TileType.WEED;
    randomTile.stats.health = 50 + Math.floor(Math.random() * 151); // 50-200血量
    randomTile.stats.maxHealth = randomTile.stats.health;

    // 更新地块状态
    this.gameState.updateTile(randomTile.index, randomTile);

    // 强制更新所有地块显示
    this.forceUpdateTiles();
  }

  /**
   * 发送消息事件
   */
  private emitMessage(message: string): void {
    this.eventSystem.emit<IEventData>(FarmEvents.RESOURCE_UPDATED, {
      ui: {
        type: 'message',
        message: message
      }
    });
  }

  /**
   * 强制更新所有地块的显示
   * 每次地块状态变化后调用此方法
   */
  private forceUpdateTiles(): void {
    // 通知状态已变更
    this.gameState.notifyStateChanged();
    // 触发全局渲染更新事件
    this.eventSystem.emit(GameEvents.TILE_INITIALIZED, this.gameState.tiles);
  }
}