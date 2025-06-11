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

  /**
   * 显示野兽目标选择特效
   * 在被野兽选为目标的地块上显示明显的视觉效果，使用野兽头像作为指示器
   * @param element 目标元素（地块）
   * @param beastType 野兽类型（可选，用于显示不同野兽的特效）
   */
  public showTargetSelectedEffect(element: HTMLElement, beastType?: string): void {
    // 移除可能已存在的目标特效
    const existingTargets = element.querySelectorAll('.beast-target-effect');
    existingTargets.forEach(target => {
      element.removeChild(target);
    });

    // 创建目标选择特效容器
    const targetEffect = document.createElement('div');
    targetEffect.className = 'beast-target-effect';
    targetEffect.style.position = 'absolute';
    targetEffect.style.top = '0';
    targetEffect.style.left = '0';
    targetEffect.style.width = '100%';
    targetEffect.style.height = '100%';
    targetEffect.style.pointerEvents = 'none'; // 确保不会阻止点击事件
    targetEffect.style.zIndex = '5';

    // 获取野兽图标和名称
    const beastIcon = this.getBeastIcon(beastType);
    const beastName = this.getBeastName(beastType);

    // 创建红色边框
    const border = document.createElement('div');
    border.style.position = 'absolute';
    border.style.top = '0';
    border.style.left = '0';
    border.style.width = '100%';
    border.style.height = '100%';
    border.style.border = '3px solid red';
    border.style.boxSizing = 'border-box';
    border.style.animation = 'pulse 1.5s infinite';
    targetEffect.appendChild(border);

    // 创建野兽头像容器
    const beastAvatarContainer = document.createElement('div');
    beastAvatarContainer.className = 'beast-avatar-container';
    beastAvatarContainer.style.position = 'absolute';
    beastAvatarContainer.style.top = '5px';
    beastAvatarContainer.style.right = '5px';
    beastAvatarContainer.style.animation = 'bounce 1s infinite';
    beastAvatarContainer.style.zIndex = '6';
    beastAvatarContainer.style.display = 'flex';
    beastAvatarContainer.style.flexDirection = 'column';
    beastAvatarContainer.style.alignItems = 'center';

    // 创建野兽头像
    const beastAvatar = document.createElement('div');
    beastAvatar.className = 'beast-avatar';
    beastAvatar.style.width = '40px';
    beastAvatar.style.height = '40px';
    beastAvatar.style.borderRadius = '50%';
    beastAvatar.style.backgroundColor = 'rgba(255, 255, 255, 0.8)';
    beastAvatar.style.border = '2px solid #594A41';
    beastAvatar.style.display = 'flex';
    beastAvatar.style.alignItems = 'center';
    beastAvatar.style.justifyContent = 'center';
    beastAvatar.style.fontSize = '24px';
    beastAvatar.style.boxShadow = '0 0 8px rgba(0, 0, 0, 0.5)';
    beastAvatar.textContent = beastIcon;

    // 根据野兽类型设置不同的背景色
    const beastTypeLower = beastType ? beastType.toLowerCase() : '';

    // 基础野兽 - 绿色背景
    if (['rat', 'boar', 'fox', 'rabbit', 'chicken', 'wildcat', 'wild_cat'].includes(beastTypeLower)) {
      beastAvatar.style.backgroundColor = 'rgba(174, 213, 129, 0.8)';
    }
    // 中级野兽 - 蓝色背景
    else if (['waterbird', 'water_bird', 'scorpion', 'goat', 'spider', 'bat'].includes(beastTypeLower)) {
      beastAvatar.style.backgroundColor = 'rgba(135, 206, 250, 0.8)';
    }
    // 精英野兽 - 紫色背景
    else if (['bearking', 'bear_king', 'ghostowl', 'ghost_owl', 'squirrelpack', 'squirrel_pack', 'ancientturtle', 'ancient_turtle', 'peacock'].includes(beastTypeLower)) {
      beastAvatar.style.backgroundColor = 'rgba(186, 85, 211, 0.8)';
    }
    // 传说野兽 - 金色背景
    else if (['ancientbull', 'ancient_bull', 'moondeer', 'moon_deer', 'firebird', 'fire_bird', 'dragon', 'treespirit', 'tree_spirit'].includes(beastTypeLower)) {
      beastAvatar.style.backgroundColor = 'rgba(255, 215, 0, 0.8)';
    }
    // 默认 - 白色背景
    else {
      beastAvatar.style.backgroundColor = 'rgba(255, 255, 255, 0.8)';
      console.log('未知野兽类型背景色:', beastType);
    }

    // 创建野兽名称标签
    const beastNameLabel = document.createElement('div');
    beastNameLabel.className = 'beast-name-label';
    beastNameLabel.style.marginTop = '3px';
    beastNameLabel.style.padding = '2px 5px';
    beastNameLabel.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    beastNameLabel.style.color = 'white';
    beastNameLabel.style.borderRadius = '3px';
    beastNameLabel.style.fontSize = '10px';
    beastNameLabel.style.fontWeight = 'bold';
    beastNameLabel.style.whiteSpace = 'nowrap';
    beastNameLabel.textContent = beastName;

    // 添加到容器
    beastAvatarContainer.appendChild(beastAvatar);
    beastAvatarContainer.appendChild(beastNameLabel);
    targetEffect.appendChild(beastAvatarContainer);

    // 添加到目标元素
    element.appendChild(targetEffect);

    // 添加CSS动画
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { opacity: 0.6; }
        50% { opacity: 1; }
        100% { opacity: 0.6; }
      }
      @keyframes bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 显示治疗大雨特效
   * @param centerElement 中心地块元素
   * @param affectedElements 受影响的地块元素数组
   */
  public showHealingRainEffect(centerElement: HTMLElement, affectedElements: HTMLElement[]): void {
    // 在中心地块显示雨云特效
    this.showRainCloudEffect(centerElement);

    // 在所有受影响的地块显示雨滴特效
    affectedElements.forEach((element, index) => {
      setTimeout(() => {
        this.showRainDropEffect(element);
      }, index * 100); // 错开时间显示，创造波纹扩散效果
    });
  }

  /**
   * 显示雨云特效
   * @param element 目标元素
   */
  private showRainCloudEffect(element: HTMLElement): void {
    const cloudEffect = document.createElement('div');
    cloudEffect.className = 'rain-cloud-effect';
    cloudEffect.style.position = 'absolute';
    cloudEffect.style.top = '-20px';
    cloudEffect.style.left = '50%';
    cloudEffect.style.transform = 'translateX(-50%)';
    cloudEffect.style.fontSize = '24px';
    cloudEffect.style.zIndex = '10';
    cloudEffect.style.animation = 'floatAndFade 3s forwards';
    cloudEffect.textContent = '☁️';
    
    element.appendChild(cloudEffect);

    setTimeout(() => {
      if (element.contains(cloudEffect)) {
        element.removeChild(cloudEffect);
      }
    }, 3000);
  }

  /**
   * 显示雨滴特效
   * @param element 目标元素
   */
  private showRainDropEffect(element: HTMLElement): void {
    const rainEffect = document.createElement('div');
    rainEffect.className = 'rain-drop-effect';
    rainEffect.style.position = 'absolute';
    rainEffect.style.top = '0';
    rainEffect.style.left = '0';
    rainEffect.style.width = '100%';
    rainEffect.style.height = '100%';
    rainEffect.style.pointerEvents = 'none';
    rainEffect.style.zIndex = '8';
    rainEffect.style.background = 'linear-gradient(45deg, rgba(100, 149, 237, 0.3), rgba(65, 105, 225, 0.3))';
    rainEffect.style.animation = 'rainDrop 2s ease-out forwards';
    
    // 添加雨滴粒子
    for (let i = 0; i < 5; i++) {
      const droplet = document.createElement('div');
      droplet.style.position = 'absolute';
      droplet.style.width = '3px';
      droplet.style.height = '10px';
      droplet.style.background = 'rgba(100, 149, 237, 0.8)';
      droplet.style.borderRadius = '50%';
      droplet.style.left = Math.random() * 80 + '%';
      droplet.style.animation = `dropFall 1.5s ease-in forwards`;
      droplet.style.animationDelay = Math.random() * 0.5 + 's';
      rainEffect.appendChild(droplet);
    }

    element.appendChild(rainEffect);

    // 添加治疗数值提示
    setTimeout(() => {
      const healText = document.createElement('div');
      healText.className = 'heal-text-effect';
      healText.textContent = '+20 ❤️';
      healText.style.position = 'absolute';
      healText.style.top = '50%';
      healText.style.left = '50%';
      healText.style.transform = 'translate(-50%, -50%)';
      healText.style.color = '#22c55e';
      healText.style.fontWeight = 'bold';
      healText.style.fontSize = '14px';
      healText.style.zIndex = '12';
      healText.style.animation = 'floatUp 2s forwards';
      element.appendChild(healText);

      setTimeout(() => {
        if (element.contains(healText)) {
          element.removeChild(healText);
        }
      }, 2000);
    }, 800);

    setTimeout(() => {
      if (element.contains(rainEffect)) {
        element.removeChild(rainEffect);
      }
    }, 2000);

    // 添加必要的CSS动画
    this.addRainAnimations();
  }

  /**
   * 添加雨特效的CSS动画
   */
  private addRainAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('rain-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'rain-animations';
    style.textContent = `
      @keyframes floatAndFade {
        0% { 
          opacity: 0; 
          transform: translateX(-50%) translateY(0); 
        }
        25% { 
          opacity: 1; 
          transform: translateX(-50%) translateY(-5px); 
        }
        75% { 
          opacity: 1; 
          transform: translateX(-50%) translateY(-10px); 
        }
        100% { 
          opacity: 0; 
          transform: translateX(-50%) translateY(-15px); 
        }
      }
      
      @keyframes rainDrop {
        0% { 
          opacity: 0; 
          transform: scale(0.8); 
        }
        25% { 
          opacity: 0.8; 
          transform: scale(1); 
        }
        75% { 
          opacity: 0.6; 
        }
        100% { 
          opacity: 0; 
          transform: scale(0.9); 
        }
      }
      
      @keyframes dropFall {
        0% { 
          top: -10px; 
          opacity: 0; 
        }
        25% { 
          opacity: 1; 
        }
        100% { 
          top: 100%; 
          opacity: 0; 
        }
      }
      
      @keyframes floatUp {
        0% { 
          opacity: 1; 
          transform: translate(-50%, -50%); 
        }
        100% { 
          opacity: 0; 
          transform: translate(-50%, -150%); 
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 获取野兽图标
   * @param beastType 野兽类型
   * @returns 对应的表情符号或图标
   */
  private getBeastIcon(beastType?: string): string {
    // 如果没有提供野兽类型，返回默认图标
    if (!beastType) {
      return '🐾';
    }

    // 根据野兽类型返回对应的表情符号
    switch (beastType.toLowerCase()) {
      case 'rat':
        return '🐀';
      case 'boar':
        return '🐗';
      case 'fox':
        return '🦊';
      case 'rabbit':
        return '🐇';
      case 'chicken':
        return '🐓';
      case 'wildcat':
      case 'wild_cat':
        return '🐈';
      case 'waterbird':
      case 'water_bird':
        return '🦆';
      case 'scorpion':
        return '🦂';
      case 'goat':
        return '🐐';
      case 'spider':
        return '🕷️';
      case 'bat':
        return '🦇';
      case 'bearking':
      case 'bear_king':
        return '🐻';
      case 'ghostowl':
      case 'ghost_owl':
        return '🦉';
      case 'squirrelpack':
      case 'squirrel_pack':
        return '🐿️';
      case 'ancientturtle':
      case 'ancient_turtle':
        return '🐢';
      case 'peacock':
        return '🦚';
      case 'wolf':
        return '🐺';
      case 'bear':
        return '🐻';
      case 'snake':
        return '🐍';
      case 'ancientbull':
      case 'ancient_bull':
        return '🐂';
      case 'moondeer':
      case 'moon_deer':
        return '🦌';
      case 'firebird':
      case 'fire_bird':
        return '🔥';
      case 'dragon':
        return '🐉';
      case 'treespirit':
      case 'tree_spirit':
        return '🌳';
      default:
        console.log('未知野兽类型:', beastType);
        return '🐾'; // 默认使用爪印图标
    }
  }

  /**
   * 获取野兽中文名称
   * @param beastType 野兽类型
   * @returns 野兽中文名称
   */
  private getBeastName(beastType?: string): string {
    // 如果没有提供野兽类型，返回默认名称
    if (!beastType) {
      return '未知野兽';
    }

    // 根据野兽类型返回对应的中文名称
    switch (beastType.toLowerCase()) {
      case 'rat':
        return '田鼠';
      case 'boar':
        return '野猪';
      case 'fox':
        return '狐狸';
      case 'rabbit':
        return '野兔';
      case 'chicken':
        return '山鸡';
      case 'wildcat':
      case 'wild_cat':
        return '草原猫';
      case 'waterbird':
      case 'water_bird':
        return '水鸟';
      case 'scorpion':
        return '蝎子';
      case 'goat':
        return '山羊';
      case 'spider':
        return '蜘蛛';
      case 'bat':
        return '蝙蝠';
      case 'bearking':
      case 'bear_king':
        return '熊王';
      case 'ghostowl':
      case 'ghost_owl':
        return '幽灵猫头鹰';
      case 'squirrelpack':
      case 'squirrel_pack':
        return '松鼠群';
      case 'ancientturtle':
      case 'ancient_turtle':
        return '远古乌龟';
      case 'peacock':
        return '孔雀';
      case 'wolf':
        return '狼';
      case 'bear':
        return '熊';
      case 'snake':
        return '蛇';
      case 'ancientbull':
      case 'ancient_bull':
        return '远古公牛';
      case 'moondeer':
      case 'moon_deer':
        return '月光鹿';
      case 'firebird':
      case 'fire_bird':
        return '火鸟王';
      case 'dragon':
        return '古龙';
      case 'treespirit':
      case 'tree_spirit':
        return '魔树精';
      default:
        console.log('未知野兽类型:', beastType);
        return '未知野兽';
    }
  }

  /**
   * 播放护盾特效
   * @param tileIndex 地块索引
   */
  public playShieldEffect(tileIndex: number): void {
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
    if (!tileElement) return;

    // 创建护盾特效元素
    const shieldEffect = document.createElement('div');
    shieldEffect.className = 'shield-effect';
    shieldEffect.innerHTML = '🛡️';
    shieldEffect.style.position = 'absolute';
    shieldEffect.style.top = '50%';
    shieldEffect.style.left = '50%';
    shieldEffect.style.transform = 'translate(-50%, -50%)';
    shieldEffect.style.fontSize = '24px';
    shieldEffect.style.animation = 'shieldPulse 2s ease-in-out infinite';
    shieldEffect.style.zIndex = '20';
    shieldEffect.style.pointerEvents = 'none';

    // 添加CSS动画样式（如果不存在）
    if (!document.querySelector('#shield-animation-styles')) {
      const style = document.createElement('style');
      style.id = 'shield-animation-styles';
      style.textContent = `
        @keyframes shieldPulse {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
          50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
        }
        .shield-effect {
          filter: drop-shadow(0 0 6px #4CAF50);
        }
      `;
      document.head.appendChild(style);
    }

    tileElement.appendChild(shieldEffect);

    // 3秒后移除特效，但保持护盾状态指示
    setTimeout(() => {
      if (tileElement.contains(shieldEffect)) {
        shieldEffect.style.animation = 'none';
        shieldEffect.style.opacity = '0.6';
        shieldEffect.style.fontSize = '16px';
      }
    }, 3000);
  }

  /**
   * 移除护盾特效
   * @param tileIndex 地块索引
   */
  public removeShieldEffect(tileIndex: number): void {
    const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
    if (!tileElement) return;

    const shieldEffect = tileElement.querySelector('.shield-effect');
    if (shieldEffect) {
      shieldEffect.remove();
    }
  }

  /**
   * 显示生命恢复特效（绿色漂字）
   * @param element 目标元素（地块）
   * @param healAmount 恢复的生命值
   */
  public showHealthRegenerationEffect(element: HTMLElement, healAmount: number): void {
    if (healAmount <= 0) return;

    // 获取地块的位置信息
    const rect = element.getBoundingClientRect();
    
    // 寻找游戏容器，优先使用 main-content 或 farm-map 作为容器
    let container = document.querySelector('.main-content') as HTMLElement;
    if (!container) {
      container = document.querySelector('.farm-map') as HTMLElement;
    }
    if (!container) {
      container = document.querySelector('#farm-grid')?.parentElement as HTMLElement;
    }
    if (!container) {
      container = document.body; // 最后的回退选项
    }

    const healEffect = document.createElement('div');
    healEffect.className = 'health-regen-effect';
    healEffect.textContent = `+${Math.round(healAmount)}`;
    healEffect.style.cssText = `
      position: fixed;
      top: ${rect.top + rect.height / 2}px;
      left: ${rect.left + rect.width / 2}px;
      transform: translate(-50%, -50%);
      color: #22c55e;
      font-weight: bold;
      font-size: 16px;
      z-index: 15000;
      pointer-events: none;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
      animation: healthRegenFloat 1.5s ease-out forwards;
    `;

    container.appendChild(healEffect);

    // 添加必要的CSS动画（如果不存在）
    this.addHealthRegenAnimations();

    // 1.5秒后移除效果
    setTimeout(() => {
      if (container.contains(healEffect)) {
        container.removeChild(healEffect);
      }
    }, 1500);
  }

  /**
   * 添加生命恢复动画的CSS样式
   */
  private addHealthRegenAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('health-regen-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'health-regen-animations';
    style.textContent = `
      @keyframes healthRegenFloat {
        0% { 
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
        30% { 
          opacity: 1;
          transform: translate(-50%, -60%) scale(1.1);
        }
        100% { 
          opacity: 0;
          transform: translate(-50%, -80%) scale(0.8);
        }
      }
    `;
    document.head.appendChild(style);
  }
}