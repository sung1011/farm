import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { FarmLevelUI } from '../ui/components/FarmLevelUI';
import { getSkillsBySlot } from '../data/healingSkillsData';

// 声明全局feather对象
declare global {
  interface Window {
    feather: {
      replace(): void;
    };
  }
}

/**
 * 顶部信息栏渲染器
 * 负责渲染游戏顶部的信息栏，包括玩家信息和资源显示
 */
export class TopBarRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private topBarElement: HTMLElement | null = null;
  private resourcesElement: HTMLElement | null = null;
  private playerInfoElement: HTMLElement | null = null;
  private farmLevelUI: FarmLevelUI | null = null;

  /**
   * 获取游戏状态
   */
  private get gameState() {
    return this.store.getState();
  }

  /**
   * 构造函数
   * @param store 游戏状态存储
   * @param eventSystem 事件系统
   */
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    // 在document加载完成后初始化DOM
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    // 设置事件监听器
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    console.log('TopBarRenderer: 初始化DOM');

    // 尝试获取已存在的顶部信息栏，如果不存在则创建新的
    this.topBarElement = document.querySelector('.top-bar');

    if (!this.topBarElement) {
      console.log('TopBarRenderer: 创建新的顶部信息栏');

      // 获取主容器，用于插入顶部栏
      const mainContent = document.querySelector('.main-content');
      if (!mainContent) {
        console.error('找不到主内容区域元素');
        return;
      }

      // 创建顶部信息栏
      this.topBarElement = document.createElement('div');
      this.topBarElement.className = 'top-bar ghibli-shadow';
      this.topBarElement.id = DOMElementId.TOP_BAR;

      // 构建顶部栏内容
      this.createTopBarContent();

      // 将顶部栏插入到文档中，放在主内容区域之前
      document.body.insertBefore(this.topBarElement, mainContent);

      console.log('TopBarRenderer: 顶部信息栏已添加到文档');
    } else {
      console.log('TopBarRenderer: 顶部信息栏已存在，更新内容');

      // 已存在，只需更新资源信息
      this.resourcesElement = this.topBarElement.querySelector('.resources');
      this.playerInfoElement = this.topBarElement.querySelector('.player-info');

      // 添加农场主信息点击事件
      if (this.playerInfoElement) {
        console.log('TopBarRenderer: 为农场主信息添加点击事件');
        this.playerInfoElement.addEventListener('click', this.showFarmLevelInfo.bind(this));
      } else {
        console.error('TopBarRenderer: 找不到农场主信息元素');
      }
    }

    // 初始化农场等级UI
    this.initializeFarmLevelUI();

    // 初始渲染
    this.update();
  }

  /**
   * 初始化农场等级UI
   */
  private initializeFarmLevelUI(): void {
    console.log('TopBarRenderer: 初始化农场等级UI');

    // 检查是否已存在容器
    let farmLevelContainer = document.querySelector('.farm-level-container') as HTMLElement;

    if (!farmLevelContainer) {
      // 创建农场等级UI容器
      farmLevelContainer = document.createElement('div');
      farmLevelContainer.className = 'farm-level-container';
      document.body.appendChild(farmLevelContainer);
      console.log('TopBarRenderer: 创建了新的农场等级UI容器');
    } else {
      console.log('TopBarRenderer: 使用已存在的农场等级UI容器');
    }

    // 创建农场等级UI组件
    try {
      this.farmLevelUI = new FarmLevelUI(farmLevelContainer, this.store.getState());
      console.log('TopBarRenderer: 农场等级UI组件创建成功');
    } catch (error) {
      console.error('TopBarRenderer: 创建农场等级UI组件时出错:', error);
    }
  }

  /**
   * 创建顶部栏内容
   */
  private createTopBarContent(): void {
    if (!this.topBarElement) return;

    const state = this.store.getState();

    // 构建顶部栏HTML
    this.topBarElement.innerHTML = `
      <div class="player-info">
        <div class="player-avatar">
          <i data-feather="user"></i>
        </div>
        <span>农场主</span>
      </div>
      <div class="resources" id="${DOMElementId.RESOURCES_PANEL}">
        <div class="resource">
          <div class="resource-icon">
            <i data-feather="users"></i>
          </div>
          <span>2/5</span>
        </div>
        <div class="resource">
          <div class="resource-icon">
            <i data-feather="aperture"></i>
          </div>
          <span>${state.seeds || 0}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">
            <i data-feather="dollar-sign"></i>
          </div>
          <span>${state.coins || 0}</span>
        </div>
      </div>
      <div class="debug-button-container">
        <button class="debug-button" id="debug-btn">
          <i data-feather="settings"></i>
          <span>调试</span>
        </button>
      </div>
    `;

    // 初始化Feather图标
    if (typeof window !== 'undefined' && window.feather) {
      window.feather.replace();
    }

    // 保存引用
    this.resourcesElement = this.topBarElement.querySelector('.resources');
    this.playerInfoElement = this.topBarElement.querySelector('.player-info');

    // 添加农场主信息点击事件
    if (this.playerInfoElement) {
      console.log('TopBarRenderer: 为农场主信息添加点击事件');
      this.playerInfoElement.addEventListener('click', this.showFarmLevelInfo.bind(this));
    } else {
      console.error('TopBarRenderer: 找不到农场主信息元素');
    }

    // 添加debug按钮点击事件
    const debugButton = this.topBarElement.querySelector('#debug-btn');
    if (debugButton) {
      debugButton.addEventListener('click', (event) => this.showDebugModal(event as MouseEvent));
    }

    // 初始化顶部信息栏增强功能
    this.initializeTopBarEnhancer();
  }

  /**
   * 显示农场等级信息
   */
  private showFarmLevelInfo(event: MouseEvent): void {
    console.log('TopBarRenderer: 点击了农场主头像');

    // 阻止事件冒泡，防止触发document的点击事件
    event.stopPropagation();

    // 使用正式的农场等级UI组件
    if (this.farmLevelUI) {
      this.farmLevelUI.showFarmLevelDetails();
    } else {
      console.error('TopBarRenderer: 农场等级UI组件未初始化');
    }
  }

  /**
   * 显示/隐藏调试面板
   */
  private showDebugModal(event: MouseEvent): void {
    console.log('TopBarRenderer: 点击了调试按钮');
    event.stopPropagation();

    // 检查是否已存在调试面板
    const existingPanel = document.querySelector('.debug-dropdown-panel');
    if (existingPanel) {
      this.hideDebugPanel();
      return;
    }

    // 获取debug按钮的位置
    const debugButton = event.currentTarget as HTMLElement;
    const buttonRect = debugButton.getBoundingClientRect();

    // 创建下拉面板
    const panel = document.createElement('div');
    panel.className = 'debug-dropdown-panel';
    panel.style.cssText = `
      position: fixed;
      top: ${buttonRect.bottom + 5}px;
      right: ${window.innerWidth - buttonRect.right}px;
      width: 400px;
      max-width: 90vw;
      max-height: 80vh;
      background-color: #F6F2E9;
      border: 2px solid #AEC3B0;
      border-radius: 12px;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      overflow: hidden;
      transform: translateY(-10px);
      opacity: 0;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      backdrop-filter: blur(10px);
    `;

    // 面板头部
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 15px 20px;
      background: linear-gradient(135deg, #AEC3B0 0%, #E8C07D 100%);
      border-bottom: 1px solid rgba(0, 0, 0, 0.1);
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const title = document.createElement('h3');
    title.style.cssText = `
      margin: 0;
      color: #594A41;
      font-size: 16px;
      font-weight: bold;
    `;
    title.textContent = '🔧 调试控制台';

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      font-size: 20px;
      color: #594A41;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background-color 0.2s ease;
    `;
    closeBtn.addEventListener('mouseenter', () => {
      closeBtn.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    });
    closeBtn.addEventListener('mouseleave', () => {
      closeBtn.style.backgroundColor = 'transparent';
    });
    closeBtn.addEventListener('click', () => this.hideDebugPanel());

    header.appendChild(title);
    header.appendChild(closeBtn);

    // 面板内容
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 20px;
      overflow-y: auto;
      max-height: calc(80vh - 60px);
    `;

    // 模块选项卡
    const tabContainer = document.createElement('div');
    tabContainer.style.cssText = `
      display: flex;
      margin-bottom: 15px;
      border-bottom: 1px solid #AEC3B0;
    `;

    const tabs = [
      { id: 'farm', name: '🌾 农场', content: () => this.createFarmDebugContent() },
      { id: 'beast', name: '🦁 野兽', content: () => this.createBeastDebugContent() },
      { id: 'healing', name: '⚕️ 治疗', content: () => this.createHealingDebugContent() }
    ];

    let activeTabId = 'healing'; // 默认显示治疗模块
    const contentArea = document.createElement('div');
    contentArea.style.cssText = `
      min-height: 200px;
    `;

    // 创建选项卡按钮
    tabs.forEach(tab => {
      const tabBtn = document.createElement('button');
      tabBtn.textContent = tab.name;
      tabBtn.style.cssText = `
        flex: 1;
        padding: 10px 8px;
        border: none;
        background: ${tab.id === activeTabId ? '#AEC3B0' : 'transparent'};
        color: #594A41;
        cursor: pointer;
        font-size: 14px;
        font-weight: ${tab.id === activeTabId ? 'bold' : 'normal'};
        border-bottom: 2px solid ${tab.id === activeTabId ? '#6A8D73' : 'transparent'};
        transition: all 0.3s ease;
      `;

      tabBtn.addEventListener('click', () => {
        // 更新选项卡状态
        tabContainer.querySelectorAll('button').forEach(btn => {
          btn.style.background = 'transparent';
          btn.style.fontWeight = 'normal';
          btn.style.borderBottomColor = 'transparent';
        });
        tabBtn.style.background = '#AEC3B0';
        tabBtn.style.fontWeight = 'bold';
        tabBtn.style.borderBottomColor = '#6A8D73';

        // 更新内容
        activeTabId = tab.id;
        contentArea.innerHTML = '';
        contentArea.appendChild(tab.content());
      });

      tabContainer.appendChild(tabBtn);
    });

    // 初始化内容
    const activeTab = tabs.find(tab => tab.id === activeTabId);
    if (activeTab) {
      contentArea.appendChild(activeTab.content());
    }

    content.appendChild(tabContainer);
    content.appendChild(contentArea);

    panel.appendChild(header);
    panel.appendChild(content);
    document.body.appendChild(panel);

    // 触发动画
    requestAnimationFrame(() => {
      panel.style.transform = 'translateY(0)';
      panel.style.opacity = '1';
    });

    // 点击外部关闭
    const handleClickOutside = (e: Event) => {
      if (!panel.contains(e.target as Node) && !debugButton.contains(e.target as Node)) {
        this.hideDebugPanel();
        document.removeEventListener('click', handleClickOutside);
      }
    };
    setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 100);
  }

  /**
   * 隐藏调试面板
   */
  private hideDebugPanel(): void {
    const panel = document.querySelector('.debug-dropdown-panel') as HTMLElement;
    if (panel) {
      panel.style.transform = 'translateY(-10px)';
      panel.style.opacity = '0';
      setTimeout(() => {
        if (document.body.contains(panel)) {
          document.body.removeChild(panel);
        }
      }, 300);
    }
  }

  /**
   * 创建农场调试内容
   */
  private createFarmDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
    `;

    // 农场状态信息
    const statusSection = document.createElement('div');
    statusSection.innerHTML = `
      <h4 style="margin: 0 0 10px 0; color: #6A8D73; font-size: 14px;">🌱 农场状态</h4>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px;">
        <div>农场等级: <span style="color: #E8C07D; font-weight: bold;">${this.gameState?.farmLevel || 1}</span></div>
        <div>金币: <span style="color: #E8C07D; font-weight: bold;">${this.gameState?.coins || 0}</span></div>
        <div>种子: <span style="color: #AEC3B0; font-weight: bold;">${this.gameState?.seeds || 0}</span></div>
        <div>农民: <span style="color: #AEC3B0; font-weight: bold;">${this.gameState?.farmers?.filter(f => f.status === 'idle').length || 0}/5</span></div>
      </div>
    `;
    container.appendChild(statusSection);

    // 调试操作
    const actionsSection = document.createElement('div');
    actionsSection.innerHTML = `
      <h4 style="margin: 0 0 10px 0; color: #6A8D73; font-size: 14px;">🔧 调试操作</h4>
    `;

    // 资源调试按钮
    const resourceButtons = document.createElement('div');
    resourceButtons.style.cssText = `
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 10px;
    `;

    const debugActions = [
      { name: '+100金币', action: () => this.debugAddCoins(100) },
      { name: '+10种子', action: () => this.debugAddSeeds(10) },
      { name: '清除杂草', action: () => this.debugClearAllWeeds() },
      { name: '成熟作物', action: () => this.debugMatureAllCrops() }
    ];

    debugActions.forEach(action => {
      const btn = document.createElement('button');
      btn.textContent = action.name;
      btn.style.cssText = `
        padding: 6px 8px;
        background: #AEC3B0;
        border: 1px solid #6A8D73;
        border-radius: 6px;
        color: #594A41;
        font-size: 11px;
        cursor: pointer;
        transition: all 0.2s ease;
      `;
      btn.addEventListener('mouseenter', () => {
        btn.style.background = '#6A8D73';
        btn.style.color = '#F6F2E9';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = '#AEC3B0';
        btn.style.color = '#594A41';
      });
      btn.addEventListener('click', action.action);
      resourceButtons.appendChild(btn);
    });

    actionsSection.appendChild(resourceButtons);
    container.appendChild(actionsSection);

    return container;
  }

  /**
   * 创建治疗调试内容
   */
  private createHealingDebugContent(): HTMLElement {
    const container = document.createElement('div');
    
    // 技能分类容器 - 改为2行布局：槽12一行，槽34一行
    const skillContainer = document.createElement('div');
    skillContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 300px;
      overflow-y: auto;
    `;

    // 第一行：槽位1和2
    const firstRow = document.createElement('div');
    firstRow.style.cssText = `
      display: flex;
      flex-direction: row;
      gap: 8px;
    `;
    for (let slotIndex = 1; slotIndex <= 2; slotIndex++) {
      const slotSkills = getSkillsBySlot(slotIndex);
      const slotGroup = this.createCompactSkillSlotGroup(slotIndex, slotSkills);
      firstRow.appendChild(slotGroup);
    }

    // 第二行：槽位3和4
    const secondRow = document.createElement('div');
    secondRow.style.cssText = `
      display: flex;
      flex-direction: row;
      gap: 8px;
    `;
    for (let slotIndex = 3; slotIndex <= 4; slotIndex++) {
      const slotSkills = getSkillsBySlot(slotIndex);
      const slotGroup = this.createCompactSkillSlotGroup(slotIndex, slotSkills);
      secondRow.appendChild(slotGroup);
    }

    skillContainer.appendChild(firstRow);
    skillContainer.appendChild(secondRow);
    container.appendChild(skillContainer);
    return container;
  }

  /**
   * 创建紧凑型技能槽位组
   */
  private createCompactSkillSlotGroup(slotIndex: number, skills: any[]): HTMLElement {
    const slotNames = ['', '单体', '群体', '控制', '增益'];
    
    const group = document.createElement('div');
    group.className = 'debug-skill-slot-group row-layout';
    group.style.cssText = `
      flex: 1;
      min-width: 150px;
    `;

    // 槽位标题
    const slotTitle = document.createElement('h4');
    slotTitle.textContent = `槽${slotIndex} ${slotNames[slotIndex]}`;
    slotTitle.style.cssText = `
      margin: 0 0 8px 0;
      font-size: 12px;
      text-align: center;
    `;

    // 技能列表 - 垂直排列
    const skillList = document.createElement('div');
    skillList.className = 'debug-skill-list row-layout';
    skillList.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 3px;
      max-height: 320px;
      overflow-y: auto;
    `;

    // 添加技能按钮
    skills.forEach(skill => {
      const skillButton = document.createElement('button');
      skillButton.className = `debug-skill-button row-layout ${skill.isEquipped ? 'equipped' : ''}`;
      
      // 只显示技能名，限制在4个字以内
      const skillName = skill.name.length > 4 ? skill.name.substring(0, 4) : skill.name;
      const displayName = skillName + (skill.isEquipped ? ' ✓' : '');
      
      skillButton.textContent = displayName;

      // 设置统一的按钮样式
      skillButton.style.cssText = `
        height: 36px;
        padding: 0 8px;
        margin: 3px 0;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        box-sizing: border-box;
        font-size: 12px;
        font-weight: 500;
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;

      // 点击使用技能
      skillButton.addEventListener('click', () => {
        this.useDebugSkill(skill);
      });

      skillList.appendChild(skillButton);
    });

    group.appendChild(slotTitle);
    group.appendChild(skillList);
    return group;
  }

  /**
   * 调试使用技能
   */
  private useDebugSkill(skill: any): void {
    console.log(`调试使用技能: ${skill.name}`, skill);
    
    // 关闭调试面板
    this.hideDebugPanel();
    
    // 根据技能目标类型决定处理方式
    if (skill.targetType === 'random_crop' || skill.targetType === 'all_crops' || skill.targetType === 'no_target') {
      // 不需要目标选择的技能，直接使用
      this.eventSystem.emit('healing:debug_use_skill', {
        skillId: skill.id.toString(),
        skillName: skill.name,
        targetTileIndex: -1 // 不需要目标
      });
      
      // 显示技能使用提示
      this.showSkillUsedToast(skill.name);
    } else {
      // 需要目标选择的技能，进入目标选择模式
      // 首先模拟激活对应的技能槽位
      this.eventSystem.emit(GameEvents.HEALING_SKILL_ACTIVATED, { 
        slotIndex: skill.slotIndex,
        isDebugMode: true,
        debugSkill: skill
      });
      
      // 显示目标选择提示
      this.showSkillUsedToast(`选择目标使用 ${skill.name}`);
    }
  }

  /**
   * 显示技能使用提示
   */
  private showSkillUsedToast(skillName: string): void {
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed;
      top: 60px;
      right: 20px;
      background-color: #6A8D73;
      color: white;
      padding: 10px 15px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: bold;
      z-index: 11000;
      animation: slideInRight 0.3s ease;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    `;
    toast.textContent = `✨ 使用了技能: ${skillName}`;

    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(toast);

    // 3秒后自动移除
    setTimeout(() => {
      if (document.body.contains(toast)) {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 300);
      }
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }
    }, 3000);
  }

  /**
   * 创建野兽调试内容
   */
  private createBeastDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
    `;

    // 野兽状态信息
    const statusSection = document.createElement('div');
    const insideBeasts = this.gameState?.insideBeasts || [];
    const outsideBeasts = this.gameState?.outsideBeasts || [];
    
    statusSection.innerHTML = `
      <h4 style="margin: 0 0 10px 0; color: #6A8D73; font-size: 14px;">🦁 野兽状态</h4>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px;">
        <div>场内野兽: <span style="color: #E8C07D; font-weight: bold;">${insideBeasts.length}</span></div>
        <div>场外野兽: <span style="color: #AEC3B0; font-weight: bold;">${outsideBeasts.length}</span></div>
        <div>最大容量: <span style="color: #AEC3B0; font-weight: bold;">25</span></div>
        <div>生成间隔: <span style="color: #AEC3B0; font-weight: bold;">30秒</span></div>
      </div>
    `;
    container.appendChild(statusSection);

    // 调试操作
    const actionsSection = document.createElement('div');
    actionsSection.innerHTML = `
      <h4 style="margin: 0 0 10px 0; color: #6A8D73; font-size: 14px;">🔧 调试操作</h4>
    `;

    // 野兽调试按钮
    const beastButtons = document.createElement('div');
    beastButtons.style.cssText = `
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 10px;
    `;

    const debugActions = [
      { name: '生成野兽', action: () => this.debugSpawnBeast() },
      { name: '清除所有野兽', action: () => this.debugClearAllBeasts() },
      { name: '野兽入场', action: () => this.debugMoveAllBeastsToFarm() },
      { name: '野兽离场', action: () => this.debugMoveAllBeastsOut() }
    ];

    debugActions.forEach(action => {
      const btn = document.createElement('button');
      btn.textContent = action.name;
      btn.style.cssText = `
        padding: 6px 8px;
        background: #AEC3B0;
        border: 1px solid #6A8D73;
        border-radius: 6px;
        color: #594A41;
        font-size: 11px;
        cursor: pointer;
        transition: all 0.2s ease;
      `;
      btn.addEventListener('mouseenter', () => {
        btn.style.background = '#6A8D73';
        btn.style.color = '#F6F2E9';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = '#AEC3B0';
        btn.style.color = '#594A41';
      });
      btn.addEventListener('click', action.action);
      beastButtons.appendChild(btn);
    });

    actionsSection.appendChild(beastButtons);
    container.appendChild(actionsSection);

    return container;
  }

  // 农场调试操作方法
  
  /**
   * 调试添加金币
   */
  private debugAddCoins(amount: number): void {
    this.eventSystem.emit('debug:add_coins', { amount });
    this.showSkillUsedToast(`添加了 ${amount} 金币`);
  }

  /**
   * 调试添加种子
   */
  private debugAddSeeds(amount: number): void {
    this.eventSystem.emit('debug:add_seeds', { amount });
    this.showSkillUsedToast(`添加了 ${amount} 种子`);
  }

  /**
   * 调试清除所有杂草
   */
  private debugClearAllWeeds(): void {
    this.eventSystem.emit('debug:clear_all_weeds', {});
    this.showSkillUsedToast('清除了所有杂草');
  }

  /**
   * 调试成熟所有作物
   */
  private debugMatureAllCrops(): void {
    this.eventSystem.emit('debug:mature_all_crops', {});
    this.showSkillUsedToast('所有作物已成熟');
  }

  // 野兽调试操作方法

  /**
   * 调试生成野兽
   */
  private debugSpawnBeast(): void {
    this.eventSystem.emit('debug:spawn_beast', {});
    this.showSkillUsedToast('生成了一只野兽');
  }

  /**
   * 调试清除所有野兽
   */
  private debugClearAllBeasts(): void {
    this.eventSystem.emit('debug:clear_all_beasts', {});
    this.showSkillUsedToast('清除了所有野兽');
  }

  /**
   * 调试让所有野兽入场
   */
  private debugMoveAllBeastsToFarm(): void {
    this.eventSystem.emit('debug:move_beasts_to_farm', {});
    this.showSkillUsedToast('所有野兽已入场');
  }

  /**
   * 调试让所有野兽离场
   */
  private debugMoveAllBeastsOut(): void {
    this.eventSystem.emit('debug:move_beasts_out', {});
    this.showSkillUsedToast('所有野兽已离场');
  }

  /**
   * 初始化顶部信息栏增强功能
   */
  private initializeTopBarEnhancer(): void {
    if (!this.topBarElement) return;

    // 为资源项添加悬停效果
    const resourceItems = this.topBarElement.querySelectorAll('.resource');
    resourceItems.forEach((item) => {
      const element = item as HTMLElement;
      
      element.addEventListener('mouseenter', () => {
        element.style.transform = 'translateY(-2px)';
        element.style.transition = 'transform 0.2s ease';
      });

      element.addEventListener('mouseleave', () => {
        element.style.transform = 'translateY(0)';
      });

      // 添加点击反馈
      element.addEventListener('click', () => {
        element.classList.add('animate__pulse');
        setTimeout(() => {
          element.classList.remove('animate__pulse');
        }, 600);
      });
    });

    // 为农场主头像添加呼吸动画类
    const avatar = this.topBarElement.querySelector('.player-avatar');
    if (avatar) {
      avatar.classList.add('avatar-breath');
    }

    // 为顶部栏添加渐变动画
    this.topBarElement.classList.add('top-bar-gradient');

    console.log('TopBarRenderer: 顶部信息栏增强功能已初始化');
  }



  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听状态变化事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.update();
    });

    // 监听玩家信息更新事件
    this.eventSystem.on(GameEvents.PLAYER_UPDATED, () => {
      this.update();
    });

    // 监听种子资源更新事件
    this.eventSystem.on(GameEvents.SEED_OBTAINED, () => {
      this.update();
    });

    // 监听资源更新事件
    this.eventSystem.on(GameEvents.RESOURCE_UPDATED, () => {
      this.update();
    });
  }

  /**
   * 更新顶部栏显示
   */
  public update(): void {
    if (!this.resourcesElement) return;

    const state = this.store.getState();
    if (!state) return;

    // 更新资源显示
    const resources = this.resourcesElement.querySelectorAll('.resource span');
      const totalFarmers = state.farmers ? state.farmers.length : 0;
    resources[0].textContent = `${state.farmers.length || 0}/${ totalFarmers }`;
    resources[1].textContent = state.seeds?.toString() || '0';
    resources[2].textContent = state.coins?.toString() || '0';
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
}