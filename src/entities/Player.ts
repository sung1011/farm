import { v4 as uuidv4 } from 'uuid';
import { IStats, IPlayerSkill, IPetBond } from '../types';
import { PetType } from '../constants/GameConstants';
import { Pet } from './Pet';
import { PetBonds, getBondById } from '../data/petBonds';

/**
 * 玩家类
 * 代表游戏中的玩家角色，管理玩家的属性、技能、宠物和进度
 * 玩家可以使用技能、收集资源、饲养宠物等
 */
export class Player {
  id: string;                  // 玩家唯一标识符
  name: string;                // 玩家名称
  score: number;               // 玩家得分
  level: number;               // 玩家等级
  experience: number;          // 当前经验值
  experienceToNextLevel: number; // 升级所需经验值
  stats: IStats;                // 玩家基础属性
  pets: Pet[];                 // 拥有的所有宠物
  petBonds: IPetBond[];        // 宠物羁绊数据
  activatedBonds: string[];    // 已激活的羁绊ID列表
  visibleBonds: string[];      // 当前可见的羁绊ID列表（最多3个）
  skills: IPlayerSkill[];       // 所有可用技能
  selectedSkills: IPlayerSkill[]; // 当前选择的技能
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
    this.pets = [];

    // 宠物羁绊相关
    this.petBonds = JSON.parse(JSON.stringify(PetBonds)); // 深拷贝羁绊数据
    this.activatedBonds = [];
    this.visibleBonds = [];

