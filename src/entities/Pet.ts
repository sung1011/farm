import { v4 as uuidv4 } from 'uuid';
import { IStats, IPetAbility } from '../types';
import { PetType } from '../constants/GameConstants';

/**
 * 宠物类
 * 表示玩家可以收集和使用的宠物
 * 宠物有不同的类型和能力，可以辅助玩家进行农场管理或战斗
 */
export class Pet {
  id: string;             // 宠物唯一标识符
  type: PetType;          // 宠物类型（如狗、猫、兔等）
  level: number;          // 宠物等级，影响属性和能力强度
  stats: IStats;           // 宠物基础属性（生命值、攻击力等）
  ability: IPetAbility;    // 宠物特殊能力
  isActive: boolean;      // 是否处于激活状态
  name: string;           // 宠物名称（自动生成）
  count: number;          // 拥有该类型宠物的数量（用于升级）

  /**
   * 创建一个新的宠物实例
   * @param type 宠物类型，决定基础属性和特殊能力
   * @param level 宠物等级，默认为1级
   * @param count 该类型宠物的数量，默认为1
   */
  constructor(type: PetType, level: number = 1, count: number = 1) {
    this.id = uuidv4();
    this.type = type;
    this.level = level;
    this.count = count;
    this.isActive = true; // 所有宠物默认为激活状态
    this.name = this.generateName();

    // 初始化属性
    this.stats = this.initializeStats();

    // 初始化技能
    this.ability = this.initializeAbility();
  }

  /**
   * 根据宠物类型和等级初始化基础属性
   * 不同类型的宠物有不同的基础属性
   * 属性值会随等级提升而增加
   * @returns 初始化后的属性对象
   * @private
   */
  private initializeStats(): IStats {
    // 基础属性
    let baseHealth = 0;
    let baseAttack = 0;
    let baseDefense = 0;

    // 根据类型设置基础属性
    switch (this.type) {
      // 农场助手类宠物
      case PetType.DILIGENT_DOG:
        baseHealth = 100;
        baseAttack = 10;
        baseDefense = 15;
        break;
      case PetType.GARDENER_RABBIT:
        baseHealth = 80;
        baseAttack = 5;
        baseDefense = 10;
        break;
      case PetType.WEATHER_DUCK:
        baseHealth = 90;
        baseAttack = 8;
        baseDefense = 12;
        break;
      case PetType.FERTILIZER_CAT:
        baseHealth = 85;
        baseAttack = 12;
        baseDefense = 8;
        break;
      case PetType.WATER_MOUSE:
        baseHealth = 70;
        baseAttack = 7;
        baseDefense = 5;
        break;
      case PetType.SEED_SQUIRREL:
        baseHealth = 75;
        baseAttack = 9;
        baseDefense = 6;
        break;
      case PetType.GUARDIAN_BIRD:
        baseHealth = 85;
        baseAttack = 10;
        baseDefense = 10;
        break;
      case PetType.BASKET_BEAR:
        baseHealth = 120;
        baseAttack = 15;
        baseDefense = 15;
        break;
      case PetType.SOIL_WORM:
        baseHealth = 60;
        baseAttack = 5;
        baseDefense = 5;
        break;
      case PetType.COMPASS_BEE:
        baseHealth = 65;
        baseAttack = 7;
        baseDefense = 6;
        break;

      // 守卫战斗类宠物
      case PetType.SHIELD_HEDGEHOG:
        baseHealth = 110;
        baseAttack = 8;
        baseDefense = 25;
        break;
      case PetType.BATTLE_ROOSTER:
        baseHealth = 95;
        baseAttack = 18;
        baseDefense = 10;
        break;
      case PetType.ARCHER_FOX:
        baseHealth = 90;
        baseAttack = 20;
        baseDefense = 8;
        break;
      case PetType.ALARM_DOG:
        baseHealth = 100;
        baseAttack = 12;
        baseDefense = 15;
        break;
      case PetType.HEALING_PIGEON:
        baseHealth = 80;
        baseAttack = 5;
        baseDefense = 10;
        break;
      case PetType.TACTICAL_OWL:
        baseHealth = 90;
        baseAttack = 15;
        baseDefense = 12;
        break;

      // 特殊能力类宠物
      case PetType.EXPLORER_SQUIRREL:
        baseHealth = 75;
        baseAttack = 10;
        baseDefense = 8;
        break;
      case PetType.DECOR_PEACOCK:
        baseHealth = 90;
        baseAttack = 12;
        baseDefense = 10;
        break;
      case PetType.FARMING_COW:
        baseHealth = 130;
        baseAttack = 10;
        baseDefense = 15;
        break;
      case PetType.HARVEST_DEER:
        baseHealth = 100;
        baseAttack = 12;
        baseDefense = 10;
        break;

      // 传说级宠物
      case PetType.FARM_GOD_COW:
        baseHealth = 200;
        baseAttack = 20;
        baseDefense = 30;
        break;
      case PetType.WATER_GOD_WHALE:
        baseHealth = 180;
        baseAttack = 25;
        baseDefense = 25;
        break;
      case PetType.EARTH_GOD_PIG:
        baseHealth = 190;
        baseAttack = 18;
        baseDefense = 28;
        break;
      case PetType.WAR_GOD_TIGER:
        baseHealth = 170;
        baseAttack = 35;
        baseDefense = 20;
        break;
      case PetType.WISDOM_GOD_MONKEY:
        baseHealth = 160;
        baseAttack = 30;
        baseDefense = 25;
        break;
      default:
        baseHealth = 100;
        baseAttack = 10;
        baseDefense = 10;
        break;
    }

    // 根据等级缩放属性
    const levelScale = 1 + (this.level - 1) * 0.2; // 每级提升20%

    return {
      health: Math.floor(baseHealth * levelScale),
      maxHealth: Math.floor(baseHealth * levelScale),
      attack: Math.floor(baseAttack * levelScale),
      defense: Math.floor(baseDefense * levelScale),
      level: this.level
    };
  }

