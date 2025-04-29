import { TileType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { v4 as uuidv4 } from 'uuid';
import { Beast } from '../entities/Beast';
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
 * 只负责管理游戏状态，不包含业务逻辑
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
  private _relicLevel: number = 1;
  
  // UI状态
  private _activePage: string = 'farm';
  private _activeSkill: string = '生命涌动';
  private _skillDeck: string[] = ['生命之雨', '', '', ''];

  constructor() {
    this.initializeState();
  }

  // 初始化状态
  private initializeState(): void {
    // 初始化农民
    for (let i = 0; i < 5; i++) {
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
    this.changeTileTypeByIndex(8, TileType.GROWING_CROP);
    this._tiles[8].growth = 65;
    this.changeTileTypeByIndex(11, TileType.SPRING); // 泉水

    // 第三行
    this.changeTileTypeByIndex(12, TileType.WEED);
    this.changeTileTypeByIndex(15, TileType.MATURE_CROP); // 成熟水果
    this._tiles[15].growth = 100;
    this.changeTileTypeByIndex(17, TileType.WEED);

    // 第四行
    this.changeTileTypeByIndex(19, TileType.GROWING_CROP);
    this._tiles[19].growth = 40;
    this.changeTileTypeByIndex(21, TileType.WEED);

    // 第五行
    this.changeTileTypeByIndex(25, TileType.WEED);
    this.changeTileTypeByIndex(26, TileType.BOMB); // 炸弹
    this.changeTileTypeByIndex(28, TileType.GROWING_CROP);
    this._tiles[28].growth = 80;
    this.changeTileTypeByIndex(29, TileType.WEED);

    // 第六行
    this.changeTileTypeByIndex(30, TileType.WEED);
    this.changeTileTypeByIndex(33, TileType.WEED);

    // 第七行
    this.changeTileTypeByIndex(38, TileType.RELIC); // 遗物
    this.changeTileTypeByIndex(40, TileType.WEED);

    // 第八行
    this.changeTileTypeByIndex(42, TileType.WEED);
    this.changeTileTypeByIndex(44, TileType.WEED);
    this.changeTileTypeByIndex(45, TileType.GROWING_CROP);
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
  get relicLevel(): number { return this._relicLevel; }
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

  setRelicLevel(level: number): void {
    this._relicLevel = level;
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
      relicLevel: this._relicLevel,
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
    if (snapshot.relicLevel !== undefined) this._relicLevel = snapshot.relicLevel;
    if (snapshot.activePage !== undefined) this._activePage = snapshot.activePage;
    if (snapshot.activeSkill !== undefined) this._activeSkill = snapshot.activeSkill;
    if (snapshot.skillDeck !== undefined) this._skillDeck = snapshot.skillDeck;
    if (snapshot.beasts !== undefined) this._beasts = snapshot.beasts;
  }

  // 重置状态
  reset(): void {
    this._mana = 3;
    this._maxMana = 10;
    this._water = 100;
    this._coins = 100;
    this._seeds = 20;
    this._farmers = [];
    this._tiles = [];
    this._beasts = [];
    this._farmLevel = 1;
    this._relicLevel = 1;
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