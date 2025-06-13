import { IHealingSkill } from '../types/index';

/**
 * 治疗技能数据配置
 * 包含所有技能的定义和分类
 */
export const healingSkillsData: IHealingSkill[] = [
  // 槽1技能 - 单体治疗系列
  {
    id: 1,
    name: '疗伤',
    description: '回血50点',
    effect: 'heal:50',
    manaCost: 40,
    cooldown: 3,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 1,
    isEquipped: true
  },
  {
    id: 101,
    name: '紧急救治',
    description: '立即回血80点',
    effect: 'heal_with_debuff:80:8',
    manaCost: 20,
    cooldown: 80,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 1,
    isEquipped: false
  },
  {
    id: 102,
    name: '生命汲取',
    description: '从范围2内每个作物汲取20点生命值转移给目标作物',
    effect: 'life_drain:20:2',
    manaCost: 30,
    cooldown: 4,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 1,
    isEquipped: false
  },
  {
    id: 103,
    name: '果实治疗',
    description: '消耗目标作物的一个果实，范围1内所有作物回血50点',
    effect: 'fruit_heal:50:1',
    manaCost: 70,
    cooldown: 2,
    currentCooldown: 0,
    targetType: 'specified_fruit',
    slotIndex: 1,
    isEquipped: false
  },
  {
    id: 104,
    name: '生命赌博',
    description: '50%几率治疗80点，50%几率治疗20点生命值',
    effect: 'heal_gamble:80:20',
    manaCost: 30,
    cooldown: 8,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 1,
    isEquipped: false
  },
  {
    id: 105,
    name: '墨菲定律',
    description: '10秒内该作物被攻击, 则触发一次40%治疗效果, 否则扣除40%生命值',
    effect: 'murphy_law:40:10',
    manaCost: 30,
    cooldown: 15,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 1,
    isEquipped: false
  },

  // 槽2技能 - 群体目标系列
  {
    id: 2,
    name: '治疗链',
    description: '恢复目标作物30点生命值, 然后转而治疗附近目标(可不相邻,不可重复), 共可治疗4个作物',
    effect: 'heal_chain:30:4',
    manaCost: 50,
    cooldown: 10,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: true
  },
  {
    id: 201,
    name: '生命共享',
    description: '将农场所有作物的生命值平均分配',
    effect: 'life_share:all',
    manaCost: 90,
    cooldown: 40,
    currentCooldown: 0,
    targetType: 'all_crops',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 202,
    name: '连锁反应',
    description: '作物在20秒内受到治疗时，其治疗量的50%会分配给另一个随机作物',
    effect: 'chain_reaction_buff:50:20',
    manaCost: 55,
    cooldown: 8,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 203,
    name: '自然之力',
    description: '随机选择3个作物，每个恢复40%最大生命值',
    effect: 'nature_force:40%:3',
    manaCost: 40,
    cooldown: 15,
    currentCooldown: 0,
    targetType: 'random_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 204,
    name: '元素爆炸',
    description: '以目标为中心产生爆炸，对范围内野兽造成伤害，对作物进行治疗',
    effect: 'elemental_explosion:70:2',
    manaCost: 70,
    cooldown: 25,
    currentCooldown: 0,
    targetType: 'specified_empty',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 205,
    name: '生命献祭',
    description: '将目标作物完全摧毁，为农场所有其他作物恢复等量生命值',
    effect: 'life_sacrifice:all',
    manaCost: 40,
    cooldown: 20,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 205,
    name: '生命献祭',
    description: '将目标作物完全摧毁，为农场所有其他作物恢复等量生命值',
    effect: 'life_sacrifice:all',
    manaCost: 40,
    cooldown: 20,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 206,
    name: '元素融合',
    description: '选择两个相邻作物，合并为一个双倍生命值的超级作物',
    effect: 'elemental_fusion:2',
    manaCost: 70,
    cooldown: 45,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 207,
    name: '命运骰子',
    description: '随机从1-5中选择数字，对应不同的强力效果（1-全体回血，2-时间加速，3-野兽眩晕，4-护盾，5-生长爆发）',
    effect: 'fate_dice:random',
    manaCost: 55,
    cooldown: 20,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 208,
    name: '量子纠缠',
    description: '指定一个作物, 但其他作物被治疗时, 该作物也会获得其40%的治疗量',
    effect: 'quantum_entanglement:40',
    manaCost: 55,
    cooldown: 25,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 209,
    name: '量子跃迁',
    description: '如果目标作物生命值低于50%，则触发40%治疗效果,否则触发40%伤害',
    effect: 'quantum_leap:40:50',
    manaCost: 65,
    cooldown: 30,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 2,
    isEquipped: false
  },

  // 槽3技能 - 辅助控制系列
  {
    id: 3,
    name: '安抚',
    description: '野兽攻击力下降20%, 持续10秒',
    effect: 'debuff_attack:20:10',
    manaCost: 60,
    cooldown: 20,
    currentCooldown: 0,
    targetType: 'specified_beast',
    slotIndex: 3,
    isEquipped: true
  },
  {
    id: 301,
    name: '激怒',
    description: '目标野兽攻击力增加30%，持续20秒',
    effect: 'buff_attack:30:20',
    manaCost: 50,
    cooldown: 25,
    currentCooldown: 0,
    targetType: 'specified_beast',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 302,
    name: '混乱诅咒',
    description: '随机一只野兽攻击力下降50%，持续8秒',
    effect: 'chaos_curse:50:8',
    manaCost: 50,
    cooldown: 15,
    currentCooldown: 0,
    targetType: 'random_beast',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 303,
    name: '驯化',
    description: '目标野兽停止攻击并开始帮助清除杂草，持续5秒',
    effect: 'tame_beast:5',
    manaCost: 80,
    cooldown: 35,
    currentCooldown: 0,
    targetType: 'specified_beast',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 304,
    name: '净化之光',
    description: '清零指定野兽怒气值',
    effect: 'purify_rage:0',
    manaCost: 45,
    cooldown: 12,
    currentCooldown: 0,
    targetType: 'specified_beast',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 305,
    name: '杂草转化',
    description: '将目标杂草转化为随机作物（幼苗状态）',
    effect: 'weed_transform:random',
    manaCost: 55,
    cooldown: 20,
    currentCooldown: 0,
    targetType: 'specified_weed',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 306,
    name: '物质重组',
    description: '清除杂草, 并对周围范围1内所有作物恢复30点生命值',
    effect: 'matter_reconstruction:30:1',
    manaCost: 50,
    cooldown: 15,
    currentCooldown: 0,
    targetType: 'specified_weed',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 307,
    name: '暂停时空',
    description: '暂停所有野兽行动5秒，期间可以随意施放技能',
    effect: 'time_pause:5',
    manaCost: 80,
    cooldown: 60,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 308,
    name: '维度门',
    description: '在两个空地间创建传送门，野兽会迷失方向随机传送',
    effect: 'dimension_gate:random',
    manaCost: 60,
    cooldown: 25,
    currentCooldown: 0,
    targetType: 'specified_beast',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 309,
    name: '第四面墙',
    description: '作物"意识到"自己在游戏中，开始自主行动闪避野兽, 闪避率30%，持续10秒',
    effect: 'fourth_wall:30:10',
    manaCost: 85,
    cooldown: 60,
    currentCooldown: 0,
    targetType: 'random_crop',
    slotIndex: 3,
    isEquipped: false
  },
  {
    id: 310,
    name: '薛定谔状态',
    description: '指定作物每2秒进行一次判定, 99%概率恢复5点生命值, 1%概率终止该效果, 持续60秒',
    effect: 'schrodinger_state:5:60',
    manaCost: 70,
    cooldown: 45,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 3,
    isEquipped: false
  },

  // 槽4技能 - 增益减伤系列
  {
    id: 4,
    name: '生命之泉',
    description: '在指定位置创造治疗泉水，每3秒为随机作物加血10%，持续30秒',
    effect: 'life_spring:10%:3:30',
    manaCost: 70,
    cooldown: 45,
    currentCooldown: 0,
    targetType: 'specified_empty',
    slotIndex: 4,
    isEquipped: true
  },
  {
    id: 401,
    name: '治疗大雨',
    description: '范围2内所有作物每2秒恢复20点血量持续15秒',
    effect: 'heal_area_over_time:20:2:15:2',
    manaCost: 80,
    cooldown: 30,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 2,
    isEquipped: false
  },
  {
    id: 402,
    name: '护盾屏障',
    description: '所有作物获得护盾，抵挡下一次攻击，持续20秒',
    effect: 'shield_barrier:all:20',
    manaCost: 85,
    cooldown: 40,
    currentCooldown: 0,
    targetType: 'all_crops',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 403,
    name: '时间加速',
    description: '所有作物生长速度提升100%，持续10秒',
    effect: 'time_acceleration:100:10',
    manaCost: 90,
    cooldown: 60,
    currentCooldown: 0,
    targetType: 'all_crops',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 404,
    name: '魔法肥料',
    description: '目标空地变成肥沃土壤，种植在此的作物生命值上限+50%',
    effect: 'magic_fertilizer:50',
    manaCost: 60,
    cooldown: 25,
    currentCooldown: 0,
    targetType: 'specified_empty',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 405,
    name: '自然祝福',
    description: '随机3个作物获得不同增益：回血+护盾+生长加速，持续15秒',
    effect: 'nature_blessing:3:15',
    manaCost: 75,
    cooldown: 35,
    currentCooldown: 0,
    targetType: 'random_crop',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 406,
    name: '反伤荆棘',
    description: '所有作物获得荆棘效果，受到攻击时反弹50%伤害给攻击者，持续12秒',
    effect: 'thorns_effect:50:12',
    manaCost: 80,
    cooldown: 50,
    currentCooldown: 0,
    targetType: 'all_crops',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 407,
    name: '时间胶囊',
    description: '记录目标作物当前状态，10秒后自动恢复到记录状态（包括生命值、成长阶段）',
    effect: 'time_capsule:10',
    manaCost: 65,
    cooldown: 30,
    currentCooldown: 0,
    targetType: 'specified_crop',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 408,
    name: '时光倒流',
    description: '整个农场回到3秒前的状态（作物位置、生命值、野兽位置）',
    effect: 'time_rewind:3',
    manaCost: 95,
    cooldown: 90,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 409,
    name: '节流施法',
    description: '20秒内使用任何技能只消耗其原本魔法消耗的50%',
    effect: 'mana_efficiency:50:20',
    manaCost: 30,
    cooldown: 60,
    currentCooldown: 0,
    targetType: 'no_target',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 410,
    name: '混沌治疗',
    description: '对农场所有目标（作物、野兽、杂草）随机施加治疗或伤害效果',
    effect: 'chaos_heal:random',
    manaCost: 85,
    cooldown: 45,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 411,
    name: '急速冷却',
    description: '立刻清空本技能之外的所有技能的cd',
    effect: 'skill_reset:all_except_self',
    manaCost: 20,
    cooldown: 80,
    currentCooldown: 0,
    targetType: 'no_target',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 412,
    name: '幸运扭转',
    description: '使用后50%概率, 接下来2次技能治疗量增加80%, 另外50%概率, 接下来8次技能治疗量增加20%',
    effect: 'luck_twist:80:2:20:8',
    manaCost: 75,
    cooldown: 40,
    currentCooldown: 0,
    targetType: 'any_tile',
    slotIndex: 4,
    isEquipped: false
  },
  {
    id: 413,
    name: '熵增逆转',
    description: '逆转农场的熵增过程，立刻清除随机3个杂草',
    effect: 'entropy_reversal:3',
    manaCost: 90,
    cooldown: 75,
    currentCooldown: 0,
    targetType: 'random_weed',
    slotIndex: 4,
    isEquipped: false
  }
];

/**
 * 根据槽位获取技能列表
 */
export function getSkillsBySlot(slotIndex: number): IHealingSkill[] {
  return healingSkillsData.filter(skill => skill.slotIndex === slotIndex);
}

/**
 * 获取已装备的技能
 */
export function getEquippedSkills(): IHealingSkill[] {
  return healingSkillsData.filter(skill => skill.isEquipped);
}

/**
 * 根据ID获取技能
 */
export function getSkillById(id: number): IHealingSkill | undefined {
  return healingSkillsData.find(skill => skill.id === id);
}

/**
 * 获取槽位名称
 */
export function getSlotName(slotIndex: number): string {
  const slotNames = {
    1: '单体',
    2: '群体', 
    3: '控制',
    4: '增益'
  };
  return slotNames[slotIndex as keyof typeof slotNames] || '未知';
}
