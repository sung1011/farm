import { v4 as uuidv4 } from 'uuid';
import { Stats } from '../types/index.d';
import { PetType } from '../constants/GameConstants';

// 宠物技能接口
export interface PetAbility {
  id: number;
  name: string;
  description: string;
  cooldown: number;
  currentCooldown: number;
  effect: string;
  magnitude: number;
}

export class Pet {
  id: string;
  type: PetType;
  level: number;
  stats: Stats;
  ability: PetAbility;
  isActive: boolean;
  name: string;

  constructor(type: PetType, level: number = 1) {
    this.id = uuidv4();
    this.type = type;
    this.level = level;
    this.isActive = false;
    this.name = this.generateName();
    
    // 初始化属性
    this.stats = this.initializeStats();
    
    // 初始化技能
    this.ability = this.initializeAbility();
  }

  // 初始化属性
  private initializeStats(): Stats {
    // 基础属性
    let baseHealth = 0;
    let baseAttack = 0;
    let baseDefense = 0;
    
    // 根据类型设置基础属性
    switch (this.type) {
      case PetType.DOG:
        // 狗 - 擅长防御
        baseHealth = 100;
        baseAttack = 5;
        baseDefense = 15;
        break;
      case PetType.CAT:
        // 猫 - 攻击型
        baseHealth = 80;
        baseAttack = 15;
        baseDefense = 5;
        break;
      case PetType.BIRD:
        // 鸟 - 均衡型
        baseHealth = 90;
        baseAttack = 10;
        baseDefense = 10;
        break;
      case PetType.RABBIT:
        // 兔子 - 敏捷型
        baseHealth = 70;
        baseAttack = 12;
        baseDefense = 8;
        break;
      case PetType.HAMSTER:
        // 仓鼠 - 资源收集
        baseHealth = 60;
        baseAttack = 8;
        baseDefense = 7;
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

  // 初始化技能
  private initializeAbility(): PetAbility {
    switch (this.type) {
      case PetType.DOG:
        // 狗 - 守护
        return {
          id: 1,
          name: '忠诚守护',
          description: '减少农场受到的伤害30%',
          cooldown: 30,
          currentCooldown: 0,
          effect: 'damageReduction',
          magnitude: 30 + (this.level - 1) * 2 // 每级增加2%
        };
      case PetType.CAT:
        // 猫 - 猎杀
        return {
          id: 2,
          name: '敏锐猎杀',
          description: '对野兽造成额外伤害',
          cooldown: 20,
          currentCooldown: 0,
          effect: 'extraDamage',
          magnitude: 20 + (this.level - 1) * 3 // 每级增加3%
        };
      case PetType.BIRD:
        // 鸟 - 侦察
        return {
          id: 3,
          name: '空中侦察',
          description: '提高获得稀有物品的概率',
          cooldown: 60,
          currentCooldown: 0,
          effect: 'itemFinder',
          magnitude: 15 + (this.level - 1) * 2 // 每级增加2%
        };
      case PetType.RABBIT:
        // 兔子 - 快速收获
        return {
          id: 4,
          name: '飞速收获',
          description: '加速作物生长',
          cooldown: 45,
          currentCooldown: 0,
          effect: 'growthBoost',
          magnitude: 25 + (this.level - 1) * 2.5 // 每级增加2.5%
        };
      case PetType.HAMSTER:
        // 仓鼠 - 收集
        return {
          id: 5,
          name: '资源收集',
          description: '增加收获资源数量',
          cooldown: 40,
          currentCooldown: 0,
          effect: 'resourceBoost',
          magnitude: 20 + (this.level - 1) * 2 // 每级增加2%
        };
      default:
        // 默认技能
        return {
          id: 0,
          name: '基础能力',
          description: '提供基础帮助',
          cooldown: 30,
          currentCooldown: 0,
          effect: 'basicHelp',
          magnitude: 10 + this.level // 每级增加1%
        };
    }
  }

  // 使用技能
  useAbility(): { success: boolean; effect: string; magnitude: number; message: string } {
    if (this.ability.currentCooldown > 0) {
      return {
        success: false,
        effect: this.ability.effect,
        magnitude: 0,
        message: `${this.name}的技能还在冷却中`
      };
    }

    // 设置冷却
    this.ability.currentCooldown = this.ability.cooldown;

    return {
      success: true,
      effect: this.ability.effect,
      magnitude: this.ability.magnitude,
      message: `${this.name}使用了${this.ability.name}！`
    };
  }

  // 更新宠物状态
  update(deltaTime: number): void {
    // 更新技能冷却
    if (this.ability.currentCooldown > 0) {
      this.ability.currentCooldown = Math.max(0, this.ability.currentCooldown - deltaTime);
    }
  }

  // 激活宠物
  activate(): void {
    this.isActive = true;
  }

  // 停用宠物
  deactivate(): void {
    this.isActive = false;
  }

  // 升级宠物
  levelUp(): void {
    this.level += 1;
    
    // 更新属性
    this.stats = this.initializeStats();
    
    // 更新技能
    this.ability = this.initializeAbility();
  }

  // 获取宠物描述
  getDescription(): string {
    let typeDesc = '';
    
    switch (this.type) {
      case PetType.DOG:
        typeDesc = '忠诚的守护者，能减少受到的伤害';
        break;
      case PetType.CAT:
        typeDesc = '敏捷的猎手，能造成额外伤害';
        break;
      case PetType.BIRD:
        typeDesc = '聪明的侦察者，能发现稀有物品';
        break;
      case PetType.RABBIT:
        typeDesc = '勤劳的农夫，能加速作物生长';
        break;
      case PetType.HAMSTER:
        typeDesc = '贪婪的收集者，能增加资源获取';
        break;
    }
    
    return `${this.name} - ${typeDesc}。等级：${this.level}，技能：${this.ability.name}（${this.ability.description}）`;
  }

  // 生成随机宠物名称
  private generateName(): string {
    const names = {
      [PetType.DOG]: ['小黑', '旺财', '大黄', '闪电', '哈士奇', '雷克斯', '贝塔'],
      [PetType.CAT]: ['咪咪', '雪球', '小花', '汤姆', '奥利奥', '暗影', '幽灵'],
      [PetType.BIRD]: ['翼', '天空', '云雀', '小鹰', '飞飞', '蓝鸟', '信使'],
      [PetType.RABBIT]: ['跳跳', '雪花', '兔兔', '软耳', '萝卜', '棉花', '毛毛'],
      [PetType.HAMSTER]: ['仓仓', '小花生', '圆滚滚', '豆豆', '星星', '小胖', '糖果']
    };
    
    const typeNames = names[this.type] || ['无名'];
    const randomIndex = Math.floor(Math.random() * typeNames.length);
    
    return typeNames[randomIndex];
  }
} 