  /**
   * 根据宠物类型初始化特殊能力
   * 每种宠物有一种独特的能力
   * @returns 初始化后的宠物能力对象
   * @private
   */
  private initializeAbility(): IPetAbility {
    switch (this.type) {
      // 农场助手类宠物
      case PetType.DILIGENT_DOG:
        return {
          id: 1,
          name: '勤劳清理',
          description: '减少农民清理杂草的时间',
          cooldown: 30,
          currentCooldown: 0,
          effect: 'cleaningSpeedBoost',
          magnitude: 3 + (this.level - 1) * 1 // 每级增加1%
        };
      case PetType.GARDENER_RABBIT:
        return {
          id: 2,
          name: '生长促进',
          description: '提高作物生长速度',
          cooldown: 40,
          currentCooldown: 0,
          effect: 'growthBoost',
          magnitude: 2 + (this.level - 1) * 0.8 // 每级增加0.8%
        };
      case PetType.WEATHER_DUCK:
        return {
          id: 3,
          name: '祈雨',
          description: '增加自然降雨的概率',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'rainChance',
          magnitude: 3 + (this.level - 1) * 1 // 每级增加1%
        };
      case PetType.FERTILIZER_CAT:
        return {
          id: 4,
          name: '肥料大师',
          description: '提高地块经验获取速度',
          cooldown: 45,
          currentCooldown: 0,
          effect: 'expGain',
          magnitude: 2 + (this.level - 1) * 0.8 // 每级增加0.8%
        };
      case PetType.WATER_MOUSE:
        return {
          id: 5,
          name: '水利系统',
          description: '减少浇水消耗',
          cooldown: 35,
          currentCooldown: 0,
          effect: 'waterSave',
          magnitude: 3 + (this.level - 1) * 1 // 每级增加1%
        };
      case PetType.SEED_SQUIRREL:
        return {
          id: 6,
          name: '种子收集',
          description: '有几率不消耗种子',
          cooldown: 50,
          currentCooldown: 0,
          effect: 'seedSave',
          magnitude: 1 + (this.level - 1) * 0.5 // 每级增加0.5%
        };
      case PetType.GUARDIAN_BIRD:
        return {
          id: 7,
          name: '质量守护',
          description: '提高作物品质',
          cooldown: 55,
          currentCooldown: 0,
          effect: 'qualityBoost',
          magnitude: 2 + (this.level - 1) * 0.5 // 每级增加0.5%
        };
      case PetType.BASKET_BEAR:
        return {
          id: 8,
          name: '丰收篮',
          description: '增加果实收获量',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'harvestBoost',
          magnitude: 2 + (this.level - 1) * 0.7 // 每级增加0.7%
        };
      case PetType.SOIL_WORM:
        return {
          id: 9,
          name: '土壤疏松',
          description: '提高空白地块出现概率',
          cooldown: 70,
          currentCooldown: 0,
          effect: 'emptyTileChance',
          magnitude: 3 + (this.level - 1) * 1 // 每级增加1%
        };
      case PetType.COMPASS_BEE:
        return {
          id: 10,
          name: '隐地探测',
          description: '可以看到隐藏地块的位置',
          cooldown: 80,
          currentCooldown: 0,
          effect: 'revealHidden',
          magnitude: 1 + (this.level - 1) * 0.3 // 每级增加0.3格视野
        };

      // 守卫战斗类宠物
      case PetType.SHIELD_HEDGEHOG:
        return {
          id: 21,
          name: '荆棘护盾',
          description: '提供伤害减免',
          cooldown: 40,
          currentCooldown: 0,
          effect: 'damageReduction',
          magnitude: 1 + (this.level - 1) * 0.5 // 每级增加0.5%减免
        };
      case PetType.BATTLE_ROOSTER:
        return {
          id: 22,
          name: '战斗号角',
          description: '增加农场所有地块的攻击力',
          cooldown: 50,
          currentCooldown: 0,
          effect: 'attackBoost',
          magnitude: 2 + (this.level - 1) * 0.7 // 每级增加0.7%
        };
      case PetType.ARCHER_FOX:
        return {
          id: 23,
          name: '狙击',
          description: '提高远程攻击伤害',
          cooldown: 45,
          currentCooldown: 0,
          effect: 'rangedBoost',
          magnitude: 2 + (this.level - 1) * 0.8 // 每级增加0.8%
        };
      case PetType.ALARM_DOG:
        return {
          id: 24,
          name: '警报',
          description: '提前预警野兽入侵',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'earlyWarning',
          magnitude: 3 + (this.level - 1) * 1 // 每级提前1秒
        };
      case PetType.HEALING_PIGEON:
        return {
          id: 25,
          name: '治疗之翼',
          description: '战斗中自动恢复地块生命值',
          cooldown: 55,
          currentCooldown: 0,
          effect: 'healing',
          magnitude: 1 + (this.level - 1) * 0.3 // 每级增加0.3%回复
        };
      case PetType.TACTICAL_OWL:
        return {
          id: 26,
          name: '战术洞察',
          description: '增加技能冷却恢复速度',
          cooldown: 65,
          currentCooldown: 0,
          effect: 'cooldownReduction',
          magnitude: 2 + (this.level - 1) * 0.5 // 每级增加0.5%
        };

      // 特殊能力类宠物
      case PetType.EXPLORER_SQUIRREL:
        return {
          id: 61,
          name: '寻宝',
          description: '提高发现隐藏宝箱的几率',
          cooldown: 70,
          currentCooldown: 0,
          effect: 'treasureFinder',
          magnitude: 3 + (this.level - 1) * 0.8 // 每级增加0.8%
        };
      case PetType.DECOR_PEACOCK:
        return {
          id: 62,
          name: '华丽展示',
          description: '装饰品效果提升',
          cooldown: 80,
          currentCooldown: 0,
          effect: 'decorBoost',
          magnitude: 3 + (this.level - 1) * 0.8 // 每级增加0.8%
        };
      case PetType.FARMING_COW:
        return {
          id: 63,
          name: '勤劳耕作',
          description: '提高农田耕种效率',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'farmingSpeed',
          magnitude: 3 + (this.level - 1) * 0.7 // 每级增加0.7%
        };
      case PetType.HARVEST_DEER:
        return {
          id: 64,
          name: '迅捷收割',
          description: '收获作物时间减少',
          cooldown: 55,
          currentCooldown: 0,
          effect: 'harvestSpeed',
          magnitude: 2 + (this.level - 1) * 0.6 // 每级增加0.6%
        };

      // 传说级宠物
      case PetType.FARM_GOD_COW:
        return {
          id: 91,
          name: '丰收祭典',
          description: '全面提升农场所有生产效率',
          cooldown: 180,
          currentCooldown: 0,
          effect: 'productivityBoost',
          magnitude: 1.5 + (this.level - 1) * 0.3 // 每级增加0.3%
        };
      case PetType.WATER_GOD_WHALE:
        return {
          id: 92,
          name: '丰沛水源',
          description: '降雨期间所有效益大幅提升',
          cooldown: 160,
          currentCooldown: 0,
          effect: 'rainBoost',
          magnitude: 3 + (this.level - 1) * 0.5 // 每级增加0.5%
        };
      case PetType.EARTH_GOD_PIG:
        return {
          id: 93,
          name: '沃土赐福',
          description: '农场所有地块品质提升',
          cooldown: 170,
          currentCooldown: 0,
          effect: 'qualityAllBoost',
          magnitude: 1 + (this.level - 1) * 0.2 // 每级增加0.2%
        };
      case PetType.WAR_GOD_TIGER:
        return {
          id: 94,
          name: '战争光环',
          description: '守卫模式中所有地块战斗力提升',
          cooldown: 150,
          currentCooldown: 0,
          effect: 'combatBoost',
          magnitude: 2 + (this.level - 1) * 0.4 // 每级增加0.4%
        };
      case PetType.WISDOM_GOD_MONKEY:
        return {
          id: 95,
          name: '智慧启示',
          description: '所有冷却时间减少，技能效果增强',
          cooldown: 200,
          currentCooldown: 0,
          effect: 'wisdomBoost',
          magnitude: 1.5 + (this.level - 1) * 0.3 // 每级增加0.3%
        };
      default:
        return {
          id: 999,
          name: '未知能力',
          description: '该宠物的能力尚未确定',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'unknown',
          magnitude: 1
        };
    }
  }

