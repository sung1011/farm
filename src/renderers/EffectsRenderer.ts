/**
 * 特效渲染器
 * 负责处理游戏中各种视觉特效的渲染
 */
export class EffectsRenderer {
  private buffCleanupInterval: number | null = null;

  constructor() {
    // 启动buff清理器
    this.startBuffCleanup();
  }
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
   * 显示治疗大雨范围buff图标
   * @param affectedTiles 受影响的地块索引数组
   * @param duration 持续时间（秒）
   */
  public showHealingRainBuffIcons(affectedTiles: number[], duration: number): void {
    console.log(`🌧️ 开始显示治疗大雨buff图标: ${affectedTiles.length}个地块, 持续${duration}秒`);
    console.log(`受影响地块: [${affectedTiles.join(', ')}]`);
    
    let successCount = 0;
    affectedTiles.forEach(tileIndex => {
      const tileElement = document.querySelector(`[data-index="${tileIndex}"]`) as HTMLElement;
      if (tileElement) {
        console.log(`✅ 找到地块${tileIndex}的DOM元素，添加buff图标`);
        this.addBuffIcon(tileElement, 'healing-rain', '🌧️', duration);
        successCount++;
      } else {
        console.warn(`❌ 找不到地块${tileIndex}的DOM元素`);
      }
    });
    
    console.log(`🌧️ Buff图标显示完成: ${successCount}/${affectedTiles.length}个地块成功添加图标`);
  }

  /**
   * 为地块添加buff图标
   * @param tileElement 地块元素
   * @param buffType buff类型
   * @param icon 图标字符
   * @param duration 持续时间（秒）
   */
  public addBuffIcon(tileElement: HTMLElement, buffType: string, icon: string, duration: number): void {
    console.log(`📌 为地块添加buff图标: ${buffType}, 图标: ${icon}, 持续时间: ${duration}秒`);
    
    // 检查是否已存在相同类型的buff图标
    const existingBuff = tileElement.querySelector(`.buff-icon[data-buff-type="${buffType}"]`);
    if (existingBuff) {
      console.log(`🔄 移除已存在的${buffType}类型buff图标`);
      // 如果已存在，移除旧的重新创建
      existingBuff.remove();
    }

    // 计算过期时间戳
    const expirationTime = Date.now() + (duration * 1000);

    // 创建buff图标元素
    const buffIcon = document.createElement('div');
    buffIcon.className = 'buff-icon';
    buffIcon.setAttribute('data-buff-type', buffType);
    buffIcon.setAttribute('data-expiration-time', expirationTime.toString());
    buffIcon.style.cssText = `
      position: absolute;
      top: 4px;
      left: 4px;
      width: 18px;
      height: 18px;
      background: rgba(100, 149, 237, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.8);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      z-index: 15;
      pointer-events: none;
      animation: buffPulse 2s ease-in-out infinite;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    `;
    buffIcon.textContent = icon;

    // 添加到地块元素
    tileElement.appendChild(buffIcon);
    console.log(`✅ Buff图标已添加到DOM，过期时间: ${new Date(expirationTime).toLocaleTimeString()}`);

    // 确保CSS动画已添加
    this.addBuffAnimations();
    console.log(`🎨 CSS动画样式已确保添加`);
  }

  /**
   * 移除地块的buff图标（预留给未来功能）
   * @param tileElement 地块元素
   * @param buffType buff类型
   */
  public removeBuffIcon(tileElement: HTMLElement, buffType: string): void {
    const buffIcon = tileElement.querySelector(`.buff-icon[data-buff-type="${buffType}"]`);
    if (buffIcon) {
      buffIcon.remove();
    }
  }

  /**
   * 为地块添加连锁反应buff图标
   * @param tileElement 地块元素
   * @param duration 持续时间（秒）
   */
  public addChainReactionBuffIcon(tileElement: HTMLElement, duration: number): void {
    console.log(`🔗 为地块添加连锁反应buff图标，持续时间: ${duration}秒`);
    this.addBuffIcon(tileElement, 'chain-reaction', '🔗', duration);
  }

