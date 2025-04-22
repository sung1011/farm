import { UIComponent } from './UIComponent';

interface ButtonOptions {
  text: string;
  icon?: string;
  className?: string;
  disabled?: boolean;
  onClick?: (event: MouseEvent) => void;
}

/**
 * 按钮组件
 * 用于创建可交互的按钮元素
 */
export class Button extends UIComponent {
  private clickHandler: ((event: MouseEvent) => void) | null = null;
  
  /**
   * 构造函数
   * @param parent 父级DOM元素
   * @param options 按钮配置选项
   */
  constructor(parent: HTMLElement, options: ButtonOptions) {
    super(parent, options.className || 'button');
    
    // 创建按钮元素，替换默认的div
    const button = document.createElement('button');
    this.element.replaceWith(button);
    this.element = button;
    
    if (options.className) {
      this.element.className = options.className;
    } else {
      this.element.className = 'button';
    }
    
    // 设置按钮内容
    let buttonContent = '';
    if (options.icon) {
      buttonContent += `<span class="button-icon">${options.icon}</span>`;
    }
    buttonContent += `<span class="button-text">${options.text}</span>`;
    this.element.innerHTML = buttonContent;
    
    // 设置禁用状态
    if (options.disabled) {
      this.disable();
    }
    
    // 设置点击事件处理函数
    if (options.onClick) {
      this.onClick(options.onClick);
    }
  }
  
  /**
   * 渲染按钮
   * @param data 包含text和icon的数据对象
   */
  render(data: { text?: string; icon?: string; disabled?: boolean }): void {
    if (data.text !== undefined) {
      const textElement = this.element.querySelector('.button-text');
      if (textElement) {
        textElement.textContent = data.text;
      }
    }
    
    if (data.icon !== undefined) {
      let iconElement = this.element.querySelector('.button-icon');
      if (iconElement) {
        iconElement.textContent = data.icon;
      } else {
        // 如果之前没有图标，需要创建并添加到按钮的开头
        iconElement = document.createElement('span');
        iconElement.className = 'button-icon';
        iconElement.textContent = data.icon;
        this.element.insertBefore(iconElement, this.element.firstChild);
      }
    }
    
    if (data.disabled !== undefined) {
      if (data.disabled) {
        this.disable();
      } else {
        this.enable();
      }
    }
  }
  
  /**
   * 设置按钮文本
   * @param text 按钮文本
   */
  setText(text: string): void {
    const textElement = this.element.querySelector('.button-text');
    if (textElement) {
      textElement.textContent = text;
    } else {
      const span = document.createElement('span');
      span.className = 'button-text';
      span.textContent = text;
      this.element.appendChild(span);
    }
  }
  
  /**
   * 设置按钮图标
   * @param icon 按钮图标
   */
  setIcon(icon: string): void {
    let iconElement = this.element.querySelector('.button-icon');
    if (iconElement) {
      iconElement.textContent = icon;
    } else {
      iconElement = document.createElement('span');
      iconElement.className = 'button-icon';
      iconElement.textContent = icon;
      this.element.insertBefore(iconElement, this.element.firstChild);
    }
  }
  
  /**
   * 设置点击事件处理函数
   * @param handler 点击事件处理函数
   */
  onClick(handler: (event: MouseEvent) => void): void {
    // 如果已经有处理函数，先移除
    if (this.clickHandler) {
      this.element.removeEventListener('click', this.clickHandler);
    }
    
    this.clickHandler = handler;
    this.element.addEventListener('click', this.clickHandler);
  }
  
  /**
   * 禁用按钮
   */
  disable(): void {
    (this.element as HTMLButtonElement).disabled = true;
    this.element.classList.add('disabled');
  }
  
  /**
   * 启用按钮
   */
  enable(): void {
    (this.element as HTMLButtonElement).disabled = false;
    this.element.classList.remove('disabled');
  }
  
  /**
   * 检查按钮是否被禁用
   * @returns 禁用状态
   */
  isDisabled(): boolean {
    return (this.element as HTMLButtonElement).disabled;
  }
} 