import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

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
  private isMessageContainerVisible: boolean = false;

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
      this.messageButtonElement = this.topBarElement.querySelector('.settings-btn');
      
      // 添加设置按钮点击事件
      if (this.messageButtonElement) {
        this.messageButtonElement.addEventListener('click', this.openSettings.bind(this));
      }
    }

    // 初始渲染
    this.update();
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
          <div class="resource-icon">💰</div>
          <span>${state.coins || 0}</span>
        </div>
      </div>
      <div class="settings-btn">⚙️</div>
    `;
    
    // 保存引用
    this.resourcesElement = this.topBarElement.querySelector('.resources');
    this.messageButtonElement = this.topBarElement.querySelector('.settings-btn');
    
    // 添加设置按钮点击事件
    if (this.messageButtonElement) {
      this.messageButtonElement.addEventListener('click', this.openSettings.bind(this));
    }
  }

  /**
   * 打开设置面板
   */
  private openSettings(): void {
    // 触发打开设置面板事件
    this.eventSystem.emit('ui:open_settings', {});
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
    const resourceElements = this.resourcesElement.querySelectorAll('.resource');
    
    // 更新农民数量
    const farmerElement = resourceElements[0]?.querySelector('span');
    if (farmerElement) {
      const availableFarmers = state.farmers ? 
        state.farmers.filter((farmer: any) => farmer.status === 'idle').length : 0;
      const totalFarmers = state.farmers ? state.farmers.length : 0;
      farmerElement.textContent = `${availableFarmers}/${totalFarmers}`;
    }
    
    // 更新水量
    const waterElement = resourceElements[1]?.querySelector('span');
    if (waterElement) {
      waterElement.textContent = `${state.water || 0}`;
    }
    
    // 更新种子数量
    const seedElement = resourceElements[2]?.querySelector('span');
    if (seedElement) {
      seedElement.textContent = `${state.seeds || 0}`;
    }
    
    // 更新金币数量
    const coinElement = resourceElements[3]?.querySelector('span');
    if (coinElement) {
      coinElement.textContent = `${state.coins || 0}`;
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
} 