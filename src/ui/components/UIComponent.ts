/**
 * 基础UI组件类
 * 所有UI组件的基类，提供基本的创建、显示、隐藏和销毁功能
 */
export abstract class UIComponent {
  protected element: HTMLElement;

  /**
   * 构造函数
   * @param parent 父级DOM元素
   * @param className 可选的CSS类名
   */
  constructor(parent: HTMLElement, className?: string) {
    this.element = document.createElement('div');
    if (className) {
      this.element.className = className;
    }
    parent.appendChild(this.element);
  }

  /**
   * 渲染组件
   * 子类必须实现此方法
   * @param data 渲染所需的数据
   */
  render(data: any): void {
    // 默认实现，子类可以覆盖
    console.log('UIComponent: 默认render方法被调用，数据:', data);
  }

  /**
   * 显示组件
   */
  show(): void {
    console.log('UIComponent: show()方法调用，元素类名:', this.element.className);
    // 如果是beast-detail-container，需要显示其父容器
    if (this.element.className === 'beast-detail-container') {
      const wrapper = this.element.parentElement;
      if (wrapper && wrapper.className === 'beast-detail-wrapper') {
        wrapper.style.display = 'flex';
        console.log('UIComponent: 显示beast-detail-wrapper');
      }
    } else {
      this.element.style.display = 'block';
    }
    console.log('UIComponent: 显示完成，元素display:', this.element.style.display);
  }

  /**
   * 隐藏组件
   */
  hide(): void {
    // 如果是beast-detail-container，需要隐藏其父容器
    if (this.element.className === 'beast-detail-container') {
      const wrapper = this.element.parentElement;
      if (wrapper && wrapper.className === 'beast-detail-wrapper') {
        wrapper.style.display = 'none';
      }
    } else {
      this.element.style.display = 'none';
    }
  }

  /**
   * 从DOM中移除组件
   */
  remove(): void {
    this.element.remove();
  }

  /**
   * 获取组件的DOM元素
   */
  getElement(): HTMLElement {
    return this.element;
  }

  /**
   * 设置组件的CSS类
   * @param className CSS类名
   */
  setClassName(className: string): void {
    this.element.className = className;
  }

  /**
   * 添加CSS类
   * @param className 要添加的CSS类名
   */
  addClass(className: string): void {
    this.element.classList.add(className);
  }

  /**
   * 移除CSS类
   * @param className 要移除的CSS类名
   */
  removeClass(className: string): void {
    this.element.classList.remove(className);
  }

  /**
   * 设置组件的innerHTML
   * @param html HTML内容
   */
  setHTML(html: string): void {
    this.element.innerHTML = html;
  }

  /**
   * 设置组件的属性
   * @param name 属性名
   * @param value 属性值
   */
  setAttribute(name: string, value: string): void {
    this.element.setAttribute(name, value);
  }
}