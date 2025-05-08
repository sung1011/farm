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
  CROP_ACTION = 'farm:crop:action',  // 统一处理种植、浇水、收获等操作

  // 爆炸相关
  BOMB_EXPLODED = 'farm:bomb:exploded'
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
  BEAST_DEFEATED = 'battle:beast_defeated',
  BEAST_SPAWNED = 'battle:beast_spawned',
  BEAST_ENTERED = 'battle:beast_entered',
  BEAST_EXITED = 'battle:beast_exited',
  BEAST_PLACEMENT_NEEDED = 'battle:beast_placement_needed',
}

/**
 * 技能相关事件
 */
export enum SkillEvents {
  // 技能使用事件
  SKILL_USED = 'skill:used',
  // 技能激活事件
  SKILL_ACTIVATED = 'skill:activated',
  // 技能取消事件
  SKILL_CANCELED = 'skill:canceled'
}

// 宠物事件
export enum PetEvents {
}

// 游戏事件统一导出
export const GameEvents = {
  // 核心事件
  ...CoreEvents,
  // 种子事件
  ...FarmEvents,
  // 地块事件
  ...PlayerEvents,
  // 农民事件
  ...BattleEvents,
  // 技能事件
  ...SkillEvents,
  // 宠物事件
  ...PetEvents,
};
