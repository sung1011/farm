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
      height: 50px;
      display: none;
      align-items: center;
      justify-content: flex-start;
      padding: 8px 12px;
      background: linear-gradient(135deg, rgba(246, 242, 233, 0.95) 0%, rgba(238, 230, 218, 0.95) 100%);
      border-top: 2px solid #AEC3B0;
      border-radius: 12px 12px 0 0;
      box-shadow: 0 -4px 20px rgba(89, 74, 65, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.3);
      backdrop-filter: blur(8px);
      z-index: 1000;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 8px;
      /* 纸质纹理效果 */
      background-image: 
        radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
        radial-gradient(circle at 80% 20%, rgba(0, 0, 0, 0.03) 1px, transparent 1px);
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

    const outsideBeasts = this.gameState.outsideBeasts || [];

    if (outsideBeasts.length === 0) {
      this.beastBarElement.innerHTML = '<div class="empty-message" style="width: 100%; text-align: center;">没有场外野兽</div>';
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

    // 只显示场外野兽
    if (outsideBeasts.length > 0) {
      // 添加场外标签
    //   beastList.appendChild(createDivider('场外:'));

      // 渲染场外野兽
      outsideBeasts.forEach((beast: Beast) => {
        const beastElement = this.createBeastElement(beast, false);
        beastList.appendChild(beastElement);
      });
    }

    this.beastBarElement.appendChild(beastList);
  }  /**
   * 创建野兽元素
   * @param beast 野兽对象
   * @param isInside 是否是场内野兽
   * @returns 野兽HTML元素
   */
  private createBeastElement(beast: Beast, isInside: boolean): HTMLElement {
    const beastElement = document.createElement('div');
    beastElement.className = `beast-card ${isInside ? 'beast-card-inside' : 'beast-card-outside'}`;

    // 野兽头像
    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.textContent = this.getBeastIcon(beast.type);

    // 野兽名称
    const name = document.createElement('div');
    name.className = 'beast-name';
    name.textContent = this.getBeastName(beast.type);

    // 添加基本元素
    beastElement.appendChild(avatar);
    beastElement.appendChild(name);

    // 添加点击/拖拽事件
    if (isInside) {
      // 场内野兽点击显示详情
      beastElement.addEventListener('click', () => {
        this.showBeastDetails(beast);
      });
    } else {
      // 场外野兽添加拖拽功能
      this.setupDragEvents(beastElement, avatar, beast);

      // 添加点击事件直接上场
      beastElement.addEventListener('click', () => {
        this.beastEnter(beast);
      });

      // 添加驱逐按钮
      const dismissButton = document.createElement('button');
      dismissButton.className = 'beast-dismiss-button';
      dismissButton.innerHTML = '<i data-feather="x"></i>';
      dismissButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.beastDismiss(beast);
      });

      beastElement.appendChild(dismissButton);
    }

    return beastElement;
  }

  /**
   * 获取野兽emoji图标
   * @param type 野兽类型
   * @returns emoji图标
   */
  private getBeastIcon(type: BeastType): string {
    switch (type) {
      case BeastType.RAT:
        return '🐀';
      case BeastType.BOAR:
        return '🐗';
      case BeastType.FOX:
        return '🦊';
      case BeastType.RABBIT:
        return '🐇';
      case BeastType.CHICKEN:
        return '🐓';
      case BeastType.WILD_CAT:
        return '🐈';
      case BeastType.WATER_BIRD:
        return '🦆';
      case BeastType.SCORPION:
        return '🦂';
      case BeastType.GOAT:
        return '🐐';
      case BeastType.SPIDER:
        return '🕷️';
      case BeastType.BAT:
        return '🦇';
      case BeastType.BEAR_KING:
        return '🐻';
      case BeastType.GHOST_OWL:
        return '🦉';
      case BeastType.SQUIRREL_PACK:
        return '🐿️';
      case BeastType.ANCIENT_TURTLE:
        return '🐢';
      case BeastType.PEACOCK:
        return '🦚';
      case BeastType.WOLF:
        return '🐺';
      case BeastType.BEAR:
        return '🐻';
      case BeastType.SNAKE:
        return '🐍';
      case BeastType.ANCIENT_BULL:
        return '🐂';
      case BeastType.MOON_DEER:
        return '🦌';
      case BeastType.FIRE_BIRD:
        return '🔥';
      case BeastType.DRAGON:
        return '🐉';
      case BeastType.TREE_SPIRIT:
        return '🌳';
      default:
        return '🐾';
    }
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
   * @param avatar 头像元素
   * @param beast 野兽对象
   */
  private setupDragEvents(beastElement: HTMLElement, avatar: HTMLElement, beast: Beast): void {
    // 设置元素为可拖拽
    avatar.setAttribute('draggable', 'true');

    // 添加拖拽开始事件
    avatar.addEventListener('dragstart', (e) => {
      // 保存当前拖拽的野兽
      this.draggedBeast = beast;

      // 设置拖拽效果
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', beast.id);

        // 创建拖拽预览图像
        this.createDragPreview(beast, e);
      }

      // 添加拖拽样式
      beastElement.style.opacity = '0.5';
      beastElement.classList.add('dragging');

      // 显示攻击范围预览
      this.eventSystem.emit('beast:preview_attack_range', { beastType: beast.type });

      console.log(`BeastBarRenderer: 开始拖拽野兽，类型=${beast.type}，ID=${beast.id}`);
    });

    // 添加拖拽结束事件
    avatar.addEventListener('dragend', () => {
      // 恢复样式
      beastElement.style.opacity = '1';
      beastElement.classList.remove('dragging');

      // 如果没有成功放置，清除攻击范围预览
      if (this.draggedBeast) {
        console.log(`BeastBarRenderer: 拖拽结束但未成功放置，清除预览`);
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      }

      // 清除拖拽状态
      this.draggedBeast = null;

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
    preview.textContent = this.getBeastIcon(beast.type);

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