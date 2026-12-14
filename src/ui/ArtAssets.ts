import { BeastType, PetType } from '../constants/GameConstants';
import { ART_DATA_URLS } from './ArtDataUrls';

/**
 * 方案 A：2.5D 微缩立体箱庭（黏土手办 + 雕花原木沙盘风）核心美术资源中心
 * 统一管理 16 枚透明抠图 2.5D 黏土生灵/作物手办、8 幅微缩立体场景立绘与 3D 玩具质感 HUD 图标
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
  figurineUrl: string;
  figurineHtml: string;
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
  figurineUrl: string;
  symbol: string;
  crestSvg: string;
}

const TIER_THEME: Record<BeastTierKey, { label: string; accent: string; softBg: string; border: string; portrait: string; focus: string }> = {
  basic: {
    label: '原野初阶',
    accent: '#5C8D4E',
    softBg: 'linear-gradient(145deg, #F6E9CE 0%, #E2CBA2 100%)',
    border: '#8C5B34',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '50% 45%'
  },
  intermediate: {
    label: '林间中阶',
    accent: '#3F84A6',
    softBg: 'linear-gradient(145deg, #EEF4F6 0%, #D3E2E8 100%)',
    border: '#5E8A9E',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '38% 42%'
  },
  elite: {
    label: '秘境精英',
    accent: '#C4642E',
    softBg: 'linear-gradient(145deg, #FBEAD7 0%, #ECCBA6 100%)',
    border: '#B86230',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '56% 40%'
  },
  legendary: {
    label: '远古传说',
    accent: '#C98A1E',
    softBg: 'linear-gradient(145deg, #FFF7DC 0%, #F4D88A 100%)',
    border: '#C98A1E',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '50% 38%'
  }
};

const PET_CATEGORY_THEME: Record<PetCategoryKey, { label: string; accent: string; softBg: string; border: string; portrait: string; focus: string }> = {
  assistant: {
    label: '农庄助手',
    accent: '#5A8C49',
    softBg: 'linear-gradient(145deg, #F6EAD2 0%, #E3CCA3 100%)',
    border: '#8C5B34',
    portrait: ILLUSTRATION_ASSETS.ranchKeeperPortrait,
    focus: '50% 36%'
  },
  guardian: {
    label: '守卫伙伴',
    accent: '#BD6332',
    softBg: 'linear-gradient(145deg, #FCECD9 0%, #EBCAA7 100%)',
    border: '#B26337',
    portrait: ILLUSTRATION_ASSETS.beastWildPortrait,
    focus: '42% 45%'
  },
  mystic: {
    label: '自然奇灵',
    accent: '#3E83A3',
    softBg: 'linear-gradient(145deg, #EDF5F8 0%, #CFE3EC 100%)',
    border: '#5D8DA3',
    portrait: ILLUSTRATION_ASSETS.beastGuardianPortrait,
    focus: '52% 40%'
  },
  legendary: {
    label: '远古神兽',
    accent: '#C8891E',
    softBg: 'linear-gradient(145deg, #FFF7DC 0%, #F4D788 100%)',
    border: '#C8891E',
    portrait: ILLUSTRATION_ASSETS.talentShrinePortrait,
    focus: '50% 44%'
  }
};

/**
 * 构建方案 A 标志性的「立体雕花圆木币底座 + 2.5D 黏土手办」徽章 SVG
 * 完美适配羊皮卷候场栏 (.beast-bar)、牧灵伙伴卡片与详情弹窗
 */
function buildWoodenCoinFigurineSvg(figurineUrl: string, rimAccent: string, isLegendary: boolean = false): string {
  const uid = rimAccent.replace('#', '') + (isLegendary ? 'L' : 'N');
  return `
    <svg class="ghibli-medallion-svg wood-coin-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="wcRim_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${isLegendary ? '#F8D678' : '#BA8858'}"/>
          <stop offset="55%" stop-color="${isLegendary ? '#D1932C' : '#8E5C34'}"/>
          <stop offset="100%" stop-color="${isLegendary ? '#8F5B14' : '#5D371B'}"/>
        </linearGradient>
        <radialGradient id="wcWell_${uid}" cx="45%" cy="38%" r="65%">
          <stop offset="0%" stop-color="#8A5D3B"/>
          <stop offset="70%" stop-color="#633E22"/>
          <stop offset="100%" stop-color="#472A14"/>
        </radialGradient>
      </defs>
      <!-- 底部木币投影 -->
      <ellipse cx="32" cy="35.5" rx="27" ry="26.5" fill="rgba(42, 23, 9, 0.36)"/>
      <!-- 外层立体车削橡木圆环 -->
      <circle cx="32" cy="32" r="27" fill="url(#wcRim_${uid})" stroke="#43250F" stroke-width="2"/>
      <!-- 顶部受光高光弧 -->
      <path d="M11 21 A24 24 0 0 1 53 21" fill="none" stroke="#FFE7C2" stroke-opacity="0.55" stroke-width="1.6" stroke-linecap="round"/>
      <!-- 内凹深胡桃木槽 -->
      <circle cx="32" cy="32.5" r="21.5" fill="url(#wcWell_${uid})" stroke="#3B200D" stroke-width="1.8"/>
      <circle cx="32" cy="32.5" r="20.2" fill="none" stroke="${rimAccent}" stroke-opacity="0.45" stroke-width="1"/>
      <!-- 手办接触暗影 -->
      <ellipse cx="32" cy="47" rx="13" ry="4.2" fill="rgba(25, 12, 4, 0.45)"/>
      <!-- 2.5D 透明抠图黏土手办本体 -->
      <image href="${figurineUrl}" x="7" y="4" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>
    </svg>
  `;
}

/**
 * 构建直接站立在农田 3D 泥土块上的 2.5D 黏土异兽手办 HTML
 */
function buildTileFigurineHtml(figurineUrl: string, name: string): string {
  return `
    <div class="clay-figurine-stage">
      <span class="clay-contact-shadow"></span>
      <img class="clay-figurine-img" src="${figurineUrl}" alt="${name}" draggable="false" />
    </div>
  `;
}

/**
 * 获取野兽完整 2.5D 黏土手办与立绘视觉配置
 */
