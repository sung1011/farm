import { BeastType, PetType } from '../constants/GameConstants';
import { ART_DATA_URLS } from './ArtDataUrls';

/**
 * 吉卜力田园奇幻美术与立绘资源中心
 * 统一管理手绘角色/生灵立绘、多阶段作物矢量插画、果实纹章与技能符文
 */
export const ILLUSTRATION_ASSETS = ART_DATA_URLS;

export type BeastTierKey = 'basic' | 'intermediate' | 'elite' | 'legendary';

export interface BeastVisualProfile {
  name: string;
  title: string;
  tierKey: BeastTierKey;
  tierLabel: string;
  accentColor: string;
  softBg: string;
  borderColor: string;
  portraitUrl: string;
  portraitFocus: string;
  symbol: string;
  crestSvg: string;
}

export type PetCategoryKey = 'assistant' | 'guardian' | 'mystic' | 'legendary';

export interface PetVisualProfile {
  name: string;
  categoryKey: PetCategoryKey;
  categoryLabel: string;
  title: string;
  accentColor: string;
  softBg: string;
  borderColor: string;
  portraitUrl: string;
  portraitFocus: string;
  symbol: string;
  crestSvg: string;
}

const TIER_THEME: Record<BeastTierKey, { label: string; accent: string; softBg: string; border: string; portrait: string; focus: string }> = {
  basic: {
    label: '原野初阶',
    accent: '#5E8C6A',
    softBg: 'linear-gradient(145deg, #F3F6EC 0%, #DFEAD8 100%)',
    border: '#7FA686',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '50% 42%'
  },
  intermediate: {
    label: '林间中阶',
    accent: '#4C869E',
    softBg: 'linear-gradient(145deg, #EEF6F8 0%, #D4E8EE 100%)',
    border: '#6EA3B8',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '35% 38%'
  },
  elite: {
    label: '秘境精英',
    accent: '#C46D3B',
    softBg: 'linear-gradient(145deg, #FDF3EA 0%, #F4DEC8 100%)',
    border: '#D98B5F',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '62% 35%'
  },
  legendary: {
    label: '远古传说',
    accent: '#C68B2C',
    softBg: 'linear-gradient(145deg, #FFF9E6 0%, #F7E4B4 100%)',
    border: '#DDA64B',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '45% 32%'
  }
};

const PET_CATEGORY_THEME: Record<PetCategoryKey, { label: string; accent: string; softBg: string; border: string; portrait: string; focus: string }> = {
  assistant: {
    label: '农庄助手',
    accent: '#5B8A67',
    softBg: 'linear-gradient(145deg, #F4F7EE 0%, #E1ECD9 100%)',
    border: '#84AA8D',
    portrait: ILLUSTRATION_ASSETS.ranchKeeperPortrait,
    focus: '68% 46%'
  },
  guardian: {
    label: '守卫伙伴',
    accent: '#B96A40',
    softBg: 'linear-gradient(145deg, #FCF3EC 0%, #F3DFCF 100%)',
    border: '#D48C66',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '38% 42%'
  },
  mystic: {
    label: '自然奇灵',
    accent: '#4B879B',
    softBg: 'linear-gradient(145deg, #EEF7F9 0%, #D5E9EF 100%)',
    border: '#6FA3B5',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '48% 36%'
  },
  legendary: {
    label: '远古神兽',
    accent: '#C58A2B',
    softBg: 'linear-gradient(145deg, #FFF9E6 0%, #F7E3B0 100%)',
    border: '#DDA648',
    portrait: ILLUSTRATION_ASSETS.talentShrinePortrait,
    focus: '50% 45%'
  }
};

/**
 * 构建带手绘植物花环边框的生灵纹章 SVG
 */
function buildCreatureMedallionSvg(symbol: string, ringColor: string, bgStart: string, bgEnd: string, motif: 'leaf' | 'claw' | 'wing' | 'crown'): string {
  const topOrnament =
    motif === 'crown'
      ? `<path d="M22 14 L26 8 L32 13 L38 8 L42 14 Z" fill="#E8B85B" stroke="#594A41" stroke-width="1.4" stroke-linejoin="round"/>`
      : motif === 'wing'
      ? `<path d="M18 16 Q25 9 32 14 Q39 9 46 16" fill="none" stroke="${ringColor}" stroke-width="2" stroke-linecap="round"/>`
      : motif === 'claw'
      ? `<circle cx="24" cy="12" r="2" fill="${ringColor}"/><circle cx="32" cy="10" r="2.3" fill="${ringColor}"/><circle cx="40" cy="12" r="2" fill="${ringColor}"/>`
      : `<path d="M32 13 C28 8 22 10 24 15 C28 15 30 14 32 13 Z M32 13 C36 8 42 10 40 15 C36 15 34 14 32 13 Z" fill="${ringColor}"/>`;

  return `
    <svg class="ghibli-medallion-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="medBg_${ringColor.replace('#', '')}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="${bgStart}"/>
          <stop offset="100%" stop-color="${bgEnd}"/>
        </radialGradient>
      </defs>
      <circle cx="32" cy="34" r="24" fill="url(#medBg_${ringColor.replace('#', '')})" stroke="${ringColor}" stroke-width="2.5"/>
      <circle cx="32" cy="34" r="20" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.2" stroke-dasharray="3 2"/>
      <path d="M12 42 C10 34 12 26 17 20" fill="none" stroke="${ringColor}" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
      <path d="M52 42 C54 34 52 26 47 20" fill="none" stroke="${ringColor}" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
      ${topOrnament}
      <text x="32" y="42" text-anchor="middle" font-size="24" filter="drop-shadow(0 1px 1px rgba(89,74,65,0.25))">${symbol}</text>
    </svg>
  `;
}

