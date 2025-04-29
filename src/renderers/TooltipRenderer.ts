/**
 * 提示渲染器
 * 负责处理工具提示和全局消息的渲染
 */
export class TooltipRenderer {
  /**
   * 显示工具提示
   * @param element 元素
   * @param message 消息
   */
  public showTooltip(element: HTMLElement, message: string): void {
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = message;
    
    // 定位到元素中心
    const rect = element.getBoundingClientRect();
    tooltip.style.left = rect.left + rect.width / 2 + 'px';
    tooltip.style.top = rect.top - 30 + 'px';
    tooltip.style.transform = 'translateX(-50%)';
    
    document.body.appendChild(tooltip);
    
    // 显示提示
    setTimeout(() => {
      tooltip.style.opacity = '1';
    }, 10);
    
    // 2秒后隐藏
    setTimeout(() => {
      tooltip.style.opacity = '0';
      
      // 移除元素
      setTimeout(() => {
        if (document.body.contains(tooltip)) {
          document.body.removeChild(tooltip);
        }
      }, 300);
    }, 2000);
  }
  
  /**
   * 显示全局消息
   * @param message 消息
   */
  public showMessage(message: string): void {
    const messageElement = document.createElement('div');
    messageElement.className = 'global-message';
    messageElement.textContent = message;
    messageElement.style.position = 'fixed';
    messageElement.style.top = '50%';
    messageElement.style.left = '50%';
    messageElement.style.transform = 'translate(-50%, -50%)';
    messageElement.style.backgroundColor = 'rgba(0,0,0,0.8)';
    messageElement.style.color = 'white';
    messageElement.style.padding = '15px 20px';
    messageElement.style.borderRadius = '8px';
    messageElement.style.zIndex = '100';
    messageElement.style.animation = 'fadeInOut 3s forwards';
    
    document.body.appendChild(messageElement);
    
    // 3秒后移除
    setTimeout(() => {
      if (document.body.contains(messageElement)) {
        document.body.removeChild(messageElement);
      }
    }, 3000);
  }
} 