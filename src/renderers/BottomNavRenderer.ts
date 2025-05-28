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
    
    // 初始化Feather图标
    this.initializeFeatherIcons();
  }

  /**
   * 创建底部导航栏内容
   */
  private createBottomNavContent(): void {
    if (!this.bottomNavElement) return;
    
    // 定义导航按钮 - 使用Feather图标
    const navItems = [
      { icon: 'seed', iconName: 'aperture', text: '种子', page: 'seed' },
      { icon: 'pet', iconName: 'heart', text: '宠物', page: 'pet' },
      { icon: 'farm', iconName: 'home', text: '农场', page: 'farm', isMain: true },
      { icon: 'rescue', iconName: 'plus-circle', text: '治疗', page: 'rescue' },
      { icon: 'talent', iconName: 'star', text: '天赋', page: 'talent' }
    ];
    
    // 清空导航按钮数组
    this.navButtons = [];
    
    // 创建各个导航按钮
    navItems.forEach((item) => {
      const navBtn = document.createElement('button');
      navBtn.className = `nav-btn${item.isMain ? ' nav-btn-farm ghibli-shadow' : ''}`;
      navBtn.setAttribute('data-page', item.page);
      navBtn.setAttribute('data-animate', 'true');
      
      navBtn.innerHTML = `
        <div class="nav-icon">
          <i data-feather="${item.iconName}"></i>
        </div>
        <span>${item.text}</span>
      `;
      
      // 添加点击事件
      navBtn.addEventListener('click', () => {
        // 添加点击动画效果
        navBtn.classList.add('animate__animated', 'animate__pulse');
        setTimeout(() => {
          navBtn.classList.remove('animate__animated', 'animate__pulse');
        }, 600);
        
        this.changePage(item.page);
      });
      
      // 添加触摸反馈（如果支持）
      if ('vibrate' in navigator) {
        navBtn.addEventListener('touchstart', () => {
          navigator.vibrate(10); // 轻微震动反馈
        });
      }
      
      this.bottomNavElement?.appendChild(navBtn);
      this.navButtons.push(navBtn);
    });
    
    // 初始化Feather图标
    this.initializeFeatherIcons();
    
    // 添加加载动画
    this.addLoadingAnimation();
    
    // 触发增强功能
    this.triggerEnhancedFeatures();
    
    // 添加性能监听
    this.addPerformanceMonitoring();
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
    
    let targetBtn: HTMLElement | null = null;
    
    // 移除所有按钮的激活状态
    this.navButtons.forEach(btn => {
      btn.classList.remove('active');
    });
    
    // 根据页面名称激活对应按钮
    this.navButtons.forEach(btn => {
      const btnPage = btn.getAttribute('data-page');
      if (btnPage === page) {
        btn.classList.add('active');
        targetBtn = btn;
      }
    });
    
    // 添加页面切换动画
    if (targetBtn) {
      this.addPageSwitchAnimation(targetBtn);
    }
    
    // 重新初始化Feather图标（确保图标正确渲染）
    this.initializeFeatherIcons();
  }

  /**
   * 初始化Feather图标
   */
  private initializeFeatherIcons(): void {
    // 检查Feather是否已加载
    if (typeof (window as any).feather !== 'undefined') {
      (window as any).feather.replace();
    } else {
      // 如果Feather还未加载，等待一段时间后重试
      setTimeout(() => {
        if (typeof (window as any).feather !== 'undefined') {
          (window as any).feather.replace();
        }
      }, 100);
    }
  }

  /**
   * 添加加载动画
   */
  private addLoadingAnimation(): void {
    if (!this.bottomNavElement) return;
    
    // 添加加载类
    this.bottomNavElement.classList.add('loading');
    
    // 为每个按钮添加入场动画延迟
    this.navButtons.forEach((btn, index) => {
      btn.style.animationDelay = `${index * 0.1}s`;
    });
    
    // 动画完成后移除加载类
    setTimeout(() => {
      this.bottomNavElement?.classList.remove('loading');
      this.navButtons.forEach(btn => {
        btn.style.animationDelay = '';
      });
    }, 1000);
  }

  /**
   * 添加页面切换动画
   */
  private addPageSwitchAnimation(targetBtn: HTMLElement): void {
    // 为当前激活的按钮添加缩放动画
    targetBtn.classList.add('animate__animated', 'animate__bounceIn');
    
    // 为其他按钮添加轻微的摇摆动画
    this.navButtons.forEach(btn => {
      if (btn !== targetBtn && !btn.classList.contains('nav-btn-farm')) {
        btn.classList.add('animate__animated', 'animate__headShake');
        setTimeout(() => {
          btn.classList.remove('animate__animated', 'animate__headShake');
        }, 800);
      }
    });
    
    setTimeout(() => {
      targetBtn.classList.remove('animate__animated', 'animate__bounceIn');
    }, 800);
  }

  /**
   * 触发增强功能
   */
  private triggerEnhancedFeatures(): void {
    // 触发增强器重新扫描新的按钮
    if ((window as any).BottomNavEnhancer) {
      const enhancer = new (window as any).BottomNavEnhancer();
      enhancer.enhanceNavButtons(this.bottomNavElement);
    }
  }

  /**
   * 添加性能监听
   */
  private addPerformanceMonitoring(): void {
    // 监听按钮点击性能
    this.navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const start = performance.now();
        
        requestAnimationFrame(() => {
          const end = performance.now();
          const duration = end - start;
          
          // 如果动画响应时间超过16ms，记录警告
          if (duration > 16) {
            console.warn(`导航按钮动画响应时间过长: ${duration.toFixed(2)}ms`);
          }
        });
      });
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