/**
 * 获取野兽完整立绘与视觉配置
 */
export function getBeastVisualProfile(type: BeastType | string): BeastVisualProfile {
  const catalog: Record<string, { name: string; title: string; tier: BeastTierKey; symbol: string; motif: 'leaf' | 'claw' | 'wing' | 'crown'; focus?: string }> = {
    [BeastType.RAT]: { name: '田鼠', title: '麦田潜行者', tier: 'basic', symbol: '🐀', motif: 'leaf' },
    [BeastType.BOAR]: { name: '野猪', title: '荆棘冲撞兽', tier: 'basic', symbol: '🐗', motif: 'claw', focus: '66% 58%' },
    [BeastType.FOX]: { name: '狐狸', title: '赤尾巡林客', tier: 'basic', symbol: '🦊', motif: 'leaf', focus: '35% 48%' },
    [BeastType.RABBIT]: { name: '野兔', title: '晨露啃食者', tier: 'basic', symbol: '🐇', motif: 'leaf' },
    [BeastType.CHICKEN]: { name: '山鸡', title: '彩羽鸣谷禽', tier: 'basic', symbol: '🐓', motif: 'wing' },
    [BeastType.WILD_CAT]: { name: '草原猫', title: '疾风捕猎手', tier: 'basic', symbol: '🐈', motif: 'claw' },
    wild_cat: { name: '草原猫', title: '疾风捕猎手', tier: 'basic', symbol: '🐈', motif: 'claw' },
    [BeastType.WOLF]: { name: '灰狼', title: '荒原追风者', tier: 'basic', symbol: '🐺', motif: 'claw' },
    [BeastType.BEAR]: { name: '棕熊', title: '蜜林重爪兽', tier: 'basic', symbol: '🐻', motif: 'claw' },
    [BeastType.SPIDER]: { name: '织网蛛', title: '幽林缚丝者', tier: 'intermediate', symbol: '🕷️', motif: 'claw' },
    [BeastType.SNAKE]: { name: '青藤蛇', title: '翠影潜伏者', tier: 'intermediate', symbol: '🐍', motif: 'leaf' },

    [BeastType.WATER_BIRD]: { name: '水鸟', title: '溪谷掠波禽', tier: 'intermediate', symbol: '🦆', motif: 'wing' },
    water_bird: { name: '水鸟', title: '溪谷掠波禽', tier: 'intermediate', symbol: '🦆', motif: 'wing' },
    [BeastType.SCORPION]: { name: '岩蝎', title: '砂砾毒尾兽', tier: 'intermediate', symbol: '🦂', motif: 'claw' },
    [BeastType.GOAT]: { name: '山羊', title: '峭壁踏云兽', tier: 'intermediate', symbol: '🐐', motif: 'leaf' },
    [BeastType.BAT]: { name: '夜蝠', title: '暮色回声者', tier: 'intermediate', symbol: '🦇', motif: 'wing' },

    [BeastType.BEAR_KING]: { name: '森林熊王', title: '古木霸主', tier: 'elite', symbol: '🐻', motif: 'crown' },
    bear_king: { name: '森林熊王', title: '古木霸主', tier: 'elite', symbol: '🐻', motif: 'crown' },
    [BeastType.GHOST_OWL]: { name: '幽灵猫头鹰', title: '静夜守望灵', tier: 'elite', symbol: '🦉', motif: 'wing', focus: '74% 34%' },
    ghost_owl: { name: '幽灵猫头鹰', title: '静夜守望灵', tier: 'elite', symbol: '🦉', motif: 'wing', focus: '74% 34%' },
    [BeastType.SQUIRREL_PACK]: { name: '野松鼠群', title: '松果突袭团', tier: 'elite', symbol: '🐿️', motif: 'leaf' },
    squirrel_pack: { name: '野松鼠群', title: '松果突袭团', tier: 'elite', symbol: '🐿️', motif: 'leaf' },
    [BeastType.ANCIENT_TURTLE]: { name: '远古乌龟', title: '苔甲不动尊', tier: 'elite', symbol: '🐢', motif: 'crown' },
    ancient_turtle: { name: '远古乌龟', title: '苔甲不动尊', tier: 'elite', symbol: '🐢', motif: 'crown' },
    [BeastType.PEACOCK]: { name: '华丽孔雀', title: '琉璃翠羽灵', tier: 'elite', symbol: '🦚', motif: 'wing' },

    [BeastType.ANCIENT_BULL]: { name: '远古公牛', title: '大地撼山神', tier: 'legendary', symbol: '🐂', motif: 'crown' },
    ancient_bull: { name: '远古公牛', title: '大地撼山神', tier: 'legendary', symbol: '🐂', motif: 'crown' },
    [BeastType.MOON_DEER]: { name: '月光鹿', title: '星冠森之主', tier: 'legendary', symbol: '🦌', motif: 'crown', focus: '46% 36%' },
    moon_deer: { name: '月光鹿', title: '星冠森之主', tier: 'legendary', symbol: '🦌', motif: 'crown', focus: '46% 36%' },
    [BeastType.FIRE_BIRD]: { name: '火鸟王', title: '晨曦流焰凰', tier: 'legendary', symbol: '🦅', motif: 'crown' },
    fire_bird: { name: '火鸟王', title: '晨曦流焰凰', tier: 'legendary', symbol: '🦅', motif: 'crown' },
    [BeastType.DRAGON]: { name: '古龙', title: '苍穹云海主', tier: 'legendary', symbol: '🐉', motif: 'crown' },
    [BeastType.TREE_SPIRIT]: { name: '魔树精', title: '千年万叶灵', tier: 'legendary', symbol: '🌳', motif: 'crown' },
    tree_spirit: { name: '魔树精', title: '千年万叶灵', tier: 'legendary', symbol: '🌳', motif: 'crown' }
  };

  const entry = catalog[type] || {
    name: '奇幻异兽',
    title: '迷雾访客',
    tier: 'basic' as BeastTierKey,
    symbol: '🐾',
    motif: 'leaf' as const
  };
  const theme = TIER_THEME[entry.tier];
  const bgPairs: Record<BeastTierKey, [string, string]> = {
    basic: ['#FAFDF6', '#DCE9D5'],
    intermediate: ['#F5FBFC', '#CFE5EC'],
    elite: ['#FFF8F2', '#F2D8C2'],
    legendary: ['#FFFDF2', '#F5DF9E']
  };

  return {
    name: entry.name,
    title: entry.title,
    tierKey: entry.tier,
    tierLabel: theme.label,
    accentColor: theme.accent,
    softBg: theme.softBg,
    borderColor: theme.border,
    portraitUrl: theme.portrait,
    portraitFocus: entry.focus || theme.focus,
    symbol: entry.symbol,
    crestSvg: buildCreatureMedallionSvg(entry.symbol, theme.accent, bgPairs[entry.tier][0], bgPairs[entry.tier][1], entry.motif)
  };
}

