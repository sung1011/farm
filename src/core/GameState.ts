import { GameMode, TileType, Tile as TileInterface } from '../types/index.d';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { Item, ItemType } from '../entities/Item';
import { v4 as uuidv4 } from 'uuid';

// 定义农民接口
export interface Farmer {
  id: string;
  status: 'idle' | 'working';
  targetTileIndex: number | null;
  workStartTime: number | null;
  workDuration: number | null;
}

// 定义炸弹等级
export interface BombLevel {
  level: number;
  countdown: number;
  range: number;
  weight: number;
}

/**
 * 游戏状态类
 * 管理游戏中的所有状态数据
 */
export class GameState {
  // 资源相关状态
  public mana: number = 3;
  public maxMana: number = 10;
  public farmers: number = 5;
  public maxFarmers: number = 10;
  public busyFarmers: number = 0;
  public water: number = 10; // UI显示的水量
  public waterAmount: number = 100; // 实际可用水量（从FarmSystem迁移）
  public coins: number = 100;
  public seedCount: number = 20; // 种子数量（从FarmSystem迁移）
  
  // 游戏模式相关
  public activePage: string = 'farm';
  
  // 农场地图相关
  public farmTiles: TileInterface[] = []; // 简化的Tile对象数组，用于UI展示
  public tiles: Tile[] = []; // 完整的Tile实例，包含所有逻辑（从FarmSystem迁移）
  public farmSize: { rows: number, cols: number } = { rows: 9, cols: 6 };
  public farmLevel: number = 1; // 农场等级（从FarmSystem迁移）
  public relicLevel: number = 1; // 遗物层级（从FarmSystem迁移）
  
  // 农民相关
  public farmerEntities: Farmer[] = []; // 具体的农民实体（从FarmSystem迁移）
  
  // 炸弹配置
  public bombLevels: BombLevel[] = [
    { level: 1, countdown: 1, range: 1, weight: 5 },
    { level: 2, countdown: 2, range: 2, weight: 4 },
    { level: 3, countdown: 3, range: 3, weight: 3 },
    { level: 4, countdown: 4, range: 4, weight: 2 },
    { level: 5, countdown: 5, range: 5, weight: 1 }
  ];

  // 野兽相关
  public beasts: { id: string, type: string, position: { x: number, y: number } }[] = [
    { id: 'beast1', type: '🐗', position: { x: 35, y: 45 } },
    { id: 'beast2', type: '🦊', position: { x: 65, y: 25 } }
  ];
  
  // 技能相关
  public activeSkill: string = '生命涌动';
  public skillDeck: string[] = ['生命之雨', '', '', ''];

  /**
   * 构造函数
   */
  constructor() {
    this.initFarmTiles();
    this.initFarmers();
  }
  
  /**
   * 创建当前状态的快照
   * @returns 状态快照对象
   */
  public createSnapshot(): Partial<GameState> {
    return {
      mana: this.mana,
      maxMana: this.maxMana,
      farmers: this.farmers,
      maxFarmers: this.maxFarmers,
      busyFarmers: this.busyFarmers,
      water: this.water,
      waterAmount: this.waterAmount,
      coins: this.coins,
      seedCount: this.seedCount,
      activePage: this.activePage,
      farmTiles: JSON.parse(JSON.stringify(this.farmTiles)),
      farmSize: { ...this.farmSize },
      farmLevel: this.farmLevel,
      relicLevel: this.relicLevel,
      beasts: JSON.parse(JSON.stringify(this.beasts)),
      activeSkill: this.activeSkill,
      skillDeck: [...this.skillDeck]
    };
  }
  
  /**
   * 从快照恢复状态
   * @param snapshot 状态快照对象
   */
  public restoreFromSnapshot(snapshot: Partial<GameState>): void {
    // 只更新提供的属性
    Object.keys(snapshot).forEach(key => {
      // 使用类型断言来告诉TypeScript这是合法的操作
      (this as any)[key] = (snapshot as any)[key];
    });
  }
  
  /**
   * 初始化农民
   */
  private initFarmers(): void {
    this.farmerEntities = [];

    // 创建5个初始农民
    for (let i = 0; i < 5; i++) {
      this.farmerEntities.push({
        id: uuidv4(),
        status: 'idle',
        targetTileIndex: null,
        workStartTime: null,
        workDuration: null
      });
    }
  }
  
