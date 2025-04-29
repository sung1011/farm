// 事件常量定义

// 核心事件
export enum CoreEvents {
  GAME_INITIALIZED = 'game:initialized',
  GAME_MODE_CHANGED = 'game:mode_changed',
  STATE_UPDATED = 'game:state_updated',
}

// 农场事件
export enum FarmEvents {
  // 地块相关
  TILE_CLICKED = 'farm:tile:clicked',
  TILE_UPDATED = 'farm:tile:updated',
  TILE_CLEARED = 'farm:tile:cleared',
  TILE_INITIALIZED = 'farm:tile:initialized',
  
  // 农民相关
  FARMER_ASSIGNED = 'farm:farmer:assigned',
  FARMER_FINISHED = 'farm:farmer:finished',
  
  // 资源相关
  RESOURCE_UPDATED = 'farm:resource:updated',
  WATER_ADDED = 'farm:water:added',
  SEED_OBTAINED = 'farm:seed:obtained',
  CROP_HARVESTED = 'farm:crop:harvested',
  ITEM_ADD = 'farm:item:add',
  ITEM_COLLECTED = 'farm:item:collected',
  
  // 作物相关
  CROP_ACTION = 'farm:crop:action'  // 统一处理种植、浇水、收获等操作
}

// player
export enum PlayerEvents {
  PLAYER_UPDATED = 'player:updated',
  INVENTORY_UPDATED = 'player:inventory_updated',
}


// battle
export enum BattleEvents {
  BATTLE_STARTED = 'battle:started',
  BATTLE_ENDED = 'battle:ended',
  BEAST_ATTACKED = 'battle:beast_attacked',
}

// skill
export enum SkillEvents {
    SKILL_USED = "skill:used"
}

// 宠物事件
export enum PetEvents {
}

// 游戏事件常量
export const GameEvents = {
  ...CoreEvents,
  ...FarmEvents,
  ...PlayerEvents,
  ...BattleEvents,
  ...SkillEvents,
  ...PetEvents,
};

// 事件数据类型定义
export interface EventData {
  // 资源更新事件数据
  resourceUpdate?: {
    type: 'mana' | 'water' | 'seeds' | 'coins';
    amount: number;
    total: number;
  };
  
  // 地块更新事件数据
  tileUpdate?: {
    index: number;
    type: string;
    changes: Record<string, any>;
  };
  
  // 作物操作事件数据
  cropAction?: {
    type: 'plant' | 'water' | 'harvest';
    tileIndex: number;
    success: boolean;
    message?: string;
    details?: Record<string, any>;
  };
  
  // 农民相关事件数据
  farmer?: {
    farmerId: string;
    tileIndex: number;
    action: string;
    duration?: number;
  };
  
  // 物品相关事件数据
  item?: {
    type: string;
    amount: number;
    tileIndex?: number;
  };
  
  // UI相关事件数据
  ui?: {
    type: string;
    message?: string;
    duration?: number;
    position?: { x: number; y: number };
  };
}