/**
 * 获取宠物完整立绘与视觉配置
 */
export function getPetVisualProfile(type: PetType | string): PetVisualProfile {
  const legendarySet = new Set<string>([
    PetType.FARM_GOD_COW,
    PetType.WATER_GOD_WHALE,
    PetType.EARTH_GOD_PIG,
    PetType.WAR_GOD_TIGER,
    PetType.WISDOM_GOD_MONKEY
  ]);
  const mysticSet = new Set<string>([
    PetType.EXPLORER_SQUIRREL,
    PetType.DECOR_PEACOCK,
    PetType.FARMING_COW,
    PetType.HARVEST_DEER,
    PetType.LIGHT_BUTTERFLY,
    PetType.MOON_FIREFLY,
    PetType.TIME_TURTLE,
    PetType.TELEPORT_SQUIRREL
  ]);
  const guardianSet = new Set<string>([
    PetType.SHIELD_HEDGEHOG,
    PetType.BATTLE_ROOSTER,
    PetType.ARCHER_FOX,
    PetType.ALARM_DOG,
    PetType.HEALING_PIGEON,
    PetType.TACTICAL_OWL,
    PetType.PROTECTION_TURTLE,
    PetType.POISON_SCORPION,
    PetType.LIGHTNING_GOAT,
    PetType.FIRE_LIZARD,
    PetType.ICEBERG_PENGUIN,
    PetType.REBOUND_PANGOLIN,
    PetType.TAUNT_BADGER,
    PetType.HEALING_HUMMINGBIRD,
    PetType.RAGE_LION,
    PetType.COMBO_MONKEY,
    PetType.CRITICAL_LYNX,
    PetType.ENERGY_PARROT,
    PetType.SCOUT_FALCON,
    PetType.MORALE_FOX
  ]);

  const nameAndSymbol: Record<string, { name: string; title: string; symbol: string }> = {
    diligentDog: { name: '勤劳小狗', title: '晨曦牧田犬', symbol: '🐕' },
    gardenerRabbit: { name: '园丁兔子', title: '嫩芽修剪师', symbol: '🐇' },
    weatherDuck: { name: '天气鸭', title: '晴雨预报员', symbol: '🦆' },
    fertilizerCat: { name: '肥料猫', title: '沃土小管家', symbol: '🐱' },
    waterMouse: { name: '水桶鼠', title: '清泉搬运工', symbol: '🐭' },
    seedSquirrel: { name: '种子松鼠', title: '金果储藏家', symbol: '🐿️' },
    guardianBird: { name: '看护鸟', title: '枝头巡逻员', symbol: '🐦' },
    basketBear: { name: '果篮熊', title: '丰收大力士', symbol: '🐻' },
    soilWorm: { name: '土壤蚯蚓', title: '松土小精灵', symbol: '🪱' },
    compassBee: { name: '指南针蜜蜂', title: '花蜜领航员', symbol: '🐝' },
    teleportSquirrel: { name: '传送松鼠', title: '林隙闪行客', symbol: '🐿️' },
    lightButterfly: { name: '光照蝴蝶', title: '暖阳引路灵', symbol: '🦋' },
    moonFirefly: { name: '月光萤火虫', title: '星夜提灯者', symbol: '✨' },
    timeTurtle: { name: '时间乌龟', title: '岁时守望者', symbol: '🐢' },
    rainFrog: { name: '雨水青蛙', title: '甘霖呼唤者', symbol: '🐸' },
    transportDonkey: { name: '运输驴', title: '田埂驮运官', symbol: '🫏' },
    pestToad: { name: '驱虫蟾蜍', title: '净田护苗卫', symbol: '🐸' },
    goldMouse: { name: '金币老鼠', title: '麦穗寻宝家', symbol: '🐹' },
    farmToolPig: { name: '农具猪', title: '巧匠小福猪', symbol: '🐖' },

    shieldHedgehog: { name: '护盾刺猬', title: '棘甲小卫士', symbol: '🦔' },
    battleRooster: { name: '战斗公鸡', title: '破晓鸣锋禽', symbol: '🐓' },
    archerFox: { name: '弓箭狐狸', title: '翠林神射手', symbol: '🦊' },
    alarmDog: { name: '警报犬', title: '敏锐守夜犬', symbol: '🐕' },
    healingPigeon: { name: '治疗鸽子', title: '橄榄白羽使', symbol: '🕊️' },
    tacticalOwl: { name: '战术猫头鹰', title: '星夜智谋官', symbol: '🦉' },
    protectionTurtle: { name: '防护乌龟', title: '青磐护阵师', symbol: '🐢' },
    poisonScorpion: { name: '毒刺蝎子', title: '荆棘反击手', symbol: '🦂' },
    lightningGoat: { name: '雷电羊', title: '奔雷踏云兽', symbol: '🐐' },
    fireLizard: { name: '火焰蜥蜴', title: '暖炉赤鳞灵', symbol: '🦎' },
    icebergPenguin: { name: '寒冰企鹅', title: '霜雪凝晶使', symbol: '🐧' },
    reboundPangolin: { name: '反弹穿山甲', title: '坚鳞卸力卫', symbol: '🦡' },
    tauntBadger: { name: '嘲讽獾', title: '无畏拦路者', symbol: '🦡' },
    healingHummingbird: { name: '治疗蜂鸟', title: '花露织生灵', symbol: '🐦' },
    rageLion: { name: '狂暴狮子', title: '金鬃震林王', symbol: '🦁' },
    comboMonkey: { name: '连击猴子', title: '灵巧飞跃客', symbol: '🐒' },
    criticalLynx: { name: '暴击猞猁', title: '瞬影猎风者', symbol: '🐆' },
    energyParrot: { name: '能量鹦鹉', title: '彩羽魔韵鸟', symbol: '🦜' },
    scoutFalcon: { name: '斥候隼', title: '高空巡风鹰', symbol: '🦅' },
    moraleFox: { name: '士气狐狸', title: '暖尾鼓舞师', symbol: '🦊' },

    explorerSquirrel: { name: '探险松鼠', title: '秘境寻芳客', symbol: '🐿️' },
    decorPeacock: { name: '装饰孔雀', title: '繁花映羽灵', symbol: '🦚' },
    farmingCow: { name: '农耕奶牛', title: '牧野丰饶伴', symbol: '🐄' },
    harvestDeer: { name: '丰收鹿', title: '金穗祈福灵', symbol: '🦌' },

    farmGodCow: { name: '农神奶牛', title: '沃野赐福神兽', symbol: '🐂' },
    waterGodWhale: { name: '水神鲸鱼', title: '沧溟云泽神兽', symbol: '🐋' },
    earthGodPig: { name: '大地神猪', title: '厚土生金神兽', symbol: '🐗' },
    warGodTiger: { name: '战神猛虎', title: '镇山护境神兽', symbol: '🐅' },
    wisdomGodMonkey: { name: '智慧神猴', title: '通灵悟道神兽', symbol: '🐒' }
  };

  const categoryKey: PetCategoryKey = legendarySet.has(type)
    ? 'legendary'
    : mysticSet.has(type)
    ? 'mystic'
    : guardianSet.has(type)
    ? 'guardian'
    : 'assistant';

  const meta = nameAndSymbol[type] || { name: '田园伙伴', title: '牧场小精灵', symbol: '🐾' };
  const theme = PET_CATEGORY_THEME[categoryKey];
  const bgPairs: Record<PetCategoryKey, [string, string]> = {
    assistant: ['#FAFDF7', '#DCEAD4'],
    guardian: ['#FFF8F3', '#F2DACA'],
    mystic: ['#F4FAFC', '#CFE6EE'],
    legendary: ['#FFFDF2', '#F5DF9D']
  };
  const motif =
    categoryKey === 'legendary' ? 'crown' : categoryKey === 'guardian' ? 'claw' : categoryKey === 'mystic' ? 'wing' : 'leaf';

  return {
    name: meta.name,
    categoryKey,
    categoryLabel: theme.label,
    title: meta.title,
    accentColor: theme.accent,
    softBg: theme.softBg,
    borderColor: theme.border,
    portraitUrl: theme.portrait,
    portraitFocus: theme.focus,
    symbol: meta.symbol,
    crestSvg: buildCreatureMedallionSvg(meta.symbol, theme.accent, bgPairs[categoryKey][0], bgPairs[categoryKey][1], motif)
  };
}

