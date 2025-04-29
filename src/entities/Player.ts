import { v4 as uuidv4 } from 'uuid';
import { Stats } from '../types/index.d';
import { PetType } from '../constants/GameConstants';
import { Pet } from './Pet';
import { Tile } from './Tile';

/**
 * 玩家技能接口
 * 定义游戏中玩家可以使用的各种技能的属性和行为
 * 技能可以用于治疗、控制野兽、增强地块等
 */
export interface PlayerSkill {
  id: number;                   // 技能唯一标识符
  name: string;                 // 技能名称
  description: string;          // 技能描述文本
  cooldown: number;             // 技能冷却时间（秒）
  currentCooldown: number;      // 当前剩余冷却时间
  magicCost: number;            // 使用技能消耗的魔法值
  targetType: 'single' | 'area' | 'line' | 'cross' | 'global' | 'beast'; // 技能目标类型
  category: string;             // 技能分类（治疗、控制、辅助等）
  isSelected: boolean;          // 是否被玩家选中装备
}

/**
 * 玩家类
 * 代表游戏中的玩家角色，管理玩家的属性、技能、宠物和进度
 * 玩家可以使用技能、收集资源、饲养宠物等
 */
export class Player {
  id: string;                  // 玩家唯一标识符
  name: string;                // 玩家名称
  gold: number;                // 玩家金币数量
  score: number;               // 玩家得分
  level: number;               // 玩家等级
  experience: number;          // 当前经验值
  experienceToNextLevel: number; // 升级所需经验值
  stats: Stats;                // 玩家基础属性
  activePet: Pet | null;       // 当前激活的宠物
  pets: Pet[];                 // 拥有的所有宠物
  skills: PlayerSkill[];       // 所有可用技能
  selectedSkills: PlayerSkill[]; // 当前选择的技能
  currentMagic: number;        // 当前魔法值
  maxMagic: number;            // 最大魔法值
  magicRegenRate: number;      // 魔法值恢复速率（每秒）

  /**
   * 创建一个新的玩家实例
   * @param name 玩家名称，默认为'农场主'
   */
  constructor(name: string = '农场主') {
    this.id = uuidv4();
    this.name = name;
    this.gold = 100;
    this.score = 0;
    this.level = 1;
    this.experience = 0;
    this.experienceToNextLevel = 100;
    
    // 初始化玩家属性
    this.stats = {
      health: 100,
      maxHealth: 100,
      attack: 10,
      defense: 5,
      level: 1
    };
    
    // 宠物相关
    this.activePet = null;
    this.pets = [];
    
    // 技能相关
    this.skills = this.initializeSkills();
    this.selectedSkills = this.selectDefaultSkills();
    this.currentMagic = 100;
    this.maxMagic = 100;
    this.magicRegenRate = 10; // 每秒恢复10点魔力值
  }

