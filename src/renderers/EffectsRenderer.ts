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
}