import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { BeastType } from '../constants/GameConstants';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { EventSystem } from '../systems/EventSystem';

/**
 * 野兽数据栏渲染器
 * 负责渲染场内和场外野兽的信息
 */
export class BeastBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private beastBarElement: HTMLElement | null = null;
  private selectedBeastElement: HTMLElement | null = null; // 当前处于待选状态的野兽元素
  private draggedBeast: Beast | null = null; // 当前正在拖拽的野兽
  private draggedElement: HTMLElement | null = null; // 当前正在拖拽的元素
  private dragPreviewElement: HTMLElement | null = null; // 拖拽预览元素

  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;

    // 初始化视图元素
    this.initializeView();

    // 注册事件监听
    this.eventSystem.on(GameEvents.BEAST_ATTACKED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => this.render());
    this.eventSystem.on('beast:satiety_updated', () => this.render());
    this.eventSystem.on('beast:tamed', () => this.render());

    // 监听页面切换事件，控制显示/隐藏
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, ({ mode }: { mode: string }) => {
      this.updateVisibility(mode);
    });

    // 监听游戏状态更新事件，但不清除当前选中的野兽状态
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      // 保存当前选中的野兽元素
      const selectedBeastElement = this.selectedBeastElement;

      // 重新渲染
      this.render();

      // 如果之前有选中的野兽，重新触发攻击范围预览
      if (selectedBeastElement) {
        // 查找对应的野兽类型
        const beastType = this.findBeastTypeFromElement(selectedBeastElement);
        if (beastType) {
          console.log('BeastBarRenderer: 状态更新后重新显示攻击范围预览', beastType);
          this.eventSystem.emit('beast:preview_attack_range', { beastType });
        }
      }
    });
  }

  /**
   * 初始化视图元素
   */
  private initializeView(): void {
    // 创建野兽数据栏
    this.beastBarElement = document.createElement('div');
    this.beastBarElement.className = 'beast-bar';
    this.beastBarElement.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      height: 80px;
      display: none;
      align-items: center;
      justify-content: flex-start;
      padding: 10px;
      background-color: rgba(246, 242, 233, 0.95);
      border-top: 1px solid #594A41;
      box-shadow: 0 -2px 5px rgba(0, 0, 0, 0.1);
      z-index: 1000;
      overflow-x: auto;
    `;
    document.body.appendChild(this.beastBarElement);

    // 获取初始页面状态
    const currentPage = this.gameState.activePage;
    this.updateVisibility(currentPage);

    console.log('野兽数据栏已初始化:', this.beastBarElement);
  }

  /**
   * 根据当前页面更新显示状态
   */
  private updateVisibility(page: string): void {
    if (!this.beastBarElement) return;
    
    if (page === 'farm') {
      this.beastBarElement.style.display = 'flex';
    } else {
      this.beastBarElement.style.display = 'none';
    }
  }

  /**
   * 渲染野兽数据栏
   */
  public render(): void {
    this.renderBeasts();
  }

  /**
   * 渲染所有野兽
   */
  private renderBeasts(): void {
    if (!this.beastBarElement) return;

    // 清空内容
    this.beastBarElement.innerHTML = '';

    const insideBeasts = this.gameState.insideBeasts || [];
    const outsideBeasts = this.gameState.outsideBeasts || [];

    if (insideBeasts.length === 0 && outsideBeasts.length === 0) {
      this.beastBarElement.innerHTML = '<div class="empty-message" style="width: 100%; text-align: center;">没有野兽</div>';
      return;
    }

    // 创建分隔标签
    const createDivider = (text: string) => {
      const divider = document.createElement('div');
      divider.className = 'beast-divider';
      divider.style.cssText = `
        padding: 0 10px;
        font-size: 12px;
        font-weight: bold;
        color: #594A41;
        display: flex;
        align-items: center;
        white-space: nowrap;
      `;
      divider.textContent = text;
      return divider;
    };

    // 创建野兽列表容器
    const beastList = document.createElement('div');
    beastList.className = 'beast-list';
    beastList.style.cssText = `
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 5px;
      overflow-x: auto;
      width: 100%;
    `;

    // 如果有场内野兽，先添加场内野兽
    if (insideBeasts.length > 0) {
      // 添加分隔标签
      beastList.appendChild(createDivider('场内:'));

      // 渲染场内野兽
      insideBeasts.forEach((beast: Beast) => {
        const beastElement = this.createBeastElement(beast, true);
        beastList.appendChild(beastElement);
      });
    }

    // 如果有场外野兽，添加场外野兽
    if (outsideBeasts.length > 0) {
      // 添加分隔标签（如果已经有场内野兽，添加一定的间距）
      if (insideBeasts.length > 0) {
        const spacer = document.createElement('div');
        spacer.style.cssText = `
          width: 20px;
          height: 100%;
          border-left: 1px solid #594A41;
          margin: 0 5px;
        `;
        beastList.appendChild(spacer);
      }

      beastList.appendChild(createDivider('场外:'));

      // 渲染场外野兽
      outsideBeasts.forEach((beast: Beast) => {
        const beastElement = this.createBeastElement(beast, false);
        beastList.appendChild(beastElement);
      });
    }

    this.beastBarElement.appendChild(beastList);
  }

  /**
   * 创建野兽元素
   * @param beast 野兽对象
   * @param isInside 是否是场内野兽
   * @returns 野兽HTML元素
   */
  private createBeastElement(beast: Beast, isInside: boolean): HTMLElement {
    const beastElement = document.createElement('div');
    beastElement.className = 'beast-card';
    beastElement.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 5px;
      background-color: #F6F2E9;
      border: 1px solid ${isInside ? '#6A8D73' : '#594A41'};
      border-radius: 8px;
      width: 80px;
      min-width: 80px;
      cursor: pointer;
      transition: transform 0.2s, margin-bottom 0.3s;
      ${isInside ? 'box-shadow: 0 0 5px rgba(106, 141, 115, 0.5);' : ''}
      position: relative;
    `;

    // 添加点击效果
    beastElement.addEventListener('mousedown', () => {
      if (isInside) {
        beastElement.style.transform = 'scale(0.95)';
      }
    });

    beastElement.addEventListener('mouseup', () => {
      if (isInside) {
        beastElement.style.transform = 'scale(1)';
      }
    });

    // 野兽头像容器
    const avatarContainer = document.createElement('div');
    avatarContainer.className = 'beast-avatar-container';
    avatarContainer.style.cssText = `
      position: relative;
      transition: transform 0.3s;
    `;

    // 野兽头像
    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.style.cssText = `
      width: ${isInside ? '30px' : '40px'};
      height: ${isInside ? '30px' : '40px'};
      border-radius: 50%;
      background-color: ${isInside ? '#AEC3B0' : '#E8C07D'};
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 5px;
      font-weight: bold;
      color: #594A41;
      font-size: ${isInside ? '12px' : '14px'};
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    `;
    avatar.textContent = this.getBeastInitial(beast.type);

    avatarContainer.appendChild(avatar);

    // 添加点击/拖拽事件
    if (isInside) {
      // 场内野兽点击显示详情
      beastElement.addEventListener('click', () => {
        this.showBeastDetails(beast);
      });
    } else {
      // 场外野兽添加拖拽功能
      this.setupDragEvents(beastElement, avatarContainer, beast);

      // 添加点击事件直接上场
      beastElement.addEventListener('click', () => {
        // 直接触发野兽入场事件
        this.beastEnter(beast);
      });

      // 添加驱逐按钮
      const dismissButton = document.createElement('button');
      dismissButton.className = 'beast-dismiss-button';
      dismissButton.style.cssText = `
        position: absolute;
        top: -5px;
        right: -5px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background-color: #594A41;
        color: white;
        font-size: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border: none;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        z-index: 10;
      `;
      dismissButton.textContent = '×';
      dismissButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.beastDismiss(beast);
      });

      beastElement.appendChild(dismissButton);
    }

    // 野兽名称
    const name = document.createElement('div');
    name.className = 'beast-name';
    name.style.cssText = `
      font-size: 12px;
      color: #594A41;
      margin-bottom: 4px;
      text-align: center;
      font-weight: bold;
    `;
    name.textContent = this.getBeastName(beast.type);

    beastElement.appendChild(avatarContainer);
    beastElement.appendChild(name);

    // 简化显示的属性（无论是否在场内）
    const statusContainer = document.createElement('div');
    statusContainer.className = 'status-container';
    statusContainer.style.cssText = `
      width: 90%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 3px;
      margin-top: 2px;
    `;

    if (isInside) {
      // 场内野兽显示饱腹感、好感度和怒气值进度条

      // 饱腹感进度条容器
      const satietyContainer = document.createElement('div');
      satietyContainer.style.cssText = `
        width: 100%;
        display: flex;
        align-items: center;
        gap: 4px;
        margin-bottom: 2px;
      `;

      // 饱腹感图标
      const satietyIcon = document.createElement('span');
      satietyIcon.textContent = '🍽️';
      satietyIcon.style.fontSize = '8px';
      satietyContainer.appendChild(satietyIcon);

      // 饱腹感进度条背景
      const satietyBarBg = document.createElement('div');
      satietyBarBg.style.cssText = `
        flex-grow: 1;
        height: 4px;
        background-color: #E0E0E0;
        border-radius: 2px;
        overflow: hidden;
      `;

      // 饱腹感百分比
      const satietyPercent = beast.satiety;

      // 饱腹感进度条前景
      const satietyBarFg = document.createElement('div');
      satietyBarFg.style.cssText = `
        width: ${satietyPercent}%;
        height: 100%;
        background-color: #4CAF50;
        border-radius: 2px;
      `;

      satietyBarBg.appendChild(satietyBarFg);
      satietyContainer.appendChild(satietyBarBg);
      statusContainer.appendChild(satietyContainer);

      // 怒气值进度条容器
      const angerContainer = document.createElement('div');
      angerContainer.style.cssText = `
        width: 100%;
        display: flex;
        align-items: center;
        gap: 4px;
        margin-bottom: 2px;
      `;

      // 怒气值图标
      const angerIcon = document.createElement('span');
      angerIcon.textContent = '😠';
      angerIcon.style.fontSize = '8px';
      angerContainer.appendChild(angerIcon);

      // 怒气值进度条背景
      const angerBarBg = document.createElement('div');
      angerBarBg.style.cssText = `
        flex-grow: 1;
        height: 4px;
        background-color: #E0E0E0;
        border-radius: 2px;
        overflow: hidden;
      `;

      // 怒气值百分比
      const angerPercent = beast.rage;

      // 怒气值进度条前景
      const angerBarFg = document.createElement('div');
      angerBarFg.style.cssText = `
        width: ${angerPercent}%;
        height: 100%;
        background-color: #FF5722;
        border-radius: 2px;
      `;

      angerBarBg.appendChild(angerBarFg);
      angerContainer.appendChild(angerBarBg);
      statusContainer.appendChild(angerContainer);

      // 好感度进度条容器
      const moodContainer = document.createElement('div');
      moodContainer.style.cssText = `
        width: 100%;
        display: flex;
        align-items: center;
        gap: 4px;
      `;

      // 好感度图标
      const moodIcon = document.createElement('span');
      moodIcon.textContent = '❤️';
      moodIcon.style.fontSize = '8px';
      moodContainer.appendChild(moodIcon);

      // 好感度进度条背景
      const moodBarBg = document.createElement('div');
      moodBarBg.style.cssText = `
        flex-grow: 1;
        height: 4px;
        background-color: #E0E0E0;
        border-radius: 2px;
        overflow: hidden;
      `;

      // 好感度百分比
      const moodPercent = beast.likability;

      // 好感度进度条前景
      const moodBarFg = document.createElement('div');
      moodBarFg.style.cssText = `
        width: ${moodPercent}%;
        height: 100%;
        background-color: #FF69B4;
        border-radius: 2px;
      `;

      moodBarBg.appendChild(moodBarFg);
      moodContainer.appendChild(moodBarBg);
      statusContainer.appendChild(moodContainer);

    } else {
      // 场外野兽显示入场提示
      const enterHint = document.createElement('div');
      enterHint.className = 'enter-hint';
      enterHint.style.cssText = `
        font-size: 10px;
        color: #6A8D73;
      `;
      statusContainer.appendChild(enterHint);
    }

    beastElement.appendChild(statusContainer);

    return beastElement;
  }

  /**
   * 获取野兽名称的首字母作为头像
   * @param type 野兽类型
   * @returns 首字母
   */
  private getBeastInitial(type: BeastType): string {
    const name = this.getBeastName(type);
    return name.charAt(0);
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽名称
   */
  private getBeastName(type: BeastType): string {
    switch (type) {
      case BeastType.RAT:
        return '田鼠';
      case BeastType.BOAR:
        return '野猪';
      case BeastType.FOX:
        return '狐狸';
      case BeastType.RABBIT:
        return '野兔';
      case BeastType.CHICKEN:
        return '山鸡';
      case BeastType.WILD_CAT:
        return '草原猫';
      case BeastType.WATER_BIRD:
        return '水鸟';
      case BeastType.SCORPION:
        return '蝎子';
      case BeastType.GOAT:
        return '山羊';
      case BeastType.BAT:
        return '蝙蝠';
      case BeastType.BEAR_KING:
        return '熊王';
      case BeastType.GHOST_OWL:
        return '幽灵猫头鹰';
      case BeastType.SQUIRREL_PACK:
        return '松鼠群';
      case BeastType.ANCIENT_TURTLE:
        return '远古乌龟';
      case BeastType.PEACOCK:
        return '孔雀';
      case BeastType.ANCIENT_BULL:
        return '远古公牛';
      case BeastType.MOON_DEER:
        return '月光鹿';
      case BeastType.FIRE_BIRD:
        return '火鸟王';
      case BeastType.DRAGON:
        return '古龙';
      case BeastType.TREE_SPIRIT:
        return '魔树精';
      // 兼容旧定义
      case BeastType.WOLF:
        return '狼';
      case BeastType.BEAR:
        return '熊';
      case BeastType.SPIDER:
        return '蜘蛛';
      case BeastType.SNAKE:
        return '蛇';
      default:
        return '未知';
    }
  }

  /**
   * 显示野兽详细信息
   * @param beast 野兽对象
   */
  private showBeastDetails(beast: Beast): void {
    // 创建详细信息弹窗
    const modal = document.createElement('div');
    modal.className = 'beast-details-modal';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
    `;

    // 创建弹窗内容
    const content = document.createElement('div');
    content.className = 'modal-content';
    content.style.cssText = `
      background-color: #F6F2E9;
      padding: 20px;
      border-radius: 10px;
      max-width: 300px;
      width: 80%;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    `;

    // 野兽标题
    const title = document.createElement('h3');
    title.style.cssText = `
      margin: 0 0 10px 0;
      color: #594A41;
      font-size: 18px;
      text-align: center;
      border-bottom: 1px solid #AEC3B0;
      padding-bottom: 10px;
    `;
    title.textContent = `${this.getBeastName(beast.type)} (等级 ${beast.level})`;

    // 野兽属性列表
    const statsList = document.createElement('ul');
    statsList.style.cssText = `
      list-style: none;
      padding: 0;
      margin: 0;
    `;

    // 添加各项属性
    const stats = [
      { name: '攻击力', value: beast.stats.attack?.toString() || '0' },
      { name: '饱腹感', value: `${beast.satiety}%` },
      { name: '怒气值', value: `${beast.rage}%` },
      { name: '好感度', value: `${beast.likability}%` }
    ];

    stats.forEach(stat => {
      const item = document.createElement('li');
      item.style.cssText = `
        margin-bottom: 8px;
        display: flex;
        justify-content: space-between;
      `;

      const name = document.createElement('span');
      name.textContent = stat.name;
      name.style.fontWeight = 'bold';

      const value = document.createElement('span');
      value.textContent = stat.value;

      item.appendChild(name);
      item.appendChild(value);
      statsList.appendChild(item);
    });

    // 关闭按钮
    const closeButton = document.createElement('button');
    closeButton.textContent = '关闭';
    closeButton.style.cssText = `
      background-color: #6A8D73;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 5px;
      cursor: pointer;
      margin-top: 15px;
      width: 100%;
      font-weight: bold;
    `;
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    // 组装弹窗
    content.appendChild(title);
    content.appendChild(statsList);
    content.appendChild(closeButton);
    modal.appendChild(content);
    document.body.appendChild(modal);

    // 点击弹窗外部关闭
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        document.body.removeChild(modal);
      }
    });
  }

  /**
   * 野兽入场逻辑
   * @param beast 野兽对象
   */
  private beastEnter(beast: Beast): void {
    // 检查野兽是否在场外
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      // 清除攻击范围预览
      this.eventSystem.emit('beast:clear_attack_range', {});

      // 清除选中状态
      this.selectedBeastElement = null;

      // 触发请求野兽入场事件，由UIManager处理
      console.log(`BeastBarRenderer: 触发请求野兽入场事件，野兽类型=${beast.type}`);
      this.eventSystem.emit('beast:request_enter', { beast });

      // 重新渲染
      this.render();
    }
  }

  /**
   * 驱逐野兽逻辑
   * @param beast 要驱逐的野兽对象
   */
  private beastDismiss(beast: Beast): void {
    // 从场外野兽列表中移除
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      // 移除野兽
      outsideBeasts.splice(index, 1);

      // 更新游戏状态
      this.gameState.outsideBeasts = outsideBeasts;

      // 清除攻击范围预览
      this.eventSystem.emit('beast:clear_attack_range', {});

      // 清除选中状态
      this.selectedBeastElement = null;

      // 触发野兽退场事件
      this.eventSystem.emit(BattleEvents.BEAST_EXITED, { beast });

      // 显示提示消息
      this.eventSystem.emit('message:show', {
        type: 'info',
        content: `已驱逐${this.getBeastName(beast.type)}`
      });

      // 重新渲染
      this.render();
    }
  }

  /**
   * 清除当前选中的野兽
   * 取消所有野兽的待选状态
   */
  private clearSelectedBeast(): void {
    if (this.selectedBeastElement) {
      // 获取头像容器和按钮容器
      const avatarContainer = this.selectedBeastElement.querySelector('.beast-avatar-container') as HTMLElement;
      const buttonsContainer = this.selectedBeastElement.querySelector('.beast-action-buttons');

      if (buttonsContainer) {
        // 移除按钮容器
        this.selectedBeastElement.removeChild(buttonsContainer);
      }

      if (avatarContainer) {
        // 重置头像位置
        avatarContainer.style.transform = 'translateY(0)';
      }

      // 重置底部边距
      this.selectedBeastElement.style.marginBottom = '0';

      // 清除攻击范围预览
      this.eventSystem.emit('beast:clear_attack_range', {});

      // 清除选中状态
      this.selectedBeastElement = null;
    }
  }

  /**
   * 从野兽元素中查找野兽类型
   * @param element 野兽元素
   * @returns 野兽类型，如果找不到则返回null
   */
  private findBeastTypeFromElement(element: HTMLElement): BeastType | null {
    // 获取野兽名称元素
    const nameElement = element.querySelector('.beast-name');
    if (!nameElement) return null;

    // 获取野兽名称
    const beastName = nameElement.textContent;
    if (!beastName) return null;

    // 根据名称查找对应的野兽类型
    const beastTypes = Object.values(BeastType).filter(value => typeof value === 'number');

    for (const type of beastTypes) {
      const typeName = this.getBeastName(type as BeastType);
      if (typeName === beastName) {
        return type as BeastType;
      }
    }

    return null;
  }

  /**
   * 设置野兽拖拽事件
   * @param beastElement 野兽元素
   * @param avatarContainer 头像容器
   * @param beast 野兽对象
   */
  private setupDragEvents(beastElement: HTMLElement, avatarContainer: HTMLElement, beast: Beast): void {
    // 设置元素为可拖拽
    avatarContainer.setAttribute('draggable', 'true');

    // 添加拖拽开始事件
    avatarContainer.addEventListener('dragstart', (e) => {
      // 保存当前拖拽的野兽和元素
      this.draggedBeast = beast;
      this.draggedElement = beastElement;

      // 设置拖拽效果
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', beast.id);

        // 创建拖拽预览图像
        this.createDragPreview(beast, e);
      }

      // 添加拖拽样式
      beastElement.style.opacity = '0.5';

      // 显示攻击范围预览
      this.eventSystem.emit('beast:preview_attack_range', { beastType: beast.type });

      console.log(`BeastBarRenderer: 开始拖拽野兽，类型=${beast.type}，ID=${beast.id}`);
    });

    // 添加拖拽结束事件
    avatarContainer.addEventListener('dragend', (e) => {
      // 恢复样式
      beastElement.style.opacity = '1';

      // 如果没有成功放置，清除攻击范围预览
      if (this.draggedBeast) {
        console.log(`BeastBarRenderer: 拖拽结束但未成功放置，清除预览`);
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      }

      // 清除拖拽状态
      this.draggedBeast = null;
      this.draggedElement = null;

      // 移除拖拽预览元素
      if (this.dragPreviewElement && this.dragPreviewElement.parentNode) {
        this.dragPreviewElement.parentNode.removeChild(this.dragPreviewElement);
      }
      this.dragPreviewElement = null;
    });

    // 添加拖拽悬停事件，用于在拖拽过程中更新攻击范围预览
    document.addEventListener('dragover', (e) => {
      if (!this.draggedBeast) return;

      // 阻止默认行为以允许放置
      e.preventDefault();

      // 设置放置效果
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }

      // 获取鼠标位置
      const mouseX = e.clientX;
      const mouseY = e.clientY;

      // 检查是否在农场区域内
      const farmGrid = document.getElementById('farm-grid');
      if (farmGrid) {
        const farmRect = farmGrid.getBoundingClientRect();

        // 如果在农场区域内，触发更新攻击范围预览的事件
        if (
          mouseX >= farmRect.left &&
          mouseX <= farmRect.right &&
          mouseY >= farmRect.top &&
          mouseY <= farmRect.bottom
        ) {
          // 计算相对于农场的位置
          const relativeX = mouseX - farmRect.left;
          const relativeY = mouseY - farmRect.top;

          // 触发更新攻击范围预览的事件
          this.eventSystem.emit('beast:update_preview_position', {
            x: relativeX,
            y: relativeY
          });
        }
      }
    });

    // 添加放置事件
    document.addEventListener('drop', (e) => {
      if (!this.draggedBeast) return;

      // 阻止默认行为
      e.preventDefault();

      // 获取鼠标位置
      const mouseX = e.clientX;
      const mouseY = e.clientY;

      // 检查是否在农场区域内
      const farmGrid = document.getElementById('farm-grid');
      if (farmGrid) {
        const farmRect = farmGrid.getBoundingClientRect();

        // 如果在农场区域内，触发野兽入场事件
        if (
          mouseX >= farmRect.left &&
          mouseX <= farmRect.right &&
          mouseY >= farmRect.top &&
          mouseY <= farmRect.bottom
        ) {
          console.log(`BeastBarRenderer: 野兽放置在农场内，触发入场事件`);
          this.beastEnter(this.draggedBeast);
        } else {
          // 如果不在农场区域内，清除攻击范围预览
          console.log(`BeastBarRenderer: 野兽放置在农场外，清除预览`);
          this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
        }
      } else {
        // 如果找不到农场元素，清除攻击范围预览
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      }

      // 清除拖拽状态
      this.draggedBeast = null;
      this.draggedElement = null;
    });
  }

  /**
   * 创建拖拽预览元素
   * @param beast 野兽对象
   * @param e 拖拽事件
   */
  private createDragPreview(beast: Beast, e: DragEvent): void {
    // 创建预览元素
    const preview = document.createElement('div');
    preview.className = 'beast-drag-preview';
    preview.style.cssText = `
      position: fixed;
      top: -1000px;
      left: -1000px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background-color: #E8C07D;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      color: #594A41;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      pointer-events: none;
      z-index: 9999;
    `;
    preview.textContent = this.getBeastInitial(beast.type);

    // 添加到文档
    document.body.appendChild(preview);

    // 保存预览元素引用
    this.dragPreviewElement = preview;

    // 设置拖拽图像
    if (e.dataTransfer) {
      try {
        // 尝试使用预览元素作为拖拽图像
        e.dataTransfer.setDragImage(preview, 20, 20);
      } catch (error) {
        console.error('设置拖拽图像失败:', error);
      }
    }
  }
}