  /**
   * 初始化农场地块
   */
  private initFarmTiles(): void {
    const { rows, cols } = this.farmSize;
    const totalTiles = rows * cols;
    
    this.farmTiles = [];
    this.tiles = [];
    
    // 创建初始地块
    for (let i = 0; i < totalTiles; i++) {
      // 创建Tile实例
      const tile = new Tile(i);
      
      // 默认地块为杂草
      let tileType = TileType.WEED;
      // 随机杂草血量（50-200）
      let health = 50 + Math.floor(Math.random() * 151);
      
      // 特殊地块定义
      // 第二行 - 泉水位置
      if (i === 11) {
        tileType = TileType.ITEM; // 泉水
        health = 100;
      }
      
      // 第五行 - 炸弹位置
      if (i === 26) {
        tileType = TileType.ITEM; // 炸弹
        health = 100;
      }
      
      // 第七行 - 遗物位置
      if (i === 38) {
        tileType = TileType.ITEM; // 遗物
        health = 100;
      }
      
      // 设置Tile实例属性
      tile.isLocked = false;
      tile.type = tileType;
      tile.stats.health = health;
      tile.stats.maxHealth = health;
      
      // 创建特殊物品
      if (i === 11) {
        const springItem = new Item("泉水", ItemType.WATER_POT, 1);
        tile.item = springItem;
      } else if (i === 26) {
        const bombLevel = this.getRandomBombLevel();
        const bombItem = new Item("炸弹", ItemType.EXPLOSIVE, bombLevel.level);
        tile.item = bombItem;
      }
      
      // 添加到数组
      this.tiles.push(tile);
      
      // 创建简化版本的地块对象用于UI展示
      const simpleTile: TileInterface = {
        type: tileType,
        index: i,
        health: health,
        maxHealth: health,
        attackPower: 0,
        level: 1,
        experience: 0,
        effects: []
      };
      
      this.farmTiles.push(simpleTile);
    }
  }
  
  /**
   * 获取随机炸弹等级
   */
  private getRandomBombLevel(): BombLevel {
    const totalWeight = this.bombLevels.reduce((sum, level) => sum + level.weight, 0);
    let random = Math.random() * totalWeight;

    for (const bombLevel of this.bombLevels) {
      random -= bombLevel.weight;
      if (random <= 0) {
        return bombLevel;
      }
    }

    return this.bombLevels[0]; // 默认返回1级炸弹
  }
  
  /**
   * 更新功能（每帧调用）
   * @param deltaTime 时间增量（秒）
   */
  public update(deltaTime: number): void {
    // 更新所有地块
    this.tiles.forEach((tile, index) => {
      tile.update(deltaTime);
      this.syncTileToFarmTile(index);
    });

    // 更新农民状态
    this.updateFarmers();

    // 随机生成杂草
    this.randomGenerateWeed(deltaTime);
  }
  
  /**
   * 同步Tile实例到简化的farmTile
   * @param index 地块索引
   */
  private syncTileToFarmTile(index: number): void {
    if (index >= 0 && index < this.tiles.length && index < this.farmTiles.length) {
      const tile = this.tiles[index];
      const farmTile = this.farmTiles[index];
      
      farmTile.type = tile.type;
      farmTile.health = tile.stats.health;
      farmTile.maxHealth = tile.stats.maxHealth;
      farmTile.level = tile.level;
      farmTile.experience = tile.experience;
      
      // 同步作物信息
      if (tile.crop) {
        farmTile.crop = {
          quality: tile.crop.quality,
          growth: tile.crop.getGrowthProgress(),
          maxGrowth: 100,
          health: tile.crop.stats.health,
          maxHealth: tile.crop.stats.maxHealth,
          waterLevel: tile.crop.isWatered ? 100 : 0
        };
      } else {
        farmTile.crop = undefined;
      }
      
      // 同步物品信息
      if (tile.item) {
        farmTile.item = {
          id: tile.item.id,
          name: tile.item.name,
          type: tile.item.type,
          quality: tile.item.quality,
          quantity: tile.item.quantity,
          icon: tile.item.icon,
          description: tile.item.description
        };
      } else {
        farmTile.item = undefined;
      }
    }
  }
  
