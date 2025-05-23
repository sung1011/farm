import { IPetBond } from '../types';
import { PetType } from '../constants/GameConstants';

/**
 * 宠物羁绊数据
 * 定义游戏中的所有宠物羁绊组合及其效果
 */
export const PetBonds: IPetBond[] = [
  // 原有羁绊
  {
    id: 'farm_helpers',
    name: '农场助手',
    description: '农场生产效率提升，作物生长更快',
    requiredPets: [
      PetType.DILIGENT_DOG,
      PetType.GARDENER_RABBIT,
      PetType.WEATHER_DUCK,
      PetType.FERTILIZER_CAT
    ],
    effect: {
      type: 'farmEfficiency',
      magnitude: 10 // 10%提升
    },
    isActivated: false,
    displayOrder: 1
  },
  {
    id: 'guard_warriors',
    name: '守卫战士',
    description: '提高战斗力，更容易击退野兽',
    requiredPets: [
      PetType.SHIELD_HEDGEHOG,
      PetType.BATTLE_ROOSTER,
      PetType.ARCHER_FOX,
      PetType.ALARM_DOG
    ],
    effect: {
      type: 'combatPower',
      magnitude: 15 // 15%提升
    },
    isActivated: false,
    displayOrder: 2
  },
  {
    id: 'nature_friends',
    name: '自然之友',
    description: '作物生长速度提升，更容易获得高品质作物',
    requiredPets: [
      PetType.TACTICAL_OWL,
      PetType.LIGHT_BUTTERFLY,
      PetType.RAIN_FROG,
      PetType.EXPLORER_SQUIRREL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'growthSpeed',
      magnitude: 20 // 20%提升
    },
    isActivated: false,
    displayOrder: 3
  },
  {
    id: 'water_masters',
    name: '水系掌控',
    description: '降低浇水消耗，增加降雨概率',
    requiredPets: [
      PetType.WATER_MOUSE,
      PetType.WEATHER_DUCK,
      PetType.RAIN_FROG
    ],
    effect: {
      type: 'waterEfficiency',
      magnitude: 25 // 25%提升
    },
    isActivated: false,
    displayOrder: 4
  },
  {
    id: 'harvest_kings',
    name: '丰收之王',
    description: '增加收获量，提高作物品质',
    requiredPets: [
      PetType.BASKET_BEAR,
      PetType.HARVEST_DEER,
      PetType.GARDENER_RABBIT,
      PetType.FARMING_COW
    ],
    effect: {
      type: 'harvestBonus',
      magnitude: 30 // 30%提升
    },
    isActivated: false,
    displayOrder: 5
  },

  // 新增羁绊 - 共30组
  {
    id: 'forest_guardians',
    name: '森林守护者',
    description: '提高野兽驱逐效率，减少野兽入侵频率',
    requiredPets: [
      PetType.SHIELD_HEDGEHOG,
      PetType.ALARM_DOG,
      PetType.TACTICAL_OWL
    ],
    effect: {
      type: 'beastRepel',
      magnitude: 15
    },
    isActivated: false,
    displayOrder: 6
  },
  {
    id: 'water_friends',
    name: '水之挚友',
    description: '浇水效果提升，作物生长速度加快',
    requiredPets: [
      PetType.WATER_MOUSE,
      PetType.RAIN_FROG,
      PetType.WEATHER_DUCK,
      PetType.LIGHT_BUTTERFLY
    ],
    effect: {
      type: 'wateringBoost',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 7
  },
  {
    id: 'seed_collectors',
    name: '种子收集者',
    description: '增加种子获取数量，提高稀有种子出现概率',
    requiredPets: [
      PetType.SEED_SQUIRREL,
      PetType.EXPLORER_SQUIRREL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'seedGain',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 8
  },
  {
    id: 'night_watchers',
    name: '夜间守望者',
    description: '夜间农场效率提升，减少野兽夜袭概率',
    requiredPets: [
      PetType.ALARM_DOG,
      PetType.TACTICAL_OWL,
      PetType.LIGHT_BUTTERFLY,
      PetType.MOON_FIREFLY
    ],
    effect: {
      type: 'nightEfficiency',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 9
  },
  {
    id: 'soil_improvers',
    name: '土壤改良师',
    description: '提高土壤肥力，作物生长更快更好',
    requiredPets: [
      PetType.SOIL_WORM,
      PetType.FERTILIZER_CAT,
      PetType.RAIN_FROG
    ],
    effect: {
      type: 'soilQuality',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 10
  },
  {
    id: 'transport_team',
    name: '运输小队',
    description: '提高资源运输效率，减少资源消耗',
    requiredPets: [
      PetType.TRANSPORT_DONKEY,
      PetType.BASKET_BEAR,
      PetType.SEED_SQUIRREL
    ],
    effect: {
      type: 'resourceEfficiency',
      magnitude: 15
    },
    isActivated: false,
    displayOrder: 11
  },
  {
    id: 'light_bringers',
    name: '光明使者',
    description: '提高作物光照吸收效率，增加产量',
    requiredPets: [
      PetType.LIGHT_BUTTERFLY,
      PetType.MOON_FIREFLY,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'lightAbsorption',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 12
  },
  {
    id: 'time_keepers',
    name: '时间守护者',
    description: '加速农场内所有计时器，提高效率',
    requiredPets: [
      PetType.TIME_TURTLE,
      PetType.TACTICAL_OWL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'timeAcceleration',
      magnitude: 10
    },
    isActivated: false,
    displayOrder: 13
  },
  {
    id: 'pest_controllers',
    name: '害虫控制者',
    description: '减少害虫侵扰，提高作物健康度',
    requiredPets: [
      PetType.PEST_TOAD,
      PetType.GUARDIAN_BIRD,
      PetType.LIGHT_BUTTERFLY
    ],
    effect: {
      type: 'pestControl',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 14
  },
  {
    id: 'gold_finders',
    name: '寻金者',
    description: '增加金币获取量，提高稀有物品掉落率',
    requiredPets: [
      PetType.GOLD_MOUSE,
      PetType.EXPLORER_SQUIRREL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'goldGain',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 15
  },
  {
    id: 'tool_masters',
    name: '工具大师',
    description: '提高农具效率，减少农具损耗',
    requiredPets: [
      PetType.FARM_TOOL_PIG,
      PetType.DILIGENT_DOG,
      PetType.TRANSPORT_DONKEY
    ],
    effect: {
      type: 'toolEfficiency',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 16
  },
  {
    id: 'weather_controllers',
    name: '天气掌控者',
    description: '提高有利天气出现概率，减少不利天气影响',
    requiredPets: [
      PetType.WEATHER_DUCK,
      PetType.RAIN_FROG,
      PetType.LIGHT_BUTTERFLY
    ],
    effect: {
      type: 'weatherControl',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 17
  },
  {
    id: 'harvest_helpers',
    name: '收获助手',
    description: '提高收获效率，增加额外收获概率',
    requiredPets: [
      PetType.HARVEST_DEER,
      PetType.BASKET_BEAR,
      PetType.DILIGENT_DOG
    ],
    effect: {
      type: 'harvestEfficiency',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 18
  },
  {
    id: 'teleport_team',
    name: '传送小队',
    description: '提高农场内移动速度，减少操作时间',
    requiredPets: [
      PetType.TELEPORT_SQUIRREL,
      PetType.EXPLORER_SQUIRREL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'movementSpeed',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 19
  },
  {
    id: 'garden_experts',
    name: '园艺专家',
    description: '提高稀有作物出现概率，增加作物品质',
    requiredPets: [
      PetType.GARDENER_RABBIT,
      PetType.FERTILIZER_CAT,
      PetType.LIGHT_BUTTERFLY
    ],
    effect: {
      type: 'cropQuality',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 20
  },
  {
    id: 'defense_squad',
    name: '防御小队',
    description: '提高农场防御力，减少野兽造成的伤害',
    requiredPets: [
      PetType.SHIELD_HEDGEHOG,
      PetType.PROTECTION_TURTLE,
      PetType.ALARM_DOG
    ],
    effect: {
      type: 'farmDefense',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 21
  },
  {
    id: 'attack_force',
    name: '攻击部队',
    description: '提高农场攻击力，更容易击退野兽',
    requiredPets: [
      PetType.BATTLE_ROOSTER,
      PetType.ARCHER_FOX,
      PetType.RAGE_LION
    ],
    effect: {
      type: 'farmAttack',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 22
  },
  {
    id: 'healing_team',
    name: '治疗小队',
    description: '提高农场恢复力，受损地块恢复更快',
    requiredPets: [
      PetType.HEALING_PIGEON,
      PetType.HEALING_HUMMINGBIRD,
      PetType.RAIN_FROG
    ],
    effect: {
      type: 'healingPower',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 23
  },
  {
    id: 'elemental_masters',
    name: '元素掌控者',
    description: '提高元素攻击效果，增加特殊效果触发概率',
    requiredPets: [
      PetType.FIRE_LIZARD,
      PetType.LIGHTNING_GOAT,
      PetType.ICEBERG_PENGUIN
    ],
    effect: {
      type: 'elementalPower',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 24
  },
  {
    id: 'combat_specialists',
    name: '战斗专家',
    description: '提高战斗技巧，增加暴击和连击概率',
    requiredPets: [
      PetType.CRITICAL_LYNX,
      PetType.COMBO_MONKEY,
      PetType.RAGE_LION
    ],
    effect: {
      type: 'combatSkill',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 25
  },
  {
    id: 'support_team',
    name: '支援小队',
    description: '提高辅助效果，增加团队协作效率',
    requiredPets: [
      PetType.ENERGY_PARROT,
      PetType.MORALE_FOX,
      PetType.TACTICAL_OWL
    ],
    effect: {
      type: 'supportPower',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 26
  },
  {
    id: 'scout_force',
    name: '侦察部队',
    description: '提高探索效率，发现隐藏资源和野兽',
    requiredPets: [
      PetType.SCOUT_FALCON,
      PetType.EXPLORER_SQUIRREL,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'explorationEfficiency',
      magnitude: 25
    },
    isActivated: false,
    displayOrder: 27
  },
  {
    id: 'defensive_tactics',
    name: '防御战术家',
    description: '提高防御策略效果，减少受到的伤害',
    requiredPets: [
      PetType.TAUNT_BADGER,
      PetType.REBOUND_PANGOLIN,
      PetType.PROTECTION_TURTLE
    ],
    effect: {
      type: 'defensiveTactics',
      magnitude: 30
    },
    isActivated: false,
    displayOrder: 28
  },
  {
    id: 'farming_experts',
    name: '农耕专家',
    description: '全面提升农场效率，增加各项产出',
    requiredPets: [
      PetType.FARMING_COW,
      PetType.GARDENER_RABBIT,
      PetType.DILIGENT_DOG
    ],
    effect: {
      type: 'farmingExpertise',
      magnitude: 20
    },
    isActivated: false,
    displayOrder: 29
  },
  {
    id: 'ultimate_team',
    name: '终极小队',
    description: '全面增强农场各项能力，提供综合加成',
    requiredPets: [
      PetType.DILIGENT_DOG,
      PetType.SHIELD_HEDGEHOG,
      PetType.WEATHER_DUCK,
      PetType.LIGHT_BUTTERFLY,
      PetType.COMPASS_BEE
    ],
    effect: {
      type: 'ultimateBoost',
      magnitude: 15
    },
    isActivated: false,
    displayOrder: 30
  }
];

/**
 * 根据ID获取羁绊数据
 * @param bondId 羁绊ID
 * @returns 羁绊数据对象，如果未找到则返回undefined
 */
export function getBondById(bondId: string): IPetBond | undefined {
  return PetBonds.find(bond => bond.id === bondId);
}

/**
 * 获取羁绊的效果描述
 * @param bond 羁绊对象
 * @returns 效果描述文本
 */
export function getBondEffectDescription(bond: IPetBond): string {
  switch (bond.effect.type) {
    case 'farmEfficiency':
      return `农场生产效率+${bond.effect.magnitude}%`;
    case 'combatPower':
      return `战斗力+${bond.effect.magnitude}%`;
    case 'growthSpeed':
      return `作物生长速度+${bond.effect.magnitude}%`;
    case 'waterEfficiency':
      return `浇水效率+${bond.effect.magnitude}%`;
    case 'harvestBonus':
      return `收获量+${bond.effect.magnitude}%`;
    default:
      return `效果提升+${bond.effect.magnitude}%`;
  }
}
