/**
 * 导航渲染器
 * 负责渲染导航按钮状态
 */
export class NavigationRenderer {
  private elements: {
    navButtons: NodeListOf<HTMLElement>;
  };
  
  /**
   * 构造函数
   */
  constructor() {
    // 获取UI元素
    this.elements = {
      navButtons: document.querySelectorAll('.nav-btn')
    };
  }
  
  /**
   * 更新导航按钮状态
   * @param activePage 当前激活的页面
   */
  public updateNavButtons(activePage: string): void {
    this.elements.navButtons.forEach(btn => {
      const btnPage = btn.querySelector('span')?.textContent || '';
      if (btnPage === activePage) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }
} 