  /**
   * 更新农民状态
   */
  private updateFarmers(): void {
    const currentTime = Date.now();

    this.farmerEntities.forEach(farmer => {
      if (farmer.status === 'working' &&
          farmer.workStartTime !== null &&
          farmer.workDuration !== null &&
          farmer.targetTileIndex !== null) {

        // 检查是否工作完成
        if (currentTime - farmer.workStartTime >= farmer.workDuration) {
          // 完成清理杂草
          this.completeWeedClearing(farmer.targetTileIndex);

          // 重置农民状态
          farmer.status = 'idle';
          farmer.targetTileIndex = null;
          farmer.workStartTime = null;
          farmer.workDuration = null;
          
          // 更新忙碌农民计数
          this.updateBusyFarmers(-1);
        }
      }
    });
  }
  
  /**
   * 随机生成杂草
   * @param deltaTime 时间增量
   */
  private randomGenerateWeed(deltaTime: number): void {
    // 杂草生成概率
    const weedChance = 0.002 * deltaTime; // 每秒0.2%的概率

    // 随机尝试生成杂草
    if (Math.random() < weedChance) {
      // 找出可生成杂草的空白地块
      const emptyTiles = this.tiles.filter(tile =>
        !tile.isLocked && tile.type === TileType.EMPTY
      );

      // 如果有空白地块，随机选择一个生成杂草
      if (emptyTiles.length > 0) {
        const randomTile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
        randomTile.type = TileType.WEED;
        randomTile.stats.health = 50 + Math.floor(Math.random() * 151); // 50-200的随机血量
        randomTile.stats.maxHealth = randomTile.stats.health;
        
        // 同步到简化版地块
        this.syncTileToFarmTile(randomTile.index);
      }
    }
  }
  
  /**
   * 完成杂草清理
   * @param tileIndex 地块索引
   */
  private completeWeedClearing(tileIndex: number): void {
    const tile = this.tiles[tileIndex];

    if (tile && tile.type === TileType.WEED) {
      // 随机掉落种子
      const seedDropChance = 0.1 + (this.farmLevel - 1) * 0.01; // 基础10%几率，每级增加1%
      if (Math.random() < seedDropChance) {
        this.seedCount++;
      }

      // 清理地块
      tile.clear();
      
      // 同步到简化版地块
      this.syncTileToFarmTile(tileIndex);
    }
  }
  
  /**
   * 清理地块（变为空白）
   * @param tileIndex 地块索引
   */
  public clearTile(tileIndex: number): void {
    const tile = this.tiles[tileIndex];

    if (tile) {
      tile.clear();
      this.syncTileToFarmTile(tileIndex);
    }
  }
  
  /**
   * 获取可用农民数量
   */
  public getAvailableFarmers(): number {
    return this.farmers - this.busyFarmers;
  }
  
  /**
   * 更新魔力值
   * @param amount 要增加的魔力值
   */
  public updateMana(amount: number): void {
    this.mana = Math.max(0, Math.min(this.mana + amount, this.maxMana));
  }
  
  /**
   * 更新金币
   * @param amount 要增加的金币数量
   */
  public updateCoins(amount: number): void {
    this.coins = Math.max(0, this.coins + amount);
  }
  
  /**
   * 更新水量
   * @param amount 要增加的水量
   */
  public updateWater(amount: number): void {
    this.water = Math.max(0, this.water + amount);
  }
  
  /**
   * 更新忙碌农民数量
   * @param amount 要增加的忙碌农民数量
   */
  public updateBusyFarmers(amount: number): void {
    this.busyFarmers = Math.max(0, Math.min(this.busyFarmers + amount, this.farmers));
  }
  
  /**
   * 更新地块状态
   * @param index 地块索引
   * @param updates 要更新的属性
   */
  public updateTile(index: number, updates: Partial<TileInterface>): void {
    if (index < 0 || index >= this.farmTiles.length) {
      console.error('Invalid tile index:', index);
      return;
    }
    
    this.farmTiles[index] = { ...this.farmTiles[index], ...updates };
  }
  
  /**
   * 更改地块类型
   * @param index 地块索引
   * @param type 新的地块类型
   */
  public changeTileType(index: number, type: TileType): void {
    if (index < 0 || index >= this.farmTiles.length) {
      console.error('Invalid tile index:', index);
      return;
    }
    
    this.farmTiles[index].type = type;
  }
  
  /**
   * 设置地块的作物生长度
   * @param index 地块索引
   * @param growth 新的生长度
   */
  public setTileGrowth(index: number, growth: number): void {
    if (index < 0 || index >= this.farmTiles.length || !this.farmTiles[index].crop) {
      console.error('Invalid tile index or no crop:', index);
      return;
    }
    
    this.farmTiles[index].crop!.growth = Math.max(0, Math.min(growth, 100));
    
    // 如果生长度达到100%，将地块类型更新为成熟作物
    if (this.farmTiles[index].crop!.growth >= 100) {
      this.farmTiles[index].type = TileType.MATURE_CROP;
    }
  }
  
