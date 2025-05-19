import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { FarmLevelUI } from '../ui/components/FarmLevelUI';

/**
 * 顶部信息栏渲染器
 * 负责渲染游戏顶部的信息栏，包括玩家信息和资源显示
 */
export class TopBarRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private topBarElement: HTMLElement | null = null;
  private resourcesElement: HTMLElement | null = null;
  private messageButtonElement: HTMLElement | null = null;
  private playerInfoElement: HTMLElement | null = null;
  private isMessageContainerVisible: boolean = false;
  private farmLevelUI: FarmLevelUI | null = null;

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
      this.messageButtonElement = this.topBarElement.querySelector('.message-btn');
      this.playerInfoElement = this.topBarElement.querySelector('.player-info');

      // 添加消息按钮点击事件
      if (this.messageButtonElement) {
        this.messageButtonElement.addEventListener('click', this.toggleMessageContainer.bind(this));
      }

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
        <div class="player-avatar">农</div>
        <span>农场主</span>
      </div>
      <div class="resources" id="${DOMElementId.RESOURCES_PANEL}">
        <div class="resource">
          <div class="resource-icon">👨‍🌾</div>
          <span>2/5</span>
        </div>
        <div class="resource">
          <div class="resource-icon">💧</div>
          <span>${state.water || 0}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">🌱</div>
          <span>${state.seeds || 0}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">🪙</div>
          <span>${state.coins || 0}</span>
        </div>
      </div>
      <div class="message-btn">📬</div>
    `;

    // 保存引用
    this.resourcesElement = this.topBarElement.querySelector('.resources');
    this.messageButtonElement = this.topBarElement.querySelector('.message-btn');
    this.playerInfoElement = this.topBarElement.querySelector('.player-info');

    // 添加消息按钮点击事件
    if (this.messageButtonElement) {
      this.messageButtonElement.addEventListener('click', this.toggleMessageContainer.bind(this));
    }

    // 添加农场主信息点击事件
    if (this.playerInfoElement) {
      console.log('TopBarRenderer: 为农场主信息添加点击事件');
      this.playerInfoElement.addEventListener('click', this.showFarmLevelInfo.bind(this));
    } else {
      console.error('TopBarRenderer: 找不到农场主信息元素');
    }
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
   * 切换消息容器的显示状态
   */
  private toggleMessageContainer(): void {
    const messagesContainer = document.getElementById('messagesContainer');
    if (!messagesContainer) return;

    this.isMessageContainerVisible = !this.isMessageContainerVisible;
    messagesContainer.classList.toggle('visible', this.isMessageContainerVisible);

    // 更新按钮状态
    if (this.messageButtonElement) {
      this.messageButtonElement.classList.toggle('active', this.isMessageContainerVisible);
    }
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
    resources[1].textContent = state.water?.toString() || '0';
    resources[2].textContent = state.seeds?.toString() || '0';
    resources[3].textContent = state.coins?.toString() || '0';
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
}