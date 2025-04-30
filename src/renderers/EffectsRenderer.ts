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
    // 调试日志
    console.log('显示小爆炸特效', element);
    
    // 保存原始类名和内容
    const originalClassName = element.className;
    const originalContent = element.innerHTML;
    
    // 小爆炸特效
    const smallExplosion = document.createElement('div');
    smallExplosion.className = 'small-explosion';
    smallExplosion.style.position = 'absolute';
    smallExplosion.style.left = '0';
    smallExplosion.style.top = '0';
    smallExplosion.style.width = '100%';
    smallExplosion.style.height = '100%';
    smallExplosion.style.animation = 'fadeOut 1.5s forwards';
    smallExplosion.style.backgroundColor = 'rgba(255, 117, 26, 0.7)'; // 加深橙色
    smallExplosion.style.borderRadius = '5px';
    smallExplosion.style.zIndex = '5';
    smallExplosion.style.display = 'flex';
    smallExplosion.style.justifyContent = 'center';
    smallExplosion.style.alignItems = 'center';
    element.appendChild(smallExplosion);
    
    // 添加爆炸文字
    const text = document.createElement('div');
    text.textContent = '💥';
    text.style.fontSize = '16px';
    text.style.position = 'absolute';
    text.style.zIndex = '6';
    text.style.animation = 'pulse 1s forwards';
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
    
    // 清空内容并保存样式
    const originalClassName = element.className;
    const originalContent = element.innerHTML;
    element.innerHTML = '';
    
    // 大爆炸特效容器
    const explosionContainer = document.createElement('div');
    explosionContainer.style.position = 'absolute';
    explosionContainer.style.left = '0';
    explosionContainer.style.top = '0';
    explosionContainer.style.width = '100%';
    explosionContainer.style.height = '100%';
    explosionContainer.style.display = 'flex';
    explosionContainer.style.justifyContent = 'center';
    explosionContainer.style.alignItems = 'center';
    explosionContainer.style.zIndex = '100';
    element.appendChild(explosionContainer);
    
    // 爆炸效果
    const explosion = document.createElement('div');
    explosion.className = 'big-explosion';
    explosion.style.position = 'absolute';
    explosion.style.width = '150%';
    explosion.style.height = '150%';
    explosion.style.backgroundColor = 'rgba(255, 87, 34, 0.9)'; // 更不透明的橙红色
    explosion.style.borderRadius = '50%';
    explosion.style.boxShadow = '0 0 30px 15px rgba(255, 87, 34, 0.8)';
    explosion.style.animation = 'explosion 2s forwards';
    explosion.style.zIndex = '200';
    explosionContainer.appendChild(explosion);
    
    // 爆炸光芒效果
    const rays = document.createElement('div');
    rays.className = 'explosion-rays';
    rays.style.position = 'absolute';
    rays.style.width = '140%';
    rays.style.height = '140%';
    rays.style.backgroundImage = 'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)';
    rays.style.borderRadius = '50%';
    rays.style.animation = 'pulse 1.5s forwards';
    rays.style.zIndex = '150';
    explosionContainer.appendChild(rays);
    
    // 添加爆炸文字
    const text = document.createElement('div');
    text.textContent = '💥';
    text.style.fontSize = '32px';
    text.style.position = 'absolute';
    text.style.zIndex = '250';
    text.style.animation = 'pulse 1.5s forwards';
    explosionContainer.appendChild(text);
    
    // 创建额外的爆炸粒子
    for (let i = 0; i < 8; i++) {
      const particle = document.createElement('div');
      particle.className = 'explosion-particle';
      particle.style.position = 'absolute';
      particle.style.width = '15px';
      particle.style.height = '15px';
      particle.style.backgroundColor = '#FF5722';
      particle.style.borderRadius = '50%';
      particle.style.zIndex = '220';
      
      // 随机位置和动画
      const angle = Math.random() * Math.PI * 2;
      const distance = 20 + Math.random() * 40;
      particle.style.left = `calc(50% + ${Math.cos(angle) * distance}px)`;
      particle.style.top = `calc(50% + ${Math.sin(angle) * distance}px)`;
      
      // 设置动画
      particle.style.animation = `fadeOut ${1 + Math.random()}s forwards`;
      particle.style.transform = `scale(${0.5 + Math.random()})`;
      
      explosionContainer.appendChild(particle);
    }
    
    // 清理特效
    setTimeout(() => {
      if (element.contains(explosionContainer)) {
        element.removeChild(explosionContainer);
        // 恢复到"空地"样式
        element.className = 'plot plot-empty';
      }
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