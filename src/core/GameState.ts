import { TileType } from '../types/index.d';
import { Tile } from '../entities/Tile';
import { Item } from '../entities/Item';
import { v4 as uuidv4 } from 'uuid';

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
  private _maxFarmers: number = 10;
  private _water: number = 100;
  private _coins: number = 100;
  private _seeds: number = 20;
  
  // 农场状态
  private _tiles: Tile[] = [];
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
      tile.type = TileType.WEED;
      this._tiles.push(tile);
    }
  }

  // Getters
  get mana(): number { return this._mana; }
  get maxMana(): number { return this._maxMana; }
  get water(): number { return this._water; }
  get coins(): number { return this._coins; }
  get seeds(): number { return this._seeds; }
  get tiles(): Tile[] { return this._tiles; }
  get farmers(): Farmer[] { return this._farmers; }
  get farmSize(): { rows: number, cols: number } { return this._farmSize; }
  get farmLevel(): number { return this._farmLevel; }
  get relicLevel(): number { return this._relicLevel; }
  get activePage(): string { return this._activePage; }
  get activeSkill(): string { return this._activeSkill; }
  get skillDeck(): string[] { return this._skillDeck; }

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
      this._tiles[index] = { ...this._tiles[index], ...updates };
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
      _mana: this._mana,
      _maxMana: this._maxMana,
      _water: this._water,
      _coins: this._coins,
      _seeds: this._seeds,
      _tiles: this._tiles.map(tile => ({ ...tile })),
      _farmers: this._farmers.map(farmer => ({ ...farmer })),
      _farmLevel: this._farmLevel,
      _relicLevel: this._relicLevel,
      _activePage: this._activePage,
      _activeSkill: this._activeSkill,
      _skillDeck: [...this._skillDeck]
    };
  }

  // 从快照恢复
  restoreFromSnapshot(snapshot: Partial<GameState>): void {
    Object.assign(this, snapshot);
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
    this._farmLevel = 1;
    this._relicLevel = 1;
    this._activePage = 'farm';
    this.initializeState();
  }
}