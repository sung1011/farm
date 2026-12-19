import { TileType, PetType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { Pet } from '../entities/Pet';
import { v4 as uuidv4 } from 'uuid';
import { Beast } from '../entities/Beast';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { GameConfig } from './GameConfig';
import { Player } from '../entities/Player';

// 定义农民接口
export interface Farmer {
  id: string;
  status: 'idle' | 'working';
  targetTileIndex: number | null;
  workStartTime: number | null;
  workDuration: number | null;
}

export interface FarmBuffSummary {
  growthSpeedPct: number;
  harvestBonusPct: number;
  seedDropPct: number;
  healPowerPct: number;
  manaRegenPct: number;
  cropDamageReductionPct: number;
  beastAffinityPct: number;
  pacifyDurationPct: number;
  activeTalentCount: number;
  activeBondCount: number;
  activePetCount: number;
}

export interface OfflineProgressResult {
  elapsedSeconds: number;
  grewCount: number;
  maturedCount: number;
  leveledUp: boolean;
}

export interface CodexMilestoneDef {
  id: string;
  category: 'beast' | 'pet';
  target: number;
  title: string;
  rewardCoins: number;
  rewardSeeds: number;
  rewardTalentPoints?: number;
  rewardLabel: string;
}

export const CODEX_MILESTONES: CodexMilestoneDef[] = [
  { id: 'beast_1', category: 'beast', target: 1, title: '接待 1 种异兽', rewardCoins: 40, rewardSeeds: 3, rewardLabel: '+40金 +3种' },
  { id: 'beast_3', category: 'beast', target: 3, title: '接待 3 种异兽', rewardCoins: 100, rewardSeeds: 5, rewardLabel: '+100金 +5种' },
  { id: 'beast_6', category: 'beast', target: 6, title: '接待 6 种异兽', rewardCoins: 240, rewardSeeds: 0, rewardTalentPoints: 1, rewardLabel: '+240金 +1天赋' },
  { id: 'pet_1', category: 'pet', target: 1, title: '结伴 1 种牧灵', rewardCoins: 60, rewardSeeds: 4, rewardLabel: '+60金 +4种' },
  { id: 'pet_3', category: 'pet', target: 3, title: '结伴 3 种牧灵', rewardCoins: 180, rewardSeeds: 0, rewardTalentPoints: 1, rewardLabel: '+180金 +1天赋' },
  { id: 'pet_6', category: 'pet', target: 6, title: '结伴 6 种牧灵', rewardCoins: 400, rewardSeeds: 0, rewardTalentPoints: 1, rewardLabel: '+400金 +1天赋' }
];

export interface FarmChronicleStats {
  totalCoinsEarned: number;
  totalCropsHarvested: number;
  totalBeastsHosted: number;
  totalBeastsTamed: number;
  bestSurvivalStreak: number;
  totalHealsCast: number;
}

export interface WeatherStateView {
  id: string;
  icon: string;
  name: string;
  shortDesc: string;
  growthSpeedPct: number;
  manaRegenPct: number;
  goldBonusPct: number;
  bountyMultiplier: number;
  spawnSpeedMultiplier: number;
}

/**
 * 游戏状态类
 * 负责管理游戏状态，并直接处理相关事件
 */
export class GameState {
  // 资源状态
  private _mana: number = 0;
  private _maxMana: number = 0;
  private _farmers: Farmer[] = [];
  private _coins: number = 0;
  private _seeds: number = 0;

  // 农场状态
  private _tiles: Tile[] = [];
  private _beasts: Beast[] = [];
  private _insideBeasts: Beast[] = []; // 场内野兽
  private _outsideBeasts: Beast[] = []; // 场外野兽
  private _farmSize = { rows: 0, cols: 0 };
  private _farmLevel: number = 1;

  // 农场升级状态
  private _farmUpgradeOrders: number = 0; // 已完成的升级订单数
  private _farmUpgradeStartTime: number | null = null; // 升级开始时间
  private _farmUpgradeEndTime: number | null = null; // 升级结束时间
  private _isUpgrading: boolean = false; // 是否正在升级中
  private _upgradeTimeoutId: number | null = null; // 当前升级倒计时定时器

  // 玩家状态
  private _player: Player | null = null;

  // 古树天赋状态（单一数据源，供 TalentRenderer / BottomNav / 核心玩法共享）
  private _unlockedTalents: Set<string> = new Set();
  private _availableTalentPoints: number = 1;

  // 新手前 60 秒轻量引导进度（持久化至本地存档）
  private _onboardingStep: number = 0;
  private _onboardingProgress: number = 0;
  private _onboardingDismissed: boolean = false;

  // 图鉴收集记录与已领取里程碑（持久化至本地存档）
  private _discoveredBeasts: Set<string> = new Set();
  private _claimedMilestones: Set<string> = new Set();

  // 当前天象状态与农庄编年史战绩（战绩持久化至本地存档）
  private _currentWeather: WeatherStateView = {
    id: 'sunny',
    icon: '☀️',
    name: '晴风和煦',
    shortDesc: '微风拂过沙盘，农田稳步生长',
    growthSpeedPct: 0,
    manaRegenPct: 0,
    goldBonusPct: 0,
    bountyMultiplier: 1.0,
    spawnSpeedMultiplier: 1.0
  };
  private _stats: FarmChronicleStats = {
    totalCoinsEarned: 0,
    totalCropsHarvested: 0,
    totalBeastsHosted: 0,
    totalBeastsTamed: 0,
    bestSurvivalStreak: 0,
    totalHealsCast: 0
  };

  // UI状态
  private _activePage: string = 'farm';
  private _activeSkill: string = '生命涌动';
  private _skillDeck: string[] = ['生命之雨', '', '', ''];

  // 治疗系统状态
  private _healingMana: number = 100;
  private _maxHealingMana: number = 100;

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

  /**
   * 初始化游戏状态
   */
  private initializeState(): void {
    if (!this.gameConfig) {
      this.gameConfig = new GameConfig();
    }

    // 使用GameConfig的配置值初始化
    this._mana = this.gameConfig.initialMagic;
    this._maxMana = this.gameConfig.maxMagic;
    this._coins = this.gameConfig.initialGold;
    this._seeds = this.gameConfig.initialSeeds;
    this._farmSize = { rows: this.gameConfig.gridRows, cols: this.gameConfig.gridCols };

    // 初始化农民
    this._farmers = [];
    for (let i = 0; i < this.gameConfig.initialFarmers; i++) {
      this._farmers.push({
        id: uuidv4(),
        status: 'idle',
        targetTileIndex: null,
        workStartTime: null,
        workDuration: null
      });
    }

    // 初始化地块
    this._tiles = [];
    const totalTiles = this._farmSize.rows * this._farmSize.cols;
    for (let i = 0; i < totalTiles; i++) {
      const isUnlocked = i < this.gameConfig.initialUnlockedTiles;
      const tile = new Tile(i);
      tile.isLocked = !isUnlocked;
      this._tiles.push(tile);
    }

    // 初始化技能槽位
    this._skillDeck = Array(this.gameConfig.skillSlots).fill('');
    this._skillDeck[0] = '生命之雨'; // 默认第一个技能

    // 初始化玩家（干净开局：0 只初始宠物，通过收服异兽或工坊招募获得）
    this._player = new Player();

    // 确保更新未激活羁绊列表（初始化，不消耗金币）
    console.log('GameState: 初始化未激活羁绊列表');

    // 检查宠物羁绊数据是否正确加载
    console.log('GameState: 检查宠物羁绊数据', this._player.petBonds);

    // 确保羁绊数据已正确加载
    if (this._player.petBonds.length === 0) {
      console.error('GameState: 宠物羁绊数据未正确加载');
      // 重新初始化羁绊数据
      this._player.petBonds = JSON.parse(JSON.stringify(require('../data/petBonds').PetBonds));
      console.log('GameState: 重新加载宠物羁绊数据', this._player.petBonds);
    }

    // 强制更新未激活羁绊列表，传递this作为gameState参数
    const updateResult = this._player.updateVisibleBonds(false, this);
    console.log('GameState: 更新未激活羁绊列表结果', updateResult);

    // 检查是否成功初始化了未激活羁绊
    if (this._player.visibleBonds.length === 0) {
      console.warn('GameState: 未激活羁绊列表为空，尝试再次初始化');
      this._player.updateVisibleBonds(false, this);
    }

    console.log('GameState: 初始化后的未激活羁绊列表', this._player.visibleBonds);

    // 如果仍然为空，尝试手动添加一些羁绊ID
    if (this._player.visibleBonds.length === 0 && this._player.petBonds.length > 0) {
      console.warn('GameState: 未激活羁绊列表仍然为空，尝试手动添加羁绊');

      // 获取所有未激活的羁绊
      const unactivatedBonds = this._player.petBonds
        .filter(bond => this._player && !this._player.activatedBonds.includes(bond.id))
        .slice(0, 3);

      // 手动添加到可见列表
      unactivatedBonds.forEach(bond => {
        this._player && this._player.visibleBonds.push(bond.id);
        console.log('GameState: 手动添加未激活羁绊', bond.name);
      });

      console.log('GameState: 手动添加后的未激活羁绊列表', this._player.visibleBonds);
    }

    // 确保至少有3个可见羁绊
    if (this._player.visibleBonds.length < 3 && this._player.petBonds.length >= 3) {
      console.warn('GameState: 可见羁绊数量不足3个，尝试添加更多羁绊');

      // 获取所有未激活且未显示的羁绊
      const availableBonds = this._player.petBonds
        .filter(bond =>
          this._player &&
          !this._player.activatedBonds.includes(bond.id) &&
          !this._player.visibleBonds.includes(bond.id)
        );

      // 随机选择一些羁绊添加到可见列表，直到达到3个
      while (this._player.visibleBonds.length < 3 && availableBonds.length > 0) {
        const randomIndex = Math.floor(Math.random() * availableBonds.length);
        const bond = availableBonds.splice(randomIndex, 1)[0];
        this._player.visibleBonds.push(bond.id);
        console.log('GameState: 额外添加未激活羁绊', bond.name);
      }

      console.log('GameState: 补充后的未激活羁绊列表', this._player.visibleBonds);
    }
  }

  // Getters
  get mana(): number { return this._mana; }
  get maxMana(): number { return this._maxMana; }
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

  // 农场升级相关的getter
  get farmUpgradeOrders(): number { return this._farmUpgradeOrders; }
  get farmUpgradeStartTime(): number | null { return this._farmUpgradeStartTime; }
  get farmUpgradeEndTime(): number | null { return this._farmUpgradeEndTime; }
  get isUpgrading(): boolean { return this._isUpgrading; }

  // 获取升级进度百分比
  get upgradeProgress(): number {
    if (!this._isUpgrading || !this._farmUpgradeStartTime || !this._farmUpgradeEndTime) {
      return 0;
    }

    const now = Date.now();
    const totalTime = this._farmUpgradeEndTime - this._farmUpgradeStartTime;
    const elapsedTime = now - this._farmUpgradeStartTime;

    return Math.min(100, Math.max(0, (elapsedTime / totalTime) * 100));
  }

  // 获取剩余升级时间（毫秒）
  get upgradeTimeRemaining(): number {
    if (!this._isUpgrading || !this._farmUpgradeEndTime) {
      return 0;
    }

    const now = Date.now();
    return Math.max(0, this._farmUpgradeEndTime - now);
  }
  get insideBeasts(): Beast[] { return this._insideBeasts; }
  set insideBeasts(beasts: Beast[]) { this._insideBeasts = beasts; this.notifyStateChanged(); }
  get outsideBeasts(): Beast[] { return this._outsideBeasts; }
  set outsideBeasts(beasts: Beast[]) { this._outsideBeasts = beasts; this.notifyStateChanged(); }
  get player(): Player | null { return this._player; }
  set player(player: Player | null) { this._player = player; this.notifyStateChanged(); }

  // 治疗系统状态访问器
  get healingMana(): number { return this._healingMana; }
  set healingMana(mana: number) { this._healingMana = mana; this.notifyStateChanged(); }
  get maxHealingMana(): number { return this._maxHealingMana; }
  set maxHealingMana(maxMana: number) { this._maxHealingMana = maxMana; this.notifyStateChanged(); }

  // Setters
  set beasts(beasts: Beast[]) { this._beasts = beasts; }

  /**
   * 获取游戏配置
   * @returns 当前游戏配置
   */
  getGameConfig(): GameConfig | null {
    return this.gameConfig;
  }

  // 状态更新方法
  updateMana(amount: number): void {
    this._mana = Math.max(0, Math.min(this._maxMana, this._mana + amount));
  }



  updateCoins(amount: number): void {
    this._coins = Math.max(0, this._coins + amount);
    if (amount > 0) {
      this._stats.totalCoinsEarned += Math.round(amount);
    }

    // 如果提供了事件系统，触发资源更新事件
    if (this.eventSystem) {
      this.eventSystem.emit(GameEvents.RESOURCE_UPDATED, {
        resource: 'coins',
        amount: Math.abs(amount),
        type: amount > 0 ? 'increase' : 'decrease',
        total: this._coins
      });

      // 通知状态变化
      this.notifyStateChanged();
    }
  }

  /**
   * 更新种子数量
   * @param amount 增加（正数）或减少（负数）的种子数量
   */
  updateSeeds(amount: number): void {
    this._seeds = Math.max(0, this._seeds + amount);

    // 如果提供了事件系统，触发资源更新事件
    if (this.eventSystem) {
      this.eventSystem.emit(GameEvents.RESOURCE_UPDATED, {
        resource: 'seeds',
        amount: Math.abs(amount),
        type: amount > 0 ? 'increase' : 'decrease',
        total: this._seeds
      });

      if (amount > 0) {
        // 触发种子获取事件
        this.eventSystem.emit(GameEvents.SEED_OBTAINED, {
          seeds: amount,
          total: this._seeds
        });
      }

      // 通知状态变化
      this.notifyStateChanged();
    }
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
    // 触发状态更新事件
    this.notifyStateChanged();
  }

  /**
   * 添加升级订单
   * @returns 是否成功添加订单
   */
  addUpgradeOrder(): boolean {
    // 检查是否正在升级中
    if (this._isUpgrading) {
      return false;
    }

    // 获取当前等级的详情
    const levelDetails = this.gameConfig?.farmLevelDetails[this._farmLevel - 1];
    if (!levelDetails) {
      return false;
    }

    // 检查是否已经是最高等级
    if (!this.gameConfig || this._farmLevel >= this.gameConfig.farmLevelDetails.length) {
      return false;
    }

    // 检查金币是否足够
    if (this._coins < levelDetails.coins) {
      return false;
    }

    // 扣除金币
    this._coins -= levelDetails.coins;

    // 如果提供了事件系统，触发资源更新事件
    if (this.eventSystem) {
      this.eventSystem.emit(GameEvents.RESOURCE_UPDATED, {
        resource: 'coins',
        amount: levelDetails.coins,
        type: 'decrease',
        total: this._coins
      });
    }

    // 增加已完成订单数
    this._farmUpgradeOrders++;

    // 触发状态更新事件
    this.notifyStateChanged();

    return true;
  }

  /**
   * 开始升级
   */
  startUpgrade(): void {
    // 获取当前等级的详情
    const levelDetails = this.gameConfig?.farmLevelDetails[this._farmLevel - 1];
    if (!levelDetails) {
      return;
    }

    // 解析升级时间
    const timeStr = levelDetails.time;
    let durationMs = 0;

    if (timeStr.includes('秒')) {
      const seconds = parseInt(timeStr.replace('秒', ''), 10);
      durationMs = seconds * 1000;
    } else if (timeStr.includes('min')) {
      const minutes = parseInt(timeStr.replace('min', ''), 10);
      durationMs = minutes * 60 * 1000;
    } else if (timeStr.includes('分钟')) {
      const minutes = parseInt(timeStr.replace('分钟', ''), 10);
      durationMs = minutes * 60 * 1000;
    } else if (timeStr.includes('小时')) {
      const hours = parseInt(timeStr.replace('小时', ''), 10);
      durationMs = hours * 60 * 60 * 1000;
    } else if (timeStr.includes('天')) {
      const days = parseInt(timeStr.replace('天', ''), 10);
      durationMs = days * 24 * 60 * 60 * 1000;
    } else if (timeStr.includes('周')) {
      const weeks = parseInt(timeStr.replace('周', ''), 10);
      durationMs = weeks * 7 * 24 * 60 * 60 * 1000;
    }

    // 确保durationMs至少为1000毫秒（1秒）
    durationMs = Math.max(1000, durationMs);

    // 设置升级状态
    this._isUpgrading = true;
    this._farmUpgradeStartTime = Date.now();
    this._farmUpgradeEndTime = this._farmUpgradeStartTime + durationMs;

    // 触发状态更新事件
    this.notifyStateChanged();

    // 设置定时器，在升级完成后自动升级
    this.scheduleUpgradeTimer(durationMs);
  }

  /**
   * 调度农场升级完成定时器（自动清理旧定时器，防止重复触发）
   */
  private scheduleUpgradeTimer(delayMs: number): void {
    this.clearUpgradeTimer();
    this._upgradeTimeoutId = window.setTimeout(() => {
      this._upgradeTimeoutId = null;
      this.completeUpgrade();
    }, Math.max(100, delayMs));
  }

  /**
   * 清理农场升级定时器
   */
  private clearUpgradeTimer(): void {
    if (this._upgradeTimeoutId !== null) {
      window.clearTimeout(this._upgradeTimeoutId);
      this._upgradeTimeoutId = null;
    }
  }

  /**
   * 完成升级
   */
  completeUpgrade(): void {
    // 检查是否正在升级中
    if (!this._isUpgrading) {
      return;
    }

    // 检查是否达到升级结束时间
    const now = Date.now();
    if (this._farmUpgradeEndTime && now < this._farmUpgradeEndTime) {
      // 还未到达升级结束时间
      return;
    }

    this.clearUpgradeTimer();

    // 升级农场等级
    this._farmLevel++;

    // 重置升级状态
    this._farmUpgradeOrders = 0;
    this._farmUpgradeStartTime = null;
    this._farmUpgradeEndTime = null;
    this._isUpgrading = false;

    // 触发农场等级变更事件
    if (this.eventSystem) {
      // 使用正确的事件名称
      this.eventSystem.emit('farm:levelup', {
        level: this._farmLevel,
        orders: this._farmUpgradeOrders
      });

      // 同时触发自定义事件，用于UI组件监听
      const customEvent = new CustomEvent('farm:level_changed', {
        detail: {
          level: this._farmLevel,
          orders: this._farmUpgradeOrders
        }
      });
      document.dispatchEvent(customEvent);
    }

    // 触发状态更新事件
    this.notifyStateChanged();
  }

  /**
   * 加速升级（使用道具或特殊能力）
   * @param speedUpPercent 加速百分比（0-100）
   */
  speedUpUpgrade(speedUpPercent: number): void {
    // 检查是否正在升级中
    if (!this._isUpgrading || !this._farmUpgradeEndTime) {
      return;
    }

    // 计算剩余时间
    const now = Date.now();
    const remainingTime = this._farmUpgradeEndTime - now;

    // 计算减少的时间
    const reduceTime = remainingTime * (speedUpPercent / 100);

    // 更新升级结束时间
    this._farmUpgradeEndTime -= reduceTime;

    // 触发状态更新事件
    this.notifyStateChanged();
  }

  // 古树天赋与农庄全局守护增益聚合
  get unlockedTalents(): Set<string> {
    return this._unlockedTalents;
  }

  get availableTalentPoints(): number {
    return this._availableTalentPoints;
  }

  set availableTalentPoints(points: number) {
    this._availableTalentPoints = Math.max(0, Math.floor(points));
  }

  public unlockTalent(nodeId: string): boolean {
    if (this._unlockedTalents.has(nodeId) || this._availableTalentPoints <= 0) {
      return false;
    }
    this._availableTalentPoints -= 1;
    this._unlockedTalents.add(nodeId);
    return true;
  }

  public addTalentPoints(amount: number = 1): void {
    this._availableTalentPoints = Math.max(0, this._availableTalentPoints + amount);
  }

  // 新手前 60 秒引导进度存取接口
  get onboardingStep(): number {
    return this._onboardingStep;
  }

  get onboardingProgress(): number {
    return this._onboardingProgress;
  }

  get onboardingDismissed(): boolean {
    return this._onboardingDismissed;
  }

  public setOnboardingProgress(progress: number): void {
    this._onboardingProgress = Math.max(0, Math.floor(progress));
    this.notifyStateChanged();
  }

  public advanceOnboardingStep(nextStep: number): void {
    this._onboardingStep = Math.max(0, Math.floor(nextStep));
    this._onboardingProgress = 0;
    this.notifyStateChanged();
  }

  public dismissOnboarding(): void {
    this._onboardingDismissed = true;
    this.notifyStateChanged();
  }

  // 图鉴收集记录与里程碑存取接口
  get discoveredBeasts(): Set<string> {
    return this._discoveredBeasts;
  }

  get claimedMilestones(): Set<string> {
    return this._claimedMilestones;
  }

  public recordDiscoveredBeast(beastType: string): boolean {
    if (!beastType || this._discoveredBeasts.has(beastType)) {
      return false;
    }
    this._discoveredBeasts.add(beastType);
    this.notifyStateChanged();
    return true;
  }

  public getCodexMilestoneProgress(def: CodexMilestoneDef): number {
    if (def.category === 'beast') {
      return this._discoveredBeasts.size;
    }
    return this._player?.pets ? this._player.pets.length : 0;
  }

  public getClaimableCodexMilestoneCount(): number {
    return CODEX_MILESTONES.filter(
      def => !this._claimedMilestones.has(def.id) && this.getCodexMilestoneProgress(def) >= def.target
    ).length;
  }

  public claimCodexMilestone(milestoneId: string): CodexMilestoneDef | null {
    const def = CODEX_MILESTONES.find(m => m.id === milestoneId);
    if (!def || this._claimedMilestones.has(def.id)) {
      return null;
    }
    if (this.getCodexMilestoneProgress(def) < def.target) {
      return null;
    }

    this._claimedMilestones.add(def.id);
    if (def.rewardCoins > 0) this.updateCoins(def.rewardCoins);
    if (def.rewardSeeds > 0) this.updateSeeds(def.rewardSeeds);
    if (def.rewardTalentPoints && def.rewardTalentPoints > 0) {
      this.addTalentPoints(def.rewardTalentPoints);
    }
    this.notifyStateChanged();
    return def;
  }

  // 天象状态与农庄编年史战绩接口
  get currentWeather(): WeatherStateView {
    return this._currentWeather;
  }

  public setCurrentWeather(weather: WeatherStateView): void {
    this._currentWeather = { ...weather };
  }

  get farmStats(): FarmChronicleStats {
    return { ...this._stats };
  }

  public recordHarvestStat(count: number = 1): void {
    this._stats.totalCropsHarvested += Math.max(0, Math.floor(count));
  }

  public recordBeastHostedStat(): void {
    this._stats.totalBeastsHosted += 1;
  }

  public recordBeastTamedStat(): void {
    this._stats.totalBeastsTamed += 1;
  }

  public recordSurvivalStreakStat(streak: number): void {
    if (streak > this._stats.bestSurvivalStreak) {
      this._stats.bestSurvivalStreak = Math.floor(streak);
    }
  }

  public recordHealCastStat(): void {
    this._stats.totalHealsCast += 1;
  }

  public getFarmBuffSummary(): FarmBuffSummary {
    const t = this._unlockedTalents;
    let growthSpeedPct = (t.has('harvest_2') ? 35 : 0) + (this._currentWeather?.growthSpeedPct || 0);
    let harvestBonusPct = (t.has('harvest_3') ? 25 : 0) + (t.has('beast_3') ? 15 : 0) + (this._currentWeather?.goldBonusPct || 0);
    let seedDropPct = t.has('harvest_1') ? 8 : 0;
    let healPowerPct = t.has('healing_2') ? 20 : 0;
    let manaRegenPct = (t.has('healing_1') ? 25 : 0) + (this._currentWeather?.manaRegenPct || 0);
    let cropDamageReductionPct = t.has('healing_3') ? 25 : 0;
    const beastAffinityPct = t.has('beast_1') ? 25 : 0;
    const pacifyDurationPct = t.has('beast_2') ? 30 : 0;

    // 1. 聚合已拥有牧灵伙伴的直接被动加成（按类别与宠物等级缩放）
    let activePetCount = 0;
    if (this._player && Array.isArray(this._player.pets)) {
      const activePets = this._player.pets.filter(p => p && p.isActive !== false);
      activePetCount = activePets.length;
      activePets.forEach(pet => {
        const lv = Math.max(1, pet.level || 1);
        const typeStr = String(pet.type || '');
        if (
          typeStr.startsWith('farmGod') ||
          typeStr.startsWith('waterGod') ||
          typeStr.startsWith('earthGod') ||
          typeStr.startsWith('warGod') ||
          typeStr.startsWith('wisdomGod')
        ) {
          // 传说牧灵：全维度强力守护
          growthSpeedPct += 10 * lv;
          harvestBonusPct += 12 * lv;
          cropDamageReductionPct += 6 * lv;
          healPowerPct += 8 * lv;
        } else if (
          typeStr.startsWith('shield') ||
          typeStr.startsWith('battle') ||
          typeStr.startsWith('archer') ||
          typeStr.startsWith('alarm') ||
          typeStr.startsWith('healing') ||
          typeStr.startsWith('tactical') ||
          typeStr.startsWith('protection') ||
          typeStr.startsWith('taunt')
        ) {
          // 守卫战斗系：减伤 + 灵愈增幅
          cropDamageReductionPct += 4 * lv;
          healPowerPct += 5 * lv;
        } else if (
          typeStr.startsWith('explorer') ||
          typeStr.startsWith('decor') ||
          typeStr.startsWith('farming') ||
          typeStr.startsWith('harvest')
        ) {
          // 史诗秘境系：丰收收益 + 回灵
          harvestBonusPct += 8 * lv;
          manaRegenPct += 6 * lv;
        } else {
          // 农庄助手系：生长提速 + 掉种概率
          growthSpeedPct += 6 * lv;
          seedDropPct += 2 * lv;
        }
      });
    }

    // 2. 聚合已激活宠物羁绊共鸣加成
    let activeBondCount = 0;
    if (this._player && typeof this._player.getActivatedBonds === 'function') {
      const bonds = this._player.getActivatedBonds();
      activeBondCount = bonds.length;
      bonds.forEach(bond => {
        const mag = bond.effect?.magnitude || 0;
        switch (bond.effect?.type) {
          case 'growthSpeed':
            growthSpeedPct += mag;
            break;
          case 'harvestBonus':
            harvestBonusPct += mag;
            break;
          case 'waterEfficiency':
            manaRegenPct += mag;
            break;
          case 'farmEfficiency':
            growthSpeedPct += Math.round(mag * 0.5);
            harvestBonusPct += Math.round(mag * 0.5);
            break;
        }
      });
    }

    // 减伤设置合理上限（70%），保持战斗张力
    cropDamageReductionPct = Math.min(70, cropDamageReductionPct);

    return {
      growthSpeedPct,
      harvestBonusPct,
      seedDropPct,
      healPowerPct,
      manaRegenPct,
      cropDamageReductionPct,
      beastAffinityPct,
      pacifyDurationPct,
      activeTalentCount: t.size,
      activeBondCount,
      activePetCount
    };
  }

  /**
   * 判断当前农场是否可交付一笔商队订单或已集齐订单可立即晋升
   */
  public canAdvanceFarmUpgrade(): { readyToLevelUp: boolean; canSubmitOrder: boolean; nextLevel: number; orderCost: number; ordersDone: number; ordersRequired: number } {
    const details = this.gameConfig?.farmLevelDetails || [];
    const curDetail = details[this._farmLevel - 1];
    if (!curDetail || this._farmLevel >= details.length || this._isUpgrading) {
      return {
        readyToLevelUp: false,
        canSubmitOrder: false,
        nextLevel: this._farmLevel,
        orderCost: 0,
        ordersDone: this._farmUpgradeOrders,
        ordersRequired: curDetail?.orders || 0
      };
    }

    const readyToLevelUp = this._farmUpgradeOrders >= curDetail.orders;
    const canSubmitOrder = !readyToLevelUp && this._coins >= curDetail.coins;
    return {
      readyToLevelUp,
      canSubmitOrder,
      nextLevel: Math.min(details.length, this._farmLevel + 1),
      orderCost: curDetail.coins,
      ordersDone: this._farmUpgradeOrders,
      ordersRequired: curDetail.orders
    };
  }

  // 状态查询方法
  getAvailableFarmers(): number {
    return this._farmers.filter(f => f.status === 'idle').length;
  }

  getTile(index: number): Tile | null {
    return index >= 0 && index < this._tiles.length ? this._tiles[index] : null;
  }

  // 状态快照（v2 完整序列化：包含作物独立成长/血量/护盾、宠物/羁绊/商店、天赋与升级计时）
  createSnapshot(): any {
    const serializedTiles = this._tiles.map(tile => ({
      index: tile.index,
      type: tile.type,
      isLocked: tile.isLocked,
      stats: { ...tile.stats },
      crop: tile.crop
        ? {
            id: tile.crop.id,
            quality: tile.crop.quality,
            growth: tile.crop.growth,
            maxGrowth: tile.crop.maxGrowth,
            isWatered: tile.crop.isWatered,
            stats: { ...tile.crop.stats },
            hasShield: tile.crop.hasShield,
            shieldExpirationTime: tile.crop.shieldExpirationTime
          }
        : null
    }));

    const serializedPlayer = this._player
      ? {
          id: this._player.id,
          name: this._player.name,
          score: this._player.score,
          level: this._player.level,
          experience: this._player.experience,
          experienceToNextLevel: this._player.experienceToNextLevel,
          pets: this._player.pets.map(pet => ({
            id: pet.id,
            type: pet.type,
            level: pet.level,
            count: pet.count,
            isActive: pet.isActive
          })),
          activatedBonds: [...this._player.activatedBonds],
          visibleBonds: [...this._player.visibleBonds],
          petRecruitShop: {
            pets: (this._player.petRecruitShop?.pets || []).map(sp => ({ ...sp })),
            lastRefreshTime: this._player.petRecruitShop?.lastRefreshTime || 0
          }
        }
      : null;

    return {
      version: 2,
      savedAt: Date.now(),
      mana: this._mana,
      maxMana: this._maxMana,
      healingMana: this._healingMana,
      coins: this._coins,
      seeds: this._seeds,
      farmLevel: this._farmLevel,
      farmUpgradeOrders: this._farmUpgradeOrders,
      isUpgrading: this._isUpgrading,
      farmUpgradeStartTime: this._farmUpgradeStartTime,
      farmUpgradeEndTime: this._farmUpgradeEndTime,
      unlockedTalents: Array.from(this._unlockedTalents),
      availableTalentPoints: this._availableTalentPoints,
      onboardingStep: this._onboardingStep,
      onboardingProgress: this._onboardingProgress,
      onboardingDismissed: this._onboardingDismissed,
      discoveredBeasts: Array.from(this._discoveredBeasts),
      claimedMilestones: Array.from(this._claimedMilestones),
      stats: { ...this._stats },
      activePage: this._activePage,
      activeSkill: this._activeSkill,
      skillDeck: [...this._skillDeck],
      tiles: serializedTiles,
      player: serializedPlayer
    };
  }

  // 从快照恢复（完整还原 Tile / Crop / Player / Pet 类实例，避免原型方法丢失）
  restoreFromSnapshot(snapshot: any): void {
    if (!snapshot || typeof snapshot !== 'object') return;

    this.clearUpgradeTimer();

    if (typeof snapshot.mana === 'number') this._mana = snapshot.mana;
    if (typeof snapshot.maxMana === 'number') this._maxMana = snapshot.maxMana;
    if (typeof snapshot.healingMana === 'number') this._healingMana = snapshot.healingMana;
    if (typeof snapshot.coins === 'number') this._coins = Math.max(0, Math.floor(snapshot.coins));
    if (typeof snapshot.seeds === 'number') this._seeds = Math.max(0, Math.floor(snapshot.seeds));
    if (typeof snapshot.farmLevel === 'number') {
      const maxLv = this.gameConfig?.farmLevelDetails?.length || 10;
      this._farmLevel = Math.max(1, Math.min(maxLv, Math.floor(snapshot.farmLevel)));
    }
    if (typeof snapshot.farmUpgradeOrders === 'number') {
      this._farmUpgradeOrders = Math.max(0, Math.floor(snapshot.farmUpgradeOrders));
    }
    if (typeof snapshot.isUpgrading === 'boolean') this._isUpgrading = snapshot.isUpgrading;
    if (snapshot.farmUpgradeStartTime !== undefined) this._farmUpgradeStartTime = snapshot.farmUpgradeStartTime;
    if (snapshot.farmUpgradeEndTime !== undefined) this._farmUpgradeEndTime = snapshot.farmUpgradeEndTime;

    if (Array.isArray(snapshot.unlockedTalents)) {
      this._unlockedTalents = new Set(snapshot.unlockedTalents.filter((id: any) => typeof id === 'string'));
    }
    if (typeof snapshot.availableTalentPoints === 'number') {
      this._availableTalentPoints = Math.max(0, Math.floor(snapshot.availableTalentPoints));
    }
    if (typeof snapshot.onboardingStep === 'number') {
      this._onboardingStep = Math.max(0, Math.floor(snapshot.onboardingStep));
    }
    if (typeof snapshot.onboardingProgress === 'number') {
      this._onboardingProgress = Math.max(0, Math.floor(snapshot.onboardingProgress));
    }
    if (typeof snapshot.onboardingDismissed === 'boolean') {
      this._onboardingDismissed = snapshot.onboardingDismissed;
    }
    if (Array.isArray(snapshot.discoveredBeasts)) {
      this._discoveredBeasts = new Set(snapshot.discoveredBeasts.filter((id: any) => typeof id === 'string'));
    }
    if (Array.isArray(snapshot.claimedMilestones)) {
      this._claimedMilestones = new Set(snapshot.claimedMilestones.filter((id: any) => typeof id === 'string'));
    }
    if (snapshot.stats && typeof snapshot.stats === 'object') {
      this._stats = {
        totalCoinsEarned: Math.max(0, Number(snapshot.stats.totalCoinsEarned) || 0),
        totalCropsHarvested: Math.max(0, Number(snapshot.stats.totalCropsHarvested) || 0),
        totalBeastsHosted: Math.max(0, Number(snapshot.stats.totalBeastsHosted) || 0),
        totalBeastsTamed: Math.max(0, Number(snapshot.stats.totalBeastsTamed) || 0),
        bestSurvivalStreak: Math.max(0, Number(snapshot.stats.bestSurvivalStreak) || 0),
        totalHealsCast: Math.max(0, Number(snapshot.stats.totalHealsCast) || 0)
      };
    }
    if (typeof snapshot.activeSkill === 'string') this._activeSkill = snapshot.activeSkill;
    if (Array.isArray(snapshot.skillDeck) && snapshot.skillDeck.length > 0) {
      this._skillDeck = [...snapshot.skillDeck];
    }

    // 每次重新进入默认落在农田主页面，避免卡在弹窗或子页
    this._activePage = 'farm';

    // 还原地块与作物实例（不恢复临时在场异兽，防止旧战斗态残留）
    if (Array.isArray(snapshot.tiles) && snapshot.tiles.length > 0) {
      this._tiles = snapshot.tiles.map((rawTile: any, idx: number) => {
        const tileIndex = typeof rawTile?.index === 'number' ? rawTile.index : idx;
        const tile = new Tile(tileIndex);
        tile.type = rawTile?.type || TileType.EMPTY;
        tile.isLocked = Boolean(rawTile?.isLocked);
        if (rawTile?.stats) {
          tile.stats = {
            ...tile.stats,
            health: typeof rawTile.stats.health === 'number' ? rawTile.stats.health : tile.stats.health,
            maxHealth: typeof rawTile.stats.maxHealth === 'number' ? rawTile.stats.maxHealth : tile.stats.maxHealth,
            attack: typeof rawTile.stats.attack === 'number' ? rawTile.stats.attack : tile.stats.attack,
            defense: typeof rawTile.stats.defense === 'number' ? rawTile.stats.defense : tile.stats.defense
          };
        }

        if (tile.type === TileType.CROP && rawTile?.crop) {
          const rawCrop = rawTile.crop;
          const crop = new Crop(
            typeof rawCrop.quality === 'number' ? rawCrop.quality : 1,
            typeof rawCrop.stats?.health === 'number' ? rawCrop.stats.health : 100,
            typeof rawCrop.growth === 'number' ? rawCrop.growth : 0
          );
          if (typeof rawCrop.id === 'string') crop.id = rawCrop.id;
          if (typeof rawCrop.maxGrowth === 'number') crop.maxGrowth = rawCrop.maxGrowth;
          crop.isWatered = Boolean(rawCrop.isWatered);
          if (rawCrop.stats) {
            crop.stats = {
              ...crop.stats,
              health: typeof rawCrop.stats.health === 'number' ? rawCrop.stats.health : crop.stats.health,
              maxHealth: typeof rawCrop.stats.maxHealth === 'number' ? rawCrop.stats.maxHealth : crop.stats.maxHealth,
              defense: typeof rawCrop.stats.defense === 'number' ? rawCrop.stats.defense : crop.stats.defense
            };
          }
          crop.hasShield = Boolean(rawCrop.hasShield);
          crop.shieldExpirationTime = typeof rawCrop.shieldExpirationTime === 'number' ? rawCrop.shieldExpirationTime : 0;
          crop.updateShieldStatus();
          tile.crop = crop;
        } else if (tile.type === TileType.CROP) {
          tile.type = TileType.EMPTY;
          tile.crop = null;
        }

        tile.beast = null;
        return tile;
      });
    }

    // 还原玩家、牧灵伙伴、羁绊与招募商店
    if (snapshot.player && typeof snapshot.player === 'object') {
      const rawPlayer = snapshot.player;
      const player = new Player(typeof rawPlayer.name === 'string' ? rawPlayer.name : '农场主');
      if (typeof rawPlayer.id === 'string') player.id = rawPlayer.id;
      if (typeof rawPlayer.score === 'number') player.score = rawPlayer.score;
      if (typeof rawPlayer.level === 'number') player.level = rawPlayer.level;
      if (typeof rawPlayer.experience === 'number') player.experience = rawPlayer.experience;
      if (typeof rawPlayer.experienceToNextLevel === 'number') {
        player.experienceToNextLevel = rawPlayer.experienceToNextLevel;
      }

      player.pets = [];
      if (Array.isArray(rawPlayer.pets)) {
        for (const rawPet of rawPlayer.pets) {
          if (rawPet && rawPet.type) {
            const pet = new Pet(
              rawPet.type as PetType,
              typeof rawPet.level === 'number' ? rawPet.level : 1,
              typeof rawPet.count === 'number' ? rawPet.count : 1
            );
            if (typeof rawPet.id === 'string') pet.id = rawPet.id;
            if (typeof rawPet.isActive === 'boolean') pet.isActive = rawPet.isActive;
            player.pets.push(pet);
          }
        }
      }

      if (Array.isArray(rawPlayer.activatedBonds)) {
        player.activatedBonds = [...rawPlayer.activatedBonds];
        player.petBonds.forEach(bond => {
          bond.isActivated = player.activatedBonds.includes(bond.id);
        });
      }
      if (Array.isArray(rawPlayer.visibleBonds) && rawPlayer.visibleBonds.length > 0) {
        player.visibleBonds = rawPlayer.visibleBonds.filter(
          (id: string) => !player.activatedBonds.includes(id)
        );
      }
      if (player.visibleBonds.length < 3) {
        const extra = player.petBonds
          .filter(b => !player.activatedBonds.includes(b.id) && !player.visibleBonds.includes(b.id))
          .slice(0, 3 - player.visibleBonds.length);
        extra.forEach(b => player.visibleBonds.push(b.id));
      }

      if (rawPlayer.petRecruitShop && Array.isArray(rawPlayer.petRecruitShop.pets) && rawPlayer.petRecruitShop.pets.length > 0) {
        player.petRecruitShop = {
          pets: rawPlayer.petRecruitShop.pets.map((sp: any) => ({
            type: sp.type as PetType,
            price: typeof sp.price === 'number' ? sp.price : 260,
            rarity: typeof sp.rarity === 'string' ? sp.rarity : '普通'
          })),
          lastRefreshTime: typeof rawPlayer.petRecruitShop.lastRefreshTime === 'number'
            ? rawPlayer.petRecruitShop.lastRefreshTime
            : Date.now()
        };
      }

      this._player = player;
    }

    // 重置农夫工作态与临时在场异兽列表
    this._farmers.forEach(f => {
      f.status = 'idle';
      f.targetTileIndex = null;
      f.workStartTime = null;
      f.workDuration = null;
    });
    this._insideBeasts = [];
    this._outsideBeasts = [];
    this._beasts = [];

    // 若农场仍在扩建升级倒计时中，重新挂载剩余定时器
    if (this._isUpgrading && this._farmUpgradeEndTime) {
      const remainingMs = this._farmUpgradeEndTime - Date.now();
      if (remainingMs > 0) {
        this.scheduleUpgradeTimer(remainingMs);
      }
    }
  }

  /**
   * 结算离线期间的作物生长与果园扩建完成（最长结算 4 小时）
   */
  public applyOfflineProgress(savedAt: number): OfflineProgressResult {
    const now = Date.now();
    const rawElapsedSeconds = Math.max(0, Math.floor((now - savedAt) / 1000));
    const cappedSeconds = Math.min(rawElapsedSeconds, 4 * 3600);

    let grewCount = 0;
    let maturedCount = 0;
    let leveledUp = false;

    // 1. 结算已到期的果园升级
    if (this._isUpgrading && this._farmUpgradeEndTime && now >= this._farmUpgradeEndTime) {
      this.completeUpgrade();
      leveledUp = true;
    }

    // 2. 结算离线作物生长
    if (cappedSeconds >= 3 && this.gameConfig?.cropGrowthEnabled) {
      const buffs = this.getFarmBuffSummary();
      const effectiveGrowthRate = this.gameConfig.cropBaseGrowthRate * (1 + buffs.growthSpeedPct / 100);

      for (const tile of this._tiles) {
        if (tile.type === TileType.CROP && tile.crop && !tile.crop.isFruit() && tile.crop.stats.health > 0) {
          const added = tile.crop.advanceGrowth(effectiveGrowthRate, cappedSeconds);
          if (added > 0) {
            grewCount++;
            if (tile.crop.isFruit()) {
              maturedCount++;
            }
          }
        }
      }
    }

    if (grewCount > 0 || maturedCount > 0 || leveledUp) {
      this.notifyStateChanged();
    }

    return {
      elapsedSeconds: rawElapsedSeconds,
      grewCount,
      maturedCount,
      leveledUp
    };
  }

  // 重置状态（完整清空升级计时、天赋、在场/候场异兽并恢复干净开局）
  reset(): void {
    this.clearUpgradeTimer();

    if (this.gameConfig) {
      this._mana = this.gameConfig.initialMagic;
      this._maxMana = this.gameConfig.maxMagic;
      this._coins = this.gameConfig.initialGold;
      this._seeds = this.gameConfig.initialSeeds;
    } else {
      this._mana = 0;
      this._maxMana = 0;
      this._coins = 0;
      this._seeds = 0;
    }

    this._healingMana = this._maxHealingMana;
    this._farmers = [];
    this._tiles = [];
    this._beasts = [];
    this._insideBeasts = [];
    this._outsideBeasts = [];
    this._farmLevel = 1;
    this._farmUpgradeOrders = 0;
    this._farmUpgradeStartTime = null;
    this._farmUpgradeEndTime = null;
    this._isUpgrading = false;
    this._unlockedTalents = new Set();
    this._availableTalentPoints = 1;
    this._onboardingStep = 0;
    this._onboardingProgress = 0;
    this._onboardingDismissed = false;
    this._discoveredBeasts = new Set();
    this._claimedMilestones = new Set();
    this._stats = {
      totalCoinsEarned: 0,
      totalCropsHarvested: 0,
      totalBeastsHosted: 0,
      totalBeastsTamed: 0,
      bestSurvivalStreak: 0,
      totalHealsCast: 0
    };
    this._activePage = 'farm';
    this.initializeState();
    this.notifyStateChanged();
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
   * 设置指定位置地块的作物生长状态
   * @param x 横坐标
   * @param y 纵坐标
   * @param growth 生长进度（0-100）
   */
  setTileGrowth(x: number, y: number, growth: number): void {
    const index = y * this._farmSize.cols + x;
    if (index >= 0 && index < this._tiles.length) {
      const tile = this._tiles[index];
      if (tile.crop) {
        tile.crop.growth = Math.max(0, Math.min(tile.crop.maxGrowth, growth));
        this.updateTile(index, tile);
      }
    }
  }
}