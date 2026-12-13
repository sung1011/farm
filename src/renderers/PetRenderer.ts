import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameState } from '../core/GameState';
import { Pet } from '../entities/Pet';
import { PetType } from '../constants/GameConstants';
import { IPetBond } from '../types';
import { GameEvents } from '../constants/EventConstants';
import { ToastUtil } from '../utils/ToastUtil';

/**
 * 宠物渲染器
 * 负责渲染宠物面板和宠物列表
 */
export class PetRenderer {
  private gameStore: GameStore;
  private eventSystem: EventSystem;
  private gameState: GameState;
  private petPanelElement: HTMLElement | null;

  /**
   * 构造函数
   * @param gameStore 游戏数据存储
   * @param eventSystem 事件系统
   */
  constructor(gameStore: GameStore, eventSystem: EventSystem) {
    this.gameStore = gameStore;
    this.eventSystem = eventSystem;
    this.gameState = gameStore.getState();
    this.petPanelElement = document.querySelector('.pet-panel');

    // 初始化事件监听
    this.setupEventListeners();

    console.log('PetRenderer: 初始化完成');
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听宠物获得事件
    this.eventSystem.on('pet:obtained', (data: any) => {
      console.log('PetRenderer: 宠物获得事件触发', data);
      this.render();
    });

    // 监听宠物升级事件
    this.eventSystem.on('pet:upgraded', (data: any) => {
      console.log('PetRenderer: 宠物升级事件触发', data);
      if (data.pet) {
        // 播放升级动画效果
        this.playPetUpgradeAnimation(data.pet);
      }
    });

    // 监听游戏状态更新事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      // 更新游戏状态引用
      this.gameState = this.gameStore.getState();
    });

    // 监听游戏初始化完成事件
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      console.log('PetRenderer: 游戏初始化完成，渲染宠物面板');

      // 先渲染宠物面板
      this.render();

      // 确保在游戏初始化完成后渲染羁绊
      // 使用更长的延迟确保DOM元素已完全加载
      setTimeout(() => {
        console.log('PetRenderer: 延迟渲染宠物羁绊');

        // 获取内容容器
        const contentContainer = document.querySelector('.pet-content');
        if (contentContainer) {
          // 先切换到羁绊页签
          this.switchTab('bond');

          // 然后渲染羁绊内容
          setTimeout(() => {
            this.renderAvailableBonds();
            this.renderActivatedBonds();

            // 切换回宠物页签
            this.switchTab('pets');
          }, 200);
        } else {
          console.error('PetRenderer: 找不到宠物内容容器，无法渲染羁绊');
        }
      }, 800);
    });
  }

  /**
   * 渲染宠物面板
   */
  public render(): void {
    if (!this.petPanelElement) {
      this.petPanelElement = document.querySelector('.pet-panel');
      if (!this.petPanelElement) {
        console.error('PetRenderer: 找不到宠物面板元素');
        return;
      }
    }

    // 清空现有内容
    this.petPanelElement.innerHTML = '';

    // 创建页签结构
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'pet-tabs';

    // 添加三个页签
    const tabs = [
      { id: 'pets', name: '宠物' },
      { id: 'recruit', name: '招募' },
      { id: 'bond', name: '羁绊' }
    ];

    tabs.forEach((tab, index) => {
      const tabElement = document.createElement('div');
      tabElement.className = `pet-tab ${index === 0 ? 'active' : ''}`;
      tabElement.setAttribute('data-tab', tab.id);
      tabElement.textContent = tab.name;
      tabElement.addEventListener('click', () => this.switchTab(tab.id));
      tabsContainer.appendChild(tabElement);
    });

    this.petPanelElement.appendChild(tabsContainer);

    // 创建内容容器
    const contentContainer = document.createElement('div');
    contentContainer.className = 'pet-content';
    this.petPanelElement.appendChild(contentContainer);

    // 默认显示宠物页签内容
    this.renderPetsTab(contentContainer);

    console.log('PetRenderer: 宠物面板渲染完成');
  }

  /**
   * 切换页签
   * @param tabId 页签ID
   */
  private switchTab(tabId: string): void {
    // 更新页签样式
    const tabs = document.querySelectorAll('.pet-tab');
    tabs.forEach(tab => {
      if (tab.getAttribute('data-tab') === tabId) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    // 获取内容容器
    const contentContainer = document.querySelector('.pet-content');
    if (!contentContainer) return;

    // 清空内容
    contentContainer.innerHTML = '';

    // 根据页签ID渲染对应内容
    switch (tabId) {
      case 'pets':
        this.renderPetsTab(contentContainer as HTMLElement);
        break;
      case 'recruit':
        this.renderRecruitTab(contentContainer as HTMLElement);
        break;
      case 'bond':
        this.renderBondTab(contentContainer as HTMLElement);
        break;
    }
  }

  /**
   * 渲染宠物页签内容
   * @param container 内容容器
   */
  private renderPetsTab(container: HTMLElement): void {
    // 获取玩家宠物列表
    const player = this.gameState.player;
    if (!player) {
      console.error('PetRenderer: 找不到玩家对象');
      return;
    }

    const ownedPets = player.pets || [];
    console.log(`PetRenderer: 玩家拥有 ${ownedPets.length} 只宠物`);

    // 创建主容器
    const mainContainer = document.createElement('div');
    mainContainer.className = 'pets-main-container';

    // 创建已拥有宠物区域
    const ownedSection = document.createElement('div');
    ownedSection.className = 'owned-pets-section';
    
    const ownedTitle = document.createElement('h3');
    ownedTitle.className = 'pets-section-title';
    ownedTitle.textContent = '我的宠物';
    ownedSection.appendChild(ownedTitle);

    const ownedContainer = document.createElement('div');
    ownedContainer.className = 'pets-container owned-pets';
    ownedSection.appendChild(ownedContainer);

    // 创建已解锁宠物区域
    const unlockedSection = document.createElement('div');
    unlockedSection.className = 'unlocked-pets-section';
    
    const unlockedTitle = document.createElement('h3');
    unlockedTitle.className = 'pets-section-title';
    unlockedTitle.textContent = '宠物图鉴';
    unlockedSection.appendChild(unlockedTitle);

    const unlockedContainer = document.createElement('div');
    unlockedContainer.className = 'pets-container unlocked-pets';
    unlockedSection.appendChild(unlockedContainer);

    // 添加到主容器
    mainContainer.appendChild(ownedSection);
    mainContainer.appendChild(unlockedSection);

    // 创建详细信息弹框（如果不存在）
    this.createPetDetailsModal();

    // 添加响应式样式 - 超级紧凑布局 + 新增样式
    const style = document.createElement('style');
    style.textContent = `
      .pets-main-container {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      
      .pets-section-title {
        margin: 0 0 10px 0;
        font-size: 16px;
        font-weight: bold;
        color: #333;
        padding: 10px;
        background: linear-gradient(135deg, #f8f9fa, #e9ecef);
        border-radius: 8px;
        border-left: 4px solid #667eea;
      }
      
      .owned-pets-section {
        background: white;
        border-radius: 10px;
        padding: 15px;
        border: 1px solid #dee2e6;
        box-shadow: 0 2px 8px rgba(0,0,0,0.05);
      }
      
      .unlocked-pets-section {
        background: #f8f9fa;
        border-radius: 10px;
        padding: 15px;
        border: 1px solid #dee2e6;
        box-shadow: 0 2px 8px rgba(0,0,0,0.05);
      }
      
      .pets-container {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: flex-start;
      }
      
      .pet-card.active {
        width: calc(50% - 3px);
        box-sizing: border-box;
        margin: 0;
        padding: 6px;
        border-radius: 6px;
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        border: 1px solid #dee2e6;
        transition: all 0.2s ease;
        min-height: 45px;
        cursor: pointer;
      }
      
      .pet-card.unlocked {
        width: calc(50% - 3px);
        box-sizing: border-box;
        margin: 0;
        padding: 6px;
        border-radius: 6px;
        background: linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%);
        border: 1px solid #ced4da;
        transition: all 0.2s ease;
        min-height: 45px;
        cursor: pointer;
        opacity: 0.7;
      }
      
      .pet-card.active:hover, .pet-card.unlocked:hover {
        transform: translateY(-1px);
        box-shadow: 0 3px 6px rgba(0,0,0,0.12);
        border-color: #adb5bd;
      }
      
      .pet-card.unlocked:hover {
        opacity: 0.9;
      }
      
      /* 未拥有宠物特有样式 */
      .pet-card.unlocked .pet-avatar {
        background: linear-gradient(135deg, #adb5bd 0%, #868e96 100%);
      }
      
      .pet-card.unlocked .pet-level-badge {
        background: linear-gradient(45deg, #868e96, #6c757d);
      }
      
      .pet-card.unlocked .pet-name,
      .pet-card.unlocked .pet-ability-mini {
        color: #6c757d;
      }
      
      .pet-card.unlocked .upgrade-progress-bar-mini {
        background-color: #f1f3f4;
      }
      
      .pet-card.unlocked .upgrade-progress-fill {
        background: linear-gradient(90deg, #adb5bd, #868e96);
      }
      
      /* 超紧凑头部布局 */
      .pet-compact-header {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 32px;
      }
      .pet-avatar-container {
        position: relative;
        flex-shrink: 0;
      }
      .pet-avatar {
        font-size: 20px;
        width: 26px;
        height: 26px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        box-shadow: 0 1px 3px rgba(0,0,0,0.15);
      }
      .pet-level-badge {
        position: absolute;
        top: -3px;
        right: -5px;
        background: linear-gradient(45deg, #FF6B35, #F7931E);
        color: white;
        font-size: 8px;
        font-weight: bold;
        padding: 1px 3px;
        border-radius: 6px;
        border: 1px solid white;
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        min-width: 14px;
        text-align: center;
        line-height: 1;
      }
      .pet-info-section {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .pet-name-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 4px;
      }
      .pet-name {
        font-size: 11px;
        font-weight: bold;
        color: #333;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
        min-width: 0;
      }
      .pet-ability-mini {
        font-size: 8px;
        color: #6c757d;
        white-space: nowrap;
        font-weight: 500;
        opacity: 0.8;
      }
      .pet-progress-row {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      
      /* 迷你进度条样式 */
      .upgrade-progress-bar-mini {
        position: relative;
        flex: 1;
        height: 12px;
        background-color: #e9ecef;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid #dee2e6;
        min-width: 0;
      }
      .upgrade-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #28a745, #20c997);
        border-radius: 5px;
        transition: width 0.3s ease;
      }
      .upgrade-progress-text-mini {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 8px;
        font-weight: bold;
        color: #495057;
        text-shadow: 1px 1px 2px rgba(255,255,255,0.8);
        z-index: 1;
      }
      
      /* 迷你升级按钮样式 */
      .pet-upgrade-btn-mini {
        background: linear-gradient(45deg, #FF6B35, #F7931E);
        color: white;
        border: none;
        padding: 2px 4px;
        border-radius: 4px;
        font-size: 10px;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        animation: upgrade-pulse-mini 2s ease-in-out infinite;
        width: 18px;
        height: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .pet-upgrade-btn-mini:hover {
        background: linear-gradient(45deg, #F7931E, #FF6B35);
        transform: translateY(-0.5px);
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      }
      .pet-upgrade-btn-mini:active {
        transform: translateY(0);
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
      }
      .upgrade-spacer {
        width: 18px;
        height: 12px;
        flex-shrink: 0;
      }
      
      .no-pets {
        text-align: center;
        color: #6c757d;
        font-style: italic;
        padding: 40px 20px;
        background: #f8f9fa;
        border-radius: 8px;
        border: 2px dashed #dee2e6;
      }
      
      @keyframes upgrade-pulse-mini {
        0%, 100% { box-shadow: 0 1px 2px rgba(0,0,0,0.2), 0 0 0 0 rgba(255, 107, 53, 0.4); }
        50% { box-shadow: 0 1px 2px rgba(0,0,0,0.2), 0 0 0 2px rgba(255, 107, 53, 0.1); }
      }
      
      @media (min-width: 480px) {
        .pet-card.active, .pet-card.unlocked {
          width: calc(33.33% - 4px);
        }
      }
      @media (min-width: 768px) {
        .pet-card.active, .pet-card.unlocked {
          width: calc(25% - 4.5px);
        }
        .pet-avatar {
          font-size: 22px;
          width: 28px;
          height: 28px;
        }
        .pet-name {
          font-size: 12px;
        }
        .pet-ability-mini {
          font-size: 9px;
        }
      }
      @media (min-width: 1024px) {
        .pet-card.active, .pet-card.unlocked {
          width: calc(20% - 4.8px);
        }
        .pet-compact-header {
          height: 34px;
        }
        .pet-avatar {
          font-size: 24px;
          width: 30px;
          height: 30px;
        }
        .pet-name {
          font-size: 13px;
        }
        .pet-ability-mini {
          font-size: 10px;
        }
        .upgrade-progress-bar-mini {
          height: 14px;
        }
        .pet-upgrade-btn-mini {
          width: 20px;
          height: 14px;
          font-size: 11px;
        }
        .upgrade-spacer {
          width: 20px;
          height: 14px;
        }
      }
    `;
    document.head.appendChild(style);

    // 渲染已拥有的宠物
    if (ownedPets.length === 0) {
      ownedContainer.innerHTML = '<div class="no-pets">你还没有宠物，收服野兽可以获得宠物！</div>';
    } else {
      ownedPets.forEach((pet: Pet) => {
        const petElement = this.createPetElement(pet, true);
        ownedContainer.appendChild(petElement);
      });
    }

    // 渲染所有已解锁的宠物（图鉴模式）
    this.renderUnlockedPets(unlockedContainer, ownedPets);

    // 添加到面板
    container.appendChild(mainContainer);

    // 添加宠物点击事件处理
    this.addPetClickHandlers();
  }

  /**
   * 创建宠物元素
   * @param pet 宠物对象
   * @param isOwned 是否为拥有的宠物，默认为true
   * @returns 宠物HTML元素
   */
  private createPetElement(pet: Pet, isOwned: boolean = true): HTMLElement {
    const petElement = document.createElement('div');
    petElement.className = isOwned ? 'pet-card active' : 'pet-card unlocked';
    petElement.setAttribute('data-pet-id', pet.id);
    petElement.setAttribute('data-pet-type', pet.type);

    // 计算升级进度
    const currentCount = pet.count;
    const requiredCount = pet.getUpgradeRequirement();
    const canUpgrade = isOwned && pet.canUpgrade();
    const progressPercent = Math.min((currentCount / requiredCount) * 100, 100);

    // 超紧凑布局：头像+badge+信息一行，进度条内嵌文字，升级按钮小型化
    petElement.innerHTML = `
      <div class="pet-compact-header">
        <div class="pet-avatar-container">
          <div class="pet-avatar">${this.getPetEmoji(pet.type)}</div>
          <div class="pet-level-badge">L${pet.level}</div>
        </div>
        <div class="pet-info-section">
          <div class="pet-name-row">
            <span class="pet-name">${pet.getPetTypeName()}</span>
            <span class="pet-ability-mini">${pet.ability.name}</span>
          </div>
          <div class="pet-progress-row">
            <div class="upgrade-progress-bar-mini">
              <div class="upgrade-progress-fill" style="width: ${progressPercent}%"></div>
              <div class="upgrade-progress-text-mini">${isOwned ? `${currentCount}/${requiredCount}` : '图鉴'}</div>
            </div>
            ${canUpgrade ? '<button class="pet-upgrade-btn-mini" data-pet-id="' + pet.id + '">⬆️</button>' : '<div class="upgrade-spacer"></div>'}
          </div>
        </div>
      </div>
    `;

    return petElement;
  }

  /**
   * 渲染已解锁但未拥有的宠物
   * @param container 宠物容器
   * @param ownedPets 已拥有的宠物列表
   */
  private renderUnlockedPets(container: HTMLElement, ownedPets: Pet[]): void {
    // 获取所有宠物类型 (从 GameConstants.ts 中的 PetType 枚举)
    const allPetTypes = Object.values(PetType);
    
    // 获取已拥有的宠物类型
    const ownedPetTypes = new Set(ownedPets.map(pet => pet.type));
    
    // 筛选出已解锁但未拥有的宠物类型
    const unlockedButNotOwnedTypes = allPetTypes.filter(petType => 
      !ownedPetTypes.has(petType) && this.isPetUnlocked(petType)
    );
    
    if (unlockedButNotOwnedTypes.length === 0) {
      container.innerHTML = '<div class="no-pets">所有已解锁的宠物都已拥有！</div>';
      return;
    }

    // 为每个未拥有的宠物类型创建一个基础的宠物对象用于显示
    unlockedButNotOwnedTypes.forEach((petType) => {
      const dummyPet = this.createDummyPet(petType);
      const petElement = this.createPetElement(dummyPet, false);
      container.appendChild(petElement);
    });
  }

  /**
   * 检查宠物是否已解锁
   * @param petType 宠物类型
   * @returns 是否已解锁
   */
  private isPetUnlocked(_petType: PetType): boolean {
    // 这里可以根据游戏逻辑判断宠物是否解锁
    // 目前简单返回 true，表示所有宠物都已解锁
    return true;
  }

  /**
   * 创建一个用于显示的虚拟宠物对象
   * @param petType 宠物类型
   * @returns 虚拟宠物对象
   */
  private createDummyPet(petType: PetType): Pet {
    const dummyPet = new Pet(petType);
    dummyPet.count = 0; // 未拥有
    return dummyPet;
  }

  /**
   * 添加宠物点击事件处理
   */
  private addPetClickHandlers(): void {
    // 为宠物卡片添加点击事件（显示详情）
    const petCards = document.querySelectorAll('.pet-card');
    petCards.forEach((card) => {
      card.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        
        // 如果点击的是升级按钮，处理升级逻辑
        if (target.classList.contains('pet-upgrade-btn-mini')) {
          event.stopPropagation();
          const petId = target.getAttribute('data-pet-id');
          if (petId) {
            this.handlePetUpgrade(petId);
          }
          return;
        }

        // 否则显示宠物详情
        const petId = card.getAttribute('data-pet-id');
        if (petId) {
          this.showPetDetails(petId);
        }
      });
    });
  }

  /**
   * 渲染招募页签内容
   * @param container 内容容器
   */
  private renderRecruitTab(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) {
      console.error('PetRenderer: 找不到玩家对象');
      return;
    }

    // 创建招募系统UI
    const recruitContainer = document.createElement('div');
    recruitContainer.className = 'recruit-container';

    // 添加招募系统说明
    recruitContainer.innerHTML = `
      <div class="recruit-info">
        <h3>宠物商店</h3>
        <p>从商店中购买指定宠物，每次刷新后会出现3只不同的宠物</p>
      </div>

      <div class="recruit-options">
        <div class="recruit-refresh">
          <button class="refresh-btn">刷新商店 (消耗1000金币)</button>
        </div>

        <div class="recruit-items" id="shop-pets">
          <!-- 商店宠物将动态生成 -->
        </div>
      </div>
    `;

    container.appendChild(recruitContainer);

    // 添加商店样式
    const shopStyle = document.createElement('style');
    shopStyle.textContent = `
      .recruit-container {
        padding: 15px;
      }
      
      .recruit-info h3 {
        margin: 0 0 10px 0;
        color: #333;
      }
      
      .recruit-info p {
        margin: 0 0 15px 0;
        color: #666;
        font-size: 14px;
      }
      
      .recruit-refresh {
        margin-bottom: 15px;
      }
      
      .refresh-btn {
        background: linear-gradient(45deg, #4CAF50, #45a049);
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 14px;
        transition: all 0.3s ease;
      }
      
      .refresh-btn:hover {
        background: linear-gradient(45deg, #45a049, #4CAF50);
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
      }
      
      .recruit-items {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      
      .shop-pet {
        flex: 1;
        min-width: 150px;
        max-width: 200px;
        padding: 15px;
        border: 2px solid #ddd;
        border-radius: 10px;
        text-align: center;
        background: linear-gradient(135deg, #f5f5f5, #e8e8e8);
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
      }
      
      .shop-pet::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
        transition: left 0.5s;
      }
      
      .shop-pet:hover::before {
        left: 100%;
      }
      
      .shop-pet:hover {
        transform: translateY(-5px);
        box-shadow: 0 8px 16px rgba(0,0,0,0.15);
      }
      
      .shop-pet.common {
        border-color: #999;
        background: linear-gradient(135deg, #f0f0f0, #e0e0e0);
      }
      
      .shop-pet.rare {
        border-color: #4169E1;
        background: linear-gradient(135deg, #E6F3FF, #D1E7FF);
        box-shadow: 0 0 10px rgba(65, 105, 225, 0.3);
      }
      
      .shop-pet.epic {
        border-color: #8A2BE2;
        background: linear-gradient(135deg, #F3E6FF, #E6D1FF);
        box-shadow: 0 0 10px rgba(138, 43, 226, 0.3);
      }
      
      .shop-pet.legendary {
        border-color: #FFD700;
        background: linear-gradient(135deg, #FFF8DC, #FFEBCD);
        box-shadow: 0 0 15px rgba(255, 215, 0, 0.5);
        animation: legendary-glow 2s ease-in-out infinite alternate;
      }
      
      @keyframes legendary-glow {
        from { box-shadow: 0 0 15px rgba(255, 215, 0, 0.5); }
        to { box-shadow: 0 0 25px rgba(255, 215, 0, 0.8); }
      }
      
      .shop-pet .item-icon {
        font-size: 48px;
        margin-bottom: 10px;
        animation: bounce-gentle 3s ease-in-out infinite;
      }
      
      @keyframes bounce-gentle {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
      }
      
      .shop-pet .item-name {
        font-weight: bold;
        margin-bottom: 5px;
        color: #333;
        font-size: 16px;
      }
      
      .shop-pet .item-rarity {
        font-size: 12px;
        margin-bottom: 8px;
        padding: 2px 8px;
        border-radius: 10px;
        display: inline-block;
        font-weight: bold;
      }
      
      .shop-pet.common .item-rarity {
        background: #999;
        color: white;
      }
      
      .shop-pet.rare .item-rarity {
        background: #4169E1;
        color: white;
      }
      
      .shop-pet.epic .item-rarity {
        background: #8A2BE2;
        color: white;
      }
      
      .shop-pet.legendary .item-rarity {
        background: #FFD700;
        color: #333;
      }
      
      .shop-pet .item-price {
        color: #e67e22;
        font-weight: bold;
        margin-bottom: 10px;
      }
      
      .shop-pet .buy-btn {
        background: linear-gradient(45deg, #3498db, #2980b9);
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 14px;
        transition: all 0.3s ease;
        width: 100%;
      }
      
      .shop-pet .buy-btn:hover {
        background: linear-gradient(45deg, #2980b9, #3498db);
        transform: translateY(-2px);
      }
      
      .no-shop-pets {
        text-align: center;
        color: #666;
        font-style: italic;
        padding: 20px;
      }
      
      @media (max-width: 480px) {
        .recruit-items {
          flex-direction: column;
        }
        
        .shop-pet {
          max-width: none;
        }
      }
    `;
    document.head.appendChild(shopStyle);

    // 渲染商店宠物
    this.renderShopPets(recruitContainer);

    // 添加招募按钮点击事件
    this.addRecruitClickHandlers(recruitContainer);
  }

  /**
   * 添加招募按钮点击事件
   * @param container 招募容器
   */
  private addRecruitClickHandlers(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    // 刷新按钮
    const refreshBtn = container.querySelector('.refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        // 检查金币是否足够
        if (this.gameState.coins < 1000) {
          ToastUtil.error('金币不足，无法刷新商店！需要1000金币。');
          return;
        }

        // 扣除金币
        this.gameState.updateCoins(-1000);
        
        // 刷新商店
        player.refreshRecruitShop();
        
        // 重新渲染商店宠物
        this.renderShopPets(container);
        
        ToastUtil.success('商店已刷新！');
      });
    }

    // 购买按钮 - 使用事件委托
    container.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains('buy-btn')) {
        const petIndex = parseInt(target.getAttribute('data-pet-index') || '-1');
        
        if (petIndex >= 0) {
          // 尝试购买指定宠物
          const purchaseResult = player.buyPetFromShop(petIndex, this.gameState);

          if (purchaseResult.success) {
            // 购买成功，显示成功消息
            ToastUtil.success(purchaseResult.message);

            // 播放获得宠物的动画效果
            if (purchaseResult.pet) {
              this.playPetRecruitAnimation(purchaseResult.pet);
            }

            // 重新渲染商店（移除已购买的宠物）
            this.renderShopPets(container);

            // 触发宠物获得事件
            this.eventSystem.emit('pet:obtained', { pet: purchaseResult.pet });
          } else {
            // 购买失败，显示错误消息
            ToastUtil.error(purchaseResult.message);
          }
        }
      }
    });
  }

  /**
   * 播放宠物招募动画
   * @param pet 招募到的宠物
   */
  private playPetRecruitAnimation(pet: Pet): void {
    if (!pet) return;

    // 创建动画容器
    const animationContainer = document.createElement('div');
    animationContainer.className = 'pet-recruit-animation';
    document.body.appendChild(animationContainer);

    // 获取宠物表情符号
    const petEmoji = this.getPetEmoji(pet.type);

    // 创建动画内容
    animationContainer.innerHTML = `
      <div class="pet-recruit-content">
        <div class="pet-recruit-emoji">${petEmoji}</div>
        <div class="pet-recruit-name">${pet.getPetTypeName()}</div>
        <div class="pet-recruit-type">${this.getPetTypeName(pet.type)}</div>
        <div class="pet-recruit-ability">${pet.ability.name}: ${pet.ability.description}</div>
      </div>
    `;

    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
      .pet-recruit-animation {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        animation: fadeIn 0.5s ease-in-out;
      }

      .pet-recruit-content {
        background-color: white;
        border-radius: 10px;
        padding: 20px;
        text-align: center;
        max-width: 80%;
        animation: scaleIn 0.5s ease-in-out;
      }

      .pet-recruit-emoji {
        font-size: 64px;
        margin-bottom: 10px;
        animation: bounce 1s infinite alternate;
      }

      .pet-recruit-name {
        font-size: 24px;
        font-weight: bold;
        margin-bottom: 5px;
        color: #333;
      }

      .pet-recruit-type {
        font-size: 18px;
        margin-bottom: 10px;
        color: #666;
      }

      .pet-recruit-ability {
        font-size: 16px;
        color: #444;
        margin-bottom: 15px;
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes scaleIn {
        from { transform: scale(0.8); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }

      @keyframes bounce {
        from { transform: translateY(0); }
        to { transform: translateY(-10px); }
      }
    `;
    document.head.appendChild(style);

    // 点击任意位置关闭动画
    animationContainer.addEventListener('click', () => {
      animationContainer.remove();
      style.remove();
    });

    // 3秒后自动关闭
    setTimeout(() => {
      animationContainer.remove();
      style.remove();
    }, 3000);
  }

  /**
   * 渲染羁绊页签内容
   * @param container 内容容器
   */
  private renderBondTab(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) {
      console.error('PetRenderer: 找不到玩家对象');
      return;
    }

    // 创建羁绊系统UI
    const bondContainer = document.createElement('div');
    bondContainer.className = 'bond-container';

    // 添加羁绊系统说明
    bondContainer.innerHTML = `
      <div class="bond-tabs">
        <div class="bond-tab active" data-tab="available">未激活羁绊</div>
        <div class="bond-tab" data-tab="activated">已激活羁绊</div>
      </div>

      <div class="bond-content">
        <div class="bond-groups available-bonds active"></div>
        <div class="bond-groups activated-bonds"></div>
      </div>
    `;

    container.appendChild(bondContainer);

    // 渲染未激活羁绊和已激活羁绊
    this.renderAvailableBonds();
    this.renderActivatedBonds();

    // 添加羁绊页签切换事件
    this.addBondTabSwitchHandlers();
  }

  /**
   * 渲染未激活羁绊
   */
  private renderAvailableBonds(): void {
    const player = this.gameState.player;
    if (!player) {
      console.error('PetRenderer: 找不到玩家对象');
      return;
    }

    // 检查是否已经渲染了羁绊页签
    let availableBondsContainer = document.querySelector('.available-bonds');
    if (!availableBondsContainer) {
      console.log('PetRenderer: 未找到未激活羁绊容器，尝试先渲染羁绊页签');

      // 获取内容容器
      const contentContainer = document.querySelector('.pet-content');
      if (!contentContainer) {
        console.error('PetRenderer: 找不到宠物内容容器');
        return;
      }

      // 先渲染羁绊页签
      this.renderBondTab(contentContainer as HTMLElement);

      // 再次尝试获取未激活羁绊容器
      availableBondsContainer = document.querySelector('.available-bonds');
      if (!availableBondsContainer) {
        console.error('PetRenderer: 渲染羁绊页签后仍找不到未激活羁绊容器');
        return;
      }
    }

    // 清空容器
    availableBondsContainer.innerHTML = '';

    // 调试信息
    console.log('PetRenderer: 玩家宠物列表', player.pets);
    console.log('PetRenderer: 玩家羁绊列表', player.petBonds);
    console.log('PetRenderer: 可见羁绊ID列表', player.visibleBonds);
    console.log('PetRenderer: 已激活羁绊ID列表', player.activatedBonds);

    // 获取可见且未激活的羁绊（最多3个）
    const visibleBonds = player.getActivatableBonds();
    console.log('PetRenderer: 可见且未激活的羁绊', visibleBonds);

    // 调试信息：检查visibleBonds是否为空
    if (visibleBonds.length === 0) {
      console.warn('PetRenderer: visibleBonds为空，检查player.visibleBonds:', player.visibleBonds);

      // 检查player.visibleBonds中的ID是否存在于player.petBonds中
      const missingBonds = player.visibleBonds.filter(id => !player.petBonds.some(bond => bond.id === id));
      if (missingBonds.length > 0) {
        console.error('PetRenderer: player.visibleBonds中存在不在player.petBonds中的ID:', missingBonds);
      }

      // 检查player.petBonds中是否有与player.visibleBonds匹配的羁绊
      const matchingBonds = player.petBonds.filter(bond => player.visibleBonds.includes(bond.id));
      console.log('PetRenderer: player.petBonds中与player.visibleBonds匹配的羁绊:', matchingBonds);
    }

    // 获取所有可激活但未显示的羁绊
    const allActivatableBonds = player.getAllActivatableBonds();
    console.log('PetRenderer: 所有可激活但未显示的羁绊', allActivatableBonds);

    // 获取所有未激活的羁绊
    const allUnactivatedBonds = player.petBonds.filter(bond => !player.activatedBonds.includes(bond.id));
    console.log('PetRenderer: 所有未激活的羁绊', allUnactivatedBonds);

    // 如果没有可激活的羁绊，显示提示信息
    if (allUnactivatedBonds.length === 0) {
      console.log('PetRenderer: 所有羁绊都已激活');
      availableBondsContainer.innerHTML = '<div class="no-bonds">你已激活所有羁绊！</div>';
      return;
    } else if (allActivatableBonds.length === 0) {
      console.log('PetRenderer: 没有可激活的羁绊');
      availableBondsContainer.innerHTML = '<div class="no-bonds">暂无可激活的羁绊，继续收集宠物吧！</div>';
      return;
    } else if (visibleBonds.length === 0) {
      console.log('PetRenderer: 没有可见的未激活羁绊');

      // 尝试强制更新未激活羁绊列表
      console.log('PetRenderer: 尝试强制更新未激活羁绊列表');
      player.updateVisibleBonds(false, this.gameState);

      // 再次获取可见且未激活的羁绊
      const updatedVisibleBonds = player.getActivatableBonds();
      console.log('PetRenderer: 更新后的可见未激活羁绊', updatedVisibleBonds);

      if (updatedVisibleBonds.length === 0) {
        // 如果仍然没有可见的未激活羁绊，显示错误信息
        availableBondsContainer.innerHTML = '<div class="no-bonds">当前没有可见的未激活羁绊，请收集更多宠物！</div>';
        return;
      } else {
        // 如果更新成功，使用更新后的羁绊列表
        visibleBonds.push(...updatedVisibleBonds);
      }
    }

    // 添加羁绊总数信息和刷新按钮
    const bondCountInfo = document.createElement('div');
    bondCountInfo.className = 'bond-count-info';
    bondCountInfo.innerHTML = `
      <span>总羁绊: ${player.activatedBonds.length}/${player.petBonds.length}</span>
      <button class="refresh-bonds-btn">刷新羁绊 <span class="coin-icon">🪙</span>100</button>
    `;
    availableBondsContainer.appendChild(bondCountInfo);

    // 添加刷新按钮点击事件
    const refreshButton = availableBondsContainer.querySelector('.refresh-bonds-btn');
    if (refreshButton) {
      refreshButton.addEventListener('click', () => {
        console.log('PetRenderer: 手动刷新未激活羁绊列表（消耗100金币）');

        // 尝试刷新羁绊列表（消耗100金币），传递gameState参数
        if (player.updateVisibleBonds(true, this.gameState)) {
          // 刷新成功，重新渲染羁绊列表
          this.renderAvailableBonds();

          // 显示成功消息
          ToastUtil.success('成功刷新未激活羁绊列表！');
        } else {
          // 金币不足，显示错误消息
          ToastUtil.error('金币不足，无法刷新未激活羁绊列表！需要100金币。');
        }
      });
    }

    // 渲染每个可见且未激活的羁绊（最多3个）
    if (visibleBonds.length > 0) {
      console.log('PetRenderer: 开始渲染未激活羁绊');
      visibleBonds.forEach(bond => {
        console.log('PetRenderer: 渲染未激活羁绊', bond.name);
        const bondElement = this.createBondElement(bond, true);
        availableBondsContainer.appendChild(bondElement);
      });
    } else {
      console.warn('PetRenderer: 没有可见的未激活羁绊可以渲染');

      // 如果visibleBonds为空，但player.visibleBonds不为空，尝试直接从player.petBonds中获取羁绊
      if (player.visibleBonds.length > 0) {
        console.log('PetRenderer: 尝试直接从player.petBonds中获取羁绊');
        const directBonds = player.petBonds.filter(bond =>
          player.visibleBonds.includes(bond.id) &&
          !player.activatedBonds.includes(bond.id)
        );

        console.log('PetRenderer: 直接获取的未激活羁绊', directBonds);

        if (directBonds.length > 0) {
          directBonds.forEach(bond => {
            console.log('PetRenderer: 直接渲染未激活羁绊', bond.name);
            const bondElement = this.createBondElement(bond, true);
            availableBondsContainer.appendChild(bondElement);
          });
        }
      }
    }

    // 添加激活按钮点击事件
    this.addActivateBondHandlers();
  }

  /**
   * 渲染已激活羁绊
   */
  private renderActivatedBonds(): void {
    const player = this.gameState.player;
    if (!player) {
      console.error('PetRenderer: 找不到玩家对象');
      return;
    }

    // 检查是否已经渲染了羁绊页签
    let activatedBondsContainer = document.querySelector('.activated-bonds');
    if (!activatedBondsContainer) {
      console.log('PetRenderer: 未找到已激活羁绊容器，尝试先渲染羁绊页签');

      // 获取内容容器
      const contentContainer = document.querySelector('.pet-content');
      if (!contentContainer) {
        console.error('PetRenderer: 找不到宠物内容容器');
        return;
      }

      // 先渲染羁绊页签
      this.renderBondTab(contentContainer as HTMLElement);

      // 再次尝试获取已激活羁绊容器
      activatedBondsContainer = document.querySelector('.activated-bonds');
      if (!activatedBondsContainer) {
        console.error('PetRenderer: 渲染羁绊页签后仍找不到已激活羁绊容器');
        return;
      }
    }

    // 清空容器
    activatedBondsContainer.innerHTML = '';

    // 获取已激活的羁绊
    const activatedBonds = player.getActivatedBonds();

    // 如果没有已激活的羁绊，显示提示信息
    if (activatedBonds.length === 0) {
      activatedBondsContainer.innerHTML = '<div class="no-bonds">你还没有激活任何羁绊</div>';
      return;
    }

    // 渲染每个已激活的羁绊
    activatedBonds.forEach(bond => {
      const bondElement = this.createBondElement(bond, false);
      activatedBondsContainer.appendChild(bondElement);
    });
  }

  /**
   * 创建羁绊元素
   * @param bond 羁绊数据
   * @param canActivate 是否可以激活
   * @returns 羁绊元素
   */
  private createBondElement(bond: IPetBond, canActivate: boolean): HTMLElement {
    const player = this.gameState.player;
    if (!player) return document.createElement('div');

    // 计算已拥有的宠物数量
    const ownedPets = bond.requiredPets.filter(petType =>
      player.pets.some(pet => pet.type === petType)
    );

    const bondElement = document.createElement('div');
    bondElement.className = 'bond-group';
    bondElement.setAttribute('data-bond-id', bond.id);

    // 创建羁绊内容
    bondElement.innerHTML = `
      <div class="bond-title">${bond.name}</div>
      <div class="bond-description">${bond.description}</div>
      <div class="bond-pets">
        ${this.renderBondPets(bond, player)}
      </div>
      <div class="bond-status">${bond.isActivated ? '已激活' : `进度 (${ownedPets.length}/${bond.requiredPets.length})`}</div>
      <div class="bond-reward">奖励: ${this.getBondEffectDescription(bond)}</div>
      ${canActivate ? '<button class="activate-bond-btn">激活羁绊</button>' : ''}
    `;

    return bondElement;
  }

  /**
   * 渲染羁绊所需的宠物
   * @param bond 羁绊数据
   * @param player 玩家对象
   * @returns 宠物HTML字符串
   */
  private renderBondPets(bond: IPetBond, player: any): string {
    return bond.requiredPets.map(petType => {
      const owned = player.pets.some((pet: { type: PetType }) => pet.type === petType);
      const emoji = this.getPetEmoji(petType);
      const petName = this.getPetTypeName(petType);

      return `<div class="bond-pet ${owned ? 'owned' : 'empty'}" title="${petName}">${emoji}</div>`;
    }).join('');
  }

  /**
   * 获取羁绊效果描述
   * @param bond 羁绊对象
   * @returns 效果描述文本
   */
  private getBondEffectDescription(bond: IPetBond): string {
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

  /**
   * 添加羁绊页签切换事件处理
   */
  private addBondTabSwitchHandlers(): void {
    const tabs = document.querySelectorAll('.bond-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        // 更新页签样式
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // 获取页签ID
        const tabId = tab.getAttribute('data-tab');

        // 更新内容显示
        const availableBonds = document.querySelector('.available-bonds');
        const activatedBonds = document.querySelector('.activated-bonds');

        if (availableBonds && activatedBonds) {
          if (tabId === 'available') {
            availableBonds.classList.add('active');
            activatedBonds.classList.remove('active');
          } else {
            availableBonds.classList.remove('active');
            activatedBonds.classList.add('active');
          }
        }
      });
    });
  }

  /**
   * 添加激活羁绊按钮点击事件处理
   */
  private addActivateBondHandlers(): void {
    const activateButtons = document.querySelectorAll('.activate-bond-btn');
    activateButtons.forEach(button => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();

        const bondGroup = (button as HTMLElement).closest('.bond-group');
        if (!bondGroup) return;

        const bondId = bondGroup.getAttribute('data-bond-id');
        if (!bondId) return;

        // 激活羁绊
        const player = this.gameState.player;
        if (player && player.activateBond(bondId)) {
          // 重新渲染羁绊页签
          this.renderAvailableBonds();
          this.renderActivatedBonds();

          // 显示激活成功消息
          ToastUtil.success(`成功激活羁绊：${player.petBonds.find(b => b.id === bondId)?.name}`);
        }
      });
    });
  }

  /**
   * 显示宠物详情
   * @param petId 宠物ID
   */
  private showPetDetails(petId: string): void {
    // 调用详细信息弹框
    this.showPetDetailsModal(petId);
  }

  /**
   * 获取宠物类型名称
   * @param type 宠物类型
   * @returns 宠物类型名称
   */
  private getPetTypeName(type: PetType): string {
    const typeNames: Record<string, string> = {
      // 农场助手类宠物
      'diligentDog': '勤劳小狗',
      'gardenerRabbit': '园丁兔子',
      'weatherDuck': '天气鸭',
      'fertilizerCat': '肥料猫',
      'waterMouse': '水桶鼠',
      'seedSquirrel': '种子松鼠',
      'guardianBird': '看护鸟',
      'basketBear': '果篮熊',
      'soilWorm': '土壤蚯蚓',
      'compassBee': '指南针蜜蜂',
      'teleportSquirrel': '传送松鼠',
      'lightButterfly': '光照蝴蝶',
      'moonFirefly': '月光萤火虫',
      'timeTurtle': '时间乌龟',
      'rainFrog': '雨水青蛙',
      'transportDonkey': '运输驴',
      'pestToad': '驱虫蟾蜍',
      'goldMouse': '金币老鼠',
      'farmToolPig': '农具猪',
      
      // 守卫战斗类宠物
      'shieldHedgehog': '护盾刺猬',
      'battleRooster': '战斗公鸡',
      'archerFox': '弓箭狐狸',
      'alarmDog': '警报犬',
      'healingPigeon': '治疗鸽子',
      'tacticalOwl': '战术猫头鹰',
      'protectionTurtle': '防护乌龟',
      'poisonScorpion': '毒刺蝎子',
      'lightningGoat': '雷电羊',
      'fireLizard': '火焰蜥蜴',
      'icebergPenguin': '寒冰企鹅',
      'reboundPangolin': '反弹穿山甲',
      'tauntBadger': '嘲讽獾',
      'healingHummingbird': '治疗蜂鸟',
      'rageLion': '狂暴狮子',
      'comboMonkey': '连击猴子',
      'criticalLynx': '暴击猞猁',
      'energyParrot': '能量鹦鹉',
      'scoutFalcon': '斥候隼',
      'moraleFox': '士气狐狸',
      
      // 特殊能力类宠物
      'explorerSquirrel': '探险松鼠',
      'decorPeacock': '装饰孔雀',
      'farmingCow': '农耕奶牛',
      'harvestDeer': '收获鹿',
      
      // 传说级宠物
      'farmGodCow': '农神奶牛',
      'waterGodWhale': '水神鲸鱼',
      'earthGodPig': '土神猪',
      'warGodTiger': '战神老虎',
      'wisdomGodMonkey': '智慧神猴'
    };

    return typeNames[type] || '未知宠物';
  }

  /**
   * 获取宠物表情符号
   * @param type 宠物类型
   * @returns 表情符号
   */
  private getPetEmoji(type: PetType): string {
    const emojiMap: Record<string, string> = {
      'diligentDog': '🐕',
      'gardenerRabbit': '🐇',
      'weatherDuck': '🦆',
      'fertilizerCat': '🐱',
      'waterMouse': '🐭',
      'seedSquirrel': '🐿️',
      'guardianBird': '🐦',
      'basketBear': '🐻',
      'soilWorm': '🪱',
      'compassBee': '🐝',
      'teleportSquirrel': '🐿️',
      'harvestMonkey': '🐒',
      'goldMouse': '🐭',
      'farmToolPig': '🐖',
      'pestToad': '🐸',
      'lightButterfly': '🦋',
      'moonFirefly': '🪰',
      'timeTurtle': '🐢',
      'rainFrog': '🐸',
      'transportDonkey': '🐴',
      'shieldHedgehog': '🦔',
      'battleRooster': '🐓',
      'archerFox': '🦊',
      'alarmDog': '🐕',
      'healingPigeon': '🕊️',
      'tacticalOwl': '🦉',
      'protectionTurtle': '🐢',
      'poisonScorpion': '🦂',
      'lightningGoat': '🐐',
      'fireLizard': '🦎',
      'icebergPenguin': '🐧',
      'reboundPangolin': '🦡',
      'tauntBadger': '🦡',
      'healingHummingbird': '🐦',
      'rageLion': '🦁',
      'comboMonkey': '🐒',
      'criticalLynx': '🐆',
      'energyParrot': '🦜',
      'scoutFalcon': '🦅',
      'moraleFox': '🦊',
      'explorerSquirrel': '🐿️',
      'decorPeacock': '🦚',
      'farmingCow': '🐄',
      'harvestDeer': '🦌'
    };

    return emojiMap[type] || '🐾';
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.render();
  }

  /**
   * 渲染商店宠物
   * @param container 招募容器
   */
  private renderShopPets(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const shopPetsContainer = container.querySelector('#shop-pets');
    if (!shopPetsContainer) return;

    // 清空容器
    shopPetsContainer.innerHTML = '';

    // 检查商店是否有宠物
    if (!player.petRecruitShop || !player.petRecruitShop.pets || player.petRecruitShop.pets.length === 0) {
      shopPetsContainer.innerHTML = '<div class="no-shop-pets">商店暂无宠物，请点击刷新</div>';
      return;
    }

    // 渲染每个商店宠物
    player.petRecruitShop.pets.forEach((shopPet: any, index: number) => {
      const petEmoji = this.getPetEmoji(shopPet.type);
      const petName = this.getPetTypeName(shopPet.type);
      
      // 根据稀有度设置背景颜色
      let rarityClass = 'common';
      switch (shopPet.rarity) {
        case '稀有':
          rarityClass = 'rare';
          break;
        case '史诗':
          rarityClass = 'epic';
          break;
        case '传说':
          rarityClass = 'legendary';
          break;
      }

      const petElement = document.createElement('div');
      petElement.className = `recruit-item shop-pet ${rarityClass}`;
      petElement.setAttribute('data-pet-index', index.toString());
      
      petElement.innerHTML = `
        <div class="item-icon">${petEmoji}</div>
        <div class="item-name">${petName}</div>
        <div class="item-rarity">${shopPet.rarity}</div>
        <div class="item-price">${shopPet.price}金币</div>
        <button class="buy-btn" data-pet-index="${index}">购买</button>
      `;
      
      shopPetsContainer.appendChild(petElement);
    });
  }

  /**
   * 处理宠物升级
   * @param petId 宠物ID
   */
  private handlePetUpgrade(petId: string): void {
    const player = this.gameState.player;
    if (!player) {
      ToastUtil.error('未找到玩家数据！');
      return;
    }

    // 尝试升级宠物
    const result = player.upgradePet(petId);
    
    if (result.success) {
      ToastUtil.success(result.message);
      // 重新渲染宠物列表以更新显示
      this.render();
      
      // 发送宠物升级事件
      this.eventSystem.emit('pet:upgraded', { pet: result.pet });
    } else {
      ToastUtil.error(result.message);
    }
  }

  /**
   * 播放宠物升级动画
   * @param pet 升级后的宠物
   */
  private playPetUpgradeAnimation(pet: Pet): void {
    if (!pet) return;

    // 创建动画容器
    const animationContainer = document.createElement('div');
    animationContainer.className = 'pet-upgrade-animation';
    document.body.appendChild(animationContainer);

    // 获取宠物表情符号
    const petEmoji = this.getPetEmoji(pet.type);

    // 创建动画内容
    animationContainer.innerHTML = `
      <div class="pet-upgrade-content">
        <div class="pet-upgrade-emoji">${petEmoji}</div>
        <div class="pet-upgrade-title">🎉 升级成功！</div>
        <div class="pet-upgrade-name">${pet.getPetTypeName()}</div>
        <div class="pet-upgrade-level">等级提升至 ${pet.level} 级</div>
        <div class="pet-upgrade-skill">技能强化: ${pet.ability.name}</div>
      </div>
    `;

    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
      .pet-upgrade-animation {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        animation: fadeIn 0.5s ease-in-out;
      }

      .pet-upgrade-content {
        background: linear-gradient(135deg, #FFD700, #FFA500);
        border-radius: 20px;
        padding: 30px;
        text-align: center;
        max-width: 80%;
        animation: upgradeScaleIn 0.8s ease-out;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        border: 3px solid #FF6B35;
      }

      .pet-upgrade-emoji {
        font-size: 80px;
        margin-bottom: 15px;
        animation: upgradeRotate 1s ease-in-out;
      }

      .pet-upgrade-title {
        font-size: 28px;
        font-weight: bold;
        margin-bottom: 10px;
        color: #FF4500;
        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
      }

      .pet-upgrade-name {
        font-size: 22px;
        font-weight: bold;
        margin-bottom: 8px;
        color: #333;
      }

      .pet-upgrade-level {
        font-size: 18px;
        margin-bottom: 8px;
        color: #666;
        font-weight: bold;
      }

      .pet-upgrade-skill {
        font-size: 16px;
        color: #444;
        margin-bottom: 15px;
        font-style: italic;
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes upgradeScaleIn {
        0% { transform: scale(0.3) rotate(-180deg); opacity: 0; }
        50% { transform: scale(1.1) rotate(0deg); opacity: 0.8; }
        100% { transform: scale(1) rotate(0deg); opacity: 1; }
      }

      @keyframes upgradeRotate {
        0% { transform: rotate(0deg) scale(1); }
        25% { transform: rotate(90deg) scale(1.2); }
        50% { transform: rotate(180deg) scale(1); }
        75% { transform: rotate(270deg) scale(1.2); }
        100% { transform: rotate(360deg) scale(1); }
      }
    `;
    document.head.appendChild(style);

    // 点击任意位置关闭动画
    animationContainer.addEventListener('click', () => {
      animationContainer.remove();
      style.remove();
    });

    // 3秒后自动关闭
    setTimeout(() => {
      if (animationContainer.parentNode) {
        animationContainer.remove();
        style.remove();
      }
    }, 3000);
  }

  /**
   * 创建宠物详细信息弹框
   */
  private createPetDetailsModal(): void {
    // 检查是否已存在弹框
    if (document.querySelector('.pet-details-modal')) {
      return;
    }

    // 创建弹框结构
    const modal = document.createElement('div');
    modal.className = 'pet-details-modal';
    modal.style.display = 'none';
    
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">宠物详情</h3>
          <button class="modal-close">×</button>
        </div>
        <div class="modal-body">
          <div class="pet-main-info">
            <div class="pet-avatar-large"></div>
            <div class="pet-basic-info">
              <h4 class="pet-name-large"></h4>
              <p class="pet-type-info"></p>
              <div class="pet-level-info"></div>
              <div class="pet-count-info"></div>
            </div>
          </div>
          <div class="pet-detailed-info">
            <div class="skill-section">
              <h5>技能详情</h5>
              <div class="skill-content"></div>
            </div>
            <div class="description-section">
              <h5>宠物描述</h5>
              <div class="description-content"></div>
            </div>
            <div class="bonds-section">
              <h5>相关羁绊</h5>
              <div class="bonds-content"></div>
            </div>
            <div class="upgrade-section">
              <h5>升级信息</h5>
              <div class="upgrade-content"></div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="upgrade-btn-modal">立即升级</button>
          <button class="close-btn-modal">关闭</button>
        </div>
      </div>
    `;

    // 添加弹框样式
    const modalStyle = document.createElement('style');
    modalStyle.textContent = `
      .pet-details-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .modal-backdrop {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(5px);
      }

      .modal-content {
        position: relative;
        background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
        border-radius: 15px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        max-width: 90%;
        max-height: 90%;
        width: 600px;
        overflow: hidden;
        animation: modalSlideIn 0.3s ease-out;
        border: 2px solid #e9ecef;
      }

      @keyframes modalSlideIn {
        from {
          opacity: 0;
          transform: translateY(-50px) scale(0.9);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .modal-header {
        background: linear-gradient(45deg, #667eea, #764ba2);
        color: white;
        padding: 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-radius: 13px 13px 0 0;
      }

      .modal-title {
        margin: 0;
        font-size: 24px;
        font-weight: bold;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .modal-title::before {
        content: '🐾';
        font-size: 28px;
      }

      .modal-close {
        background: none;
        border: none;
        color: white;
        font-size: 30px;
        cursor: pointer;
        line-height: 1;
        padding: 0;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }

      .modal-close:hover {
        background-color: rgba(255, 255, 255, 0.2);
        transform: rotate(90deg);
      }

      .modal-body {
        padding: 25px;
        max-height: 60vh;
        overflow-y: auto;
      }

      .pet-main-info {
        display: flex;
        gap: 20px;
        margin-bottom: 25px;
        padding: 20px;
        background: linear-gradient(135deg, #f8f9fa, #e9ecef);
        border-radius: 12px;
        border: 1px solid #dee2e6;
      }

      .pet-avatar-large {
        font-size: 80px;
        width: 100px;
        height: 100px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea, #764ba2);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
        animation: petGlow 2s ease-in-out infinite alternate;
      }

      @keyframes petGlow {
        from {
          box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
        }
        to {
          box-shadow: 0 8px 30px rgba(118, 75, 162, 0.5);
        }
      }

      .pet-basic-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 8px;
      }

      .pet-name-large {
        margin: 0;
        font-size: 28px;
        font-weight: bold;
        color: #333;
        text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.1);
      }

      .pet-type-info {
        margin: 0;
        font-size: 16px;
        color: #666;
        font-style: italic;
      }

      .pet-level-info {
        display: inline-block;
        background: linear-gradient(45deg, #FF6B35, #F7931E);
        color: white;
        padding: 5px 15px;
        border-radius: 20px;
        font-weight: bold;
        font-size: 14px;
        width: fit-content;
      }

      .pet-count-info {
        font-size: 16px;
        color: #495057;
        font-weight: 600;
      }

      .pet-detailed-info {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .pet-detailed-info > div {
        background: white;
        padding: 18px;
        border-radius: 10px;
        border: 1px solid #e9ecef;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      }

      .pet-detailed-info h5 {
        margin: 0 0 12px 0;
        font-size: 18px;
        font-weight: bold;
        color: #333;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .skill-section h5::before {
        content: '⚡';
        font-size: 20px;
      }

      .description-section h5::before {
        content: '📖';
        font-size: 20px;
      }

      .bonds-section h5::before {
        content: '🔗';
        font-size: 20px;
      }

      .upgrade-section h5::before {
        content: '🔼';
        font-size: 20px;
      }

      .skill-content, .description-content, .bonds-content, .upgrade-content {
        line-height: 1.6;
        color: #495057;
      }

      .bond-item {
        background: linear-gradient(135deg, #e3f2fd, #bbdefb);
        border: 1px solid #2196f3;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 10px;
        transition: all 0.3s ease;
      }

      .bond-item:hover {
        transform: translateX(5px);
        box-shadow: 0 4px 12px rgba(33, 150, 243, 0.2);
      }

      .bond-item.activated {
        background: linear-gradient(135deg, #e8f5e8, #c8e6c9);
        border-color: #4caf50;
      }

      .bond-name {
        font-weight: bold;
        margin-bottom: 5px;
        color: #1976d2;
      }

      .bond-item.activated .bond-name {
        color: #2e7d32;
      }

      .bond-description {
        font-size: 14px;
        color: #616161;
      }

      .upgrade-progress {
        background: #e9ecef;
        border-radius: 10px;
        height: 20px;
        margin: 10px 0;
        overflow: hidden;
        position: relative;
        border: 1px solid #dee2e6;
      }

      .upgrade-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #28a745, #20c997);
        border-radius: 9px;
        transition: width 0.5s ease;
      }

      .upgrade-progress-text {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: bold;
        color: #495057;
        text-shadow: 1px 1px 2px rgba(255, 255, 255, 0.8);
      }

      .modal-footer {
        background: #f8f9fa;
        padding: 20px;
        display: flex;
        justify-content: flex-end;
        gap: 15px;
        border-top: 1px solid #dee2e6;
      }

      .upgrade-btn-modal, .close-btn-modal {
        padding: 12px 24px;
        border: none;
        border-radius: 8px;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .upgrade-btn-modal {
        background: linear-gradient(45deg, #FF6B35, #F7931E);
        color: white;
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
      }

      .upgrade-btn-modal:hover {
        background: linear-gradient(45deg, #F7931E, #FF6B35);
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(255, 107, 53, 0.4);
      }

      .upgrade-btn-modal:disabled {
        background: #6c757d;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
      }

      .close-btn-modal {
        background: #6c757d;
        color: white;
      }

      .close-btn-modal:hover {
        background: #5a6268;
        transform: translateY(-2px);
      }

      @media (max-width: 768px) {
        .modal-content {
          width: 95%;
          max-height: 95%;
        }

        .pet-main-info {
          flex-direction: column;
          text-align: center;
          gap: 15px;
        }

        .pet-avatar-large {
          align-self: center;
        }

        .modal-footer {
          flex-direction: column;
        }

        .upgrade-btn-modal, .close-btn-modal {
          width: 100%;
          justify-content: center;
        }
      }
    `;
    
    document.head.appendChild(modalStyle);
    document.body.appendChild(modal);

    // 添加关闭事件
    this.addModalEventListeners(modal);
  }

  /**
   * 添加弹框事件监听器
   * @param modal 弹框元素
   */
  private addModalEventListeners(modal: HTMLElement): void {
    const backdrop = modal.querySelector('.modal-backdrop');
    const closeBtn = modal.querySelector('.modal-close');
    const closeBtnModal = modal.querySelector('.close-btn-modal');
    const upgradeBtnModal = modal.querySelector('.upgrade-btn-modal');

    // 点击背景关闭
    backdrop?.addEventListener('click', () => {
      this.hidePetDetailsModal();
    });

    // 点击关闭按钮关闭
    closeBtn?.addEventListener('click', () => {
      this.hidePetDetailsModal();
    });

    closeBtnModal?.addEventListener('click', () => {
      this.hidePetDetailsModal();
    });

    // 升级按钮点击事件
    upgradeBtnModal?.addEventListener('click', () => {
      const petId = modal.getAttribute('data-pet-id');
      if (petId) {
        this.handlePetUpgrade(petId);
        this.hidePetDetailsModal();
      }
    });

    // ESC键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display !== 'none') {
        this.hidePetDetailsModal();
      }
    });
  }

  /**
   * 显示宠物详细信息弹框
   * @param petId 宠物ID
   */
  private showPetDetailsModal(petId: string): void {
    const player = this.gameState.player;
    if (!player) return;

    const pet = player.pets.find(p => p.id === petId);
    if (!pet) return;

    const modal = document.querySelector('.pet-details-modal') as HTMLElement;
    if (!modal) return;

    // 设置宠物ID到弹框
    modal.setAttribute('data-pet-id', petId);

    // 填充基本信息
    const avatarLarge = modal.querySelector('.pet-avatar-large');
    const nameLarge = modal.querySelector('.pet-name-large');
    const typeInfo = modal.querySelector('.pet-type-info');
    const levelInfo = modal.querySelector('.pet-level-info');
    const countInfo = modal.querySelector('.pet-count-info');

    if (avatarLarge) avatarLarge.textContent = this.getPetEmoji(pet.type);
    if (nameLarge) nameLarge.textContent = pet.getPetTypeName();
    if (typeInfo) typeInfo.textContent = this.getPetTypeName(pet.type);
    if (levelInfo) levelInfo.textContent = `等级 ${pet.level}`;
    if (countInfo) countInfo.textContent = `拥有数量: ${pet.count}只`;

    // 填充技能详情
    const skillContent = modal.querySelector('.skill-content');
    if (skillContent) {
      skillContent.innerHTML = `
        <div style="margin-bottom: 10px;">
          <strong>${pet.ability.name}</strong>
        </div>
        <div style="color: #666; line-height: 1.6;">
          ${pet.ability.description}
        </div>
      `;
    }

    // 填充宠物描述
    const descriptionContent = modal.querySelector('.description-content');
    if (descriptionContent) {
      descriptionContent.innerHTML = pet.getDescription();
    }

    // 填充相关羁绊
    this.fillPetBonds(modal, pet);

    // 填充升级信息
    this.fillUpgradeInfo(modal, pet);

    // 显示弹框
    modal.style.display = 'flex';
  }

  /**
   * 填充宠物相关羁绊信息
   * @param modal 弹框元素
   * @param pet 宠物对象
   */
  private fillPetBonds(modal: HTMLElement, pet: Pet): void {
    const bondsContent = modal.querySelector('.bonds-content');
    if (!bondsContent || !this.gameState.player) return;

    const relatedBonds = this.gameState.player.petBonds.filter(bond => 
      bond.requiredPets.includes(pet.type)
    );

    if (relatedBonds.length === 0) {
      bondsContent.innerHTML = '<div style="color: #999; font-style: italic;">暂无相关羁绊</div>';
      return;
    }

    const bondsHtml = relatedBonds.map(bond => {
      const isActivated = this.gameState.player!.activatedBonds.includes(bond.id);
      const ownedPets = bond.requiredPets.filter(petType =>
        this.gameState.player!.pets.some(p => p.type === petType)
      );

      return `
        <div class="bond-item ${isActivated ? 'activated' : ''}">
          <div class="bond-name">${bond.name} ${isActivated ? '✅' : ''}</div>
          <div class="bond-description">${bond.description}</div>
          <div style="margin-top: 8px; font-size: 12px; color: #666;">
            进度: ${ownedPets.length}/${bond.requiredPets.length} 
            (${this.getBondEffectDescription(bond)})
          </div>
        </div>
      `;
    }).join('');

    bondsContent.innerHTML = bondsHtml;
  }

  /**
   * 填充升级信息
   * @param modal 弹框元素
   * @param pet 宠物对象
   */
  private fillUpgradeInfo(modal: HTMLElement, pet: Pet): void {
    const upgradeContent = modal.querySelector('.upgrade-content');
    const upgradeBtnModal = modal.querySelector('.upgrade-btn-modal') as HTMLButtonElement;
    
    if (!upgradeContent || !upgradeBtnModal) return;

    const currentCount = pet.count;
    const requiredCount = pet.getUpgradeRequirement();
    const canUpgrade = pet.canUpgrade();
    const progressPercent = Math.min((currentCount / requiredCount) * 100, 100);

    let upgradeHtml = `
      <div style="margin-bottom: 15px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span>升级进度</span>
          <span><strong>${currentCount}/${requiredCount}</strong></span>
        </div>
        <div class="upgrade-progress">
          <div class="upgrade-progress-fill" style="width: ${progressPercent}%"></div>
          <div class="upgrade-progress-text">${progressPercent.toFixed(1)}%</div>
        </div>
      </div>
    `;

    if (canUpgrade) {
      upgradeHtml += `
        <div style="color: #28a745; font-weight: bold; margin-bottom: 10px;">
          ✅ 可以升级到 ${pet.level + 1} 级！
        </div>
        <div style="color: #666; font-size: 14px;">
          升级后技能效果将增强，并获得更强的属性加成。
        </div>
      `;
      upgradeBtnModal.disabled = false;
      upgradeBtnModal.innerHTML = '⬆️ 立即升级';
    } else {
      const needed = requiredCount - currentCount;
      upgradeHtml += `
        <div style="color: #dc3545; font-weight: bold; margin-bottom: 10px;">
          ❌ 还需要 ${needed} 只相同宠物才能升级
        </div>
        <div style="color: #666; font-size: 14px;">
          继续收集或购买相同宠物来达成升级条件。
        </div>
      `;
      upgradeBtnModal.disabled = true;
      upgradeBtnModal.innerHTML = '🔒 无法升级';
    }

    upgradeContent.innerHTML = upgradeHtml;
  }

  /**
   * 隐藏宠物详细信息弹框
   */
  private hidePetDetailsModal(): void {
    const modal = document.querySelector('.pet-details-modal') as HTMLElement;
    if (modal) {
      modal.style.display = 'none';
    }
  }
}
