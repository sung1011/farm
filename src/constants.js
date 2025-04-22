/**
 * 常量定义模块
 * 用于集中管理游戏中使用的各类常量
 */

// 定义地块类型常量
export const TILE_TYPES = {
    EMPTY: 'empty',
    WEED: 'weed', // 杂草
    ITEM: 'item', // 物品
    GROWING_CROP: 'growing_crop', // 作物
    MATURE_CROP: 'mature_crop', // 果实
    BEAST: 'beast', // 野兽
};

// 定义物品图标常量
export const ITEM_ICONS = {
    EMPTY: '⬜',
    WEED: '',
    GROWING_CROP: '🌱',
    MATURE_CROP: '🍎',
    SEED: '🌰',
    ANIMAL: '🐰',
    BOMB: '💣', // '🎆',
    WATER: '🚰',
    RELIC: '🏺',
    POTION: '🧪',
    UNKNOWN: '❓'
}; 