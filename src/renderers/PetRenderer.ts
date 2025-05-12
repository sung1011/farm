import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameState } from '../core/GameState';
import { Pet } from '../entities/Pet';
import { PetType } from '../constants/GameConstants';
import { GameEvents } from '../constants/EventConstants';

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

    // 监听游戏状态更新事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      // 更新游戏状态引用
      this.gameState = this.gameStore.getState();
    });

    // 监听游戏初始化完成事件
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      console.log('PetRenderer: 游戏初始化完成，渲染宠物面板');
      this.render();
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

    const pets = player.pets || [];
    console.log(`PetRenderer: 玩家拥有 ${pets.length} 只宠物`);

    if (pets.length === 0) {
      // 没有宠物时显示提示信息
      container.innerHTML = '<div class="no-pets">你还没有宠物，收服野兽可以获得宠物！</div>';
      return;
    }

    // 创建宠物列表容器
    const petsContainer = document.createElement('div');
    petsContainer.className = 'pets-container';

    // 渲染每个宠物
    pets.forEach((pet: Pet) => {
      const petElement = this.createPetElement(pet);
      petsContainer.appendChild(petElement);
    });

    // 添加到面板
    container.appendChild(petsContainer);

    // 添加宠物点击事件处理
    this.addPetClickHandlers();
  }

  /**
   * 创建宠物元素
   * @param pet 宠物对象
   * @returns 宠物HTML元素
   */
  private createPetElement(pet: Pet): HTMLElement {
    const petElement = document.createElement('div');
    petElement.className = 'pet-card active'; // 所有宠物都是激活状态
    petElement.setAttribute('data-pet-id', pet.id);
    petElement.setAttribute('data-pet-type', pet.type);

    // 宠物头像和基本信息
    petElement.innerHTML = `
      <div class="pet-avatar">${this.getPetEmoji(pet.type)}</div>
      <div class="pet-info">
        <div class="pet-name">${pet.name}</div>
        <div class="pet-level">等级: ${pet.level}</div>
        <div class="pet-type">${this.getPetTypeName(pet.type)}</div>
        <div class="pet-ability">
          <span class="ability-name">${pet.ability.name}:</span>
          <span class="ability-desc">${pet.ability.description}</span>
        </div>
      </div>
    `;

    return petElement;
  }

  /**
   * 添加宠物点击事件处理
   */
  private addPetClickHandlers(): void {
    // 为宠物卡片添加点击事件（显示详情）
    const petCards = document.querySelectorAll('.pet-card');
    petCards.forEach((card) => {
      card.addEventListener('click', () => {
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
    // 创建招募系统UI
    const recruitContainer = document.createElement('div');
    recruitContainer.className = 'recruit-container';

    // 添加招募系统说明
    recruitContainer.innerHTML = `
      <div class="recruit-info">
        <h3>宠物招募</h3>
        <p>通过消耗资源获取特定类型的宠物或宠物碎片</p>
      </div>

      <div class="recruit-options">
        <div class="recruit-refresh">
          <button class="refresh-btn">刷新 (消耗1000金币)</button>
        </div>

        <div class="recruit-items">
          <div class="recruit-item fragment">
            <div class="item-icon">🧩</div>
            <div class="item-name">随机宠物碎片</div>
            <div class="item-price">500金币</div>
            <button class="buy-btn">购买</button>
          </div>

          <div class="recruit-item fragment">
            <div class="item-icon">🧩</div>
            <div class="item-name">随机宠物碎片</div>
            <div class="item-price">500金币</div>
            <button class="buy-btn">购买</button>
          </div>

          <div class="recruit-item pet">
            <div class="item-icon">🐾</div>
            <div class="item-name">随机宠物</div>
            <div class="item-price">2000金币</div>
            <button class="buy-btn">购买</button>
          </div>
        </div>
      </div>

      <div class="recruit-advanced">
        <h3>高级招募</h3>
        <p>消耗高级招募券获得稀有宠物</p>
        <button class="advanced-recruit-btn" disabled>高级招募 (需要招募券)</button>
      </div>

      <div class="recruit-guarantee">
        <h3>保底机制</h3>
        <p>累计招募10次必定获得高品质宠物</p>
        <div class="guarantee-progress">当前进度: 0/10</div>
      </div>
    `;

    container.appendChild(recruitContainer);

    // 添加招募按钮点击事件
    this.addRecruitClickHandlers(recruitContainer);
  }

  /**
   * 添加招募按钮点击事件
   * @param container 招募容器
   */
  private addRecruitClickHandlers(container: HTMLElement): void {
    // 刷新按钮
    const refreshBtn = container.querySelector('.refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        alert('招募刷新功能尚未实现');
      });
    }

    // 购买按钮
    const buyBtns = container.querySelectorAll('.buy-btn');
    buyBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        alert('购买功能尚未实现');
      });
    });

    // 高级招募按钮
    const advancedBtn = container.querySelector('.advanced-recruit-btn');
    if (advancedBtn) {
      advancedBtn.addEventListener('click', () => {
        alert('高级招募功能尚未实现');
      });
    }
  }

  /**
   * 渲染羁绊页签内容
   * @param container 内容容器
   */
  private renderBondTab(container: HTMLElement): void {
    // 创建羁绊系统UI
    const bondContainer = document.createElement('div');
    bondContainer.className = 'bond-container';

    // 添加羁绊系统说明
    bondContainer.innerHTML = `
      <div class="bond-info">
        <h3>宠物羁绊</h3>
        <p>收集特定组合的宠物激活羁绊，获得额外奖励</p>
      </div>

      <div class="bond-groups">
        <div class="bond-group">
          <div class="bond-title">农场助手</div>
          <div class="bond-pets">
            <div class="bond-pet empty">🐕</div>
            <div class="bond-pet empty">🐇</div>
            <div class="bond-pet empty">🦆</div>
            <div class="bond-pet empty">🐱</div>
          </div>
          <div class="bond-status">未激活 (0/4)</div>
          <div class="bond-reward">奖励: 农场生产效率+10%</div>
        </div>

        <div class="bond-group">
          <div class="bond-title">守卫战士</div>
          <div class="bond-pets">
            <div class="bond-pet empty">🦔</div>
            <div class="bond-pet empty">🐓</div>
            <div class="bond-pet empty">🦊</div>
            <div class="bond-pet empty">🐢</div>
          </div>
          <div class="bond-status">未激活 (0/4)</div>
          <div class="bond-reward">奖励: 战斗力+15%</div>
        </div>

        <div class="bond-group">
          <div class="bond-title">自然之友</div>
          <div class="bond-pets">
            <div class="bond-pet empty">🦉</div>
            <div class="bond-pet empty">🦋</div>
            <div class="bond-pet empty">🐸</div>
            <div class="bond-pet empty">🐿️</div>
            <div class="bond-pet empty">🐝</div>
          </div>
          <div class="bond-status">未激活 (0/5)</div>
          <div class="bond-reward">奖励: 作物生长速度+20%</div>
        </div>
      </div>
    `;

    container.appendChild(bondContainer);
  }

  /**
   * 显示宠物详情
   * @param petId 宠物ID
   */
  private showPetDetails(petId: string): void {
    const player = this.gameState.player;
    if (!player) return;

    // 查找宠物
    const pet = player.pets.find(p => p.id === petId);
    if (!pet) return;

    // 显示宠物详情（可以实现一个宠物详情面板）
    console.log(`PetRenderer: 显示宠物详情`, pet);

    // 这里可以添加显示宠物详情的逻辑
    alert(`宠物详情:\n名称: ${pet.name}\n类型: ${this.getPetTypeName(pet.type)}\n等级: ${pet.level}\n技能: ${pet.ability.name} - ${pet.ability.description}`);
  }

  /**
   * 获取宠物类型名称
   * @param type 宠物类型
   * @returns 宠物类型名称
   */
  private getPetTypeName(type: PetType): string {
    const typeNames: Record<string, string> = {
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
      'harvestMonkey': '丰收猴子',
      'goldMouse': '金币老鼠',
      'farmToolPig': '农具猪',
      'pestToad': '驱虫蟾蜍',
      'lightButterfly': '光照蝴蝶',
      'moonFirefly': '月光萤火虫',
      'timeTurtle': '时间乌龟',
      'rainFrog': '雨水青蛙',
      'transportDonkey': '运输驴',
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
      'moraleFox': '士气狐狸'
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
      'transportDonkey': '🐴'
    };

    return emojiMap[type] || '🐾';
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.render();
  }
}