/**
 * 作物 4 阶段手绘感矢量插画 (0: 萌芽期, 1: 幼苗期, 2: 抽枝期, 3: 结蕾期)
 */
export function getCropStageSvg(progressPercent: number): string {
  if (progressPercent < 25) {
    // 萌芽期：湿润泥土小丘 + 嫩绿双子叶 + 晨露
    return `
      <svg class="tile-art-svg crop-stage-0" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="48" rx="17" ry="6" fill="#A68868" opacity="0.55"/>
        <ellipse cx="32" cy="47" rx="12" ry="4" fill="#8B6E4E" opacity="0.65"/>
        <path d="M32 46 Q32 36 32 31" stroke="#5B8C5A" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M32 34 C25 28 19 31 22 37 C25 40 30 37 32 34 Z" fill="#8CC665" stroke="#4D7A4E" stroke-width="1.4"/>
        <path d="M32 33 C38 26 45 29 42 36 C39 39 34 36 32 33 Z" fill="#A2D778" stroke="#4D7A4E" stroke-width="1.4"/>
        <circle cx="40" cy="31" r="1.8" fill="#DDF4FF"/>
      </svg>
    `;
  }
  if (progressPercent < 55) {
    // 幼苗期：舒展四叶茎秆
    return `
      <svg class="tile-art-svg crop-stage-1" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="50" rx="18" ry="6" fill="#9D7F61" opacity="0.5"/>
        <path d="M32 49 C31 40 33 30 32 21" stroke="#4E8052" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M32 40 C22 35 16 39 20 44 C24 47 29 43 32 40 Z" fill="#6FA85B" stroke="#426E45" stroke-width="1.3"/>
        <path d="M32 38 C42 33 48 37 44 43 C40 46 35 42 32 38 Z" fill="#7FB868" stroke="#426E45" stroke-width="1.3"/>
        <path d="M32 28 C23 21 18 25 22 31 C25 34 30 31 32 28 Z" fill="#8EC870" stroke="#426E45" stroke-width="1.3"/>
        <path d="M32 26 C40 19 46 23 42 30 C39 33 35 30 32 26 Z" fill="#A0D67E" stroke="#426E45" stroke-width="1.3"/>
      </svg>
    `;
  }
  if (progressPercent < 85) {
    // 抽枝繁叶期：丰茂枝叶 + 小白花
    return `
      <svg class="tile-art-svg crop-stage-2" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="51" rx="19" ry="6" fill="#95775A" opacity="0.5"/>
        <path d="M32 50 C31 38 33 26 32 16" stroke="#3F7044" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M32 43 C19 38 13 43 18 48 C23 50 29 46 32 43 Z" fill="#5D9950" stroke="#3B643E" stroke-width="1.3"/>
        <path d="M32 42 C45 37 51 42 46 47 C41 50 35 45 32 42 Z" fill="#6BA85D" stroke="#3B643E" stroke-width="1.3"/>
        <path d="M32 32 C19 24 14 30 19 36 C24 39 29 35 32 32 Z" fill="#78B866" stroke="#3B643E" stroke-width="1.3"/>
        <path d="M32 31 C45 23 50 29 45 35 C40 38 35 34 32 31 Z" fill="#88C673" stroke="#3B643E" stroke-width="1.3"/>
        <path d="M32 20 C26 13 22 17 25 22 C28 24 30 22 32 20 Z" fill="#9AD483" stroke="#3B643E" stroke-width="1.2"/>
        <path d="M32 20 C38 13 42 17 39 22 C36 24 34 22 32 20 Z" fill="#A6DE8E" stroke="#3B643E" stroke-width="1.2"/>
        <circle cx="24" cy="24" r="3.2" fill="#FFFDF5" stroke="#D7B86A" stroke-width="1"/>
        <circle cx="24" cy="24" r="1.3" fill="#F2C14E"/>
        <circle cx="41" cy="22" r="2.8" fill="#FFFDF5" stroke="#D7B86A" stroke-width="1"/>
        <circle cx="41" cy="22" r="1.1" fill="#F2C14E"/>
      </svg>
    `;
  }
  // 结蕾将熟期：金绿微光花果蕾
  return `
    <svg class="tile-art-svg crop-stage-3" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="32" cy="32" r="20" fill="#F6D97A" opacity="0.22"/>
      <ellipse cx="32" cy="51" rx="19" ry="6" fill="#95775A" opacity="0.5"/>
      <path d="M32 50 C31 38 33 25 32 15" stroke="#3B6A40" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <path d="M32 43 C18 37 13 42 18 48 C23 50 29 46 32 43 Z" fill="#58934C" stroke="#365D39" stroke-width="1.3"/>
      <path d="M32 42 C46 36 51 41 46 47 C41 50 35 45 32 42 Z" fill="#65A158" stroke="#365D39" stroke-width="1.3"/>
      <path d="M32 30 C19 22 14 28 19 34 C24 37 29 33 32 30 Z" fill="#77B665" stroke="#365D39" stroke-width="1.3"/>
      <path d="M32 29 C45 21 50 27 45 33 C40 36 35 32 32 29 Z" fill="#86C472" stroke="#365D39" stroke-width="1.3"/>
      <circle cx="25" cy="35" r="4.6" fill="#F4C76B" stroke="#8C6229" stroke-width="1.2"/>
      <circle cx="39" cy="33" r="4.2" fill="#F7D37E" stroke="#8C6229" stroke-width="1.2"/>
      <circle cx="32" cy="21" r="3.6" fill="#FCE59E" stroke="#8C6229" stroke-width="1.1"/>
    </svg>
  `;
}