export function getBeastVisualProfile(type: BeastType | string): BeastVisualProfile {
  const F = ILLUSTRATION_ASSETS;
  const catalog: Record<string, { name: string; title: string; tier: BeastTierKey; symbol: string; figurine: string; focus?: string }> = {
    [BeastType.RAT]: { name: '田鼠', title: '麦田潜行者', tier: 'basic', symbol: '🐀', figurine: F.clayMouse },
    [BeastType.BOAR]: { name: '野猪', title: '荆棘冲撞兽', tier: 'basic', symbol: '🐗', figurine: F.clayBoar },
    [BeastType.FOX]: { name: '狐狸', title: '赤尾巡林客', tier: 'basic', symbol: '🦊', figurine: F.clayFox },
    [BeastType.RABBIT]: { name: '林间小鹿', title: '晨露啃食者', tier: 'basic', symbol: '🦌', figurine: F.clayFawn },
    [BeastType.CHICKEN]: { name: '山林枭禽', title: '彩羽鸣谷禽', tier: 'basic', symbol: '🦉', figurine: F.clayOwl },
    [BeastType.WILD_CAT]: { name: '赤林灵狐', title: '疾风捕猎手', tier: 'basic', symbol: '🦊', figurine: F.clayFox },
    wild_cat: { name: '赤林灵狐', title: '疾风捕猎手', tier: 'basic', symbol: '🦊', figurine: F.clayFox },
    [BeastType.WOLF]: { name: '棘甲刺猬', title: '荒原巡林者', tier: 'basic', symbol: '🦔', figurine: F.clayHedgehog },
    [BeastType.BEAR]: { name: '棕熊', title: '蜜林重爪兽', tier: 'basic', symbol: '🐻', figurine: F.clayBearKing },

    [BeastType.SPIDER]: { name: '荆棘刺猬', title: '幽林棘甲者', tier: 'intermediate', symbol: '🦔', figurine: F.clayHedgehog },
    [BeastType.SNAKE]: { name: '灰耳硕鼠', title: '翠影潜伏者', tier: 'intermediate', symbol: '🐀', figurine: F.clayMouse },
    [BeastType.WATER_BIRD]: { name: '水鸟', title: '溪谷掠波禽', tier: 'intermediate', symbol: '🦉', figurine: F.clayOwl },
    water_bird: { name: '水鸟', title: '溪谷掠波禽', tier: 'intermediate', symbol: '🦉', figurine: F.clayOwl },
    [BeastType.SCORPION]: { name: '岩甲刺猬', title: '砂砾铁棘兽', tier: 'intermediate', symbol: '🦔', figurine: F.clayHedgehog },
    [BeastType.GOAT]: { name: '梅花幼鹿', title: '峭壁踏云兽', tier: 'intermediate', symbol: '🦌', figurine: F.clayFawn },
    [BeastType.BAT]: { name: '夜枭', title: '暮色回声者', tier: 'intermediate', symbol: '🦉', figurine: F.clayOwl },

    [BeastType.BEAR_KING]: { name: '森林熊王', title: '古木霸主', tier: 'elite', symbol: '🐻', figurine: F.clayBearKing },
    bear_king: { name: '森林熊王', title: '古木霸主', tier: 'elite', symbol: '🐻', figurine: F.clayBearKing },
    [BeastType.GHOST_OWL]: { name: '幽灵猫头鹰', title: '静夜守望灵', tier: 'elite', symbol: '🦉', figurine: F.clayOwl },
    ghost_owl: { name: '幽灵猫头鹰', title: '静夜守望灵', tier: 'elite', symbol: '🦉', figurine: F.clayOwl },
    [BeastType.SQUIRREL_PACK]: { name: '野松鼠群', title: '松果突袭团', tier: 'elite', symbol: '🐿️', figurine: F.clayHedgehog },
    squirrel_pack: { name: '野松鼠群', title: '松果突袭团', tier: 'elite', symbol: '🐿️', figurine: F.clayHedgehog },
    [BeastType.ANCIENT_TURTLE]: { name: '远古巨猪', title: '苔甲不动尊', tier: 'elite', symbol: '🐗', figurine: F.clayBoar },
    ancient_turtle: { name: '远古巨猪', title: '苔甲不动尊', tier: 'elite', symbol: '🐗', figurine: F.clayBoar },
    [BeastType.PEACOCK]: { name: '翠林斑鹿', title: '琉璃翠影灵', tier: 'elite', symbol: '🦌', figurine: F.clayFawn },

    [BeastType.ANCIENT_BULL]: { name: '远古兽王', title: '大地撼山神', tier: 'legendary', symbol: '🐗', figurine: F.clayBoar },
    ancient_bull: { name: '远古兽王', title: '大地撼山神', tier: 'legendary', symbol: '🐗', figurine: F.clayBoar },
    [BeastType.MOON_DEER]: { name: '月光神鹿', title: '星冠森之主', tier: 'legendary', symbol: '🦌', figurine: F.claySpiritStag },
    moon_deer: { name: '月光神鹿', title: '星冠森之主', tier: 'legendary', symbol: '🦌', figurine: F.claySpiritStag },
    [BeastType.FIRE_BIRD]: { name: '晨曦圣枭', title: '晨曦流焰凰', tier: 'legendary', symbol: '🦉', figurine: F.clayOwl },
    fire_bird: { name: '晨曦圣枭', title: '晨曦流焰凰', tier: 'legendary', symbol: '🦉', figurine: F.clayOwl },
    [BeastType.DRAGON]: { name: '金冠圣熊王', title: '苍穹古林主', tier: 'legendary', symbol: '🐻', figurine: F.clayBearKing },
    [BeastType.TREE_SPIRIT]: { name: '金角森灵鹿', title: '千年万叶灵', tier: 'legendary', symbol: '🦌', figurine: F.claySpiritStag },
    tree_spirit: { name: '金角森灵鹿', title: '千年万叶灵', tier: 'legendary', symbol: '🦌', figurine: F.claySpiritStag }
  };

  const entry = catalog[type] || {
    name: '森境奇兽',
    title: '迷雾访客',
    tier: 'basic' as BeastTierKey,
    symbol: '🦊',
    figurine: F.clayFox
  };
  const theme = TIER_THEME[entry.tier];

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
    figurineUrl: entry.figurine,
    figurineHtml: buildTileFigurineHtml(entry.figurine, entry.name),
    symbol: entry.symbol,
    crestSvg: buildWoodenCoinFigurineSvg(entry.figurine, theme.accent, entry.tier === 'legendary')
  };
}

/**
 * 获取宠物完整 2.5D 黏土手办与圆木币纹章配置
 */
export function getPetVisualProfile(type: PetType | string): PetVisualProfile {
  const F = ILLUSTRATION_ASSETS;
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

  const nameAndSymbol: Record<string, { name: string; title: string; symbol: string; figurine: string }> = {
    diligentDog: { name: '勤劳小狗', title: '晨曦牧田犬', symbol: '🐕', figurine: F.clayPuppy },
    gardenerRabbit: { name: '园丁小鹿', title: '嫩芽修剪师', symbol: '🦌', figurine: F.clayFawn },
    weatherDuck: { name: '晴雨小枭', title: '晴雨预报员', symbol: '🦉', figurine: F.clayOwl },
    fertilizerCat: { name: '沃土小狐', title: '沃土小管家', symbol: '🦊', figurine: F.clayFox },
    waterMouse: { name: '水桶鼠', title: '清泉搬运工', symbol: '🐭', figurine: F.clayMouse },
    seedSquirrel: { name: '松果刺猬', title: '金果储藏家', symbol: '🦔', figurine: F.clayHedgehog },
    guardianBird: { name: '看护圆枭', title: '枝头巡逻员', symbol: '🦉', figurine: F.clayOwl },
    basketBear: { name: '果篮熊', title: '丰收大力士', symbol: '🐻', figurine: F.clayBearKing },
    soilWorm: { name: '松土田鼠', title: '松土小精灵', symbol: '🐭', figurine: F.clayMouse },
    compassBee: { name: '巡花小枭', title: '花蜜领航员', symbol: '🦉', figurine: F.clayOwl },
    teleportSquirrel: { name: '闪行刺猬', title: '林隙闪行客', symbol: '🦔', figurine: F.clayHedgehog },
    lightButterfly: { name: '暖阳幼鹿', title: '暖阳引路灵', symbol: '🦌', figurine: F.clayFawn },
    moonFirefly: { name: '星夜白鹿', title: '星夜提灯者', symbol: '🦌', figurine: F.claySpiritStag },
    timeTurtle: { name: '岁时守望猬', title: '岁时守望者', symbol: '🦔', figurine: F.clayHedgehog },
    rainFrog: { name: '甘霖小鼠', title: '甘霖呼唤者', symbol: '🐭', figurine: F.clayMouse },
    transportDonkey: { name: '田埂驮运猪', title: '田埂驮运官', symbol: '🐗', figurine: F.clayBoar },
    pestToad: { name: '净田护苗犬', title: '净田护苗卫', symbol: '🐕', figurine: F.clayPuppy },
    goldMouse: { name: '金币老鼠', title: '麦穗寻宝家', symbol: '🐹', figurine: F.clayMouse },
    farmToolPig: { name: '农具福猪', title: '巧匠小福猪', symbol: '🐗', figurine: F.clayBoar },

    shieldHedgehog: { name: '护盾刺猬', title: '棘甲小卫士', symbol: '🦔', figurine: F.clayHedgehog },
    battleRooster: { name: '破晓战枭', title: '破晓鸣锋禽', symbol: '🦉', figurine: F.clayOwl },
    archerFox: { name: '弓箭狐狸', title: '翠林神射手', symbol: '🦊', figurine: F.clayFox },
    alarmDog: { name: '警报牧犬', title: '敏锐守夜犬', symbol: '🐕', figurine: F.clayPuppy },
    healingPigeon: { name: '白羽灵枭', title: '橄榄白羽使', symbol: '🦉', figurine: F.clayOwl },
    tacticalOwl: { name: '战术猫头鹰', title: '星夜智谋官', symbol: '🦉', figurine: F.clayOwl },
    protectionTurtle: { name: '青磐刺猬', title: '青磐护阵师', symbol: '🦔', figurine: F.clayHedgehog },
    poisonScorpion: { name: '荆棘刺猬', title: '荆棘反击手', symbol: '🦔', figurine: F.clayHedgehog },
    lightningGoat: { name: '奔雷斑鹿', title: '奔雷踏云兽', symbol: '🦌', figurine: F.clayFawn },
    fireLizard: { name: '赤尾火狐', title: '暖炉赤尾灵', symbol: '🦊', figurine: F.clayFox },
    icebergPenguin: { name: '霜雪白枭', title: '霜雪凝晶使', symbol: '🦉', figurine: F.clayOwl },
    reboundPangolin: { name: '坚鳞铁猬', title: '坚鳞卸力卫', symbol: '🦔', figurine: F.clayHedgehog },
    tauntBadger: { name: '无畏拦路猪', title: '无畏拦路者', symbol: '🐗', figurine: F.clayBoar },
    healingHummingbird: { name: '花露小枭', title: '花露织生灵', symbol: '🦉', figurine: F.clayOwl },
    rageLion: { name: '金冠战熊', title: '金冠震林王', symbol: '🐻', figurine: F.clayBearKing },
    comboMonkey: { name: '灵巧飞鼠', title: '灵巧飞跃客', symbol: '🐭', figurine: F.clayMouse },
    criticalLynx: { name: '瞬影猎狐', title: '瞬影猎风者', symbol: '🦊', figurine: F.clayFox },
    energyParrot: { name: '魔韵灵枭', title: '彩羽魔韵鸟', symbol: '🦉', figurine: F.clayOwl },
    scoutFalcon: { name: '高空巡风枭', title: '高空巡风鹰', symbol: '🦉', figurine: F.clayOwl },
    moraleFox: { name: '士气狐狸', title: '暖尾鼓舞师', symbol: '🦊', figurine: F.clayFox },

    explorerSquirrel: { name: '探险小狗', title: '秘境寻芳客', symbol: '🐕', figurine: F.clayPuppy },
    decorPeacock: { name: '繁花幼鹿', title: '繁花映影灵', symbol: '🦌', figurine: F.clayFawn },
    farmingCow: { name: '牧野福猪', title: '牧野丰饶伴', symbol: '🐗', figurine: F.clayBoar },
    harvestDeer: { name: '丰收梅花鹿', title: '金穗祈福灵', symbol: '🦌', figurine: F.clayFawn },

    farmGodCow: { name: '农神金角鹿', title: '沃野赐福神兽', symbol: '🦌', figurine: F.claySpiritStag },
    waterGodWhale: { name: '沧溟圣灵鹿', title: '沧溟云泽神兽', symbol: '🦌', figurine: F.claySpiritStag },
    earthGodPig: { name: '大地神猪', title: '厚土生金神兽', symbol: '🐗', figurine: F.clayBoar },
    warGodTiger: { name: '镇山圣熊王', title: '镇山护境神兽', symbol: '🐻', figurine: F.clayBearKing },
    wisdomGodMonkey: { name: '通灵守护犬', title: '通灵悟道神兽', symbol: '🐕', figurine: F.clayPuppy }
  };

  const categoryKey: PetCategoryKey = legendarySet.has(type)
    ? 'legendary'
    : mysticSet.has(type)
    ? 'mystic'
    : guardianSet.has(type)
    ? 'guardian'
    : 'assistant';

  const meta = nameAndSymbol[type] || { name: '田园伙伴', title: '牧场小精灵', symbol: '🐕', figurine: F.clayPuppy };
  const theme = PET_CATEGORY_THEME[categoryKey];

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
    figurineUrl: meta.figurine,
    symbol: meta.symbol,
    crestSvg: buildWoodenCoinFigurineSvg(meta.figurine, theme.accent, categoryKey === 'legendary')
  };
}

