// UI 常量定义

// 面板类型
export enum PanelType {
  INVENTORY = 'inventory',
  MARKET = 'market',
  TALENT = 'talent',
  HELP = 'help',
  SEED = 'seed',
  SEASON = 'season',
  BATTLE_STATS = 'battleStats',
  PET = 'pet',
  SKILL_SLOTS = 'skillSlots',
  SELL_FRUIT = 'sellFruit',
  DEV = 'dev',
}

// DOM 元素 ID
export enum DOMElementId {
  FARM_GRID = 'farm-grid',
  CROP_PANEL = 'cropPanel',
  MANA_BAR = 'manaBar',
  MANA_FILL = 'manaFill',
  SKILL_BAR = 'skillBar',
  SKILL_BAR_HORIZONTAL = 'skillBarHorizontal',
  RESOURCES_PANEL = 'resourcesPanel',
  TOP_BAR = 'topBar',
  BOTTOM_NAV = 'bottomNav',
}

// 消息类型
export enum MessageType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
}

// 按钮状态
export enum ButtonState {
  NORMAL = 'normal',
  ACTIVE = 'active',
  DISABLED = 'disabled',
  COOLDOWN = 'cooldown',
}

// 动画类型
export enum AnimationType {
  ATTACK = 'attack',
  HEAL = 'heal',
  DAMAGE = 'damage',
  SHIELD = 'shield',
  TRAP = 'trap',
  POISON = 'poison',
  FEAR = 'fear',
  SLOW = 'slow',
  LEVEL_UP = 'levelUp',
  COMPLETE = 'complete',
}

// 技能效果类型
export enum EffectType {
  HEAL = 'heal',
  SHIELD = 'shield',
  HEAL_OVER_TIME = 'healOverTime',
  DAMAGE_REDUCTION = 'damageReduction',
  INCREASE_DAMAGE = 'increaseDamage',
  INCREASE_ATTACK_SPEED = 'increaseAttackSpeed',
  TRAP = 'trap',
  FEAR = 'fear',
  SLOW = 'slow',
}

// UI配置
export const UIConfig = {
  // 消息显示持续时间（毫秒）
  MESSAGE_DURATION: 3000,
  
  // 数值变化动画持续时间（毫秒）
  VALUE_ANIMATION_DURATION: 1000,
  
  // 面板过渡动画持续时间（毫秒）
  PANEL_TRANSITION_DURATION: 300,
  
  // 技能冷却动画类型
  COOLDOWN_ANIMATION: 'radial',
  
  // 攻击动画持续时间（毫秒）
  ATTACK_ANIMATION_DURATION: 500,
  
  // 技能指示器持续时间（毫秒）
  SKILL_INDICATOR_DURATION: 1500,
  
  // 伤害数字显示持续时间（毫秒）
  DAMAGE_NUMBER_DURATION: 1000,
  
  // 提示框显示延迟（毫秒）
  TOOLTIP_DELAY: 500,
  
  // Z-index级别
  Z_INDEX: {
    BACKGROUND: 0,
    GRID: 10,
    TILES: 20,
    EFFECTS: 30,
    BEASTS: 40,
    INDICATORS: 50,
    DAMAGE_NUMBERS: 60,
    UI_ELEMENTS: 70,
    PANELS: 80,
    MODALS: 90,
    TOOLTIPS: 100,
    MESSAGES: 110,
  },
  
  // 颜色配置
  COLORS: {
    PRIMARY: '#4a90e2',
    SECONDARY: '#50e3c2',
    SUCCESS: '#5cb85c',
    DANGER: '#d9534f',
    WARNING: '#f0ad4e',
    INFO: '#5bc0de',
    LIGHT: '#f8f9fa',
    DARK: '#343a40',
    HEALING: '#4caf50',
    DAMAGE: '#ff4444',
    SHIELD: '#2196f3',
    MAGIC: '#9c27b0',
    EXPERIENCE: '#ffeb3b',
  },
  
  // 响应式断点
  BREAKPOINTS: {
    XS: 576,
    SM: 768,
    MD: 992,
    LG: 1200,
  },
}; 