/**
 * 农场等级对应成熟果实手绘风 SVG
 */
export function getFruitSvg(fruitName: string): string {
  switch (fruitName) {
    case '萝卜':
    case 'carrot':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#FFE6A3" opacity="0.45"/>
          <path d="M30 22 C24 14 20 14 22 21 M32 22 C32 12 35 12 34 21 M35 23 C41 15 44 17 39 23" stroke="#4D8B55" stroke-width="2.8" stroke-linecap="round" fill="none"/>
          <path d="M23 25 C23 21 41 21 41 25 C40 36 36 47 32 52 C28 47 24 36 23 25 Z" fill="#F27D3B" stroke="#8F431B" stroke-width="1.8"/>
          <path d="M27 29 Q31 30 34 29 M26 36 Q30 37 33 36 M29 43 Q32 44 35 43" stroke="#C85A20" stroke-width="1.4" stroke-linecap="round" fill="none"/>
          <ellipse cx="28" cy="31" rx="2" ry="5" fill="#FFB27D" opacity="0.65"/>
        </svg>
      `;
    case '西瓜':
    case 'watermelon':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#FFE8A8" opacity="0.45"/>
          <path d="M32 16 C35 12 39 14 37 17" stroke="#537D46" stroke-width="2.4" stroke-linecap="round" fill="none"/>
          <circle cx="32" cy="35" r="16" fill="#599E54" stroke="#2F5D31" stroke-width="1.8"/>
          <path d="M24 21 C21 29 21 41 24 49 M32 19 C30 30 34 40 32 51 M40 21 C43 29 43 41 40 49" stroke="#2F5D31" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <ellipse cx="26" cy="28" rx="2.5" ry="4.5" fill="#9ED696" opacity="0.65" transform="rotate(-20 26 28)"/>
        </svg>
      `;
    case '蓝莓':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#DCEBFF" opacity="0.5"/>
          <path d="M32 22 C24 15 16 19 20 25 C25 27 29 25 32 22 Z M32 22 C40 15 48 19 44 25 C39 27 35 25 32 22 Z" fill="#5E995F" stroke="#365E38" stroke-width="1.4"/>
          <circle cx="25" cy="36" r="9.5" fill="#4B66A8" stroke="#2A3B69" stroke-width="1.6"/>
          <circle cx="39" cy="37" r="9" fill="#5876BE" stroke="#2A3B69" stroke-width="1.6"/>
          <circle cx="32" cy="43" r="9.5" fill="#3E5796" stroke="#2A3B69" stroke-width="1.6"/>
          <circle cx="22" cy="33" r="2.2" fill="#9BB8F2" opacity="0.75"/>
          <circle cx="36" cy="34" r="2" fill="#9BB8F2" opacity="0.75"/>
          <circle cx="29" cy="40" r="2.2" fill="#9BB8F2" opacity="0.75"/>
        </svg>
      `;
    case '葡萄':
    case 'grape':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="34" r="22" fill="#F5E1F7" opacity="0.45"/>
          <path d="M32 14 L32 22" stroke="#6E4E34" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M32 20 C24 14 18 18 22 24 C26 25 30 23 32 20 Z" fill="#669E5B" stroke="#396034" stroke-width="1.3"/>
          <circle cx="25" cy="29" r="6" fill="#8C539E" stroke="#532B61" stroke-width="1.4"/>
          <circle cx="32" cy="28" r="6" fill="#9C60B0" stroke="#532B61" stroke-width="1.4"/>
          <circle cx="39" cy="29" r="6" fill="#874E99" stroke="#532B61" stroke-width="1.4"/>
          <circle cx="28" cy="37" r="6" fill="#9A5EAE" stroke="#532B61" stroke-width="1.4"/>
          <circle cx="36" cy="37" r="6" fill="#8B519D" stroke="#532B61" stroke-width="1.4"/>
          <circle cx="32" cy="45" r="6" fill="#7D458F" stroke="#532B61" stroke-width="1.4"/>
        </svg>
      `;
    case '橙子':
    case 'orange':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="35" r="22" fill="#FFEAB3" opacity="0.5"/>
          <circle cx="32" cy="36" r="15" fill="#F39838" stroke="#9C5414" stroke-width="1.8"/>
          <path d="M32 21 C38 15 45 18 41 23 C37 25 34 23 32 21 Z" fill="#5D9A57" stroke="#356132" stroke-width="1.4"/>
          <circle cx="26" cy="30" r="3" fill="#FFD08A" opacity="0.7"/>
        </svg>
      `;
    case '苹果':
    case 'apple':
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="35" r="22" fill="#FFE6B8" opacity="0.5"/>
          <path d="M32 22 C24 19 16 25 18 36 C19 45 26 50 32 48 C38 50 45 45 46 36 C48 25 40 19 32 22 Z" fill="#E05646" stroke="#85281E" stroke-width="1.8"/>
          <path d="M32 22 L33 15" stroke="#6E4A2E" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M33 18 C39 13 45 16 41 21 C38 22 35 20 33 18 Z" fill="#64A15A" stroke="#366131" stroke-width="1.3"/>
          <ellipse cx="24" cy="31" rx="2.5" ry="5" fill="#FF9E91" opacity="0.7" transform="rotate(-15 24 31)"/>
        </svg>
      `;
    default:
      // 通用黄金丰收果（柠檬/桃子/奇异果/菠萝等）
      return `
        <svg class="tile-art-svg fruit-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="32" cy="35" r="22" fill="#FFF0B8" opacity="0.55"/>
          <path d="M32 21 C23 20 17 28 20 38 C22 46 28 50 32 50 C36 50 42 46 44 38 C47 28 41 20 32 21 Z" fill="#F2B84B" stroke="#8F6118" stroke-width="1.8"/>
          <path d="M32 21 C27 14 21 16 24 21 M32 21 C37 14 43 16 40 21" fill="#68A45C" stroke="#386333" stroke-width="1.4"/>
          <ellipse cx="26" cy="31" rx="2.5" ry="5" fill="#FFF1B8" opacity="0.75" transform="rotate(-15 26 31)"/>
        </svg>
      `;
  }
}