/**
 * 作物 4 阶段 2.5D 黏土立体插画
 */
export function getCropStageSvg(progressPercent: number): string {
  if (progressPercent < 25) {
    // 萌芽期：小巧嫩芽从湿润泥土块中央钻出（对应 Demo 图小芽地块）
    return `
      <div class="clay-crop-stage stage-0">
        <span class="clay-soil-shadow small"></span>
        <img class="clay-prop-img sprout-mini" src="${ILLUSTRATION_ASSETS.claySprout}" alt="萌芽" draggable="false" />
      </div>
    `;
  }
  if (progressPercent < 58) {
    // 幼苗期：带晶莹水珠的饱满双叶黏土幼苗（对应 Demo 图大水珠嫩芽地块）
    return `
      <div class="clay-crop-stage stage-1">
        <span class="clay-soil-shadow"></span>
        <img class="clay-prop-img sprout-full" src="${ILLUSTRATION_ASSETS.claySprout}" alt="幼苗" draggable="false" />
      </div>
    `;
  }
  if (progressPercent < 85) {
    // 抽枝繁叶期：立体多层黏土绿叶丛
    return `
      <div class="clay-crop-stage stage-2">
        <span class="clay-soil-shadow"></span>
        <img class="clay-prop-img bush-medium" src="${ILLUSTRATION_ASSETS.clayLushBush}" alt="抽枝" draggable="false" />
      </div>
    `;
  }
  // 结蕾将熟期：带花苞与金色微光的茂盛植株
  return `
    <div class="clay-crop-stage stage-3">
      <span class="clay-soil-shadow"></span>
      <img class="clay-prop-img bush-lush" src="${ILLUSTRATION_ASSETS.clayLushBush}" alt="结蕾" draggable="false" />
    </div>
  `;
}

/**
 * 成熟果实 2.5D 高光黏土模型（支持 SVG 容器与地块直接调用）
 */
export function getFruitSvg(fruitName: string, variantSeed: number = 0): string {
  let src: string = ILLUSTRATION_ASSETS.clayGoldenFruit;
  switch (fruitName) {
    case '萝卜':
    case 'carrot':
      // 在农田棋盘中允许高品质/特定地块穿插迷你条纹西瓜模型，重现参考图胡萝卜与小西瓜交错的丰富立体菜园感
      src = variantSeed > 0 && variantSeed % 4 === 3 ? ILLUSTRATION_ASSETS.clayWatermelon : ILLUSTRATION_ASSETS.clayCarrot;
      break;
    case '西瓜':
    case 'watermelon':
      src = ILLUSTRATION_ASSETS.clayWatermelon;
      break;
    case '蓝莓':
    case '葡萄':
    case 'grape':
    case '奇异果':
      src = ILLUSTRATION_ASSETS.clayBerries;
      break;
    case '橙子':
    case 'orange':
    case '苹果':
    case 'apple':
    case '柠檬':
    case '桃子':
    case '菠萝':
    default:
      src = ILLUSTRATION_ASSETS.clayGoldenFruit;
      break;
  }

  return `
    <div class="clay-crop-stage fruit-stage">
      <span class="clay-soil-shadow"></span>
      <img class="clay-prop-img fruit-clay-img" src="${src}" alt="${fruitName}" draggable="false" />
    </div>
  `;
}

/**
 * 2.5D 黏土小白菊杂草丛（对应 Demo 图白色雏菊杂草地块）
 */
export function getWeedTileSvg(): string {
  return `
    <div class="clay-crop-stage weed-stage">
      <span class="clay-soil-shadow"></span>
      <img class="clay-prop-img weed-clay-img" src="${ILLUSTRATION_ASSETS.clayDaisyWeed}" alt="野花杂草" draggable="false" />
    </div>
  `;
}

/**
 * 3D 凸起圆角泥土软垫块的自然凹坑肌理（对应 Demo 图空白泥土块）
 */
export function getEmptySoilSvg(): string {
  return `
    <svg class="tile-art-svg empty-soil-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="22" cy="24" rx="5.5" ry="3.2" fill="#6E492D" opacity="0.26"/>
      <ellipse cx="22" cy="23.3" rx="4.5" ry="2.2" fill="#B88B66" opacity="0.22"/>
      <ellipse cx="43" cy="39" rx="6.5" ry="3.6" fill="#6E492D" opacity="0.24"/>
      <ellipse cx="43" cy="38.2" rx="5" ry="2.4" fill="#B88B66" opacity="0.2"/>
      <circle cx="38" cy="22" r="2.1" fill="#6A452A" opacity="0.25"/>
      <circle cx="23" cy="43" r="2.4" fill="#6A452A" opacity="0.22"/>
    </svg>
  `;
}

export function getCorpseTileSvg(): string {
  return `
    <svg class="tile-art-svg corpse-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="32" cy="46" rx="18" ry="6.5" fill="rgba(36, 18, 6, 0.35)"/>
      <path d="M18 44 C23 33 41 33 46 44 Z" fill="#7D5C3E" stroke="#4D341E" stroke-width="1.8"/>
      <path d="M25 36 C20 30 23 24 29 28 C31 30 28 34 25 36 Z" fill="#B88B4A" stroke="#4D341E" stroke-width="1.4"/>
      <path d="M38 38 C43 33 47 37 42 41 C39 42 38 40 38 38 Z" fill="#A2763B" stroke="#4D341E" stroke-width="1.4"/>
    </svg>
  `;
}

/**
 * 顶栏 3D 玩具质感资源与功能按钮图标（1:1 还原参考图：安全帽农夫、麻布种子袋、立体金币、木雕齿轮、木雕信封日志）
 */
