import { TileType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { v4 as uuidv4 } from 'uuid';
import { Beast } from '../entities/Beast';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { GameConfig } from './GameConfig';

// 定义农民接口
export interface Farmer {
  id: string;
  status: 'idle' | 'working';
  targetTileIndex: number | null;
  workStartTime: number | null;
  workDuration: number | null;
}

/**
 * 游戏状态类
 * 负责管理游戏状态，并直接处理相关事件
 */
export class GameState {
  // 资源状态
  private _mana: number = 3;
  private _maxMana: number = 10;
  private _farmers: Farmer[] = [];
  private _water: number = 100;
  private _coins: number = 100;
  private _seeds: number = 20;
  
  // 农场状态
  private _tiles: Tile[] = [];
  private _beasts: Beast[] = [];
  private _farmSize = { rows: 9, cols: 6 };
  private _farmLevel: number = 1;
  
  // UI状态
  private _activePage: string = 'farm';
  private _activeSkill: string = '生命涌动';
  private _skillDeck: string[] = ['生命之雨', '', '', ''];

  // 事件系统
  private eventSystem: EventSystem | null = null;
  
  // 游戏配置
  private gameConfig: GameConfig | null = null;

  constructor(eventSystem?: EventSystem, config?: GameConfig) {
    // 设置游戏配置
    if (config) {
      this.gameConfig = config;
    } else {
      this.gameConfig = new GameConfig();
    }
    
    // 初始化状态
    this.initializeState();
    
    // 如果提供了事件系统，则设置事件监听
    if (eventSystem) {
      this.eventSystem = eventSystem;
      this.setupEventListeners();
    }
  }

  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    if (!this.eventSystem) return;

    // 监听各种事件并处理相应的状态更新
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (data: Tile[]) => {
      this._tiles = data;
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
    });

    this.eventSystem.on(GameEvents.TILE_UPDATED, (data: { index: number, type?: TileType, growth?: number }) => {
      const { index, ...tileData } = data;
      if (this._tiles && this._tiles[index]) {
        // 创建一个新的Tile实例并应用更新
        const currentTile = this._tiles[index];
        const updatedTile = new Tile(index);
        Object.assign(updatedTile, currentTile, tileData);
        this._tiles[index] = updatedTile;
        
        // 触发状态更新事件
        this.eventSystem!.emit('state:modified', this);
      }
    });

    this.eventSystem.on(GameEvents.PLAYER_UPDATED, (data: Record<string, any>) => {
      if (!(this as any).player) {
        (this as any).player = {};
      }
      (this as any).player = {
        ...(this as any).player,
        ...data
      };
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: string) => {
      this.setActivePage(data);
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
    });

    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (data: { farmerId: string, tileIndex: number, duration: number }) => {
      if (data && data.farmerId && data.tileIndex) {
        const farmerIndex = this._farmers.findIndex(f => f.id === data.farmerId);
        if (farmerIndex !== -1) {
          this._farmers[farmerIndex] = {
            ...this._farmers[farmerIndex],
            status: 'working',
            targetTileIndex: data.tileIndex,
            workStartTime: Date.now(),
            workDuration: data.duration
          };
          // 触发状态更新事件
          this.eventSystem!.emit('state:modified', this);
        }
      }
    });

    this.eventSystem.on(GameEvents.FARMER_FINISHED, (data: { farmerId?: string }) => {
      if (data && data.farmerId) {
        const farmerIndex = this._farmers.findIndex(f => f.id === data.farmerId);
        if (farmerIndex !== -1) {
          this._farmers[farmerIndex] = {
            ...this._farmers[farmerIndex],
            status: 'idle',
            targetTileIndex: null,
            workStartTime: null,
            workDuration: null
          };
          // 触发状态更新事件
          this.eventSystem!.emit('state:modified', this);
        }
      } else {
        // 如果没有指定farmerId，尝试查找已完成工作的农民
        const currentTime = Date.now();
        let updated = false;
        
        this._farmers.forEach((farmer, index) => {
          if (
            farmer.status === 'working' && 
            farmer.workStartTime !== null && 
            farmer.workDuration !== null && 
            (currentTime - farmer.workStartTime) >= farmer.workDuration
          ) {
            this._farmers[index] = {
              ...farmer,
              status: 'idle',
              targetTileIndex: null,
              workStartTime: null,
              workDuration: null
            };
            updated = true;
          }
        });
        
        if (updated) {
          // 触发状态更新事件
          this.eventSystem!.emit('state:modified', this);
        }
      }
    });

    this.eventSystem.on(GameEvents.BATTLE_STARTED, (data: { timer: number }) => {
      if (!(this as any).battle) {
        (this as any).battle = { inProgress: true, timer: 0, victory: false };
      }
      (this as any).battle.timer = data.timer;
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
    });

    this.eventSystem.on(GameEvents.BATTLE_ENDED, (data: { victory: boolean }) => {
      if ((this as any).battle) {
        (this as any).battle.inProgress = false;
        (this as any).battle.victory = data.victory;
        // 触发状态更新事件
        this.eventSystem!.emit('state:modified', this);
      }
    });

    this.eventSystem.on(GameEvents.BEAST_ATTACKED, (data: Partial<Beast> & { id?: string }) => {
      // 由于beasts是数组类型，我们需要特殊处理
      if (Array.isArray(this._beasts)) {
        // 如果有id，尝试更新现有野兽
        if (data.id) {
          const beastIndex = this._beasts.findIndex(b => b.id === data.id);
          if (beastIndex !== -1) {
            // 更新现有野兽，确保创建一个完整的Beast实例
            const currentBeast = this._beasts[beastIndex];
            
            // 使用当前野兽的属性或数据中的属性（如果有的话）
            const type = data.type || currentBeast.type;
            const level = data.level || currentBeast.level;
            const position = data.position || currentBeast.position;
            
            // 创建一个新的Beast实例并传递所有必需的参数
            const updatedBeast = new Beast(type, level, position);
            // 将当前Beast的属性和data中的新属性合并到新实例中
            Object.assign(updatedBeast, currentBeast, data);
            
            const updatedBeasts = [...this._beasts];
            updatedBeasts[beastIndex] = updatedBeast;
            this._beasts = updatedBeasts;
          } else {
            // 如果找不到，添加新野兽，检查是否有所有必要的属性
            if (data.type && data.level && data.position) {
              const newBeast = new Beast(data.type, data.level, data.position);
              Object.assign(newBeast, data);
              this._beasts = [...this._beasts, newBeast];
            } else {
              console.error('无法创建新的Beast：缺少必要属性', data);
            }
          }
        } else {
          // 没有id，直接添加新野兽，检查是否有所有必要的属性
          if (data.type && data.level && data.position) {
            const beastId = Date.now().toString();
            const newBeast = new Beast(data.type, data.level, data.position);
            Object.assign(newBeast, data, { id: beastId });
            this._beasts = [...this._beasts, newBeast];
          } else {
            console.error('无法创建新的Beast：缺少必要属性', data);
          }
        }
      } else {
        // beasts不是数组，可能是对象或其他类型，使用类型断言处理
        const beastsObj = (this as any).beasts || {};
        const beastId = data.id || Date.now().toString();
        
        // 更新或添加野兽，检查是否有所有必要的属性
        if (data.type && data.level && data.position) {
          const newBeast = new Beast(data.type, data.level, data.position);
          Object.assign(newBeast, data, { id: beastId });
          
          (this as any).beasts = {
            ...beastsObj,
            [beastId]: newBeast
          };
        } else {
          console.error('无法创建新的Beast：缺少必要属性', data);
        }
      }
      
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
    });

    this.eventSystem.on(GameEvents.ITEM_ADD, (data: { id?: string, [key: string]: any }) => {
      if (!(this as any).inventory) {
        (this as any).inventory = { items: {} };
      }
      
      const itemId = data.id || Date.now().toString();
      (this as any).inventory.items[itemId] = data;
      
      // 触发状态更新事件
      this.eventSystem!.emit('state:modified', this);
      this.eventSystem!.emit(GameEvents.INVENTORY_UPDATED, (this as any).inventory);
    });
  }

  /**
   * 通知状态已更改
   * 用于在直接修改状态后触发更新事件
   */
  notifyStateChanged(): void {
    if (this.eventSystem) {
      this.eventSystem.emit('state:modified', this);
    }
  }

  // 初始化状态
  private initializeState(): void {
    if (this.gameConfig) {
      // 使用配置初始化基础值
      this._mana = this.gameConfig.initialMagic;
      this._maxMana = this.gameConfig.maxMagic;
      this._water = this.gameConfig.initialWater;
      this._coins = this.gameConfig.initialGold;
      this._seeds = this.gameConfig.initialSeeds;
      
      // 设置农场尺寸
      this._farmSize = { 
        rows: this.gameConfig.gridRows, 
        cols: this.gameConfig.gridCols
      };
    }
    
    // 初始化农民
    const farmerCount = this.gameConfig ? this.gameConfig.initialFarmers : 10;
    for (let i = 0; i < farmerCount; i++) {
      this._farmers.push({
        id: uuidv4(),
        status: 'idle',
        targetTileIndex: null,
        workStartTime: null,
        workDuration: null
      });
    }

    // 初始化地块
    const totalTiles = this._farmSize.rows * this._farmSize.cols;
    for (let i = 0; i < totalTiles; i++) {
      const tile = new Tile(i);
      // 默认设置为空地
      tile.type = TileType.EMPTY;
      this._tiles.push(tile);
    }

    // 根据 index.html 中的布局设置不同类型的地块
    // 第一行
    this.changeTileTypeByIndex(1, TileType.WEED);
    this.changeTileTypeByIndex(4, TileType.WEED);

    // 第二行
    this.changeTileTypeByIndex(8, TileType.CROP);
    this._tiles[8].growth = 65;
    this.changeTileTypeByIndex(9, TileType.WEED);

    // 第三行
    this.changeTileTypeByIndex(12, TileType.WEED);
    this.changeTileTypeByIndex(15, TileType.CROP); // 成熟水果
    this._tiles[15].growth = 100;
    this.changeTileTypeByIndex(17, TileType.WEED);

    // 第四行
    this.changeTileTypeByIndex(19, TileType.CROP);
    this._tiles[19].growth = 40;
    this.changeTileTypeByIndex(21, TileType.WEED);

    // 第五行
    this.changeTileTypeByIndex(25, TileType.WEED);
    this.changeTileTypeByIndex(28, TileType.CROP);
    this._tiles[28].growth = 80;
    this.changeTileTypeByIndex(29, TileType.WEED);

    // 第六行
    this.changeTileTypeByIndex(30, TileType.WEED);
    this.changeTileTypeByIndex(33, TileType.WEED);

    // 第七行
    this.changeTileTypeByIndex(40, TileType.WEED);

    // 第八行
    this.changeTileTypeByIndex(42, TileType.WEED);
    this.changeTileTypeByIndex(44, TileType.WEED);
    this.changeTileTypeByIndex(45, TileType.CROP);
    this._tiles[45].growth = 20;
    this.changeTileTypeByIndex(47, TileType.WEED);

    // 第九行
    this.changeTileTypeByIndex(49, TileType.WEED);
    this.changeTileTypeByIndex(52, TileType.WEED);
    
    // 初始化 beasts
    this._beasts = [];
  }

  // Getters
  get mana(): number { return this._mana; }
  get maxMana(): number { return this._maxMana; }
  get water(): number { return this._water; }
  get coins(): number { return this._coins; }
  get seeds(): number { return this._seeds; }
  get tiles(): Tile[] { return this._tiles; }
  set tiles(tiles: Tile[]) { this._tiles = tiles; }
  get farmers(): Farmer[] { return this._farmers; }
  get farmSize(): { rows: number, cols: number } { return this._farmSize; }
  get farmLevel(): number { return this._farmLevel; }
  get activePage(): string { return this._activePage; }
  get activeSkill(): string { return this._activeSkill; }
  get skillDeck(): string[] { return this._skillDeck; }
  get beasts(): Beast[] { return this._beasts; }
  
  // Setters
  set beasts(beasts: Beast[]) { this._beasts = beasts; }

  // 状态更新方法
  updateMana(amount: number): void {
    this._mana = Math.max(0, Math.min(this._maxMana, this._mana + amount));
  }

  updateWater(amount: number): void {
    this._water = Math.max(0, this._water + amount);
  }

  updateCoins(amount: number): void {
    this._coins = Math.max(0, this._coins + amount);
  }

  updateSeeds(amount: number): void {
    this._seeds = Math.max(0, this._seeds + amount);
  }

  updateTile(index: number, updates: Partial<Tile>): void {
    if (index >= 0 && index < this._tiles.length) {
      const currentTile = this._tiles[index];
      const updatedTile = Object.assign(new Tile(index), currentTile, updates);
      this._tiles[index] = updatedTile;
    }
  }

  updateFarmer(farmerId: string, updates: Partial<Farmer>): void {
    const farmerIndex = this._farmers.findIndex(f => f.id === farmerId);
    if (farmerIndex !== -1) {
      this._farmers[farmerIndex] = { ...this._farmers[farmerIndex], ...updates };
    }
  }

  setActivePage(page: string): void {
    this._activePage = page;
  }

  setFarmLevel(level: number): void {
    this._farmLevel = level;
  }

  // 状态查询方法
  getAvailableFarmers(): number {
    return this._farmers.filter(f => f.status === 'idle').length;
  }

  getTile(index: number): Tile | null {
    return index >= 0 && index < this._tiles.length ? this._tiles[index] : null;
  }

  // 状态快照
  createSnapshot(): Partial<GameState> {
    return {
      mana: this._mana,
      maxMana: this._maxMana,
      water: this._water,
      coins: this._coins,
      seeds: this._seeds,
      tiles: this._tiles.map(tile => {
        const newTile = new Tile(tile.index);
        return Object.assign(newTile, tile);
      }),
      farmers: this._farmers.map(farmer => ({ ...farmer })),
      farmLevel: this._farmLevel,
      activePage: this._activePage,
      activeSkill: this._activeSkill,
      skillDeck: [...this._skillDeck],
      beasts: this._beasts
    };
  }

  // 从快照恢复
  restoreFromSnapshot(snapshot: Partial<GameState>): void {
    if (snapshot.mana !== undefined) this._mana = snapshot.mana;
    if (snapshot.maxMana !== undefined) this._maxMana = snapshot.maxMana;
    if (snapshot.water !== undefined) this._water = snapshot.water;
    if (snapshot.coins !== undefined) this._coins = snapshot.coins;
    if (snapshot.seeds !== undefined) this._seeds = snapshot.seeds;
    if (snapshot.farmers !== undefined) this._farmers = snapshot.farmers;
    if (snapshot.tiles !== undefined) this._tiles = snapshot.tiles;
    if (snapshot.farmLevel !== undefined) this._farmLevel = snapshot.farmLevel;
    if (snapshot.activePage !== undefined) this._activePage = snapshot.activePage;
    if (snapshot.activeSkill !== undefined) this._activeSkill = snapshot.activeSkill;
    if (snapshot.skillDeck !== undefined) this._skillDeck = snapshot.skillDeck;
    if (snapshot.beasts !== undefined) this._beasts = snapshot.beasts;
  }

  // 重置状态
  reset(): void {
    if (this.gameConfig) {
      this._mana = this.gameConfig.initialMagic;
      this._maxMana = this.gameConfig.maxMagic;
      this._water = this.gameConfig.initialWater;
      this._coins = this.gameConfig.initialGold;
      this._seeds = this.gameConfig.initialSeeds;
    } else {
      this._mana = 3;
      this._maxMana = 10;
      this._water = 100;
      this._coins = 100;
      this._seeds = 20;
    }
    
    this._farmers = [];
    this._tiles = [];
    this._beasts = [];
    this._farmLevel = 1;
    this._activePage = 'farm';
    this.initializeState();
  }

  /**
   * 改变指定位置地块的类型
   * @param x 横坐标
   * @param y 纵坐标
   * @param type 新的地块类型
   */
  changeTileTypeByXY(x: number, y: number, type: TileType): void {
    const index = y * this._farmSize.cols + x;
    if (index >= 0 && index < this._tiles.length) {
      this._tiles[index].type = type;
    }
  }

  /**
   * 改变指定索引地块的类型
   * @param index 地块索引
   * @param type 新的地块类型
   */
  changeTileTypeByIndex(index: number, type: TileType): void {
    if (index >= 0 && index < this._tiles.length) {
      this._tiles[index].type = type;
    }
  }

  /**
   * 设置指定位置地块的生长状态
   * @param x 横坐标
   * @param y 纵坐标
   * @param growth 生长进度（0-100）
   */
  setTileGrowth(x: number, y: number, growth: number): void {
    const index = y * this._farmSize.cols + x;
    if (index >= 0 && index < this._tiles.length) {
      const tile = this._tiles[index];
      tile.growth = Math.max(0, Math.min(100, growth));
    }
  }
}