/**
 * 杂草地块与耕作空地矢量插画
 */
export function getWeedTileSvg(): string {
  return `
    <svg class="tile-art-svg weed-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="32" cy="49" rx="20" ry="6" fill="#5D7E5F" opacity="0.28"/>
      <path d="M22 48 C18 37 13 31 15 23 C19 28 23 35 25 47 Z" fill="#5D8F63"/>
      <path d="M31 49 C29 34 27 24 31 16 C34 25 35 35 34 49 Z" fill="#6DA171"/>
      <path d="M38 48 C41 36 46 29 50 23 C48 32 44 40 41 48 Z" fill="#56875D"/>
      <path d="M27 49 C22 40 16 38 12 36 C18 39 22 44 25 49 Z" fill="#7AB07D"/>
      <path d="M36 49 C41 40 47 37 52 36 C46 40 42 44 39 49 Z" fill="#7AB07D"/>
      <circle cx="20" cy="28" r="2.8" fill="#FFFDF4"/>
      <circle cx="20" cy="28" r="1.2" fill="#EBC354"/>
      <circle cx="44" cy="29" r="2.5" fill="#FFFDF4"/>
      <circle cx="44" cy="29" r="1.1" fill="#EBC354"/>
    </svg>
  `;
}

export function getEmptySoilSvg(): string {
  return `
    <svg class="tile-art-svg empty-soil-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M15 26 Q32 23 49 26" stroke="#C8B294" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
      <path d="M13 35 Q32 32 51 35" stroke="#C2AA8A" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.7"/>
      <path d="M16 44 Q32 41 48 44" stroke="#C8B294" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
      <circle cx="21" cy="30" r="1.4" fill="#B89E7D" opacity="0.6"/>
      <circle cx="43" cy="39" r="1.6" fill="#B89E7D" opacity="0.6"/>
    </svg>
  `;
}

