import { 
  Player, 
  TileType, 
  GameMode, 
  Tile, 
  TalentTree, 
  LeaderboardEntry, 
  Message,
  PetType
} from '../types/index.d';
import { GameState as IGameState } from '../types/index.d';
import { GameMode as GameModeConstant } from '../constants/GameConstants';

// 初始游戏状态
export const initialGameState = {
  player: {
    name: '农场主',
    level: 1,
    gold: 0,
    score: 0,
    staminaMax: 100000,
    staminaCurrent: 100000,
    talentPoints: 0
  } as Player,
  farm: {
    tiles: [] as Tile[],
    size: 100, // 10x10 网格
    maxCrops: 10,
    activeCrops: 0,
    level: 1
  },
  inventory: {
    items: {} as Record<string, any>
  },
  beasts: {} as Record<string, any>,
  pets: {
    owned: {} as Record<string, any>,
    active: null as PetType | null
  },
  battle: {
    inProgress: false,
    timer: 0,
    victory: false
  },
  talents: {
    availablePoints: 0,
    usedPoints: 0,
    trees: {} as Record<string, TalentTree>
  },
  season: {
    current: '第一季',
    timeRemaining: 30 * 24 * 60 * 60 * 1000, // 30天（毫秒）
    leaderboard: [] as LeaderboardEntry[]
  },
  ui: {
    currentMode: GameMode.PLANTING,
    activePanel: null as string | null,
    messages: [] as Message[]
  }
}; 

/**
 * 游戏状态类
 * 负责管理和存储游戏的状态信息
 */
export class GameState implements IGameState {
  score: number;
  gold: number;
  level: number;
  mode: GameMode;
  season: {
    current: string;
    timeRemaining: number;
    leaderboard: LeaderboardEntry[];
  };
  day: number;
  isPaused: boolean;
  lastUpdateTimestamp: number;
  
  player: Player;
  farm: {
    tiles: Tile[];
    size: number;
    maxCrops: number;
    activeCrops: number;
    level: number;
  };
  inventory: {
    items: Record<string, any>;
  };
  beasts: Record<string, any>;
  pets: {
    owned: Record<string, any>;
    active: PetType | null;
  };
  battle: {
    inProgress: boolean;
    timer: number;
    victory: boolean;
  };
  talents: {
    availablePoints: number;
    usedPoints: number;
    trees: Record<string, TalentTree>;
  };
  ui: {
    currentMode: GameMode;
    activePanel: string | null;
    messages: Message[];
  };
  
  /**
   * 构造函数
   * @param initialState 可选的初始状态
   */
  constructor(initialState?: Partial<IGameState>) {
    // 设置默认值
    this.score = 0;
    this.gold = 0;
    this.level = 1;
    this.mode = GameMode.PLANTING;
    this.season = {
      current: '第一季',
      timeRemaining: 30 * 24 * 60 * 60 * 1000, // 30天（毫秒）
      leaderboard: []
    };
    this.day = 1;
    this.isPaused = false;
    this.lastUpdateTimestamp = Date.now();
    
    // 初始化其他必需属性
    this.player = initialGameState.player;
    this.farm = initialGameState.farm;
    this.inventory = initialGameState.inventory;
    this.beasts = initialGameState.beasts;
    this.pets = initialGameState.pets;
    this.battle = initialGameState.battle;
    this.talents = initialGameState.talents;
    this.ui = initialGameState.ui;
    
    // 应用传入的初始状态
    if (initialState) {
      Object.assign(this, initialState);
    }
  }
  
  /**
   * 增加分数
   * @param points 增加的分数
   */
  addScore(points: number): void {
    this.score += points;
  }
  
  /**
   * 增加金币
   * @param amount 增加的金币数量
   */
  addGold(amount: number): void {
    this.gold += amount;
  }
  
  /**
   * 扣除金币
   * @param amount 扣除的金币数量
   * @returns 是否扣除成功
   */
  spendGold(amount: number): boolean {
    if (this.gold < amount) {
      return false;
    }
    
    this.gold -= amount;
    return true;
  }
  
  /**
   * 设置游戏模式
   * @param mode 新的游戏模式
   */
  setMode(mode: GameMode): void {
    this.mode = mode;
  }
  
  /**
   * 上升等级
   * @param levels 上升的等级数，默认为1
   */
  levelUp(levels: number = 1): void {
    this.level += levels;
  }
  
  /**
   * 暂停游戏
   */
  pause(): void {
    this.isPaused = true;
  }
  
  /**
   * 恢复游戏
   */
  resume(): void {
    this.isPaused = false;
    this.lastUpdateTimestamp = Date.now();
  }
  
  /**
   * 推进游戏日期
   * @param days 推进的天数，默认为1
   */
  advanceDays(days: number = 1): void {
    this.day += days;
    
    // 如果天数超过30，推进赛季，重置天数
    if (this.day > 30) {
      // 推进赛季
      const seasonNumber = parseInt(this.season.current.replace(/\D/g, ''), 10) || 1;
      const newSeasonNumber = seasonNumber + Math.floor(this.day / 30);
      this.season.current = `第${newSeasonNumber}季`;
      
      // 更新赛季剩余时间
      this.season.timeRemaining = 30 * 24 * 60 * 60 * 1000; // 重置为30天
      
      this.day = this.day % 30;
      
      // 如果天数为0，设为30（即月末）
      if (this.day === 0) {
        this.day = 30;
      }
    }
  }
  
  /**
   * 获取自上次更新以来的时间增量（毫秒）
   * @returns 时间增量（毫秒）
   */
  getDeltaTime(): number {
    const now = Date.now();
    const deltaTime = now - this.lastUpdateTimestamp;
    this.lastUpdateTimestamp = now;
    return deltaTime;
  }
  
  /**
   * 创建当前状态的快照
   * @returns 状态快照
   */
  createSnapshot(): Partial<IGameState> {
    return {
      score: this.score,
      gold: this.gold,
      level: this.level,
      mode: this.mode,
      season: this.season,
      day: this.day,
      isPaused: this.isPaused
    };
  }
  
  /**
   * 从快照中恢复状态
   * @param snapshot 状态快照
   */
  restoreFromSnapshot(snapshot: Partial<IGameState>): void {
    if (snapshot.score !== undefined) this.score = snapshot.score;
    if (snapshot.gold !== undefined) this.gold = snapshot.gold;
    if (snapshot.level !== undefined) this.level = snapshot.level;
    if (snapshot.mode !== undefined) this.mode = snapshot.mode;
    if (snapshot.season !== undefined) this.season = snapshot.season;
    if (snapshot.day !== undefined) this.day = snapshot.day;
    if (snapshot.isPaused !== undefined) this.isPaused = snapshot.isPaused;
  }
} 