  /**
   * 切换活动页面
   * @param page 页面名称
   */
  public setActivePage(page: string): void {
    this.activePage = page.toLowerCase();
  }
  
  /**
   * 重置状态（用于新游戏或测试）
   */
  public reset(): void {
    this.mana = 3;
    this.maxMana = 10;
    this.farmers = 5;
    this.maxFarmers = 10;
    this.busyFarmers = 0;
    this.water = 10;
    this.waterAmount = 100;
    this.coins = 100;
    this.seedCount = 20;
    this.activePage = 'farm';
    
    this.farmTiles = [];
    this.initFarmTiles();
  }

  /**
   * 处理地块点击
   * @param tileIndex 地块索引
   * @returns 操作结果对象，包含成功状态和消息
   */
  public handleTileClick(tileIndex: number): { success: boolean, message?: string, action?: string } {
    const tile = this.tiles[tileIndex];

    if (!tile || tile.isLocked) {
      return { success: false, message: "无法交互的地块" };
    }

    switch (tile.type) {
      case TileType.WEED:
        // 尝试分配农民清理杂草
        return this.tryAssignFarmerToWeed(tileIndex);

      case TileType.EMPTY:
        // 尝试种植作物
        return this.tryPlantCrop(tileIndex);

      case TileType.GROWING_CROP:
        // 尝试浇水
        return this.tryWaterCrop(tileIndex);

      case TileType.MATURE_CROP:
        // 收获作物
        return this.harvestCrop(tileIndex);

      case TileType.ITEM:
        // 特殊物品交互
        return this.interactWithItem(tileIndex);
      
      default:
        return { success: false, message: "未知的地块类型" };
    }
  }
  
  /**
   * 尝试分配农民清理杂草
   * @param tileIndex 地块索引
   */
  private tryAssignFarmerToWeed(tileIndex: number): { success: boolean, message?: string, action?: string } {
    // 找一个空闲的农民
    const idleFarmer = this.farmerEntities.find(farmer => farmer.status === 'idle');

    if (!idleFarmer) {
      return { success: false, message: "没有可用的农民", action: "no_farmer" };
    }

    const tile = this.tiles[tileIndex];
    if (!tile || tile.type !== TileType.WEED) {
      return { success: false, message: "无效的地块" };
    }

    // 计算清理时间（与杂草血量成正比）
    const clearTime = tile.stats.health * 20; // 每点血量需要20毫秒

    // 分配农民
    idleFarmer.status = 'working';
    idleFarmer.targetTileIndex = tileIndex;
    idleFarmer.workStartTime = Date.now();
    idleFarmer.workDuration = clearTime;

    // 更新忙碌农民数量
    this.updateBusyFarmers(1);

    return { 
      success: true, 
      message: `农民开始清理杂草，预计需要${(clearTime/1000).toFixed(1)}秒`,
      action: "weed_clearing_started"
    };
  }
  
  /**
   * 尝试种植作物
   * @param tileIndex 地块索引
   */
  private tryPlantCrop(tileIndex: number): { success: boolean, message?: string, action?: string } {
    if (this.seedCount <= 0) {
      return { success: false, message: "没有足够的种子", action: "no_seeds" };
    }

    const tile = this.tiles[tileIndex];
    if (!tile || tile.type !== TileType.EMPTY) {
      return { success: false, message: "无法在此地块种植" };
    }

    // 消耗种子
    this.seedCount--;

    // 创建新作物（默认品质为1，后续可以提升）
    const crop = new Crop(1, tile.level);

    // 种植作物
    const success = tile.plantCrop(crop);

    if (success) {
      // 同步到简化版地块
      this.syncTileToFarmTile(tileIndex);
      
      return { 
        success: true, 
        message: "成功种植作物，需要浇水才能生长", 
        action: "crop_planted" 
      };
    } else {
      // 种植失败，返还种子
      this.seedCount++;
      return { success: false, message: "种植失败" };
    }
  }
  