  /**
   * 计算升级到下一级所需的宠物数量
   * @returns 升级所需的宠物数量
   */
  getUpgradeRequirement(): number {
    return Math.pow(2, this.level);  // 1升2需要2只，2升3需要4只，3升4需要8只...
  }

  /**
   * 检查是否可以升级
   * @returns 是否有足够的宠物进行升级
   */
  canUpgrade(): boolean {
    return this.count >= this.getUpgradeRequirement();
  }

  /**
   * 手动升级宠物
   * 只有当有足够数量的相同宠物时才能升级
   * @returns 是否升级成功
   */
  manualUpgrade(): boolean {
    if (!this.canUpgrade()) {
      return false;
    }

    // 消耗所需数量的宠物
    this.count -= this.getUpgradeRequirement();
    
    // 提升等级
    this.level += 1;
    
    // 重新计算属性和技能
    this.stats = this.initializeStats();
    this.ability = this.initializeAbility();
    
    return true;
  }

  /**
   * 添加该类型宠物的数量
   * @param amount 添加的数量，默认为1
   */
  addCount(amount: number = 1): void {
    this.count += amount;
  }

  /**
   * 提升宠物等级
   * 更新宠物的属性和特殊能力
   * @deprecated 使用 manualUpgrade() 替代
   */
  levelUp(): void {
    this.level += 1;
    this.stats = this.initializeStats();
    this.ability = this.initializeAbility();
  }

