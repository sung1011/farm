import { v4 as uuidv4 } from 'uuid';
import { IStats, IPetBond } from '../types';
import { PetType } from '../constants/GameConstants';
import { Pet } from './Pet';
import { PetBonds } from '../data/petBonds';

/**
 * 玩家类
 * 代表游戏中的玩家角色，管理玩家的属性、宠物和进度
 * 玩家可以收集资源、饲养宠物等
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
  petRecruitShop: {
    pets: { type: PetType; price: number; rarity: string }[];
    lastRefreshTime: number;
  };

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

    this.petRecruitShop = {
      pets: [],
      lastRefreshTime: 0
    };
    // 初始化招募商店
    this.refreshRecruitShop();
  }





  /**
   * 更新玩家状态
   * 每帧调用，处理宠物更新
   * @param deltaTime 时间增量（秒）
   */
  update(deltaTime: number): void {
    // 更新所有宠物状态
    for (const pet of this.pets) {
      pet.update(deltaTime);
    }
  }



  /**
   * 添加宠物
   * 向玩家的宠物列表中添加新宠物，或增加已有同类型宠物的数量
   * @param type 宠物类型
   * @returns 添加后的宠物实例
   */
  addPet(type: PetType): Pet {
    // 检查是否已有相同类型的宠物
    const existingPet = this.pets.find(p => p.type === type);

    if (existingPet) {
      // 增加已有宠物的数量
      existingPet.addCount(1);
      return existingPet;
    } else {
      // 添加新宠物
      const newPet = new Pet(type, 1, 1);
      this.pets.push(newPet);
      return newPet;
    }
  }

  /**
   * 手动升级指定宠物
   * @param petId 宠物ID
   * @returns 升级结果
   */
  upgradePet(petId: string): { success: boolean; message: string; pet?: Pet } {
    const pet = this.pets.find(p => p.id === petId);
    
    if (!pet) {
      return {
        success: false,
        message: '未找到指定的宠物！'
      };
    }

    if (!pet.canUpgrade()) {
      const required = pet.getUpgradeRequirement();
      return {
        success: false,
        message: `升级需要${required}只相同宠物，当前拥有${pet.count}只！`
      };
    }

    const success = pet.manualUpgrade();
    if (success) {
      return {
        success: true,
        message: `${pet.getPetTypeName()}成功升级到${pet.level}级！`,
        pet: pet
      };
    } else {
      return {
        success: false,
        message: '升级失败！'
      };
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
    const petTypes = Object.values(PetType);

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
      message: `恭喜！你招募到了${rarityText}宠物：${newPet.getPetTypeName()}！`
    };
  }

  /**
   * 刷新宠物招募商店
   * 生成3种随机宠物，每种宠物有不同的价格和稀有度
   */
  refreshRecruitShop(): void {
    // 获取所有可能的宠物类型
    const petTypes = Object.values(PetType);

    // 根据稀有度分类宠物
    const commonPets: PetType[] = [];
    const rarePets: PetType[] = [];
    const epicPets: PetType[] = [];
    const legendaryPets: PetType[] = [];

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

    // 生成3个随机宠物
    this.petRecruitShop.pets = [];
    
    for (let i = 0; i < 3; i++) {
      // 根据概率选择宠物稀有度
      // 普通：60%，稀有：25%，史诗：12%，传说：3%
      const rarityRoll = Math.random() * 100;
      let selectedPetType: PetType;
      let rarity: string;
      let basePrice: number;

      if (rarityRoll < 60 && commonPets.length > 0) {
        // 普通宠物
        selectedPetType = commonPets[Math.floor(Math.random() * commonPets.length)];
        rarity = '普通';
        basePrice = 1500;
      } else if (rarityRoll < 85 && rarePets.length > 0) {
        // 稀有宠物
        selectedPetType = rarePets[Math.floor(Math.random() * rarePets.length)];
        rarity = '稀有';
        basePrice = 3000;
      } else if (rarityRoll < 97 && epicPets.length > 0) {
        // 史诗宠物
        selectedPetType = epicPets[Math.floor(Math.random() * epicPets.length)];
        rarity = '史诗';
        basePrice = 6000;
      } else if (legendaryPets.length > 0) {
        // 传说宠物
        selectedPetType = legendaryPets[Math.floor(Math.random() * legendaryPets.length)];
        rarity = '传说';
        basePrice = 12000;
      } else {
        // 如果某个类别没有宠物，回退到普通宠物
        selectedPetType = commonPets.length > 0 ?
          commonPets[Math.floor(Math.random() * commonPets.length)] :
          PetType.DILIGENT_DOG;
        rarity = '普通';
        basePrice = 1500;
      }

      // 添加价格浮动（±20%）
      const priceVariation = 0.8 + Math.random() * 0.4; // 0.8 到 1.2
      const finalPrice = Math.floor(basePrice * priceVariation);

      this.petRecruitShop.pets.push({
        type: selectedPetType,
        price: finalPrice,
        rarity: rarity
      });
    }

    this.petRecruitShop.lastRefreshTime = Date.now();
    console.log('Player: 招募商店已刷新', this.petRecruitShop.pets);
  }

  /**
   * 从招募商店购买指定宠物
   * @param index 宠物在商店中的索引
   * @param gameState 游戏状态对象
   * @returns 购买结果
   */
  buyPetFromShop(index: number, gameState: any): { success: boolean; pet?: Pet; message: string } {
    if (index < 0 || index >= this.petRecruitShop.pets.length) {
      return {
        success: false,
        message: '无效的宠物选择！'
      };
    }

    const shopPet = this.petRecruitShop.pets[index];
    
    // 检查金币是否足够
    if (gameState.coins < shopPet.price) {
      return {
        success: false,
        message: `金币不足，无法购买宠物！需要${shopPet.price}金币。`
      };
    }

    // 扣除金币
    gameState.updateCoins(-shopPet.price);
    console.log(`Player: 消耗${shopPet.price}金币购买宠物`);

    // 添加宠物
    const newPet = this.addPet(shopPet.type);

    // 从商店中移除已购买的宠物
    this.petRecruitShop.pets.splice(index, 1);

    return {
      success: true,
      pet: newPet,
      message: `恭喜！你获得了${shopPet.rarity}级宠物：${newPet.getPetTypeName()}！`
    };
  }

  /**
   * 更新可见的羁绊列表
   * @param forceRefresh 是否强制刷新
   * @param gameState 游戏状态对象  
   * @returns 是否更新成功
   */
  updateVisibleBonds(forceRefresh: boolean = false, gameState: any): boolean {
    // 如果强制刷新，需要消耗100金币
    if (forceRefresh) {
      if (gameState.coins < 100) {
        return false; // 金币不足
      }
      gameState.updateCoins(-100);
    }
    const allUnactivatedBonds = this.petBonds.filter(bond =>
        !this.activatedBonds.includes(bond.id)
    );

    if (allUnactivatedBonds.length === 0) {
        this.visibleBonds = [];
        return true;
    }

    return true;
  }

  /**
   * 获取可激活的羁绊列表
   * @returns 可激活的羁绊数组
   */
  getActivatableBonds(): IPetBond[] {
    return this.petBonds.filter(bond => 
      this.visibleBonds.includes(bond.id) && 
      !this.activatedBonds.includes(bond.id)
    );
  }

  /**
   * 获取所有可激活但未显示的羁绊
   * @returns 所有可激活的羁绊数组
   */
  getAllActivatableBonds(): IPetBond[] {
    return this.petBonds.filter(bond => 
      !this.activatedBonds.includes(bond.id) &&
      this.canActivateBond(bond)
    );
  }

  /**
   * 检查是否可以激活羁绊
   * @param bond 羁绊对象
   * @returns 是否可以激活
   */
  canActivateBond(bond: IPetBond): boolean {
    return bond.requiredPets.every(petType => 
      this.pets.some(pet => pet.type === petType)
    );
  }

  /**
   * 激活羁绊
   * @param bondId 羁绊ID
   * @returns 是否激活成功
   */
  activateBond(bondId: string): boolean {
    const bond = this.petBonds.find(b => b.id === bondId);
    if (!bond || this.activatedBonds.includes(bondId) || !this.canActivateBond(bond)) {
      return false;
    }

    // 激活羁绊
    this.activatedBonds.push(bondId);
    
    // 从可见列表中移除
    this.visibleBonds = this.visibleBonds.filter(id => id !== bondId);
    
    // 标记羁绊为已激活
    bond.isActivated = true;

    return true;
  }

  /**
   * 获取已激活的羁绊列表
   * @returns 已激活的羁绊数组
   */
  getActivatedBonds(): IPetBond[] {
    return this.petBonds.filter(bond => this.activatedBonds.includes(bond.id));
  }
}