  /**
   * 尝试浇水
   * @param tileIndex 地块索引
   */
  private tryWaterCrop(tileIndex: number): { success: boolean, message?: string, action?: string } {
    if (this.waterAmount <= 0) {
      return { success: false, message: "没有足够的水", action: "no_water" };
    }

    const tile = this.tiles[tileIndex];
    if (!tile || tile.type !== TileType.GROWING_CROP || !tile.crop) {
      return { success: false, message: "无法浇水" };
    }

    // 消耗水
    this.waterAmount--;
    this.water = Math.max(0, this.water - 1); // 同步UI显示的水量

    // 浇水（默认使用普通水壶）
    const success = tile.waterCrop();

    if (success) {
      // 同步到简化版地块
      this.syncTileToFarmTile(tileIndex);
      
      return { 
        success: true, 
        message: `浇水成功，作物生长进度：${tile.crop.getGrowthProgress().toFixed(0)}%`, 
        action: "crop_watered" 
      };
    } else {
      // 浇水失败，返还水
      this.waterAmount++;
      this.water = Math.min(this.water + 1, this.maxMana);
      return { success: false, message: "浇水失败" };
    }
  }
  
  /**
   * 收获作物
   * @param tileIndex 地块索引
   */
  private harvestCrop(tileIndex: number): { success: boolean, message?: string, action?: string, quality?: number } {
    const tile = this.tiles[tileIndex];
    if (!tile || tile.type !== TileType.MATURE_CROP) {
      return { success: false, message: "无法收获" };
    }

    // 收获作物
    const result = tile.harvestCrop();

    if (result.success) {
      // 增加地块经验
      const expGained = result.quality ? result.quality * 10 : 10;
      const leveledUp = tile.addExperience(expGained);

      // 增加金币
      const coins = result.quality ? result.quality * 5 : 5;
      this.updateCoins(coins);

      // 同步到简化版地块
      this.syncTileToFarmTile(tileIndex);
      
      return { 
        success: true, 
        message: `收获成功，获得${coins}金币${leveledUp ? "，地块升级了！" : ""}`, 
        action: "crop_harvested",
        quality: result.quality
      };
    } else {
      return { success: false, message: "收获失败" };
    }
  }
  
  /**
   * 与特殊物品交互
   * @param tileIndex 地块索引
   */
  private interactWithItem(tileIndex: number): { success: boolean, message?: string, action?: string } {
    const tile = this.tiles[tileIndex];
    
    if (!tile || !tile.item) {
      return { success: false, message: "没有可交互的物品" };
    }
    
    switch (tile.item.type) {
      case ItemType.WATER_POT:
        // 与泉水交互，获得水
        return this.collectSpring(tileIndex);
      
      case ItemType.EXPLOSIVE:
        // 与炸弹交互
        return { 
          success: true, 
          message: "炸弹正在倒计时...", 
          action: "bomb_interaction" 
        };
      
      case ItemType.RELIC:
        // 与遗物交互
        return this.interactWithRelic(tileIndex);
      
      default:
        return { 
          success: true, 
          message: `与${tile.item.name}互动`, 
          action: "item_interaction" 
        };
    }
  }
  
  /**
   * 收集泉水
   * @param tileIndex 地块索引
   */
  private collectSpring(tileIndex: number): { success: boolean, message?: string, action?: string } {
    const tile = this.tiles[tileIndex];
    
    if (!tile || !tile.item || tile.item.type !== ItemType.WATER_POT) {
      return { success: false, message: "不是泉水" };
    }
    
    // 获得水量（基于泉水等级）
    const waterAmount = 10 * Math.max(1, tile.item.quality);
    this.waterAmount += waterAmount;
    this.water = Math.min(this.water + waterAmount, this.maxMana);
    
    // 清除地块
    this.clearTile(tileIndex);
    
    return { 
      success: true, 
      message: `获得${waterAmount}单位水`, 
      action: "spring_collected" 
    };
  }
  
  /**
   * 与遗物交互
   * @param tileIndex 地块索引
   */
  private interactWithRelic(tileIndex: number): { success: boolean, message?: string, action?: string } {
    const tile = this.tiles[tileIndex];
    
    if (!tile || !tile.item || tile.item.type !== ItemType.RELIC) {
      return { success: false, message: "不是遗物" };
    }
    
    // 提升遗物层级
    this.relicLevel++;
    
    // 清除地块
    this.clearTile(tileIndex);
    
    return { 
      success: true, 
      message: `提升遗物层级到${this.relicLevel}级`, 
      action: "relic_upgraded" 
    };
  }
}