  /**
   * 激活宠物，使其特殊能力生效
   * 一次只能有一只宠物处于激活状态
   */
  activate(): void {
    this.isActive = true;
  }

  /**
   * 停用宠物，取消其特殊能力效果
   */
  deactivate(): void {
    this.isActive = false;
  }

  /**
   * 使用宠物的特殊能力
   * 只有当技能不在冷却中时才能使用
   * @returns 是否成功使用能力
   */
  useAbility(): boolean {
    if (this.ability.currentCooldown > 0) {
      return false; // 技能冷却中
    }

    // 使用技能，设置冷却时间
    this.ability.currentCooldown = this.ability.cooldown;
    return true;
  }

  /**
   * 更新宠物状态，主要是技能冷却时间
   * @param deltaTime 时间增量（秒）
   */
  update(deltaTime: number): void {
    // 更新技能冷却
    if (this.ability.currentCooldown > 0) {
      this.ability.currentCooldown = Math.max(0, this.ability.currentCooldown - deltaTime);
    }
  }

  /**
   * 获取宠物的详细描述文本
   * 包括名称、类型描述、等级和技能信息
   * @returns 宠物描述文本
   */
  getDescription(): string {
    let typeDesc = '';

    switch (this.type) {
      // 农场助手类宠物
      case PetType.DILIGENT_DOG:
        typeDesc = '勤劳的小狗，能减少清理杂草的时间';
        break;
      case PetType.GARDENER_RABBIT:
        typeDesc = '园艺师兔子，能加速作物生长';
        break;
      case PetType.WEATHER_DUCK:
        typeDesc = '天气预报鸭，能增加降雨概率';
        break;
      case PetType.FERTILIZER_CAT:
        typeDesc = '肥料专家猫，能提高地块经验获取';
        break;
      case PetType.WATER_MOUSE:
        typeDesc = '节水小能手，能减少浇水消耗';
        break;
      case PetType.SEED_SQUIRREL:
        typeDesc = '爱收集种子的松鼠，有几率不消耗种子';
        break;
      case PetType.GUARDIAN_BIRD:
        typeDesc = '品质守护者，能提高作物品质';
        break;
      case PetType.BASKET_BEAR:
        typeDesc = '丰收使者，能增加果实收获量';
        break;

      // 守卫战斗类宠物
      case PetType.SHIELD_HEDGEHOG:
        typeDesc = '坚固的防御者，能减少受到的伤害';
        break;
      case PetType.BATTLE_ROOSTER:
        typeDesc = '战斗的号角手，能提高攻击力';
        break;
      case PetType.ARCHER_FOX:
        typeDesc = '精准的射手，能提高远程伤害';
        break;
      case PetType.ALARM_DOG:
        typeDesc = '警觉的守卫，能提前预警野兽入侵';
        break;
      case PetType.HEALING_PIGEON:
        typeDesc = '治疗的信使，能自动恢复生命值';
        break;
      case PetType.TACTICAL_OWL:
        typeDesc = '战术规划师，能加速技能冷却';
        break;

      // 特殊能力类宠物
      case PetType.EXPLORER_SQUIRREL:
        typeDesc = '探险家松鼠，能发现隐藏宝箱';
        break;
      case PetType.DECOR_PEACOCK:
        typeDesc = '装饰艺术家，能提升装饰品效果';
        break;
      case PetType.FARMING_COW:
        typeDesc = '农耕专家，能提高农田耕种效率';
        break;
      case PetType.HARVEST_DEER:
        typeDesc = '收割能手，能缩短收获时间';
        break;

      // 传说级宠物
      case PetType.FARM_GOD_COW:
        typeDesc = '农业之神，能全面提升农场效率';
        break;
      case PetType.WATER_GOD_WHALE:
        typeDesc = '水之神灵，能在雨天提供强大增益';
        break;
      case PetType.EARTH_GOD_PIG:
        typeDesc = '大地之神，能提升所有地块品质';
        break;
      case PetType.WAR_GOD_TIGER:
        typeDesc = '战争之神，能提高守卫战斗能力';
        break;
      case PetType.WISDOM_GOD_MONKEY:
        typeDesc = '智慧之神，能减少冷却并强化技能';
        break;
      default:
        typeDesc = '神秘的生物，能力尚未确定';
    }

    return `${this.name} - ${typeDesc}。等级：${this.level}，技能：${this.ability.name}（${this.ability.description}）`;
  }