  /**
   * 初始化所有技能
   * 创建游戏中所有可用的技能列表
   * @returns 所有技能的数组
   * @private
   */
  private initializeSkills(): PlayerSkill[] {
    return [
      // 单体技能
      {
        id: 1,
        name: '快速治疗',
        description: '立即恢复指定地块血量100点',
        cooldown: 5,
        currentCooldown: 0,
        magicCost: 10,
        targetType: 'single',
        category: 'single',
        isSelected: false
      },
      {
        id: 2,
        name: '护盾治疗',
        description: '立即恢复指定地块血量100点，并施加持续5秒的护盾，吸收100点伤害',
        cooldown: 5,
        currentCooldown: 0,
        magicCost: 10,
        targetType: 'single',
        category: 'single',
        isSelected: false
      },
      {
        id: 3,
        name: '持续治疗',
        description: '对选定地块施加持续治疗效果，每秒恢复20点血量，持续5秒',
        cooldown: 15,
        currentCooldown: 0,
        magicCost: 25,
        targetType: 'single',
        category: 'single',
        isSelected: false
      },
      {
        id: 4,
        name: '紧急救治',
        description: '立即为场上血量最低的地块恢复150点血量',
        cooldown: 12,
        currentCooldown: 0,
        magicCost: 20,
        targetType: 'global',
        category: 'single',
        isSelected: false
      },
      
      // 群体技能
      {
        id: 5,
        name: '连锁修复',
        description: '修复一条直线上的最多3个相邻地块，每个地块恢复80点血量',
        cooldown: 15,
        currentCooldown: 0,
        magicCost: 30,
        targetType: 'line',
        category: 'area',
        isSelected: false
      },
      {
        id: 6,
        name: '十字修复',
        description: '以指定地块为中心，修复十字形区域内的5个地块，每个地块恢复60点血量',
        cooldown: 18,
        currentCooldown: 0,
        magicCost: 35,
        targetType: 'cross',
        category: 'area',
        isSelected: false
      },
      {
        id: 7,
        name: '抚慰治疗',
        description: '正在被攻击的地块恢复100点血量, 并恢复血量最低的2个地块各50点血量',
        cooldown: 20,
        currentCooldown: 0,
        magicCost: 40,
        targetType: 'global',
        category: 'area',
        isSelected: false
      },
      
      // 控制技能
      {
        id: 8,
        name: '恐惧',
        description: '使目标野兽恐惧并向相反方向逃跑，持续5秒',
        cooldown: 15,
        currentCooldown: 0,
        magicCost: 25,
        targetType: 'beast',
        category: 'control',
        isSelected: false
      },
      {
        id: 9,
        name: '定身陷阱',
        description: '在指定位置创建陷阱, 陷阱面积为3*3, 困住踩到的野兽，持续7秒',
        cooldown: 18,
        currentCooldown: 0,
        magicCost: 30,
        targetType: 'area',
        category: 'control',
        isSelected: false
      },
      {
        id: 10,
        name: '减速光环',
        description: '在指定区域创建减速光环，范围内的野兽移动速度降低50%，持续8秒',
        cooldown: 20,
        currentCooldown: 0,
        magicCost: 35,
        targetType: 'area',
        category: 'control',
        isSelected: false
      },
      {
        id: 11,
        name: '诱导陷阱',
        description: '施放后所有野兽立刻重新选择攻击目标',
        cooldown: 25,
        currentCooldown: 0,
        magicCost: 40,
        targetType: 'global',
        category: 'control',
        isSelected: false
      },
      
      // 辅助技能
      {
        id: 12,
        name: '护盾术',
        description: '为指定地块创建护盾，减少受到的伤害30%，持续12秒',
        cooldown: 20,
        currentCooldown: 0,
        magicCost: 30,
        targetType: 'single',
        category: 'support',
        isSelected: false
      },
      {
        id: 13,
        name: '伤害增幅',
        description: '使指定地块的攻击力提升50%，持续10秒',
        cooldown: 25,
        currentCooldown: 0,
        magicCost: 35,
        targetType: 'single',
        category: 'support',
        isSelected: false
      },
      {
        id: 14,
        name: '狂暴之力',
        description: '暂时提高所有地块的攻击速度25%，持续8秒',
        cooldown: 30,
        currentCooldown: 0,
        magicCost: 45,
        targetType: 'global',
        category: 'support',
        isSelected: false
      }
    ];
  }

  /**
   * 选择默认技能
   * 在游戏开始时，为玩家选择一组默认的技能装备
   * @returns 默认选择的技能数组
   * @private
   */
  private selectDefaultSkills(): PlayerSkill[] {
    // 默认选择4个技能(每个类别一个)
    const defaultSkillIds = [4, 6, 11, 12];
    const selectedSkills = this.skills.filter(skill => defaultSkillIds.includes(skill.id));
    
    // 标记为已选择
    selectedSkills.forEach(skill => skill.isSelected = true);
    
    return selectedSkills;
  }

  /**
   * 更新玩家状态
   * 每帧调用，处理魔力恢复、技能冷却和宠物更新
   * @param deltaTime 时间增量（秒）
   */
  update(deltaTime: number): void {
    // 更新魔力值恢复
    this.regenerateMagic(deltaTime);
    
    // 更新技能冷却
    this.updateSkillCooldowns(deltaTime);
    
    // 更新宠物状态
    if (this.activePet) {
      this.activePet.update(deltaTime);
    }
  }

  /**
   * 恢复魔力值
   * 根据时间增量和魔力恢复速率恢复魔力
   * @param deltaTime 时间增量（秒）
   * @private
   */
  private regenerateMagic(deltaTime: number): void {
    this.currentMagic = Math.min(this.maxMagic, this.currentMagic + this.magicRegenRate * deltaTime);
  }

  /**
   * 更新技能冷却时间
   * 降低所有处于冷却中的技能的剩余冷却时间
   * @param deltaTime 时间增量（秒）
   * @private
   */
  private updateSkillCooldowns(deltaTime: number): void {
    for (const skill of this.skills) {
      if (skill.currentCooldown > 0) {
        skill.currentCooldown = Math.max(0, skill.currentCooldown - deltaTime);
      }
    }
  }

  /**
   * 使用技能
   * 检查技能是否可用，并消耗相应魔力值
   * @param skillId 要使用的技能ID
   * @returns 包含使用结果、消息和技能数据的对象
   */
  useSkill(skillId: number): { success: boolean; message?: string; skillData?: PlayerSkill } {
    const skill = this.skills.find(s => s.id === skillId);
    
    if (!skill) {
      return { success: false, message: `技能ID ${skillId} 不存在` };
    }
    
    if (skill.currentCooldown > 0) {
      return { success: false, message: `技能 ${skill.name} 正在冷却中` };
    }
    
    if (this.currentMagic < skill.magicCost) {
      return { success: false, message: `魔力值不足，需要 ${skill.magicCost} 点魔力值` };
    }
    
    // 消耗魔力值
    this.currentMagic -= skill.magicCost;
    
    // 设置冷却
    skill.currentCooldown = skill.cooldown;
    
    return { success: true, skillData: skill };
  }

