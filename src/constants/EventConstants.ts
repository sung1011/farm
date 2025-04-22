// 事件常量定义

// 游戏状态事件
export enum GameStateEventType {
  GAME_START = 'gameStart',
  GAME_PAUSE = 'gamePause',
  GAME_RESUME = 'gameResume',
  GAME_OVER = 'gameOver',
  LEVEL_COMPLETE = 'levelComplete',
}

// 实体事件
export enum EntityEventType {
  ENTITY_CREATED = 'entityCreated',
  ENTITY_DESTROYED = 'entityDestroyed',
  ENTITY_DAMAGED = 'entityDamaged',
  ENTITY_HEALED = 'entityHealed',
  ENTITY_MOVED = 'entityMoved',
}

// 玩家交互事件
export enum PlayerInteractionEventType {
  TILE_CLICKED = 'tileClicked',
  ITEM_USED = 'itemUsed',
  SKILL_ACTIVATED = 'skillActivated',
}

// 农场事件
export enum FarmEventType {
  CROP_PLANTED = 'cropPlanted',
  CROP_HARVESTED = 'cropHarvested',
  CROP_WATERED = 'cropWatered',
  TILE_CLEARED = 'tileCleared',
  ITEM_COLLECTED = 'itemCollected',
  RELIC_FOUND = 'relicFound',
  WEED_SPAWNED = 'weedSpawned',
}

// 战斗事件
export enum BattleEventType {
  BATTLE_START = 'battleStart',
  BATTLE_END = 'battleEnd',
  ATTACK_PERFORMED = 'attackPerformed',
  DEFENSE_ACTIVATED = 'defenseActivated',
  BEAST_SPAWNED = 'beastSpawned',
  BEAST_DEFEATED = 'beastDefeated',
  BEAST_MOVED = 'beastMoved',
  BEAST_SPECIAL_ABILITY = 'beastSpecialAbility',
  TILE_ATTACKED = 'tileAttacked',
}

// 市场事件
export enum MarketEventType {
  ITEM_PURCHASED = 'itemPurchased',
  ITEM_SOLD = 'itemSold',
  MARKET_REFRESHED = 'marketRefreshed',
}

// 天赋事件
export enum TalentEventType {
  TALENT_POINT_ADDED = 'talentPointAdded',
  TALENT_POINT_REMOVED = 'talentPointRemoved',
  TALENT_TREE_RESET = 'talentTreeReset',
  TALENT_EFFECT_APPLIED = 'talentEffectApplied',
}

// 赛季事件
export enum SeasonEventType {
  SEASON_START = 'seasonStart',
  SEASON_END = 'seasonEnd',
  RANKING_UPDATED = 'rankingUpdated',
  REWARD_CLAIMED = 'rewardClaimed',
}

// 技能事件
export enum SkillEventType {
  SKILL_USED = 'skillUsed',
  SKILL_COOLDOWN_START = 'skillCooldownStart',
  SKILL_COOLDOWN_END = 'skillCooldownEnd',
  SKILL_TARGET_SELECTED = 'skillTargetSelected',
  SKILL_EFFECT_APPLIED = 'skillEffectApplied',
}

// UI事件
export enum UIEventType {
  PANEL_OPENED = 'panelOpened',
  PANEL_CLOSED = 'panelClosed',
  BUTTON_CLICKED = 'buttonClicked',
  ANIMATION_STARTED = 'animationStarted',
  ANIMATION_ENDED = 'animationEnded',
  MESSAGE_DISPLAYED = 'messageDisplayed',
  VALUE_CHANGED = 'valueChanged',
}

// 宠物事件
export enum PetEventType {
  PET_ACTIVATED = 'petActivated',
  PET_DEACTIVATED = 'petDeactivated',
  PET_ABILITY_USED = 'petAbilityUsed',
  PET_LEVEL_UP = 'petLevelUp',
}

// 所有事件类型合并
export const AllEventTypes = {
  ...GameStateEventType,
  ...EntityEventType,
  ...PlayerInteractionEventType,
  ...FarmEventType,
  ...BattleEventType,
  ...MarketEventType,
  ...TalentEventType,
  ...SeasonEventType,
  ...SkillEventType,
  ...UIEventType,
  ...PetEventType,
}; 