export function getTopBarIconSvg(kind: 'worker' | 'seed' | 'coin' | 'gear' | 'log'): string {
  switch (kind) {
    case 'worker':
      return `
        <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="tbHat" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFE47A"/>
              <stop offset="100%" stop-color="#E09B24"/>
            </linearGradient>
            <linearGradient id="tbSkin" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFD9B8"/>
              <stop offset="100%" stop-color="#EAA97E"/>
            </linearGradient>
            <linearGradient id="tbShirt" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#5B9BD5"/>
              <stop offset="100%" stop-color="#2F669E"/>
            </linearGradient>
          </defs>
          <!-- 蓝色背带工装 -->
          <path d="M8 36 C8 28 13 25 20 25 C27 25 32 28 32 36 Z" fill="url(#tbShirt)" stroke="#3B210E" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="14" y="28" width="12" height="7" rx="2" fill="#FFF3DC" stroke="#3B210E" stroke-width="1.6"/>
          <!-- 圆润黏土脸庞 -->
          <circle cx="20" cy="19" r="8.5" fill="url(#tbSkin)" stroke="#3B210E" stroke-width="2.1"/>
          <circle cx="17" cy="19" r="1.3" fill="#3B210E"/>
          <circle cx="23" cy="19" r="1.3" fill="#3B210E"/>
          <path d="M18 22.2 Q20 23.8 22 22.2" fill="none" stroke="#8C4A27" stroke-width="1.5" stroke-linecap="round"/>
          <!-- 暖黄立体安全帽/草帽 -->
          <path d="M10 14 C10 7.5 14.5 4.5 20 4.5 C25.5 4.5 30 7.5 30 14 Z" fill="url(#tbHat)" stroke="#3B210E" stroke-width="2.1"/>
          <rect x="7.5" y="13" width="25" height="3.8" rx="1.9" fill="#F2B63D" stroke="#3B210E" stroke-width="2"/>
        </svg>
      `;
    case 'seed':
      return `
        <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="tbSack" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#E5C596"/>
              <stop offset="60%" stop-color="#B98E5A"/>
              <stop offset="100%" stop-color="#8A6236"/>
            </linearGradient>
          </defs>
          <!-- 顶部萌芽嫩叶 -->
          <path d="M20 12 C15 6 9 8 12 13 C15 15 18 14 20 12 Z" fill="#7CC957" stroke="#3B210E" stroke-width="1.9" stroke-linejoin="round"/>
          <path d="M20 12 C24 4 31 6 28 12 C25 14 22 13 20 12 Z" fill="#9BE06C" stroke="#3B210E" stroke-width="1.9" stroke-linejoin="round"/>
          <!-- 扎口麻布袋颈 -->
          <path d="M15 12 L25 12 L23 17 L17 17 Z" fill="#D5B07C" stroke="#3B210E" stroke-width="1.9" stroke-linejoin="round"/>
          <!-- 饱满立体麻布袋身 -->
          <path d="M16 16 C9 18 7 26 9 32 C10.5 35.5 15 36.5 20 36.5 C25 36.5 29.5 35.5 31 32 C33 26 31 18 24 16 Z" fill="url(#tbSack)" stroke="#3B210E" stroke-width="2.2"/>
          <rect x="15" y="15" width="10" height="2.8" rx="1.4" fill="#8C592B" stroke="#3B210E" stroke-width="1.4"/>
          <!-- 袋面种子刻印 -->
          <ellipse cx="20" cy="27" rx="4.2" ry="5.5" transform="rotate(20 20 27)" fill="#7A4E25" stroke="#F4DFBA" stroke-width="1.1"/>
          <path d="M18.5 23.5 L21.5 30.5" stroke="#F4DFBA" stroke-width="1.1" stroke-linecap="round"/>
        </svg>
      `;
    case 'coin':
      return `
        <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="tbCoinOuter" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stop-color="#FFF08E"/>
              <stop offset="48%" stop-color="#F7BD34"/>
              <stop offset="100%" stop-color="#C47C12"/>
            </linearGradient>
            <linearGradient id="tbCoinInner" x1="20%" y1="15%" x2="80%" y2="85%">
              <stop offset="0%" stop-color="#F7C948"/>
              <stop offset="100%" stop-color="#D48B19"/>
            </linearGradient>
          </defs>
          <!-- 金币立体侧厚 -->
          <circle cx="21" cy="21.5" r="14.5" fill="#9A5B0A" stroke="#3B210E" stroke-width="2.2"/>
          <!-- 金币正面亮面 -->
          <circle cx="19.5" cy="19.5" r="14.5" fill="url(#tbCoinOuter)" stroke="#3B210E" stroke-width="2.1"/>
          <circle cx="19.5" cy="19.5" r="10.2" fill="url(#tbCoinInner)" stroke="#B56E0E" stroke-width="1.5"/>
          <!-- 高光月牙 -->
          <path d="M11 13 A11 11 0 0 1 25 10" fill="none" stroke="#FFFBE0" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
        </svg>
      `;
    case 'gear':
      return `
        <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M13.6 4.2 L18.4 4.2 L19.2 7.1 A9.2 9.2 0 0 1 21.5 8.1 L24.2 6.6 L27.4 9.8 L25.9 12.5 A9.2 9.2 0 0 1 26.9 14.8 L29.8 15.6 L29.8 20.4 L26.9 21.2 A9.2 9.2 0 0 1 25.9 23.5 L27.4 26.2 L24.2 29.4 L21.5 27.9 A9.2 9.2 0 0 1 19.2 28.9 L18.4 31.8 L13.6 31.8 L12.8 28.9 A9.2 9.2 0 0 1 10.5 27.9 L7.8 29.4 L4.6 26.2 L6.1 23.5 A9.2 9.2 0 0 1 5.1 21.2 L2.2 20.4 L2.2 15.6 L5.1 14.8 A9.2 9.2 0 0 1 6.1 12.5 L4.6 9.8 L7.8 6.6 L10.5 8.1 A9.2 9.2 0 0 1 12.8 7.1 Z"
                transform="translate(0, -2) scale(1)"
                fill="#F7E6C8" stroke="#43250F" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="16" cy="16" r="4.5" fill="#704524" stroke="#43250F" stroke-width="1.8"/>
        </svg>
      `;
    case 'log':
      return `
        <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="3.5" y="7" width="25" height="18" rx="3.5" fill="#F5E2C0" stroke="#43250F" stroke-width="2"/>
          <path d="M5 9 L16 17.5 L27 9" fill="none" stroke="#6E4423" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="16" cy="17" r="2.6" fill="#D95B43" stroke="#43250F" stroke-width="1.2"/>
        </svg>
      `;
  }
}

/**
 * 灵力槽左侧凸出 3D 水晶灵露宝石 SVG（1:1 还原参考图 85/100 MP 左侧大水滴水晶）
 */
export function getManaDropletSvg(): string {
  return `
    <svg class="mana-crystal-svg" viewBox="0 0 48 54" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="mpGemGrad" cx="36%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#D4FAFF"/>
          <stop offset="38%" stop-color="#53CCF8"/>
          <stop offset="78%" stop-color="#1A88CE"/>
          <stop offset="100%" stop-color="#0E518A"/>
        </radialGradient>
      </defs>
      <!-- 外发光与立体投影 -->
      <path d="M24 4 C24 4 7 23 7 35 C7 44.5 14.6 51 24 51 C33.4 51 41 44.5 41 35 C41 23 24 4 24 4 Z"
            fill="url(#mpGemGrad)" stroke="#FFF7E4" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M24 6 C24 6 9 23.8 9 35 C9 43.4 15.7 49 24 49 C32.3 49 39 43.4 39 35 C39 23.8 24 6 24 6 Z"
            fill="none" stroke="#184C78" stroke-width="1.4" opacity="0.55"/>
      <!-- 左侧弧形玻璃高光 -->
      <path d="M16 25 C13.5 30 13.5 36 16.5 40.5" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity="0.88"/>
      <circle cx="19" cy="19" r="2" fill="#FFFFFF" opacity="0.9"/>
      <!-- 底部折射光斑 -->
      <path d="M20 45 Q26 47 32 42.5" fill="none" stroke="#AEEFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>
    </svg>
  `;
}

/**
 * 治疗技能 3D 浮雕玩具图标集
 * - 默认四槽位初始技能（疗伤、治疗链、安抚、生命之泉）1:1 严格还原方案 A Demo 图浮雕；
 * - 其余 30 项秘典灵术按流派配备专属 2.5D 黏土/木雕/水晶浮雕徽章，确保图鉴与法术台辨识度拉满。
 */
