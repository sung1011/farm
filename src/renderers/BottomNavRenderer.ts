import { GameState } from '../core/GameState';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 底部导航栏渲染器
 * 负责渲染游戏底部的导航栏
 */
export class BottomNavRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private bottomNavElement: HTMLElement | null = null;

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
    // 创建底部导航栏
    this.bottomNavElement = document.createElement('div');
    this.bottomNavElement.className = 'bottom-nav';
    this.bottomNavElement.id = DOMElementId.BOTTOM_NAV;

    // 构建底部导航栏内容
    this.bottomNavElement.innerHTML = `
      <div class="nav-btn">
        <div class="nav-icon">🌱</div>
        <span>种子</span>
      </div>
      <div class="nav-btn">
        <div class="nav-icon">🐕</div>
        <span>宠物</span>
      </div>
      <div class="nav-btn nav-btn-farm">
        <div class="nav-icon">🏡</div>
        <span>农场</span>
      </div>
      <div class="nav-btn">
        <div class="nav-icon">💊</div>
        <span>急救</span>
      </div>
      <div class="nav-btn">
        <div class="nav-icon">✨</div>
        <span>天赋</span>
      </div>
    `;

    // 将底部导航栏添加到文档中
    document.body.appendChild(this.bottomNavElement);

    // 添加导航按钮点击事件
    const navButtons = this.bottomNavElement.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.querySelector('span')?.textContent || '农场';
        this.changePage(page);
      });
    });
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听页面切换事件
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode: string }) => {
      this.updateActiveButton(data.mode);
    });
  }

  /**
   * 切换页面
   * @param page 页面名称
   */
  private changePage(page: string): void {
    // 更新游戏状态
    this.gameState.setActivePage(page);
    
    // 触发页面切换事件
    this.eventSystem.emit(GameEvents.GAME_MODE_CHANGED, { mode: page });
    
    // 更新UI
    this.updateActiveButton(page);
  }

  /**
   * 更新激活按钮
   * @param page 页面名称
   */
  private updateActiveButton(page: string): void {
    if (!this.bottomNavElement) return;
    
    // 移除所有按钮的激活状态
    const navButtons = this.bottomNavElement.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
      btn.classList.remove('active');
    });
    
    // 根据页面名称激活对应按钮
    navButtons.forEach(btn => {
      const btnText = btn.querySelector('span')?.textContent;
      if (btnText === page) {
        btn.classList.add('active');
      }
    });
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.updateActiveButton(this.gameState.activePage);
  }
} 