  /**
   * 添加宠物
   * 向玩家的宠物列表中添加新宠物，或升级已有的同类型宠物
   * @param type 宠物类型
   * @returns 添加或升级后的宠物实例
   */
  addPet(type: PetType): Pet {
    // 检查是否已有相同类型的宠物
    const existingPet = this.pets.find(p => p.type === type);
    
    if (existingPet) {
      // 升级已有宠物
      existingPet.levelUp();
      return existingPet;
    } else {
      // 添加新宠物
      const newPet = new Pet(type);
      this.pets.push(newPet);
      
      // 如果没有激活宠物，自动激活这个
      if (!this.activePet) {
        this.activePet = newPet;
        newPet.activate();
      }
      
      return newPet;
    }
  }

  /**
   * 激活指定类型的宠物
   * 将当前激活的宠物切换为指定类型的宠物
   * @param type 要激活的宠物类型
   * @returns 激活是否成功
   */
  activatePet(type: PetType): boolean {
    // 先停用当前宠物
    if (this.activePet) {
      this.activePet.deactivate();
    }
    
    // 查找并激活指定宠物
    const pet = this.pets.find(p => p.type === type);
    
    if (pet) {
      this.activePet = pet;
      pet.activate();
      return true;
    }
    
    return false;
  }

  /**
   * 替换已选择的技能
   * 用新技能替换玩家已装备的旧技能
   * @param oldSkillId 要替换的技能ID
   * @param newSkillId 新选择的技能ID
   * @returns 替换是否成功
   */
  replaceSkill(oldSkillId: number, newSkillId: number): boolean {
    if (oldSkillId === newSkillId) return false;
    
    // 找到要替换的技能
    const oldSkillIndex = this.selectedSkills.findIndex(s => s.id === oldSkillId);
    if (oldSkillIndex === -1) return false;
    
    // 找到新技能
    const newSkill = this.skills.find(s => s.id === newSkillId);
    if (!newSkill) return false;
    
    // 如果新技能已被选择，返回失败
    if (newSkill.isSelected) return false;
    
    // 更新选择状态
    this.selectedSkills[oldSkillIndex].isSelected = false;
    newSkill.isSelected = true;
    
    // 替换技能
    this.selectedSkills[oldSkillIndex] = newSkill;
    
    return true;
  }

  /**
   * 获取当前激活宠物的等级
   * @returns 宠物等级，如果没有激活宠物则返回0
   */
  getActivePetLevel(): number {
    return this.activePet ? this.activePet.level : 0;
  }

  /**
   * 给玩家添加经验值，可能触发升级
   * @param exp 要添加的经验值数量
   * @returns 是否触发了升级
   */
  addExperience(exp: number): boolean {
    this.experience += exp;
    
    // 检查是否可以升级
    if (this.experience >= this.experienceToNextLevel) {
      this.levelUp();
      return true;
    }
    
    return false;
  }

  /**
   * 玩家升级，提升属性并重置经验值
   * @private
   */
  private levelUp(): void {
    this.level += 1;
    this.experience -= this.experienceToNextLevel;
    this.experienceToNextLevel = this.calculateExpToNextLevel();
    
    // 提升属性
    this.stats.maxHealth += 10;
    this.stats.health = this.stats.maxHealth;
    this.stats.attack = (this.stats.attack || 0) + 2;
    this.stats.defense = (this.stats.defense || 0) + 1;
    this.stats.level = this.level;
    
    // 增加魔力值上限
    this.maxMagic += 10;
    this.currentMagic = this.maxMagic; // 升级时恢复满魔力值
    
    // 增加技能点
    // todo: 实现技能点系统
  }

  /**
   * 计算升级所需的经验值
   * 经验需求随等级增长而提高
   * @returns 下一级所需的经验值
   * @private
   */
  private calculateExpToNextLevel(): number {
    return 100 * Math.pow(1.5, this.level - 1);
  }

  /**
   * 给玩家添加金币
   * @param amount 要添加的金币数量
   */
  addGold(amount: number): void {
    this.gold += amount;
  }

  /**
   * 玩家消费金币
   * @param amount 要消费的金币数量
   * @returns 消费是否成功（金币是否足够）
   */
  spendGold(amount: number): boolean {
    if (this.gold < amount) {
      return false;
    }
    
    this.gold -= amount;
    return true;
  }

  /**
   * 添加得分
   * @param points 要添加的分数
   */
  addScore(points: number): void {
    this.score += points;
  }
} 