export function getCorpseTileSvg(): string {
  return `
    <svg class="tile-art-svg corpse-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="32" cy="46" rx="19" ry="7" fill="#8C765C" opacity="0.45"/>
      <path d="M20 44 C24 35 39 35 44 44" fill="#A68E71" stroke="#6E5942" stroke-width="1.6"/>
      <path d="M25 36 C21 31 23 26 28 29 C30 31 28 34 25 36 Z" fill="#C49A5B" stroke="#6E5942" stroke-width="1.2"/>
      <path d="M38 38 C43 34 46 37 42 41 C39 42 38 40 38 38 Z" fill="#B5894D" stroke="#6E5942" stroke-width="1.2"/>
    </svg>
  `;
}

/**
 * 治疗技能手绘草药/自然符文 SVG
 */
export function getHealingSkillSvg(skillName: string, slotIndex: number = 1): string {
  // 按槽位主色调：1单体(翠绿), 2群体(晴空蓝), 3控制(琥珀金), 4增益(晨曦珊瑚/薄荷)
  const palette: Record<number, { bg: string; stroke: string; fill: string }> = {
    1: { bg: '#E7F4E8', stroke: '#3F784C', fill: '#6AB577' },
    2: { bg: '#E5F2F8', stroke: '#386E87', fill: '#6BB3D1' },
    3: { bg: '#FBF1DF', stroke: '#8C6226', fill: '#E3B059' },
    4: { bg: '#F7ECE6', stroke: '#8A4F38', fill: '#DF8B68' }
  };
  const theme = palette[slotIndex] || palette[1];

  if (skillName.includes('雨') || skillName.includes('泉') || skillName.includes('链')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="${theme.bg}" stroke="${theme.stroke}" stroke-width="2"/>
        <path d="M16 23 C16 18 20 15 24 16 C27 13 33 15 33 20 C36 21 36 26 32 26 L17 26 C14 26 14 23 16 23 Z" fill="${theme.fill}" stroke="${theme.stroke}" stroke-width="1.5"/>
        <path d="M18 30 L16 35 M24 30 L22 36 M30 30 L28 35" stroke="${theme.stroke}" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (skillName.includes('盾') || skillName.includes('安抚') || skillName.includes('护') || slotIndex === 3) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="${theme.bg}" stroke="${theme.stroke}" stroke-width="2"/>
        <path d="M24 12 L34 16 V24 C34 30 29 35 24 37 C19 35 14 30 14 24 V16 Z" fill="${theme.fill}" fill-opacity="0.85" stroke="${theme.stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M24 18 V30 M19 24 H29" stroke="#FFFDF7" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (skillName.includes('薛定谔') || skillName.includes('节流') || skillName.includes('急速') || slotIndex === 4) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="${theme.bg}" stroke="${theme.stroke}" stroke-width="2"/>
        <polygon points="24,11 28,20 37,24 28,28 24,37 20,28 11,24 20,20" fill="${theme.fill}" stroke="${theme.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="3.5" fill="#FFFDF5"/>
      </svg>
    `;
  }
  // 默认草药灵叶符文
  return `
    <svg class="skill-rune-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill="${theme.bg}" stroke="${theme.stroke}" stroke-width="2"/>
      <path d="M15 32 C15 20 24 13 34 14 C34 25 27 33 15 32 Z" fill="${theme.fill}" stroke="${theme.stroke}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M15 33 Q24 24 32 16" stroke="#FFFDF6" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <circle cx="31" cy="31" r="3" fill="#BCE8C2" stroke="${theme.stroke}" stroke-width="1.2"/>
    </svg>
  `;
}