export function getHealingSkillSvg(skillName: string, slotIndex: number = 1): string {
  const name = (skillName || '').trim();

  // 空槽位按槽位编号回退至四系标志浮雕
  if (!name) {
    if (slotIndex === 2) return getHealingSkillSvg('治疗链', 2);
    if (slotIndex === 3) return getHealingSkillSvg('安抚', 3);
    if (slotIndex === 4) return getHealingSkillSvg('生命之泉', 4);
    return getHealingSkillSvg('疗伤', 1);
  }

  // 1. 方案 A Demo 默认槽位 2：3D 水晶锁链 + 水滴（治疗链、连锁反应）
  if (name === '治疗链' || name === '连锁反应') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skChain" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#D4F6FF"/>
            <stop offset="50%" stop-color="#5AC8F5"/>
            <stop offset="100%" stop-color="#1D7BB8"/>
          </linearGradient>
        </defs>
        <path d="M18 14 C18 14 12 21 12 25 C12 28.3 14.7 31 18 31 C21.3 31 24 28.3 24 25 C24 21 18 14 18 14 Z" fill="url(#skChain)" stroke="#17496E" stroke-width="1.8"/>
        <path d="M15.5 23.5 Q15 26 16.5 28" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M47 34 C47 34 42 40 42 43.5 C42 46.3 44.2 48.5 47 48.5 C49.8 48.5 52 46.3 52 43.5 C52 40 47 34 47 34 Z" fill="url(#skChain)" stroke="#17496E" stroke-width="1.8"/>
        <rect x="15" y="33" width="22" height="12" rx="6" transform="rotate(-38 26 39)" fill="none" stroke="#17496E" stroke-width="6.8"/>
        <rect x="15" y="33" width="22" height="12" rx="6" transform="rotate(-38 26 39)" fill="none" stroke="url(#skChain)" stroke-width="4.2"/>
        <rect x="27" y="21" width="22" height="12" rx="6" transform="rotate(-38 38 27)" fill="none" stroke="#17496E" stroke-width="6.8"/>
        <rect x="27" y="21" width="22" height="12" rx="6" transform="rotate(-38 38 27)" fill="none" stroke="url(#skChain)" stroke-width="4.2"/>
      </svg>
    `;
  }

  // 2. 方案 A Demo 默认槽位 3：3D 黄金圣盾（安抚）
  if (name === '安抚') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skShieldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFF2A6"/>
            <stop offset="50%" stop-color="#F2B638"/>
            <stop offset="100%" stop-color="#B56E12"/>
          </linearGradient>
          <linearGradient id="skShieldFace" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFE678"/>
            <stop offset="100%" stop-color="#D98B1E"/>
          </linearGradient>
        </defs>
        <path d="M32 10 L50 16.5 V30.5 C50 42.5 41.5 50.5 32 54.5 C22.5 50.5 14 42.5 14 30.5 V16.5 Z"
              fill="url(#skShieldOuter)" stroke="#6E3E08" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M32 15 L45 20 V30.2 C45 39.5 38.5 45.8 32 49.2 C25.5 45.8 19 39.5 19 30.2 V20 Z"
              fill="url(#skShieldFace)" stroke="#9C5B0E" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M32 15 V49" stroke="#FFF9D2" stroke-width="2" opacity="0.8"/>
        <path d="M16 12 L17.2 15 L20.2 16.2 L17.2 17.4 L16 20.4 L14.8 17.4 L11.8 16.2 L14.8 15 Z" fill="#FFFBE0"/>
      </svg>
    `;
  }

  // 3. 方案 A Demo 默认槽位 4：3D 翡翠涌泉（生命之泉）
  if (name === '生命之泉') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skSpring" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#DCFCFF"/>
            <stop offset="55%" stop-color="#53D2EE"/>
            <stop offset="100%" stop-color="#1C8AB5"/>
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="46.5" rx="20" ry="6.2" fill="#2A95BD" stroke="#164E68" stroke-width="2"/>
        <ellipse cx="32" cy="45.8" rx="14" ry="3.8" fill="#8CEBFF"/>
        <path d="M31 44 C31 28 24 18 16 21 C12 22.5 12 28 16 29 C19 25 24 27 26 44 Z" fill="url(#skSpring)" stroke="#164E68" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M33 44 C33 28 40 18 48 21 C52 22.5 52 28 48 29 C45 25 40 27 38 44 Z" fill="url(#skSpring)" stroke="#164E68" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M32 43 C32 24 28 13 23 14 M32 43 C32 24 36 13 41 14" fill="none" stroke="#E8FDFF" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 4. 治疗大雨：3D 软萌黏土云团 + 晶莹雨滴
  if (name.includes('雨')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skCloudBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="65%" stop-color="#D4F1FF"/>
            <stop offset="100%" stop-color="#8EC8EA"/>
          </linearGradient>
        </defs>
        <path d="M19 37 C11 37 8 30 11 24 C13 19 18 17 22 19 C25 12 34 10 40 15 C46 13 53 17 53 25 C57 27 56 37 48 37 Z"
              fill="url(#skCloudBody)" stroke="#1E5B85" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M20 42 C20 42 16 48 16 50.5 A4 4 0 0 0 24 50.5 C24 48 20 42 20 42 Z" fill="#52CCF8" stroke="#16527A" stroke-width="1.6"/>
        <path d="M32 44 C32 44 28 50 28 52.5 A4 4 0 0 0 36 52.5 C36 50 32 44 32 44 Z" fill="#7CE0FF" stroke="#16527A" stroke-width="1.6"/>
        <path d="M44 42 C44 42 40 48 40 50.5 A4 4 0 0 0 48 50.5 C48 48 44 42 44 42 Z" fill="#52CCF8" stroke="#16527A" stroke-width="1.6"/>
      </svg>
    `;
  }

  // 5. 紧急救治 / 生命共享：3D 翠玉生机之心 + 圣白十字
  if (name === '紧急救治' || name === '生命共享') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skHeartEmerald" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#B8FC88"/>
            <stop offset="52%" stop-color="#4EC244"/>
            <stop offset="100%" stop-color="#1E7824"/>
          </linearGradient>
        </defs>
        <path d="M32 52 C32 52 11 39 11 24 C11 16.5 16.8 11.5 23.5 11.5 C27.8 11.5 30.5 13.8 32 16.8 C33.5 13.8 36.2 11.5 40.5 11.5 C47.2 11.5 53 16.5 53 24 C53 39 32 52 32 52 Z"
              fill="url(#skHeartEmerald)" stroke="#1B4D18" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="29" y="22" width="6" height="16" rx="2" fill="#FFFDF2" stroke="#1B4D18" stroke-width="1.2"/>
        <rect x="24" y="27" width="16" height="6" rx="2" fill="#FFFDF2" stroke="#1B4D18" stroke-width="1.2"/>
      </svg>
    `;
  }

  // 6. 生命汲取 / 生命献祭：3D 绯红-翡翠双螺旋虹吸灵涡
  if (name.includes('汲取') || name.includes('献祭')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skSiphonRuby" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFB4A2"/>
            <stop offset="55%" stop-color="#E54F38"/>
            <stop offset="100%" stop-color="#8F1E12"/>
          </linearGradient>
        </defs>
        <path d="M15 44 C9 28 21 12 38 14 C48 15 53 23 49 31 C45 38 35 37 34 30" fill="none" stroke="url(#skSiphonRuby)" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M49 20 C55 36 43 52 26 50 C16 49 11 41 15 33 C19 26 29 27 30 34" fill="none" stroke="#64DB54" stroke-width="5" stroke-linecap="round"/>
        <circle cx="32" cy="32" r="7.5" fill="#FFE885" stroke="#4D260B" stroke-width="2.2"/>
        <circle cx="30" cy="30" r="2.2" fill="#FFFFFF"/>
      </svg>
    `;
  }

  // 7. 果实治疗 / 魔法肥料：3D 黄金仙果 + 翡翠嫩叶与星芒
  if (name.includes('果实') || name.includes('肥料')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="skGoldenFruit" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#FFF8B8"/>
            <stop offset="50%" stop-color="#F7B733"/>
            <stop offset="100%" stop-color="#C46B14"/>
          </radialGradient>
        </defs>
        <path d="M32 18 V11" stroke="#5C3614" stroke-width="3" stroke-linecap="round"/>
        <path d="M32 15 C38 8 47 10 44 17 C41 20 36 18 32 15 Z" fill="#7ED952" stroke="#235416" stroke-width="1.8"/>
        <circle cx="32" cy="35" r="17.5" fill="url(#skGoldenFruit)" stroke="#5C310A" stroke-width="2.4"/>
        <path d="M22 26 A12 12 0 0 1 33 21" fill="none" stroke="#FFFDF0" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M48 16 L49.4 19.6 L53 21 L49.4 22.4 L48 26 L46.6 22.4 L43 21 L46.6 19.6 Z" fill="#FFFBE0"/>
      </svg>
    `;
  }

  // 8. 命运骰子 / 生命赌博 / 幸运扭转 / 混沌治疗：3D 象牙圆角幸运骰子
  if (name.includes('赌博') || name.includes('骰子') || name.includes('幸运') || name.includes('混沌')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skIvoryDice" x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stop-color="#FFFDF7"/>
            <stop offset="65%" stop-color="#F2DFBE"/>
            <stop offset="100%" stop-color="#CFA972"/>
          </linearGradient>
        </defs>
        <rect x="13" y="13" width="38" height="38" rx="10" transform="rotate(-8 32 32)"
              fill="url(#skIvoryDice)" stroke="#4A2A10" stroke-width="2.5"/>
        <circle cx="23" cy="24" r="3.2" fill="#4A2A10"/>
        <circle cx="40" cy="22" r="3.2" fill="#D9412B"/>
        <circle cx="32" cy="32" r="4" fill="#D9412B"/>
        <circle cx="24" cy="42" r="3.2" fill="#D9412B"/>
        <circle cx="41" cy="40" r="3.2" fill="#4A2A10"/>
      </svg>
    `;
  }

  // 9. 元素爆炸 / 元素融合 / 激怒：3D 炽金新星爆裂结晶
  if (name.includes('爆炸') || name.includes('融合') || name === '激怒') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="skNovaCore" cx="45%" cy="42%" r="60%">
            <stop offset="0%" stop-color="#FFFBE4"/>
            <stop offset="48%" stop-color="#FFAE38"/>
            <stop offset="100%" stop-color="#C93B1E"/>
          </radialGradient>
        </defs>
        <polygon points="32,8 38,21 53,16 44,29 56,38 41,41 45,55 32,46 19,55 23,41 8,38 20,29 11,16 26,21"
                 fill="url(#skNovaCore)" stroke="#5E1D0A" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="32" cy="33" r="7.5" fill="#FFF7C8"/>
      </svg>
    `;
  }

  // 10. 护盾屏障：3D 琥珀金晶穹顶结界
  if (name.includes('护盾')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="skCrystalDome" cx="35%" cy="28%" r="70%">
            <stop offset="0%" stop-color="#FFFDF0"/>
            <stop offset="48%" stop-color="#9BE8FF"/>
            <stop offset="100%" stop-color="#2E8BC0"/>
          </radialGradient>
        </defs>
        <path d="M12 45 C12 24 20 14 32 14 C44 14 52 24 52 45 Z" fill="url(#skCrystalDome)" stroke="#194B6E" stroke-width="2.4" stroke-linejoin="round"/>
        <ellipse cx="32" cy="45" rx="21" ry="5.5" fill="#FAD878" stroke="#5C360B" stroke-width="2"/>
        <path d="M20 27 A14 14 0 0 1 35 19" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 11. 反伤荆棘：3D 翡翠荆棘藤环
  if (name.includes('荆棘')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="32" cy="32" r="17" fill="none" stroke="#215416" stroke-width="8.5"/>
        <circle cx="32" cy="32" r="17" fill="none" stroke="#68C940" stroke-width="5.2"/>
        <polygon points="32,7 36,15 28,15" fill="#C4FA78" stroke="#215416" stroke-width="1.6"/>
        <polygon points="57,32 49,36 49,28" fill="#C4FA78" stroke="#215416" stroke-width="1.6"/>
        <polygon points="32,57 28,49 36,49" fill="#C4FA78" stroke="#215416" stroke-width="1.6"/>
        <polygon points="7,32 15,28 15,36" fill="#C4FA78" stroke="#215416" stroke-width="1.6"/>
      </svg>
    `;
  }

  // 12. 时空系（暂停时空、时间加速、时间胶囊、时光倒流）：3D 黄铜怀表时计
  if (name.includes('时间') || name.includes('时空') || name.includes('时光')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="skBrassClock" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFF0A6"/>
            <stop offset="55%" stop-color="#E09E32"/>
            <stop offset="100%" stop-color="#965A10"/>
          </linearGradient>
        </defs>
        <rect x="27" y="8" width="10" height="5.5" rx="2" fill="#E6A83A" stroke="#4D2B0B" stroke-width="2"/>
        <circle cx="32" cy="35" r="20" fill="url(#skBrassClock)" stroke="#4D2B0B" stroke-width="2.4"/>
        <circle cx="32" cy="35" r="15" fill="#FFF9E6" stroke="#A66B1A" stroke-width="1.6"/>
        <path d="M32 24 V35 L40 39" fill="none" stroke="#4D2B0B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="32" cy="35" r="2.4" fill="#C9412B"/>
      </svg>
    `;
  }

  // 13. 杂草转化 / 物质重组 / 熵增逆转：3D 炼金转化嫩芽阵
  if (name.includes('杂草') || name.includes('重组') || name.includes('熵增')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="32" cy="34" r="19" fill="none" stroke="#E5B248" stroke-width="2.6" stroke-dasharray="6 4"/>
        <path d="M32 46 V24" stroke="#3F9E28" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M32 29 C23 20 14 23 18 31 C21 35 28 33 32 29 Z" fill="#7EE052" stroke="#215416" stroke-width="2"/>
        <path d="M32 26 C41 17 50 20 46 28 C43 32 36 30 32 26 Z" fill="#A9F778" stroke="#215416" stroke-width="2"/>
        <circle cx="32" cy="15" r="3.5" fill="#FFF39E" stroke="#5C380B" stroke-width="1.4"/>
      </svg>
    `;
  }

  // 14. 净化之光：3D 暖阳圣徽
  if (name.includes('净化')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g stroke="#6E3E08" stroke-width="1.8" fill="#FFD966">
          <polygon points="32,7 36,17 28,17"/>
          <polygon points="32,57 36,47 28,47"/>
          <polygon points="7,32 17,36 17,28"/>
          <polygon points="57,32 47,36 47,28"/>
          <polygon points="14,14 23,19 19,23"/>
          <polygon points="50,50 41,45 45,41"/>
          <polygon points="50,14 45,23 41,19"/>
          <polygon points="14,50 19,41 23,45"/>
        </g>
        <circle cx="32" cy="32" r="13" fill="#FFF3A8" stroke="#6E3E08" stroke-width="2.4"/>
        <circle cx="29" cy="29" r="4" fill="#FFFFFF" opacity="0.8"/>
      </svg>
    `;
  }

  // 15. 驯化：3D 暖粉契约兽爪心章
  if (name === '驯化') {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M32 52 C32 52 12 39 12 24.5 C12 17 17.5 12 24 12 C28 12 30.6 14 32 16.8 C33.4 14 36 12 40 12 C46.5 12 52 17 52 24.5 C52 39 32 52 32 52 Z"
              fill="#FF9EB8" stroke="#5E2234" stroke-width="2.4"/>
        <ellipse cx="32" cy="34" rx="6" ry="4.8" fill="#FFF7EC"/>
        <circle cx="25" cy="27" r="2.4" fill="#FFF7EC"/>
        <circle cx="32" cy="25" r="2.5" fill="#FFF7EC"/>
        <circle cx="39" cy="27" r="2.4" fill="#FFF7EC"/>
      </svg>
    `;
  }

  // 16. 急速冷却：3D 冰蓝雷霆晶石
  if (name.includes('冷却')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="32" cy="32" r="21" fill="rgba(86, 214, 255, 0.22)" stroke="#A6F4FF" stroke-width="2.2"/>
        <polygon points="36,9 17,34 30,34 26,55 47,28 34,28"
                 fill="#9CF6FF" stroke="#134E7A" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>
    `;
  }

  // 17. 节流施法：3D 奥术灵露棱晶
  if (name.includes('节流')) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <polygon points="32,8 50,25 43,53 21,53 14,25" fill="#52CCF8" stroke="#154C75" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="32,12 44,26 32,47 20,26" fill="#D8FBFF" opacity="0.82"/>
        <path d="M32 12 V47" stroke="#FFFFFF" stroke-width="1.8"/>
      </svg>
    `;
  }

  // 18. 量子与法则奇术（墨菲定律、量子纠缠、量子跃迁、混乱诅咒、维度门、第四面墙、薛定谔状态）：3D 紫晶星轨宝珠
  if (
    name.includes('量子') ||
    name.includes('薛定谔') ||
    name.includes('墨菲') ||
    name.includes('诅咒') ||
    name.includes('维度') ||
    name.includes('第四面墙')
  ) {
    return `
      <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="32" cy="32" rx="23" ry="9.5" transform="rotate(-28 32 32)" fill="none" stroke="#FFE082" stroke-width="2.2"/>
        <ellipse cx="32" cy="32" rx="23" ry="9.5" transform="rotate(28 32 32)" fill="none" stroke="#8CEBFF" stroke-width="2.2"/>
        <circle cx="32" cy="32" r="10.5" fill="#B56BFF" stroke="#3B1566" stroke-width="2.2"/>
        <circle cx="29" cy="29" r="3" fill="#F7EBFF"/>
      </svg>
    `;
  }

  // 19. 自然之力 / 自然祝福 / 方案 A Demo 默认槽位 1（疗伤）：3D 高光翡翠灵叶
  const hasCrownLeaf = name.includes('自然');
  return `
    <svg class="skill-rune-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="skLeaf" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stop-color="#C8F774"/>
          <stop offset="50%" stop-color="#69C43B"/>
          <stop offset="100%" stop-color="#2E7D22"/>
        </linearGradient>
      </defs>
      ${hasCrownLeaf ? '<path d="M14 37 C11 23 19 13 33 13 C33 25 26 35 14 37 Z" fill="#8BE85E" stroke="#234F18" stroke-width="2" opacity="0.92"/>' : ''}
      <path d="M17 47 C15 27 28 14 48 14 C49 33 38 48 17 47 Z" fill="url(#skLeaf)" stroke="#234F18" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M14 50 C19 43 29 31 43 19" fill="none" stroke="#E8FFAD" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M26 36 L24 27 M33 30 L32 22 M29 38 L38 37" fill="none" stroke="#D9FCA0" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M18 16 L19.2 19.2 L22.4 20.4 L19.2 21.6 L18 24.8 L16.8 21.6 L13.6 20.4 L16.8 19.2 Z" fill="#FFFBE0"/>
    </svg>
  `;
}

/**
 * 底部五块雕花木牌导航栏的 3D 玩具图标（1:1 对应参考图底栏风格）
 */
export function getBottomNavIconSvg(page: 'seed' | 'pet' | 'farm' | 'rescue' | 'talent'): string {
  switch (page) {
    case 'seed':
      // 3D 茅草木屋育种工坊（对应参考图左一玩具小屋/粮仓）
      return `
        <svg class="nav-toy-svg" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 烟囱 -->
          <rect x="28" y="8" width="5.5" height="9" rx="1.5" fill="#B59B84" stroke="#3E230F" stroke-width="1.8"/>
          <!-- 木屋墙体 -->
          <rect x="9" y="21" width="26" height="16" rx="2.5" fill="#F2D49B" stroke="#3E230F" stroke-width="2"/>
          <!-- 暖金茅草屋顶 -->
          <path d="M5 23 L22 9 L39 23 Z" fill="#E4A842" stroke="#3E230F" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M12 18 L22 10 L32 18" fill="none" stroke="#FFE39E" stroke-width="1.6" stroke-linecap="round"/>
          <!-- 拱门与小窗 -->
          <path d="M19 37 V28.5 A3 3 0 0 1 25 28.5 V37 Z" fill="#7D4C25" stroke="#3E230F" stroke-width="1.6"/>
          <rect x="12.5" y="25.5" width="4.5" height="4.5" rx="1" fill="#8ED8F8" stroke="#3E230F" stroke-width="1.4"/>
          <rect x="27" y="25.5" width="4.5" height="4.5" rx="1" fill="#8ED8F8" stroke="#3E230F" stroke-width="1.4"/>
        </svg>
      `;
    case 'pet':
      // 3D 奶油焦糖立体兽爪（1:1 还原参考图 Creatures 肉垫爪印）
      return `
        <svg class="nav-toy-svg" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 外圈奶油底座 -->
          <path d="M12 24 C8 22 7 15 11 13 C13.5 11.5 16 13 17 15 C18 11 21 9 24 10 C26.5 10.8 27.8 13 28 15.5 C30.5 13.5 34.5 14.5 35.5 18 C36.5 21.5 34 25 32 26.5 C34 30 33 36 27.5 37 C24 37.6 20 37.6 16.5 37 C11 36 10 28.5 12 24 Z"
                fill="#F9E5C8" stroke="#3E230F" stroke-width="2.1" stroke-linejoin="round"/>
          <!-- 四枚立体焦糖趾垫 + 掌心大肉垫 -->
          <ellipse cx="13" cy="18.5" rx="2.7" ry="3.5" transform="rotate(-18 13 18.5)" fill="#D98B55" stroke="#6E3B19" stroke-width="1.3"/>
          <ellipse cx="19.5" cy="14.5" rx="2.7" ry="3.7" transform="rotate(-6 19.5 14.5)" fill="#D98B55" stroke="#6E3B19" stroke-width="1.3"/>
          <ellipse cx="26" cy="15" rx="2.7" ry="3.7" transform="rotate(10 26 15)" fill="#D98B55" stroke="#6E3B19" stroke-width="1.3"/>
          <ellipse cx="31.5" cy="19.8" rx="2.7" ry="3.4" transform="rotate(24 31.5 19.8)" fill="#D98B55" stroke="#6E3B19" stroke-width="1.3"/>
          <path d="M15.5 29.5 C15.5 25 19 22.5 22 22.5 C25 22.5 28.5 25 28.5 29.5 C28.5 33 25.5 34 22 34 C18.5 34 15.5 33 15.5 29.5 Z"
                fill="#D98B55" stroke="#6E3B19" stroke-width="1.4"/>
        </svg>
      `;
    case 'farm':
      // 3D 微缩木框菜园沙盘 + 翠绿嫩芽（1:1 还原参考图中央 Garden Board 高亮沙盘图标！）
      return `
        <svg class="nav-toy-svg" viewBox="0 0 48 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 菱形立体木沙盘底座 -->
          <polygon points="24,18 42,26 24,35 6,26" fill="#59351A" stroke="#3A1F0D" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="6,26 24,35 24,39.5 6,30.5" fill="#9C6839" stroke="#3A1F0D" stroke-width="1.9" stroke-linejoin="round"/>
          <polygon points="42,26 24,35 24,39.5 42,30.5" fill="#784B26" stroke="#3A1F0D" stroke-width="1.9" stroke-linejoin="round"/>
          <polygon points="24,20 38,26.2 24,32.8 10,26.2" fill="#6E4423"/>
          <!-- 中央立体双叶大嫩芽 + 左右小芽 -->
          <path d="M24 27 V12" stroke="#5DBB38" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M24 15 C17 7 9 10 13 17 C16 20 21 18 24 15 Z" fill="#8EE359" stroke="#285E19" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M24 15 C31 7 39 10 35 17 C32 20 27 18 24 15 Z" fill="#A7F272" stroke="#285E19" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="16" cy="26" r="2.2" fill="#7ED952" stroke="#285E19" stroke-width="1.1"/>
          <circle cx="32" cy="26" r="2.2" fill="#7ED952" stroke="#285E19" stroke-width="1.1"/>
        </svg>
      `;
    case 'rescue':
      // 3D 羊皮卷秘典 + 羽毛笔（1:1 还原参考图 Quests 卷轴羽毛笔图标）
      return `
        <svg class="nav-toy-svg" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 顶部卷轴横轴 -->
          <rect x="9" y="9" width="22" height="5" rx="2.5" fill="#D5B27E" stroke="#3E230F" stroke-width="1.8"/>
          <!-- 羊皮纸主体 -->
          <path d="M12 13 H29 V33 C29 35.5 27 37 24.5 37 H11.5 C9.5 37 9 35 10 33.5 L12 31 Z" fill="#F6E5C5" stroke="#3E230F" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15 19 H25 M15 23.5 H23 M15 28 H21" stroke="#9B764A" stroke-width="1.7" stroke-linecap="round"/>
          <!-- 立体白蓝羽毛笔 -->
          <path d="M23 33 C26 24 31 17 38 14 C37 22 33 28 26 31 Z" fill="#E8F4FA" stroke="#3E230F" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M21 35 L27 28" stroke="#6E4423" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    case 'talent':
      // 3D 红白遮阳棚木雕集市/古树神龛（1:1 还原参考图右一 Shop 精致木摊图标）
      return `
        <svg class="nav-toy-svg" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 摊位立柱与木柜台 -->
          <rect x="11" y="19" width="3" height="14" fill="#8C5930" stroke="#3E230F" stroke-width="1.5"/>
          <rect x="30" y="19" width="3" height="14" fill="#8C5930" stroke="#3E230F" stroke-width="1.5"/>
          <rect x="9" y="27" width="26" height="9" rx="2" fill="#B57945" stroke="#3E230F" stroke-width="2"/>
          <!-- 柜台上的青苹果与金果 -->
          <circle cx="18" cy="24.5" r="2.6" fill="#82D159" stroke="#3E230F" stroke-width="1.3"/>
          <circle cx="25" cy="24.5" r="2.6" fill="#F5B841" stroke="#3E230F" stroke-width="1.3"/>
          <!-- 红白条纹立体遮阳篷 -->
          <path d="M7 19 L11 10 H33 L37 19 Z" fill="#F9EFE0" stroke="#3E230F" stroke-width="2" stroke-linejoin="round"/>
          <path d="M11 10 L9 19 H16 L17 10 Z M25 10 L26 19 H33 L31 10 Z" fill="#D9533F"/>
          <!-- 底部小木轮 -->
          <circle cx="15" cy="36.5" r="3" fill="#7D4C25" stroke="#3E230F" stroke-width="1.6"/>
          <circle cx="29" cy="36.5" r="3" fill="#7D4C25" stroke="#3E230F" stroke-width="1.6"/>
        </svg>
      `;
  }
}

/**
 * 千年农神神龛 9 枚 3D 玩具浮雕天赋符印（替代旧版原生 Emoji）
 */
export function getTalentNodeSvg(nodeId: string): string {
  switch (nodeId) {
    case 'harvest_1':
      // 沃土生机：3D 泥垄金穗嫩芽
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <ellipse cx="24" cy="37" rx="14" ry="5.5" fill="#8C5E3C" stroke="#42250E" stroke-width="2"/>
          <path d="M24 36 V16" stroke="#55B332" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M24 22 C16 14 9 18 13 25 C16 28 21 26 24 22 Z" fill="#8AE055" stroke="#235416" stroke-width="1.9"/>
          <path d="M24 20 C32 12 39 16 35 23 C32 26 27 24 24 20 Z" fill="#B2F774" stroke="#235416" stroke-width="1.9"/>
        </svg>
      `;
    case 'harvest_2':
      // 晨露滋养：3D 晶莹双灵露
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M21 9 C21 9 11 22 11 30 A10 10 0 0 0 31 30 C31 22 21 9 21 9 Z" fill="#4FC8F8" stroke="#164E78" stroke-width="2.1"/>
          <path d="M16 26 Q15 31 18 34" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M35 20 C35 20 30 27 30 31 A5 5 0 0 0 40 31 C40 27 35 20 35 20 Z" fill="#9BF0FF" stroke="#164E78" stroke-width="1.8"/>
        </svg>
      `;
    case 'harvest_3':
      // 金穗神恩：3D 暖阳丰收金徽
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g fill="#F7C23C" stroke="#5C3509" stroke-width="1.6">
            <circle cx="24" cy="11" r="4.5"/><circle cx="24" cy="37" r="4.5"/>
            <circle cx="11" cy="24" r="4.5"/><circle cx="37" cy="24" r="4.5"/>
            <circle cx="15" cy="15" r="4.2"/><circle cx="33" cy="33" r="4.2"/>
            <circle cx="33" cy="15" r="4.2"/><circle cx="15" cy="33" r="4.2"/>
          </g>
          <circle cx="24" cy="24" r="9.5" fill="#9E5A14" stroke="#452408" stroke-width="2"/>
          <circle cx="24" cy="24" r="5.5" fill="#FFE885"/>
        </svg>
      `;
    case 'healing_1':
      // 清泉冥想：3D 灵叶水波纹
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <ellipse cx="24" cy="37" rx="15" ry="4.5" fill="#70D9F5" stroke="#19597A" stroke-width="1.8"/>
          <path d="M15 33 C14 19 23 10 36 10 C37 23 29 34 15 33 Z" fill="#6FD145" stroke="#1F5216" stroke-width="2.1"/>
          <path d="M17 31 L32 15" stroke="#E8FFAD" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    case 'healing_2':
      // 草本精通：3D 翡翠草药琉璃瓶
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="19" y="8" width="10" height="5" rx="2" fill="#C98E4B" stroke="#47280E" stroke-width="1.8"/>
          <path d="M20 13 H28 L30 19 C36 22 38 30 35 36 C33 39 29 40 24 40 C19 40 15 39 13 36 C10 30 12 22 18 19 Z"
                fill="#DDF9FF" stroke="#1F576E" stroke-width="2"/>
          <path d="M14.5 29 H33.5 C35 34 32 38 24 38 C16 38 13 34 14.5 29 Z" fill="#5ED66A"/>
          <circle cx="21" cy="33" r="2" fill="#E8FFCC"/>
        </svg>
      `;
    case 'healing_3':
      // 万叶庇护：3D 古树金果华盖
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M21 39 V26 H27 V39 Z" fill="#8F5B32" stroke="#42250E" stroke-width="2"/>
          <circle cx="17" cy="22" r="8.5" fill="#5FB838" stroke="#1F4F15" stroke-width="2"/>
          <circle cx="31" cy="22" r="8.5" fill="#5FB838" stroke="#1F4F15" stroke-width="2"/>
          <circle cx="24" cy="16" r="9.5" fill="#82DB54" stroke="#1F4F15" stroke-width="2"/>
          <circle cx="22" cy="15" r="2" fill="#FFE678"/><circle cx="28" cy="21" r="2" fill="#FFE678"/>
        </svg>
      `;
    case 'beast_1':
      // 甜果诱香：3D 蜜糖红苹果
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M24 15 V9" stroke="#543012" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M24 13 C29 7 36 9 33 15 C31 17 27 16 24 13 Z" fill="#7ED952" stroke="#225215" stroke-width="1.6"/>
          <path d="M24 16 C18 14 11 18 11 27 C11 35 17 40 24 38 C31 40 37 35 37 27 C37 18 30 14 24 16 Z"
                fill="#EE5A42" stroke="#5E1D10" stroke-width="2.1"/>
          <path d="M16 23 A7 7 0 0 1 21 19" fill="none" stroke="#FFF4EA" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      `;
    case 'beast_2':
      // 温言抚慰：3D 暖白安抚羽翼与心印
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M11 35 C14 21 24 12 37 11 C37 23 28 33 15 36 Z" fill="#FFF8EC" stroke="#5C3B1E" stroke-width="2.1"/>
          <path d="M13 36 L32 17" stroke="#D9A86C" stroke-width="1.9" stroke-linecap="round"/>
          <circle cx="33" cy="32" r="5.5" fill="#FF9EB5" stroke="#5E2234" stroke-width="1.7"/>
        </svg>
      `;
    case 'beast_3':
    default:
      // 森灵契约：3D 金角灵鹿盟约徽章
      return `
        <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M18 22 C13 18 11 12 13 9 M15 16 L10 15" fill="none" stroke="#D99826" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M30 22 C35 18 37 12 35 9 M33 16 L38 15" fill="none" stroke="#D99826" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="24" cy="29" rx="9.5" ry="10.5" fill="#E0A568" stroke="#4A2A10" stroke-width="2.1"/>
          <circle cx="20.5" cy="28" r="1.5" fill="#3D200A"/><circle cx="27.5" cy="28" r="1.5" fill="#3D200A"/>
          <ellipse cx="24" cy="32.5" rx="2.4" ry="1.7" fill="#5C2D16"/>
        </svg>
      `;
  }
}

/**
 * 候场卷轴空置时的木雕凹槽印记 SVG（替代原生 🐾 / 🌰 Emoji）
 */
export function getBeastSocketSvg(kind: 'paw' | 'acorn'): string {
  if (kind === 'acorn') {
    return `
      <svg viewBox="0 0 28 28" width="18" height="18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M14 5 V8" stroke="#6E4623" stroke-width="2" stroke-linecap="round"/>
        <path d="M7 12 C7 8.5 21 8.5 21 12 Z" fill="#8C5A30" stroke="#523115" stroke-width="1.5"/>
        <path d="M8.5 12 H19.5 C19.5 18.5 16.5 22.5 14 23.5 C11.5 22.5 8.5 18.5 8.5 12 Z" fill="#B8824C" stroke="#523115" stroke-width="1.5"/>
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 28 28" width="18" height="18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="14" cy="18" rx="5" ry="4" fill="#9A6B40"/>
      <circle cx="8.5" cy="11.5" r="2.1" fill="#9A6B40"/>
      <circle cx="14" cy="9.5" r="2.2" fill="#9A6B40"/>
      <circle cx="19.5" cy="11.5" r="2.1" fill="#9A6B40"/>
    </svg>
  `;
}
