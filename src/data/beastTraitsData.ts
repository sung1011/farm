import { BeastType } from '../constants/GameConstants';

export type BeastTraitId = 'frenzy' | 'swarm' | 'venom' | 'glutton' | 'mystic';

export interface BeastTraitProfile {
  id: BeastTraitId;
  icon: string;
  shortTag: string;         // 紧凑角标（如 "🔥狂暴"）
  name: string;             // 完整特质名（如 "狂暴突袭型"）
  behaviorDesc: string;     // 战斗差异机制说明
  counterSlot: 1 | 2 | 3 | 4 | 'any';
  counterLabel: string;     // 推荐克制提示（如 "槽3控制灵术克制"）
  counterBonusDesc: string; // 克制成功奖励说明
  counterTitle: string;     // 飘字标题（如 "镇怒克制"）
  accentColor: string;
}

export const BEAST_TRAIT_PROFILES: Record<BeastTraitId, BeastTraitProfile> = {
  frenzy: {
    id: 'frenzy',
    icon: '🔥',
    shortTag: '🔥狂暴',
    name: '狂暴突袭型',
    behaviorDesc: '每次攻击积攒双倍怒气（+12），满怒重击威力额外 +25%。',
    counterSlot: 3,
    counterLabel: '控制灵术克制（如安抚）',
    counterBonusDesc: '施放槽3控制灵术立即清空怒气，触发「镇怒破防」额外爆金 + 好感 +20%！',
    counterTitle: '镇怒破防',
    accentColor: '#D65A31'
  },
  swarm: {
    id: 'swarm',
    icon: '⚡',
    shortTag: '⚡群袭',
    name: '群袭连掠型',
    behaviorDesc: '攻速迅捷，攻击时有 45% 概率顺带溅射范围内另一株作物（双倍奶住爆金机会）。',
    counterSlot: 2,
    counterLabel: '群体灵术克制（如治疗链）',
    counterBonusDesc: '对其威胁作物施放槽2群体灵术，触发「群愈共振」额外爆金并回复 +10 灵力！',
    counterTitle: '群愈共振',
    accentColor: '#2E8BC0'
  },
  venom: {
    id: 'venom',
    icon: '☠️',
    shortTag: '☠️蚀露',
    name: '蚀露枯萎型',
    behaviorDesc: '啃食无护盾作物时会吸走 8% 生长进度，拖慢成熟节奏。',
    counterSlot: 1,
    counterLabel: '单体灵愈克制（如疗伤）',
    counterBonusDesc: '对受蚀作物施放槽1单体灵愈，触发「甘露净蚀」返还并催熟 +14% 生长 + 额外赏金！',
    counterTitle: '甘露净蚀',
    accentColor: '#7B4FA3'
  },
  glutton: {
    id: 'glutton',
    icon: '🍯',
    shortTag: '🍯宝库',
    name: '贪食宝库型',
    behaviorDesc: '伤害温和（-15%）但胃口极佳（饱腹涨幅 +35%），满腹悬赏额外 +25% 金币。',
    counterSlot: 4,
    counterLabel: '增益灵术克制（如生命之泉）',
    counterBonusDesc: '施放槽4增益灵术触发「丰筵厚赏」：好感 +25%，且奶住爆金额外 +30%！',
    counterTitle: '丰筵厚赏',
    accentColor: '#C8841E'
  },
  mystic: {
    id: 'mystic',
    icon: '✨',
    shortTag: '✨灵脉',
    name: '灵脉共鸣型',
    behaviorDesc: '蕴含森境高阶灵韵，兽潮夜袭下悬赏丰厚，偏爱与灵术产生共鸣。',
    counterSlot: 'any',
    counterLabel: '任意灵术连携共鸣',
    counterBonusDesc: '在其在场时施放任意灵术，触发「灵脉回响」返还 30% 灵耗并提升 +15% 好感！',
    counterTitle: '灵脉回响',
    accentColor: '#2A9D8F'
  }
};

const BEAST_TYPE_TO_TRAIT: Record<BeastType, BeastTraitId> = {
  // 狂暴突袭型
  [BeastType.BOAR]: 'frenzy',
  [BeastType.WOLF]: 'frenzy',
  [BeastType.BEAR]: 'frenzy',
  [BeastType.BEAR_KING]: 'frenzy',
  [BeastType.ANCIENT_BULL]: 'frenzy',
  [BeastType.DRAGON]: 'frenzy',

  // 群袭连掠型
  [BeastType.RAT]: 'swarm',
  [BeastType.FOX]: 'swarm',
  [BeastType.WILD_CAT]: 'swarm',
  [BeastType.RABBIT]: 'swarm',
  [BeastType.BAT]: 'swarm',
  [BeastType.SQUIRREL_PACK]: 'swarm',

  // 蚀露枯萎型
  [BeastType.SCORPION]: 'venom',
  [BeastType.SPIDER]: 'venom',
  [BeastType.SNAKE]: 'venom',
  [BeastType.GHOST_OWL]: 'venom',
  [BeastType.TREE_SPIRIT]: 'venom',

  // 贪食宝库型
  [BeastType.CHICKEN]: 'glutton',
  [BeastType.GOAT]: 'glutton',
  [BeastType.WATER_BIRD]: 'glutton',
  [BeastType.ANCIENT_TURTLE]: 'glutton',
  [BeastType.PEACOCK]: 'glutton',

  // 灵脉共鸣型
  [BeastType.MOON_DEER]: 'mystic',
  [BeastType.FIRE_BIRD]: 'mystic'
};

/**
 * 获取指定异兽种类的战术特质与克制策略配置
 */
export function getBeastTraitProfile(beastType: BeastType): BeastTraitProfile {
  const traitId = BEAST_TYPE_TO_TRAIT[beastType] || 'swarm';
  return BEAST_TRAIT_PROFILES[traitId];
}

/**
 * 判断某次灵术施放槽位是否命中异兽的战术克制条件
 */
export function doesSkillCounterBeast(slotIndex: number, beastType: BeastType): boolean {
  const trait = getBeastTraitProfile(beastType);
  if (trait.counterSlot === 'any') return true;
  return trait.counterSlot === slotIndex;
}