  /**
   * 显示连锁反应治疗特效
   * @param tileElement 目标地块元素
   * @param healAmount 治疗量
   */
  public showChainReactionEffect(tileElement: HTMLElement, healAmount: number): void {
    // 创建连锁反应特效元素
    const chainEffect = document.createElement('div');
    chainEffect.className = 'chain-reaction-effect';
    chainEffect.textContent = `+${healAmount}`;
    chainEffect.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #FF8C00;
      font-weight: bold;
      font-size: 16px;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.7);
      pointer-events: none;
      z-index: 20;
      animation: chainReactionFloat 1.5s ease-out forwards;
    `;

    // 添加连锁反应动画样式
    this.addChainReactionAnimations();

    // 添加到地块元素
    tileElement.appendChild(chainEffect);

    // 1.5秒后移除特效
    setTimeout(() => {
      if (chainEffect.parentElement) {
        chainEffect.parentElement.removeChild(chainEffect);
      }
    }, 1500);

    console.log(`🔗 连锁反应治疗特效: +${healAmount}`);
  }

  /**
   * 添加连锁反应特效的CSS动画
   */
  private addChainReactionAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('chain-reaction-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'chain-reaction-animations';
    style.textContent = `
      @keyframes chainReactionFloat {
        0% { 
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
        50% { 
          opacity: 1;
          transform: translate(-50%, -60%) scale(1.2);
        }
        100% { 
          opacity: 0;
          transform: translate(-50%, -70%) scale(0.8);
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 添加buff图标的CSS动画
   */
  private addBuffAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('buff-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'buff-animations';
    style.textContent = `
      @keyframes buffPulse {
        0%, 100% { 
          transform: scale(1);
          opacity: 0.9;
        }
        50% { 
          transform: scale(1.1);
          opacity: 1;
        }
      }
      
      @keyframes buffFadeOut {
        0% { 
          opacity: 1;
          transform: scale(1);
        }
        100% { 
          opacity: 0;
          transform: scale(0.8);
        }
      }
    `;
    document.head.appendChild(style);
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

  /**
   * 显示生命之泉特效
   * @param springElement 生命之泉地块元素
   * @param duration 持续时间（秒）
   */
  public showLifeSpringEffect(springElement: HTMLElement, duration: number): void {
    console.log(`💧 在地块显示生命之泉特效，持续时间: ${duration}秒`);

    // 创建生命之泉特效元素
    const springEffect = document.createElement('div');
    springEffect.className = 'life-spring-effect';
    springEffect.innerHTML = '⛲';
    springEffect.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 28px;
      z-index: 15;
      pointer-events: none;
      animation: springPulse 2s ease-in-out infinite;
      filter: drop-shadow(0 0 8px #4FC3F7);
    `;

    // 添加生命之泉动画样式
    this.addLifeSpringAnimations();

    // 添加到地块元素
    springElement.appendChild(springEffect);

    // 添加buff图标
    this.addBuffIcon(springElement, 'life-spring', '💧', duration);

    // 持续时间结束后移除特效
    setTimeout(() => {
      if (springElement.contains(springEffect)) {
        springElement.removeChild(springEffect);
      }
    }, duration * 1000);

    console.log(`💧 生命之泉特效已创建，将在${duration}秒后移除`);
  }

  /**
   * 添加生命之泉特效的CSS动画
   */
  private addLifeSpringAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('life-spring-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'life-spring-animations';
    style.textContent = `
      @keyframes springPulse {
        0% { 
          transform: translate(-50%, -50%) scale(1);
          opacity: 0.8;
        }
        50% { 
          transform: translate(-50%, -50%) scale(1.2);
          opacity: 1;
        }
        100% { 
          transform: translate(-50%, -50%) scale(1);
          opacity: 0.8;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 启动buff图标清理器
   */
  private startBuffCleanup(): void {
    // 如果已经有清理器在运行，不要重复启动
    if (this.buffCleanupInterval !== null) {
      return;
    }

    console.log(`🧹 启动buff图标清理器，每5秒检查一次过期图标`);
    this.buffCleanupInterval = window.setInterval(() => {
      this.cleanupExpiredBuffs();
    }, 5000); // 每5秒检查一次
  }

  /**
   * 清理过期的buff图标
   */
  private cleanupExpiredBuffs(): void {
    const currentTime = Date.now();
    const allBuffIcons = document.querySelectorAll('.buff-icon[data-expiration-time]');
    let removedCount = 0;

    allBuffIcons.forEach(buffIcon => {
      const expirationTime = parseInt(buffIcon.getAttribute('data-expiration-time') || '0');
      const buffType = buffIcon.getAttribute('data-buff-type') || 'unknown';
      
      if (currentTime >= expirationTime) {
        console.log(`🗑️ 清理过期的${buffType}buff图标，过期时间: ${new Date(expirationTime).toLocaleTimeString()}`);
        
        // 添加消失动画
        (buffIcon as HTMLElement).style.animation = 'buffFadeOut 0.5s ease-out forwards';
        
        setTimeout(() => {
          if (buffIcon.parentElement) {
            buffIcon.parentElement.removeChild(buffIcon);
            console.log(`✅ ${buffType}buff图标已被清理器移除`);
          }
        }, 500);
        
        removedCount++;
      }
    });

    if (removedCount > 0) {
      console.log(`🧹 清理器移除了 ${removedCount} 个过期buff图标`);
    }
  }

  /**
   * 停止buff图标清理器
   */
  public stopBuffCleanup(): void {
    if (this.buffCleanupInterval !== null) {
      window.clearInterval(this.buffCleanupInterval);
      this.buffCleanupInterval = null;
      console.log(`🛑 buff图标清理器已停止`);
    }
  }

  /**
   * 销毁渲染器，清理资源
   */
  public destroy(): void {
    this.stopBuffCleanup();
  }

  /**
   * 显示节流施法特效
   * @param farmElement 农场容器元素
   * @param duration 持续时间（秒）
   */
  public showManaEfficiencyEffect(farmElement: HTMLElement, duration: number): void {
    console.log(`✨ 显示节流施法特效，持续时间: ${duration}秒`);

    // 创建节流施法特效元素
    const efficiencyEffect = document.createElement('div');
    efficiencyEffect.className = 'mana-efficiency-effect';
    efficiencyEffect.innerHTML = '✨';
    efficiencyEffect.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      font-size: 32px;
      z-index: 20;
      pointer-events: none;
      animation: manaEfficiencyGlow 2s ease-in-out infinite;
      filter: drop-shadow(0 0 10px #FFD700);
    `;

    // 添加节流施法动画样式
    this.addManaEfficiencyAnimations();

    // 添加到农场容器
    farmElement.appendChild(efficiencyEffect);

    // 持续时间结束后移除特效
    setTimeout(() => {
      if (farmElement.contains(efficiencyEffect)) {
        farmElement.removeChild(efficiencyEffect);
      }
    }, duration * 1000);

    console.log(`✨ 节流施法特效已创建，将在${duration}秒后移除`);
  }

  /**
   * 添加节流施法特效的CSS动画
   */
  private addManaEfficiencyAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('mana-efficiency-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'mana-efficiency-animations';
    style.textContent = `
      @keyframes manaEfficiencyGlow {
        0% { 
          transform: scale(1);
          opacity: 0.8;
          filter: drop-shadow(0 0 10px #FFD700);
        }
        50% { 
          transform: scale(1.3);
          opacity: 1;
          filter: drop-shadow(0 0 20px #FFD700);
        }
        100% { 
          transform: scale(1);
          opacity: 0.8;
          filter: drop-shadow(0 0 10px #FFD700);
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 显示急速冷却特效
   * @param farmElement 农场元素
   */
  public showRapidCooldownEffect(farmElement: HTMLElement): void {
    console.log(`✨ 显示急速冷却特效`);

    // 创建急速冷却特效元素
    const cooldownEffect = document.createElement('div');
    cooldownEffect.className = 'rapid-cooldown-effect';
    cooldownEffect.innerHTML = '⚡';
    cooldownEffect.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 64px;
      z-index: 25;
      pointer-events: none;
      animation: rapidCooldownPulse 1s ease-out;
      filter: drop-shadow(0 0 15px #00FFFF);
      color: #00FFFF;
    `;

    // 添加急速冷却动画样式
    this.addRapidCooldownAnimations();

    // 添加到农场容器
    farmElement.appendChild(cooldownEffect);

    // 1秒后移除特效
    setTimeout(() => {
      if (farmElement.contains(cooldownEffect)) {
        farmElement.removeChild(cooldownEffect);
      }
    }, 1000);

    console.log(`✨ 急速冷却特效已创建，将在1秒后移除`);
  }

  /**
   * 添加急速冷却特效的CSS动画
   */
  private addRapidCooldownAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('rapid-cooldown-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'rapid-cooldown-animations';
    style.textContent = `
      @keyframes rapidCooldownPulse {
        0% { 
          transform: translate(-50%, -50%) scale(0.5);
          opacity: 0;
          filter: drop-shadow(0 0 5px #00FFFF);
        }
        50% { 
          transform: translate(-50%, -50%) scale(2);
          opacity: 1;
          filter: drop-shadow(0 0 30px #00FFFF);
        }
        100% { 
          transform: translate(-50%, -50%) scale(1);
          opacity: 0;
          filter: drop-shadow(0 0 15px #00FFFF);
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * 为地块添加薛定谔状态buff图标
   * @param tileElement 地块元素
   * @param duration 持续时间（秒）
   */
  public addSchrodingerStateBuffIcon(tileElement: HTMLElement, duration: number): void {
    console.log(`🔮 为地块添加薛定谔状态buff图标，持续时间: ${duration}秒`);
    this.addBuffIcon(tileElement, 'schrodinger-state', '🔮', duration);
  }

  /**
   * 显示薛定谔治疗特效（紫色漂字）
   * @param element 目标元素（地块）
   * @param healAmount 恢复的生命值
   */
  public showSchrodingerHealEffect(element: HTMLElement, healAmount: number): void {
    if (healAmount <= 0) return;

    // 获取地块的位置信息
    const rect = element.getBoundingClientRect();
    
    // 寻找游戏容器
    let container = document.querySelector('.main-content') as HTMLElement;
    if (!container) {
      container = document.querySelector('.farm-map') as HTMLElement;
    }
    if (!container) {
      container = document.querySelector('#farm-grid')?.parentElement as HTMLElement;
    }
    if (!container) {
      container = document.body;
    }

    const healEffect = document.createElement('div');
    healEffect.className = 'schrodinger-heal-effect';
    healEffect.textContent = `+${Math.round(healAmount)}`;
    healEffect.style.cssText = `
      position: fixed;
      top: ${rect.top + rect.height / 2}px;
      left: ${rect.left + rect.width / 2}px;
      transform: translate(-50%, -50%);
      color: #9b59b6;
      font-weight: bold;
      font-size: 16px;
      z-index: 15000;
      pointer-events: none;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
      animation: schrodingerHealFloat 1.5s ease-out forwards;
    `;

    container.appendChild(healEffect);
    this.addSchrodingerAnimations();

    // 1.5秒后移除特效
    setTimeout(() => {
      if (container.contains(healEffect)) {
        container.removeChild(healEffect);
      }
    }, 1500);

    console.log(`🔮 薛定谔治疗特效: +${healAmount} 紫色漂字`);
  }

  /**
   * 显示薛定谔塌缩特效
   * @param element 目标元素（地块）
   */
  public showSchrodingerCollapseEffect(element: HTMLElement): void {
    const collapseEffect = document.createElement('div');
    collapseEffect.className = 'schrodinger-collapse-effect';
    collapseEffect.innerHTML = '💥';
    collapseEffect.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 24px;
      z-index: 20;
      pointer-events: none;
      animation: schrodingerCollapse 1s ease-out forwards;
    `;

    element.appendChild(collapseEffect);
    this.addSchrodingerAnimations();

    // 1秒后移除特效
    setTimeout(() => {
      if (element.contains(collapseEffect)) {
        element.removeChild(collapseEffect);
      }
    }, 1000);

    console.log(`🔮 薛定谔塌缩特效: 量子观测导致状态塌缩`);
  }

  /**
   * 添加薛定谔状态特效的CSS动画
   */
  private addSchrodingerAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('schrodinger-animations')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'schrodinger-animations';
    style.textContent = `
      @keyframes schrodingerHealFloat {
        0% { 
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
        30% { 
          opacity: 1;
          transform: translate(-50%, -60%) scale(1.1);
          color: #9b59b6;
        }
        100% { 
          opacity: 0;
          transform: translate(-50%, -80%) scale(0.8);
          color: #e74c3c;
        }
      }
      
      @keyframes schrodingerCollapse {
        0% { 
          transform: translate(-50%, -50%) scale(0.5);
          opacity: 0;
        }
        50% { 
          transform: translate(-50%, -50%) scale(2);
          opacity: 1;
        }
        100% { 
          transform: translate(-50%, -50%) scale(1);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
  }
}