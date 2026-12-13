import { UIComponent } from './UIComponent';

interface HealthBarData {
  current: number;
  max: number;
}

/**
 * 生命值条组件
 * 用于显示实体的当前生命值和最大生命值
 */
export class HealthBar extends UIComponent {
  constructor(parent: HTMLElement) {
    super(parent, 'health-bar');
    
    // 创建内部结构
    this.element.innerHTML = `
      <div class="health-bar-fill"></div>
      <div class="health-bar-text"></div>
    `;
  }
  
  /**
   * 渲染生命值条
   * @param data 包含当前生命值和最大生命值的数据对象
   */
  render(data: HealthBarData): void {
    const fillElement = this.element.querySelector('.health-bar-fill') as HTMLElement;
    const textElement = this.element.querySelector('.health-bar-text') as HTMLElement;
    
    if (!fillElement || !textElement) {
      console.error('Health bar elements not found');
      return;
    }
    
    const percent = (data.current / data.max) * 100;
    fillElement.style.width = `${percent}%`;
    textElement.textContent = `${Math.round(data.current)}/${Math.round(data.max)}`;
    
    // 根据血量百分比改变颜色
    if (percent < 25) {
      fillElement.style.backgroundColor = 'red';
    } else if (percent < 50) {
      fillElement.style.backgroundColor = 'orange';
    } else {
      fillElement.style.backgroundColor = 'green';
    }
  }
  
  /**
   * 更新生命值
   * @param current 当前生命值
   * @param max 最大生命值
   */
  update(current: number, max: number): void {
    this.render({ current, max });
  }
} 