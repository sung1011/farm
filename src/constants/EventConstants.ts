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

/**
 * 治疗系统相关事件
 */
export enum HealingEvents {
  // 治疗技能使用
  HEALING_SKILL_USED = 'healing:skill:used',
  // 治疗技能激活
  HEALING_SKILL_ACTIVATED = 'healing:skill:activated',
  // 治疗技能取消
  HEALING_SKILL_CANCELED = 'healing:skill:canceled',
  // 治疗技能装备
  HEALING_SKILL_EQUIPPED = 'healing:skill:equipped',
  // 治疗技能卸装
  HEALING_SKILL_UNEQUIPPED = 'healing:skill:unequipped',
  // 魔法值更新
  MANA_UPDATED = 'healing:mana:updated',
  // 技能冷却更新
  SKILL_COOLDOWN_UPDATED = 'healing:skill:cooldown_updated',
  // 目标选择模式
  TARGET_SELECTION_MODE = 'healing:target:selection_mode',
  // 目标选择完成
  TARGET_SELECTED = 'healing:target:selected',
  // 治疗效果应用
  HEALING_EFFECT_APPLIED = 'healing:effect:applied'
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
  // 治疗事件
  ...HealingEvents,
  // 宠物事件
  ...PetEvents,
};
