import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { TileType } from '../constants/GameConstants';
import { FarmEvents, EventData } from '../constants/EventConstants';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { Item, ItemType } from '../entities/Item';

/**
 * 农场系统类
 * 处理所有农场相关的业务逻辑
 */
export class FarmSystem {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private lastWeedCheck: number = 0;
  private readonly WEED_CHECK_INTERVAL = 1000; // 每秒检查一次杂草生成

  constructor(eventSystem: EventSystem, gameState: GameState) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
  }

  /**
   * 更新函数，每帧调用
   * @param deltaTime 时间增量（毫秒）
   */
  public update(deltaTime: number): void {
    this.updateFarmers();
    this.tryGenerateWeed();
  }

  /**
   * 处理地块点击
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
      case TileType.GROWING_CROP:
        this.handleGrowingCropClick(tileIndex);
        break;
      case TileType.MATURE_CROP:
        this.handleMatureCropClick(tileIndex);
        break;
      case TileType.ITEM:
        this.handleItemClick(tileIndex);
        break;
    }
  }

  /**
   * 处理杂草地块点击
   */
  private handleWeedClick(tileIndex: number): void {
    // 检查是否有空闲农民
    if (this.gameState.getAvailableFarmers() <= 0) {
      this.emitMessage("没有空闲农民");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;

    // 计算清理时间
    const clearTime = tile.stats.health * 20; // 每点血量20毫秒

    // 分配农民
    const farmer = this.gameState.farmers.find(f => f.status === 'idle');
    if (farmer) {
      this.gameState.updateFarmer(farmer.id, {
        status: 'working',
        targetTileIndex: tileIndex,
        workStartTime: Date.now(),
        workDuration: clearTime
      });

      this.eventSystem.emit<EventData>(FarmEvents.FARMER_ASSIGNED, {
        farmer: {
          farmerId: farmer.id,
          tileIndex: tileIndex,
          action: 'clear_weed',
          duration: clearTime
        }
      });
    }
  }

  /**
   * 处理空地块点击
   */
  private handleEmptyTileClick(tileIndex: number): void {
    // 检查种子数量
    if (this.gameState.seeds <= 0) {
      this.emitMessage("没有种子");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;

    // 创建新作物
    const crop = new Crop(1, tile.level);
    tile.type = TileType.GROWING_CROP;
    tile.crop = crop;

    // 更新状态
    this.gameState.updateSeeds(-1);
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.CROP_ACTION, {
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
  }

  /**
   * 处理生长中作物点击
   */
  private handleGrowingCropClick(tileIndex: number): void {
    // 检查水量
    if (this.gameState.water <= 0) {
      this.emitMessage("没有水");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.crop) return;

    // 浇水
    this.gameState.updateWater(-1);
    tile.crop.water();
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.CROP_ACTION, {
      cropAction: {
        type: 'water',
        tileIndex: tileIndex,
        success: true,
        details: {
          growthProgress: tile.crop.getGrowthProgress(),
          remainingWater: this.gameState.water
        }
      }
    });
  }

  /**
   * 处理成熟作物点击
   */
  private handleMatureCropClick(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.crop) return;

    // 计算收获结果
    const quality = tile.crop.quality;
    const coins = quality * 5;

    // 更新状态
    this.gameState.updateCoins(coins);
    tile.type = TileType.EMPTY;
    tile.crop = null;
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.CROP_ACTION, {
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
  }

  /**
   * 处理物品地块点击
   */
  private handleItemClick(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.item) return;

    switch (tile.item.type) {
      case ItemType.WATER_POT:
        this.handleSpringCollection(tileIndex);
        break;
      case ItemType.EXPLOSIVE:
        this.handleBombInteraction(tileIndex);
        break;
      case ItemType.RELIC:
        this.handleRelicInteraction(tileIndex);
        break;
    }
  }

  /**
   * 处理泉水收集
   */
  private handleSpringCollection(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.item) return;

    const waterAmount = 10 * Math.max(1, tile.item.quality);
    this.gameState.updateWater(waterAmount);

    // 清除泉水
    tile.type = TileType.EMPTY;
    tile.item = null;
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.ITEM_COLLECTED, {
      item: {
        type: 'spring',
        amount: waterAmount,
        tileIndex: tileIndex
      }
    });
  }

  /**
   * 处理炸弹互动
   */
  private handleBombInteraction(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.item) return;

    const bombLevel = tile.item.quality;
    const range = bombLevel;

    // 获取爆炸范围内的地块
    const affectedTiles = this.getCrossRangeTiles(tileIndex, range);

    // 清理范围内的杂草
    affectedTiles.forEach(index => {
      const affectedTile = this.gameState.getTile(index);
      if (affectedTile && affectedTile.type === TileType.WEED) {
        affectedTile.type = TileType.EMPTY;
        this.gameState.updateTile(index, affectedTile);
      }
    });

    // 清除炸弹
    tile.type = TileType.EMPTY;
    tile.item = null;
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.ITEM_COLLECTED, {
      item: {
        type: 'bomb',
        amount: range,
        tileIndex: tileIndex
      }
    });
  }

  /**
   * 处理遗物互动
   */
  private handleRelicInteraction(tileIndex: number): void {
    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.item) return;

    // 提升遗物等级
    this.gameState.setRelicLevel(this.gameState.relicLevel + 1);

    // 清除遗物
    tile.type = TileType.EMPTY;
    tile.item = null;
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<EventData>(FarmEvents.ITEM_COLLECTED, {
      item: {
        type: 'relic',
        amount: this.gameState.relicLevel,
        tileIndex: tileIndex
      }
    });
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
      tile.type = TileType.EMPTY;
      this.gameState.updateTile(farmer.targetTileIndex, tile);

      // 随机掉落种子
      const seedDropChance = 0.1 + (this.gameState.farmLevel - 1) * 0.01;
      if (Math.random() < seedDropChance) {
        this.gameState.updateSeeds(1);
      }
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
  }

  /**
   * 尝试生成杂草
   */
  private tryGenerateWeed(): void {
    const currentTime = Date.now();
    if (currentTime - this.lastWeedCheck < this.WEED_CHECK_INTERVAL) {
      return;
    }

    this.lastWeedCheck = currentTime;

    // 杂草生成概率
    const weedChance = 0.02; // 2%概率
    if (Math.random() > weedChance) {
      return;
    }

    // 找出空地块
    const emptyTiles = this.gameState.tiles.filter(tile => 
      tile.type === TileType.EMPTY
    );

    if (emptyTiles.length === 0) return;

    // 随机选择一个空地块生成杂草
    const randomTile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
    randomTile.type = TileType.WEED;
    randomTile.stats.health = 50 + Math.floor(Math.random() * 151); // 50-200血量
    randomTile.stats.maxHealth = randomTile.stats.health;

    this.gameState.updateTile(randomTile.index, randomTile);
  }

  /**
   * 获取十字范围内的地块索引
   */
  private getCrossRangeTiles(centerIndex: number, range: number): number[] {
    const result: number[] = [centerIndex];
    const { rows, cols } = this.gameState.farmSize;

    // 向上
    for (let i = 1; i <= range; i++) {
      const upIndex = centerIndex - cols * i;
      if (upIndex >= 0) {
        result.push(upIndex);
      }
    }

    // 向下
    for (let i = 1; i <= range; i++) {
      const downIndex = centerIndex + cols * i;
      if (downIndex < rows * cols) {
        result.push(downIndex);
      }
    }

    // 向左
    for (let i = 1; i <= range; i++) {
      const leftIndex = centerIndex - i;
      if (leftIndex >= 0 && Math.floor(leftIndex / cols) === Math.floor(centerIndex / cols)) {
        result.push(leftIndex);
      }
    }

    // 向右
    for (let i = 1; i <= range; i++) {
      const rightIndex = centerIndex + i;
      if (rightIndex < rows * cols && Math.floor(rightIndex / cols) === Math.floor(centerIndex / cols)) {
        result.push(rightIndex);
      }
    }

    return result;
  }

  /**
   * 发送消息事件
   */
  private emitMessage(message: string): void {
    this.eventSystem.emit<EventData>(FarmEvents.RESOURCE_UPDATED, {
      ui: {
        type: 'message',
        message: message
      }
    });
  }
} 