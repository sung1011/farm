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
  }

  /**
   * 更新函数，每帧调用
   * @param deltaTime 时间增量（毫秒）
   */
  public update(deltaTime: number): void {
    this.updateFarmers();
    this.tryGenerateWeed();
    this.updateCropHealth();
  }

  /**
   * 更新所有作物的健康值
   * 根据配置的恢复速率自动恢复作物的健康值
   */
  private updateCropHealth(): void {
    // 检查是否启用了作物健康恢复功能
    if (!this.gameConfig.cropHealthRegenEnabled) {
      return;
    }
    
    const currentTime = Date.now();
    // 检查是否到达恢复间隔时间
    if (currentTime - this.lastCropRegenTime < this.gameConfig.cropHealthRegenInterval) {
      return;
    }
    
    // 更新上次恢复时间
    this.lastCropRegenTime = currentTime;
    
    // 计算时间增量（秒）
    const deltaTime = this.gameConfig.cropHealthRegenInterval / 1000;
    
    // 找出所有作物地块
    const cropTiles = this.gameState.tiles.filter(tile => 
      tile.type === TileType.CROP && tile.crop
    );
    
    // 标记是否有任何作物的健康值发生变化
    let anyHealthChanged = false;
    
    // 更新每个作物的健康值
    cropTiles.forEach(tile => {
      if (tile.crop) {
        // 使用配置的恢复速率更新作物健康值
        const healthChanged = tile.crop.regenerateHealth(this.gameConfig.cropHealthRegenRate);
        if (healthChanged) {
          anyHealthChanged = true;
          // 更新地块
          this.gameState.updateTile(tile.index, tile);
        }
      }
    });
    
    // 如果有任何作物的健康值发生变化，强制更新显示
    if (anyHealthChanged) {
      this.forceUpdateTiles();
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
        } else {
          this.handleGrowingCropClick(tileIndex);
        }
        break;
    }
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
      this.emitMessage("没有种子");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile) return;
    
    // 检查地块上是否有野兽
    if (tile.beast) {
      this.emitMessage("地块上有野兽，无法种植");
      return;
    }

    // 创建新作物，使用配置的初始健康值
    const crop = new Crop(1, 1, this.gameConfig.cropInitialHealth);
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
   * 处理生长中作物点击
   * 点击作物消耗水量并增加作物生命值（生长度）
   */
  private handleGrowingCropClick(tileIndex: number): void {
    // 检查水量
    if (this.gameState.water <= 0) {
      this.emitMessage("没有水");
      return;
    }

    const tile = this.gameState.getTile(tileIndex);
    if (!tile || !tile.crop) return;
    
    // 检查地块上是否有野兽
    if (tile.beast) {
      this.emitMessage("地块上有野兽，无法浇水");
      return;
    }

    // 消耗水量
    this.gameState.updateWater(-1);
    
    // 浇水同时增加生命值（生长度）
    tile.crop.water();
    this.gameState.updateTile(tileIndex, tile);

    // 发送事件
    this.eventSystem.emit<IEventData>(FarmEvents.CROP_ACTION, {
      cropAction: {
        type: 'water',
        tileIndex: tileIndex,
        success: true,
        details: {
          growthProgress: tile.crop.stats.health, // 使用健康值作为生长度
          remainingWater: this.gameState.water
        }
      }
    });
    
    // 强制更新所有地块显示
    this.forceUpdateTiles();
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

    // 计算收获结果，使用配置的每点品质给予的金币
    const quality = tile.crop.quality;
    const coins = quality * this.gameConfig.cropHarvestCoinBase;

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
    // 随机掉落种子，基础概率加农场等级加成
    const seedDropChance = this.gameConfig.seedDropBaseChance + (this.gameState.farmLevel - 1) * 0.01;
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

    // 随机掉落泉水，基础概率加农场等级加成
    const springDropChance = this.gameConfig.springDropBaseChance + (this.gameState.farmLevel - 1) * 0.01;
    if (Math.random() < springDropChance) {
      const waterAmount = this.gameConfig.springWaterAmount;
      this.gameState.updateWater(waterAmount);
      this.eventSystem.emit<IEventData>(FarmEvents.ITEM_COLLECTED, {
        item: {
          type: 'spring',
          amount: waterAmount,
          tileIndex: tileIndex
        }
      });
    }

    // 随机掉落炸弹，使用配置的概率
    if (Math.random() < this.gameConfig.bombDropChance) {
      const range = 1;
      // 获取爆炸范围内的地块
      const affectedTiles = this.getCrossRangeTiles(tileIndex, range);

      // 先获取所有会被影响的地块信息
      const affectedTileInfo = affectedTiles.map(index => {
        const tile = this.gameState.getTile(index);
        return {
          index,
          wasWeed: tile ? tile.type === TileType.WEED : false
        };
      });
      
      // 清理范围内的杂草
      affectedTiles.forEach(index => {
        if (index !== tileIndex) { // 跳过中心地块，让爆炸特效处理
          const affectedTile = this.gameState.getTile(index);
          if (affectedTile && affectedTile.type === TileType.WEED) {
            affectedTile.type = TileType.EMPTY;
            this.gameState.updateTile(index, affectedTile);
          }
        }
      });

      // 发送炸弹掉落事件
      this.eventSystem.emit<IEventData>(FarmEvents.ITEM_COLLECTED, {
        item: {
          type: 'bomb',
          amount: range,
          tileIndex: tileIndex
        }
      });
      
      // 发送炸弹爆炸事件，包含中心地块和所有受影响地块
      setTimeout(() => {
        this.eventSystem.emit<IEventData>(FarmEvents.BOMB_EXPLODED, {
          bombExplosion: {
            centerTileIndex: tileIndex,
            affectedTiles: affectedTileInfo,
            range: range
          }
        });
      }, 500); // 延迟500毫秒触发爆炸，给掉落动画一些时间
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