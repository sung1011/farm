import { GameState } from '../core/GameState';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 顶部信息栏渲染器
 * 负责渲染游戏顶部的信息栏，包括玩家信息和资源显示
 */
export class TopBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private topBarElement: HTMLElement | null = null;
  private messageButtonElement: HTMLElement | null = null;
  private isMessageContainerVisible: boolean = false;

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   */
  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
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
    // 获取主容器
    const mainContent = document.querySelector('.main-content');
    if (!mainContent) {
      console.error('找不到主内容区域元素');
      return;
    }

    // 创建顶部信息栏
    this.topBarElement = document.createElement('div');
    this.topBarElement.className = 'top-bar';
    this.topBarElement.id = DOMElementId.TOP_BAR;

    // 构建顶部栏内容
    this.topBarElement.innerHTML = `
      <div class="player-info">
        <div class="player-avatar">农</div>
        <span>农场主</span>
      </div>
      <div class="resources" id="${DOMElementId.RESOURCES_PANEL}">
        <div class="resource">
          <div class="resource-icon">👨‍🌾</div>
          <span>${this.gameState.getAvailableFarmers()}/${this.gameState.farmers.length}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">💧</div>
          <span>${this.gameState.water}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">🌱</div>
          <span>${this.gameState.seeds}</span>
        </div>
        <div class="resource">
          <div class="resource-icon">💰</div>
          <span>${this.gameState.coins}</span>
        </div>
      </div>
      <div class="top-right-buttons">
        <div class="message-btn" id="messageButton">📨</div>
        <div class="settings-btn">⚙️</div>
      </div>
    `;

    // 将顶部栏插入到文档中，放在主内容区域之前
    document.body.insertBefore(this.topBarElement, mainContent);

    // 添加样式
    const style = document.createElement('style');
    style.textContent = `
      .top-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        background-color: rgba(255, 255, 255, 0.9);
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        position: sticky;
        top: 0;
        z-index: 100;
      }
      
      .player-info {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .player-avatar {
        width: 32px;
        height: 32px;
        background-color: #4a90e2;
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
      }
      
      .resources {
        display: flex;
        gap: 15px;
      }
      
      .resource {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      
      .resource-icon {
        font-size: 18px;
      }
      
      .top-right-buttons {
        display: flex;
        gap: 10px;
      }
      
      .message-btn, .settings-btn {
        font-size: 20px;
        cursor: pointer;
        transition: transform 0.2s ease;
      }
      
      .message-btn:hover, .settings-btn:hover {
        transform: scale(1.1);
      }
      
      .message-btn.has-new {
        animation: pulse 2s infinite;
        position: relative;
      }
      
      .message-btn.has-new::after {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        width: 8px;
        height: 8px;
        background-color: #FF5722;
        border-radius: 50%;
      }
      
      @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.1); }
        100% { transform: scale(1); }
      }
      
      .messages-container {
        display: none;
      }
      
      .messages-container.visible {
        display: flex;
      }
    `;
    document.head.appendChild(style);

    // 获取并设置消息按钮
    this.messageButtonElement = document.getElementById('messageButton');
    if (this.messageButtonElement) {
      this.messageButtonElement.addEventListener('click', this.toggleMessageContainer.bind(this));
    }

    // 初始渲染
    this.update();
  }

  /**
   * 切换消息容器的显示状态
   */
  private toggleMessageContainer(): void {
    const messagesContainer = document.getElementById('messagesContainer');
    if (messagesContainer) {
      this.isMessageContainerVisible = !this.isMessageContainerVisible;
      if (this.isMessageContainerVisible) {
        messagesContainer.classList.add('visible');
        if (this.messageButtonElement) {
          this.messageButtonElement.classList.remove('has-new');
        }
      } else {
        messagesContainer.classList.remove('visible');
      }
    }
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听资源变化事件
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
    
    // 监听新消息事件，添加新消息提示
    this.eventSystem.on('message:new', () => {
      if (this.messageButtonElement && !this.isMessageContainerVisible) {
        this.messageButtonElement.classList.add('has-new');
      }
    });
    
    // 监听清除所有消息事件
    this.eventSystem.on('message:clear', () => {
      if (this.messageButtonElement) {
        this.messageButtonElement.classList.remove('has-new');
      }
    });
  }

  /**
   * 更新顶部信息栏显示
   */
  public update(): void {
    if (!this.topBarElement) return;

    // 更新资源显示
    const resourcesPanel = this.topBarElement.querySelector(`#${DOMElementId.RESOURCES_PANEL}`);
    if (resourcesPanel) {
      const resourceElements = resourcesPanel.querySelectorAll('.resource span');
      if (resourceElements.length >= 4) {
        // 更新农民数量
        resourceElements[0].textContent = `${this.gameState.getAvailableFarmers()}/${this.gameState.farmers.length}`;
        
        // 更新水量
        resourceElements[1].textContent = `${this.gameState.water}`;
        
        // 更新种子数量
        resourceElements[2].textContent = `${this.gameState.seeds}`;
        
        // 更新金币
        resourceElements[3].textContent = `${this.gameState.coins}`;
      }
    }

    // 更新玩家信息（如果有变化）
    const playerNameElement = this.topBarElement.querySelector('.player-info span');
    if (playerNameElement) {
      playerNameElement.textContent = '农场主';
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
} 