  /**
   * 根据宠物类型生成随机名称
   * 每种类型的宠物都有一组特定的可能名称
   * @returns 随机生成的宠物名称
   * @private
   */
  private generateName(): string {
    const names: Record<string, string[]> = {
      // 农场助手类宠物
      [PetType.DILIGENT_DOG]: ['小黑', '旺财', '大黄', '闪电', '哈士奇', '雷克斯', '贝塔'],
      [PetType.GARDENER_RABBIT]: ['跳跳', '雪花', '兔兔', '软耳', '萝卜', '棉花', '毛毛'],
      [PetType.WEATHER_DUCK]: ['嘎嘎', '水手', '雨神', '云朵', '湖泊', '水波', '雨滴'],
      [PetType.FERTILIZER_CAT]: ['咪咪', '雪球', '小花', '汤姆', '奥利奥', '暗影', '幽灵'],
      [PetType.WATER_MOUSE]: ['水滴', '小杯', '水桶', '喷壶', '雨露', '湿润', '露珠'],
      [PetType.SEED_SQUIRREL]: ['坚果', '松子', '栗子', '橡子', '种籽', '花生', '树果'],
      [PetType.GUARDIAN_BIRD]: ['翼', '天空', '云雀', '小鹰', '飞飞', '蓝鸟', '信使'],
      [PetType.BASKET_BEAR]: ['棕熊', '蜂蜜', '大力', '篮子', '果实', '浆果', '收获'],
      [PetType.SOIL_WORM]: ['蠕蠕', '泥土', '钻地', '掘洞', '土灵', '松土', '蚯蚯'],
      [PetType.COMPASS_BEE]: ['指南', '探路', '雷达', '寻路', '嗡嗡', '蜜蜂', '勘探'],

      // 守卫战斗类宠物
      [PetType.SHIELD_HEDGEHOG]: ['刺刺', '针针', '护卫', '盾牌', '防御', '尖刺', '守护'],
      [PetType.BATTLE_ROOSTER]: ['鸣鸣', '斗士', '勇者', '早鸣', '红冠', '战鸡', '号角'],
      [PetType.ARCHER_FOX]: ['赤尾', '弓手', '射手', '狡猾', '敏捷', '猎人', '箭矢'],
      [PetType.ALARM_DOG]: ['警卫', '守望', '侦察', '哨兵', '警报', '嗅探', '追踪'],
      [PetType.HEALING_PIGEON]: ['和平', '治愈', '白翼', '医疗', '安抚', '绿羽', '圣光'],
      [PetType.TACTICAL_OWL]: ['智慧', '谋士', '夜视', '洞察', '战略', '计谋', '远见'],

      // 特殊能力类宠物
      [PetType.EXPLORER_SQUIRREL]: ['探险', '寻宝', '地图', '发现', '冒险', '旅行', '探路'],
      [PetType.DECOR_PEACOCK]: ['华丽', '花纹', '彩虹', '艺术', '色彩', '绚烂', '魅力'],
      [PetType.FARMING_COW]: ['耕耘', '犁田', '丰收', '农田', '耕地', '谷物', '大地'],
      [PetType.HARVEST_DEER]: ['丰收', '猎人', '迅捷', '春鹿', '收获', '轻盈', '跃动'],

      // 传说级宠物
      [PetType.FARM_GOD_COW]: ['农神', '创世', '丰登', '谷主', '丰饶', '农耕', '丰穗'],
      [PetType.WATER_GOD_WHALE]: ['水神', '海王', '潮汐', '雨主', '海洋', '波涛', '深蓝'],
      [PetType.EARTH_GOD_PIG]: ['土神', '地藏', '沃土', '泥巴', '陆地', '肥沃', '大地'],
      [PetType.WAR_GOD_TIGER]: ['战神', '猛虎', '斗志', '征服', '威严', '勇猛', '王者'],
      [PetType.WISDOM_GOD_MONKEY]: ['智神', '悟空', '灵智', '明悟', '聪慧', '智慧', '天机']
    };

    const typeNames = names[this.type] || ['无名'];
    const randomIndex = Math.floor(Math.random() * typeNames.length);

    return typeNames[randomIndex];
  }
}