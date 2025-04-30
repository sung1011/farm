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
    
    // 添加生命值增加提示
    const healthEffect = document.createElement('div');
    healthEffect.className = 'health-effect';
    healthEffect.textContent = '+10 ❤️';
    healthEffect.style.position = 'absolute';
    healthEffect.style.animation = 'floatUp 1.5s forwards';
    healthEffect.style.color = '#ef4444';
    healthEffect.style.fontWeight = 'bold';
    healthEffect.style.zIndex = '10';
    element.appendChild(healthEffect);
    
    setTimeout(() => {
      if (element.contains(waterEffect)) {
        element.removeChild(waterEffect);
      }
      if (element.contains(healthEffect)) {
        element.removeChild(healthEffect);
      }
    }, 1500);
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
    // 调试日志
    console.log('显示小爆炸特效', element);
    
    // 保存原始类名和内容
    const originalClassName = element.className;
    const originalContent = element.innerHTML;
    
    // 小爆炸特效
    const smallExplosion = document.createElement('div');
    smallExplosion.className = 'small-explosion';
    element.appendChild(smallExplosion);
    
    // 添加爆炸文字
    const text = document.createElement('div');
    text.textContent = '💥';
    text.style.fontSize = '16px';
    text.style.position = 'absolute';
    text.style.top = '50%';
    text.style.left = '50%';
    text.style.transform = 'translate(-50%, -50%)';
    text.style.zIndex = '6';
    smallExplosion.appendChild(text);
    
    setTimeout(() => {
      if (element.contains(smallExplosion)) {
        element.removeChild(smallExplosion);
      }
    }, 1500);
  }

  /**
   * 显示大爆炸特效
   * @param element 目标元素
   */
  public showBigExplosion(element: HTMLElement): void {
    // 调试日志
    console.log('显示大爆炸特效', element);
    
    // 保存原始内容
    const originalContent = element.innerHTML;
    
    // 清空现有内容以避免冲突
    element.innerHTML = '';
    
    // 大爆炸特效
    const explosion = document.createElement('div');
    explosion.className = 'big-explosion';
    element.appendChild(explosion);
    
    // 添加爆炸光线
    const rays = document.createElement('div');
    rays.className = 'explosion-rays';
    element.appendChild(rays);
    
    // 添加爆炸文字
    const text = document.createElement('div');
    text.textContent = '💥';
    text.style.fontSize = '32px';
    text.style.position = 'absolute';
    text.style.top = '50%';
    text.style.left = '50%';
    text.style.transform = 'translate(-50%, -50%)';
    text.style.zIndex = '250';
    element.appendChild(text);
    
    // 创建额外的爆炸粒子
    for (let i = 0; i < 8; i++) {
      const particle = document.createElement('div');
      particle.className = 'explosion-particle';
      
      // 随机位置和动画
      const angle = Math.random() * Math.PI * 2;
      const distance = 20 + Math.random() * 40;
      particle.style.left = `calc(50% + ${Math.cos(angle) * distance}px)`;
      particle.style.top = `calc(50% + ${Math.sin(angle) * distance}px)`;
      
      // 设置动画
      particle.style.transform = `scale(${0.5 + Math.random()})`;
      
      element.appendChild(particle);
    }
    
    // 添加全局震动效果
    document.body.classList.add('shake');
    setTimeout(() => {
      document.body.classList.remove('shake');
    }, 500);
    
    // 清理特效并恢复地块状态
    setTimeout(() => {
      element.innerHTML = '';
      // 恢复到"空地"样式
      element.className = 'plot plot-empty';
    }, 2000);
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