    // 初始化可见羁绊（最多3个）
    // 注意：这里不调用updateVisibleBonds，而是在GameState中调用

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
  private initializeSkills(): IPlayerSkill[] {
    return [
      // 单体技能
      {
        id: 1,
        name: '快速治疗',
        description: '立即恢复指定地块血量100点',
        cooldown: 5,
        currentCooldown: 0,
        manaCost: 10,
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
        manaCost: 10,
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
        manaCost: 25,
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
        manaCost: 20,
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
        manaCost: 30,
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
        manaCost: 35,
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
        manaCost: 40,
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
        manaCost: 25,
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
        manaCost: 30,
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
        manaCost: 35,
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
        manaCost: 40,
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
        manaCost: 30,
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
        manaCost: 35,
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
        manaCost: 45,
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
  private selectDefaultSkills(): IPlayerSkill[] {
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

    // 更新所有宠物状态
    for (const pet of this.pets) {
      pet.update(deltaTime);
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
  useSkill(skillId: number): { success: boolean; message?: string; skillData?: IPlayerSkill } {
    const skill = this.skills.find(s => s.id === skillId);

    if (!skill) {
      return { success: false, message: `技能ID ${skillId} 不存在` };
    }

    if (skill.currentCooldown > 0) {
      return { success: false, message: `技能 ${skill.name} 正在冷却中` };
    }

    if (this.currentMagic < skill.manaCost) {
      return { success: false, message: `魔力值不足，需要 ${skill.manaCost} 点魔力值` };
    }

    // 消耗魔力值
    this.currentMagic -= skill.manaCost;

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
      return newPet;
    }
  }

  /**
   * 随机招募宠物
   * 消耗金币随机获得一个宠物
   * @param gameState 游戏状态对象，用于获取和更新金币数量
   * @param recruitCost 招募宠物所需的金币数量
   * @returns 招募结果，包含是否成功、获得的宠物（如果成功）和消息
   */
  recruitRandomPet(gameState: any, recruitCost: number = 2000): { success: boolean; pet?: Pet; message: string } {
    // 检查金币是否足够
    if (gameState.coins < recruitCost) {
      return {
        success: false,
        message: `金币不足，无法招募宠物！需要${recruitCost}金币。`
      };
    }

    // 扣除金币
    gameState.updateCoins(-recruitCost);
    console.log(`Player: 消耗${recruitCost}金币招募宠物`);

    // 获取所有可能的宠物类型
    const petTypes = Object.values(PetType).filter(type =>
      // 排除基础类型（兼容index.d.ts的定义）
      type !== PetType.DOG &&
      type !== PetType.CAT &&
      type !== PetType.RABBIT &&
      type !== PetType.BIRD
    );

    // 根据稀有度分类宠物
    const commonPets: PetType[] = []; // 普通宠物（农场助手类）
    const rarePets: PetType[] = [];   // 稀有宠物（守卫战斗类）
    const epicPets: PetType[] = [];   // 史诗宠物（特殊能力类）
    const legendaryPets: PetType[] = []; // 传说宠物

    petTypes.forEach(type => {
      // 农场助手类宠物
      if (type.startsWith('diligent') || type.startsWith('gardener') ||
          type.startsWith('weather') || type.startsWith('fertilizer') ||
          type.startsWith('water') || type.startsWith('seed') ||
          type.startsWith('guardian') || type.startsWith('basket') ||
          type.startsWith('soil') || type.startsWith('compass') ||
          type.startsWith('teleport') || type.startsWith('light') ||
          type.startsWith('moon') || type.startsWith('time') ||
          type.startsWith('rain') || type.startsWith('transport') ||
          type.startsWith('pest') || type.startsWith('gold') ||
          type.startsWith('farmTool')) {
        commonPets.push(type);
      }
      // 守卫战斗类宠物
      else if (type.startsWith('shield') || type.startsWith('battle') ||
               type.startsWith('archer') || type.startsWith('alarm') ||
               type.startsWith('healing') || type.startsWith('tactical') ||
               type.startsWith('protection') || type.startsWith('poison') ||
               type.startsWith('lightning') || type.startsWith('fire') ||
               type.startsWith('iceberg') || type.startsWith('rebound') ||
               type.startsWith('taunt') || type.startsWith('rage') ||
               type.startsWith('combo') || type.startsWith('critical') ||
               type.startsWith('energy') || type.startsWith('scout') ||
               type.startsWith('morale')) {
        rarePets.push(type);
      }
      // 特殊能力类宠物
      else if (type.startsWith('explorer') || type.startsWith('decor') ||
               type.startsWith('farming') || type.startsWith('harvest')) {
        epicPets.push(type);
      }
      // 传说级宠物
      else if (type.startsWith('farmGod') || type.startsWith('waterGod') ||
               type.startsWith('earthGod') || type.startsWith('warGod') ||
               type.startsWith('wisdomGod')) {
        legendaryPets.push(type);
      }
    });

    // 根据概率选择宠物稀有度
    // 普通：70%，稀有：20%，史诗：8%，传说：2%
    const rarityRoll = Math.random() * 100;
    let selectedPetType: PetType;

    if (rarityRoll < 70 && commonPets.length > 0) {
      // 普通宠物
      selectedPetType = commonPets[Math.floor(Math.random() * commonPets.length)];
    } else if (rarityRoll < 90 && rarePets.length > 0) {
      // 稀有宠物
      selectedPetType = rarePets[Math.floor(Math.random() * rarePets.length)];
    } else if (rarityRoll < 98 && epicPets.length > 0) {
      // 史诗宠物
      selectedPetType = epicPets[Math.floor(Math.random() * epicPets.length)];
    } else if (legendaryPets.length > 0) {
      // 传说宠物
      selectedPetType = legendaryPets[Math.floor(Math.random() * legendaryPets.length)];
    } else {
      // 如果某个类别没有宠物，回退到普通宠物
      selectedPetType = commonPets.length > 0 ?
        commonPets[Math.floor(Math.random() * commonPets.length)] :
        PetType.DILIGENT_DOG; // 默认宠物
    }

    // 添加宠物
    const newPet = this.addPet(selectedPetType);

    // 根据稀有度返回不同的消息
    let rarityText = '';
    if (legendaryPets.includes(selectedPetType)) {
      rarityText = '传说级';
    } else if (epicPets.includes(selectedPetType)) {
      rarityText = '史诗级';
    } else if (rarePets.includes(selectedPetType)) {
      rarityText = '稀有级';
    } else {
      rarityText = '普通级';
    }

    return {
      success: true,
      pet: newPet,
      message: `恭喜！你招募到了${rarityText}宠物：${newPet.name}！`
    };
  }

  /**
   * 激活宠物
   * 由于所有宠物默认都是激活状态，此方法仅返回true
   * @param petType 宠物类型
   * @returns 是否成功激活
   */
  activatePet(petType: PetType): boolean {
    // 所有宠物都是激活状态，不需要特别处理
    return true;
  }

  /**
   * 检查羁绊是否可以激活
   * 检查玩家是否拥有羁绊所需的所有宠物
   * @param bondId 羁绊ID
   * @returns 是否可以激活
   */
  canActivateBond(bondId: string): boolean {
    // 如果羁绊已经激活，则不能再次激活
    if (this.activatedBonds.includes(bondId)) {
      return false;
    }

    // 查找羁绊数据
    const bond = this.petBonds.find(b => b.id === bondId);
    if (!bond) {
      return false;
    }

    // 检查是否拥有所有所需宠物
    return bond.requiredPets.every(petType =>
      this.pets.some(pet => pet.type === petType)
    );
  }

  /**
   * 激活羁绊
   * 将羁绊添加到已激活列表，并应用羁绊效果
   * @param bondId 羁绊ID
   * @returns 是否成功激活
   */
  activateBond(bondId: string): boolean {
    // 检查是否可以激活
    if (!this.canActivateBond(bondId)) {
      return false;
    }

    // 查找羁绊数据
    const bond = this.petBonds.find(b => b.id === bondId);
    if (!bond) {
      return false;
    }

    // 激活羁绊
    bond.isActivated = true;
    this.activatedBonds.push(bondId);

    // 应用羁绊效果（这里可以根据羁绊类型应用不同的效果）
    console.log(`Player: 激活羁绊 ${bond.name}，效果：${bond.effect.type} +${bond.effect.magnitude}%`);

    // 从可见羁绊中移除已激活的羁绊，并添加新的羁绊
    this.rotateVisibleBonds(bondId);

    return true;
  }

  /**
   * 更新未激活羁绊列表
   * 初始化或刷新未激活羁绊列表，随机选择3组羁绊
   * @param refreshCost 是否消耗金币刷新（true表示消耗金币，false表示初始化或免费刷新）
   * @param gameState 游戏状态对象，用于获取和更新金币数量
   * @returns 是否成功刷新（如果需要消耗金币但金币不足，则返回false）
   */
  updateVisibleBonds(refreshCost: boolean = false, gameState?: any): boolean {
    console.log('Player: 更新未激活羁绊列表 - 开始');
    console.log('Player: 当前可见未激活羁绊', this.visibleBonds);
    console.log('Player: 已激活羁绊', this.activatedBonds);
    console.log('Player: 羁绊总数', this.petBonds.length);

    // 检查羁绊数据是否正确加载
    if (!this.petBonds || this.petBonds.length === 0) {
      console.error('Player: 羁绊数据未正确加载，尝试重新加载');
      try {
        // 重新加载羁绊数据
        this.petBonds = JSON.parse(JSON.stringify(require('../data/petBonds').PetBonds));
        console.log('Player: 重新加载羁绊数据成功', this.petBonds.length);
      } catch (error) {
        console.error('Player: 重新加载羁绊数据失败', error);
        return false;
      }
    }

    // 如果需要消耗金币刷新，检查金币是否足够
    const refreshPrice = 100; // 刷新羁绊需要消耗的金币数量

    // 如果提供了gameState，使用gameState的金币，否则返回false
    if (refreshCost) {
      if (!gameState) {
        console.error('Player: 刷新羁绊需要提供gameState参数');
        return false;
      }

      if (gameState.coins < refreshPrice) {
        console.log(`Player: 金币不足，无法刷新未激活羁绊列表（需要${refreshPrice}金币）`);
        return false;
      }

      // 扣除金币
      gameState.updateCoins(-refreshPrice);
      console.log(`Player: 消耗${refreshPrice}金币刷新未激活羁绊列表`);
    }

    // 清空当前可见羁绊
    this.visibleBonds = [];

    // 获取所有未激活的羁绊
    const availableBonds = this.petBonds
      .filter(bond => !this.activatedBonds.includes(bond.id))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    console.log('Player: 所有未激活的羁绊', availableBonds.length);

    // 选择3组羁绊（如果可用的羁绊少于3组，则全部显示）
    if (availableBonds.length === 0) {
      console.warn('Player: 没有可用的未激活羁绊');
      return false;
    } else if (availableBonds.length <= 3) {
      // 如果可用羁绊少于等于3组，全部显示
      availableBonds.forEach(bond => {
        this.visibleBonds.push(bond.id);
        console.log(`Player: 添加未激活羁绊 ${bond.name} 到可见列表`);
      });
      console.log(`Player: 添加所有${availableBonds.length}组未激活羁绊到可见列表`);
    } else {
      // 如果可用羁绊多于3组，随机选择3组
      const selectedBonds = [];
      const maxAttempts = 100; // 防止无限循环
      let attempts = 0;

      // 复制可用羁绊数组，避免修改原数组
      const bondsCopy = [...availableBonds];

      // 随机选择3个不重复的羁绊
      while (selectedBonds.length < 3 && bondsCopy.length > 0 && attempts < maxAttempts) {
        const randomIndex = Math.floor(Math.random() * bondsCopy.length);
        const selectedBond = bondsCopy.splice(randomIndex, 1)[0];
        selectedBonds.push(selectedBond);
        attempts++;
      }

      // 将选中的羁绊添加到可见列表
      selectedBonds.forEach(bond => {
        this.visibleBonds.push(bond.id);
        console.log(`Player: 添加未激活羁绊 ${bond.name} 到可见列表`);
      });
    }

    // 确保至少有一个可见羁绊
    if (this.visibleBonds.length === 0) {
      console.warn('Player: 初始化后仍然没有可见的未激活羁绊，强制添加第一个可用羁绊');
      if (availableBonds.length > 0) {
        this.visibleBonds.push(availableBonds[0].id);
        console.log(`Player: 强制添加未激活羁绊 ${availableBonds[0].name} 到可见列表`);
      }
    }

    console.log('Player: 更新后的可见未激活羁绊', this.visibleBonds);
    console.log('Player: 更新未激活羁绊列表 - 结束');
    return true;
  }

  /**
   * 轮换未激活羁绊
   * 当激活一个羁绊后，从可见列表中移除它，并随机添加一个新的未激活羁绊
   * @param activatedBondId 已激活的羁绊ID
   */
  rotateVisibleBonds(activatedBondId: string): void {
    console.log('Player: 轮换未激活羁绊 - 开始');
    console.log('Player: 已激活的羁绊ID', activatedBondId);

    // 从可见羁绊中移除已激活的羁绊
    const index = this.visibleBonds.indexOf(activatedBondId);
    if (index !== -1) {
      this.visibleBonds.splice(index, 1);
      console.log('Player: 从未激活羁绊中移除已激活的羁绊', this.visibleBonds);

      // 获取所有未激活且当前不可见的羁绊
      const availableBonds = this.petBonds
        .filter(bond =>
          !this.activatedBonds.includes(bond.id) &&
          !this.visibleBonds.includes(bond.id)
        );

      console.log('Player: 可用于轮换的未激活羁绊', availableBonds);

      // 如果有可用的羁绊，随机选择一个添加到可见列表
      if (availableBonds.length > 0) {
        // 随机选择一个羁绊
        const randomIndex = Math.floor(Math.random() * availableBonds.length);
        const newBond = availableBonds[randomIndex];

        this.visibleBonds.push(newBond.id);
        console.log('Player: 添加新的未激活羁绊到可见列表', newBond.name);
      } else {
        console.log('Player: 没有可用的未激活羁绊可以添加到可见列表');
      }

      console.log('Player: 更新后的可见未激活羁绊', this.visibleBonds);
    } else {
      console.log('Player: 找不到已激活的羁绊ID', activatedBondId);
    }

    console.log('Player: 轮换未激活羁绊 - 结束');
  }

  /**
   * 获取已激活的羁绊列表
   * @returns 已激活的羁绊数组
   */
  getActivatedBonds(): IPetBond[] {
    return this.petBonds.filter(bond => this.activatedBonds.includes(bond.id));
  }

  /**
   * 获取未激活的羁绊列表
   * @returns 当前可见且未激活的羁绊数组（最多3个）
   */
  getActivatableBonds(): IPetBond[] {
    // 只检查羁绊是否在visibleBonds中，不检查canActivateBond
    // 这样可以确保显示所有未激活的羁绊，无论玩家是否拥有所有所需的宠物
    return this.petBonds.filter(bond =>
      this.visibleBonds.includes(bond.id) &&
      !this.activatedBonds.includes(bond.id)
    );
  }

  /**
   * 获取所有可激活但未显示的羁绊列表
   * @returns 所有可激活但尚未显示的羁绊数组
   */
  getAllActivatableBonds(): IPetBond[] {
    return this.petBonds.filter(bond =>
      !this.activatedBonds.includes(bond.id) &&
      this.canActivateBond(bond.id)
    );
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
   * 获取宠物的平均等级
   * @returns 宠物平均等级，如果没有宠物则返回0
   */
  getPetAverageLevel(): number {
    if (this.pets.length === 0) return 0;

    const totalLevel = this.pets.reduce((sum, pet) => sum + pet.level, 0);
    return Math.floor(totalLevel / this.pets.length);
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
   * 给玩家添加金币（已废弃，请使用GameState.updateCoins）
   * @param amount 要添加的金币数量
   * @param gameState 游戏状态对象
   * @deprecated 请使用GameState.updateCoins
   */
  addGold(amount: number, gameState?: any): void {
    console.warn('Player.addGold已废弃，请使用GameState.updateCoins');
    if (gameState) {
      gameState.updateCoins(amount);
    } else {
      console.error('Player.addGold: 缺少gameState参数');
    }
  }

  /**
   * 玩家消费金币（已废弃，请使用GameState.updateCoins）
   * @param amount 要消费的金币数量
   * @param gameState 游戏状态对象
   * @returns 消费是否成功（金币是否足够）
   * @deprecated 请使用GameState.updateCoins
   */
  spendGold(amount: number, gameState?: any): boolean {
    console.warn('Player.spendGold已废弃，请使用GameState.updateCoins');
    if (!gameState) {
      console.error('Player.spendGold: 缺少gameState参数');
      return false;
    }

    if (gameState.coins < amount) {
      return false;
    }

    gameState.updateCoins(-amount);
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