import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 底部导航栏渲染器
 * 负责渲染游戏底部的导航栏
 */
export class BottomNavRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private bottomNavElement: HTMLElement | null = null;
  private navButtons: HTMLElement[] = [];
  private activePage: string = 'farm';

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
      // 给予DOM元素足够的时间加载
      setTimeout(() => {
        this.initializeDOM();
      }, 100);
    }

    // 设置事件监听器
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    console.log('BottomNavRenderer: 初始化DOM');
    
    // 尝试获取已存在的底部导航栏，先通过ID，再通过类名
    this.bottomNavElement = document.getElementById('bottom-nav') || document.querySelector('.bottom-nav');

    if (!this.bottomNavElement) {
      console.log('BottomNavRenderer: 创建新的底部导航栏');
      
      // 创建底部导航栏
      this.bottomNavElement = document.createElement('div');
      this.bottomNavElement.className = 'bottom-nav';
      this.bottomNavElement.id = DOMElementId.BOTTOM_NAV;

      // 构建底部导航栏内容
      this.createBottomNavContent();

      // 将底部导航栏添加到文档中
      document.body.appendChild(this.bottomNavElement);
      
      console.log('BottomNavRenderer: 底部导航栏已添加到文档');
    } else {
      console.log('BottomNavRenderer: 底部导航栏已存在，更新内容', this.bottomNavElement);
      
      // 获取已有的导航按钮
      const buttons = this.bottomNavElement.querySelectorAll('.nav-btn');
      this.navButtons = Array.from(buttons) as HTMLElement[];
      
      // 为每个按钮添加事件监听器
      this.navButtons.forEach(btn => {
        // 清除现有事件监听器（通过克隆替换）
        const newBtn = btn.cloneNode(true) as HTMLElement;
        if (btn.parentNode) {
          btn.parentNode.replaceChild(newBtn, btn);
        }
        
        // 添加新的事件监听器
        const page = newBtn.getAttribute('data-page') || 'farm';
        newBtn.addEventListener('click', () => {
          console.log(`导航按钮点击: ${page}`);
          this.changePage(page);
        });
        
        // 更新引用
        const index = this.navButtons.indexOf(btn);
        if (index !== -1) {
          this.navButtons[index] = newBtn;
        } else {
          this.navButtons.push(newBtn);
        }
      });
    }

    // 默认激活农场按钮
    this.updateActiveButton('farm');
  }

  /**
   * 创建底部导航栏内容
   */
  private createBottomNavContent(): void {
    if (!this.bottomNavElement) return;
    
    // 定义导航按钮
    const navItems = [
      { icon: '🌱', text: '种子', page: 'seed' },
      { icon: '🐕', text: '宠物', page: 'pet' },
      { icon: '🏡', text: '农场', page: 'farm', isMain: true },
      { icon: '💊', text: '急救', page: 'rescue' },
      { icon: '✨', text: '天赋', page: 'talent' }
    ];
    
    // 清空导航按钮数组
    this.navButtons = [];
    
    // 创建各个导航按钮
    navItems.forEach(item => {
      const navBtn = document.createElement('button');
      navBtn.className = `nav-btn${item.isMain ? ' nav-btn-farm ghibli-shadow' : ''}`;
      navBtn.setAttribute('data-page', item.page);
      
      navBtn.innerHTML = `
        <div class="nav-icon">${item.icon}</div>
        <span>${item.text}</span>
      `;
      
      // 添加点击事件
      navBtn.addEventListener('click', () => {
        this.changePage(item.page);
      });
      
      this.bottomNavElement?.appendChild(navBtn);
      this.navButtons.push(navBtn);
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
    console.log(`切换页面到: ${page}`);
    
    // 更新当前页面
    this.activePage = page;
    
    // 更新存储中的活动页面
    const state = this.store.getState();
    if (state) {
      // 构建状态更新对象
      const update = {...state, activePage: page};
      // 使用setState方法更新状态
      this.store.setState(update);
    }
    
    // 处理侧面板切换
    this.handlePanelSwitch(page);
    
    // 触发页面切换事件
    this.eventSystem.emit(GameEvents.GAME_MODE_CHANGED, { mode: page });
    
    // 更新UI
    this.updateActiveButton(page);
  }
  
  /**
   * 处理侧面板切换
   * @param page 页面名称
   */
  private handlePanelSwitch(page: string): void {
    // 隐藏所有侧面板
    const allPanels = document.querySelectorAll('.side-panel');
    allPanels.forEach(panel => {
      panel.classList.remove('show');
    });
    
    // 如果不是'farm'页面，则显示对应的侧面板
    if (page !== 'farm') {
      // 映射页面名称到面板ID
      const panelMap: Record<string, string> = {
        'seed': 'seedPanel',
        'pet': 'petPanel',
        'rescue': 'rescuePanel',
        'talent': 'talentPanel'
      };
      
      const panelId = panelMap[page];
      if (panelId) {
        const panel = document.getElementById(panelId);
        if (panel) {
          console.log(`显示面板: ${panelId}`);
          panel.classList.add('show');
        } else {
          console.warn(`找不到面板元素: ${panelId}`);
        }
      }
    } else {
      console.log('显示农场页面');
    }
  }

  /**
   * 更新激活按钮
   * @param page 页面名称
   */
  private updateActiveButton(page: string): void {
    if (this.navButtons.length === 0) return;
    
    // 移除所有按钮的激活状态
    this.navButtons.forEach(btn => {
      btn.classList.remove('active');
    });
    
    // 根据页面名称激活对应按钮
    this.navButtons.forEach(btn => {
      const btnPage = btn.getAttribute('data-page');
      if (btnPage === page) {
        btn.classList.add('active');
      }
    });
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    const state = this.store.getState();
    const activePage = state ? state.activePage || 'farm' : 'farm';
    this.updateActiveButton(activePage);
  }
} 