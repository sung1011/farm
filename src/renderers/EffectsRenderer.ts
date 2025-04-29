/**
 * 特效渲染器
 * 负责处理游戏中各种视觉特效的渲染
 */
export class EffectsRenderer {
  /**
   * 显示浇水特效
   * @param element 目标元素
   */
  public showWaterEffect(element: HTMLElement): void {
    const waterEffect = document.createElement('div');
    waterEffect.className = 'water-effect';
    waterEffect.style.position = 'absolute';
    waterEffect.style.animation = 'fadeOut 1s forwards';
    element.appendChild(waterEffect);
    
    setTimeout(() => {
      if (element.contains(waterEffect)) {
        element.removeChild(waterEffect);
      }
    }, 1000);
  }

  /**
   * 显示收获特效
   * @param element 目标元素
   * @param text 特效文本
   */
  public showHarvestEffect(element: HTMLElement, text: string): void {
    const harvestEffect = document.createElement('div');
    harvestEffect.className = 'harvest-effect';
    harvestEffect.textContent = text;
    harvestEffect.style.position = 'absolute';
    harvestEffect.style.animation = 'floatUp 1.5s forwards';
    harvestEffect.style.color = '#fbbf24';
    harvestEffect.style.fontWeight = 'bold';
    element.appendChild(harvestEffect);
    
    setTimeout(() => {
      if (element.contains(harvestEffect)) {
        element.removeChild(harvestEffect);
      }
    }, 1500);
  }

  /**
   * 显示通用特效
   * @param element 目标元素
   * @param text 特效文本
   * @param color 特效颜色
   * @param className 特效类名
   */
  public showEffect(element: HTMLElement, text: string, color: string, className: string): void {
    const effect = document.createElement('div');
    effect.className = className;
    effect.textContent = text;
    effect.style.position = 'absolute';
    effect.style.animation = 'fadeOut 1s forwards';
    effect.style.color = color;
    effect.style.fontWeight = 'bold';
    element.appendChild(effect);
    
    setTimeout(() => {
      if (element.contains(effect)) {
        element.removeChild(effect);
      }
    }, 1000);
  }

  /**
   * 显示小爆炸特效
   * @param element 目标元素
   */
  public showSmallExplosion(element: HTMLElement): void {
    // 更新UI - 清空内容并设置空地样式
    element.innerHTML = '';
    element.className = 'plot plot-empty';
    
    // 爆炸特效
    const smallExplosion = document.createElement('div');
    smallExplosion.className = 'small-explosion';
    smallExplosion.style.position = 'absolute';
    smallExplosion.style.animation = 'fadeOut 1s forwards';
    element.appendChild(smallExplosion);
    
    setTimeout(() => {
      if (element.contains(smallExplosion)) {
        element.removeChild(smallExplosion);
      }
    }, 1000);
  }

  /**
   * 炸弹倒计时
   * @param bombElement 炸弹DOM元素
   * @param seconds 倒计时秒数
   * @param callback 倒计时结束回调
   */
  public startBombCountdown(bombElement: HTMLElement, seconds: number, callback: () => void): void {
    let countdown = seconds;
    
    // 显示倒计时
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown';
    countdownElement.textContent = countdown.toString();
    countdownElement.style.position = 'absolute';
    countdownElement.style.fontSize = '20px';
    countdownElement.style.fontWeight = 'bold';
    bombElement.appendChild(countdownElement);
    
    // 倒计时定时器
    const timer = setInterval(() => {
      countdown--;
      
      if (countdown <= 0) {
        // 爆炸
        clearInterval(timer);
        
        // 爆炸特效
        const explosionEffect = document.createElement('div');
        explosionEffect.className = 'explosion-effect';
        explosionEffect.style.position = 'absolute';
        explosionEffect.style.fontSize = '30px';
        explosionEffect.style.animation = 'explosion 1s forwards';
        bombElement.appendChild(explosionEffect);
        
        setTimeout(() => {
          if (bombElement.contains(explosionEffect)) {
            bombElement.removeChild(explosionEffect);
          }
          
          // 执行回调
          callback();
        }, 1000);
      } else {
        // 更新倒计时显示
        countdownElement.textContent = countdown.toString();
      }
    }, 1000);
  }

  /**
   * 生成Boss特效
   */
  public spawnBoss(): void {
    // 创建一个新的野兽元素
    const boss = document.createElement('div');
    boss.className = 'beast boss';
    boss.style.fontSize = '28px';
    boss.style.left = '50%';
    boss.style.top = '50%';
    
    // 添加到游戏区域
    document.querySelector('.main-content')?.appendChild(boss);
  }
} 