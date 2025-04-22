// 游戏事件类型定义

import { EntityBase, Position } from './index.d';

// 基础事件接口
export interface BaseEvent {
  type: string;
  timestamp?: number;
}

// 游戏状态变化事件
export interface GameStateEvent extends BaseEvent {
  type: 'gameStart' | 'gamePause' | 'gameResume' | 'gameOver' | 'levelComplete';
  data?: {
    score?: number;
    gold?: number;
    level?: number;
  };
}

// 实体相关事件
export interface EntityEvent extends BaseEvent {
  type: 'entityCreated' | 'entityDestroyed' | 'entityDamaged' | 'entityHealed' | 'entityMoved';
  entity: EntityBase;
  data?: {
    oldPosition?: Position;
    newPosition?: Position;
    damage?: number;
    healing?: number;
  };
}

// 玩家交互事件
export interface PlayerInteractionEvent extends BaseEvent {
  type: 'tileClicked' | 'itemUsed' | 'skillActivated';
  data: {
    tileIndex?: number;
    itemId?: string;
    skillId?: number;
    position?: Position;
  };
}

// 农场系统事件
export interface FarmEvent extends BaseEvent {
  type: 'cropPlanted' | 'cropHarvested' | 'cropWatered' | 'tileCleared';
  data: {
    tileIndex: number;
    cropType?: string;
    cropQuality?: number;
    yield?: number;
  };
}

// 战斗系统事件
export interface BattleEvent extends BaseEvent {
  type: 'battleStart' | 'battleEnd' | 'attackPerformed' | 'defenseActivated';
  data: {
    result?: 'victory' | 'defeat';
    attackerId?: string;
    defenderId?: string;
    damage?: number;
  };
}

// 市场系统事件
export interface MarketEvent extends BaseEvent {
  type: 'itemPurchased' | 'itemSold';
  data: {
    itemId: string;
    quantity: number;
    price: number;
  };
}

// 天赋系统事件
export interface TalentEvent extends BaseEvent {
  type: 'talentPointAdded' | 'talentPointRemoved' | 'talentTreeReset';
  data: {
    treeId: string;
    talentId?: number;
    level?: number;
  };
}

// 赛季系统事件
export interface SeasonEvent extends BaseEvent {
  type: 'seasonStart' | 'seasonEnd' | 'rankingUpdated';
  data: {
    seasonNumber?: number;
    rank?: number;
    reward?: string;
  };
}

// 统一事件类型
export type GameEventTypes = 
  | GameStateEvent
  | EntityEvent
  | PlayerInteractionEvent
  | FarmEvent
  | BattleEvent
  | MarketEvent
  | TalentEvent
  | SeasonEvent; 