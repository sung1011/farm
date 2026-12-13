import { EventSystem } from '../systems/EventSystem';
import { GameState } from '../core/GameState';
import { BeastType, TileType } from '../constants/GameConstants';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';
import { BattleEvents } from '../constants/EventConstants';

/**
 * 攻击范围渲染器
 * 用于在农场上显示野兽的攻击范围预览
 */
export class AttackRangeRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private rangeOverlayElements: HTMLElement[] = [];
  private currentBeastType: BeastType | null = null;
  private beastSpawnPositionIndex: number | null = null;
  private isDragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private dragContainer: HTMLElement | null = null;

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   */
  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;

    // 设置事件监听
    this.setupEventListeners();
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听野兽待选状态事件
    this.eventSystem.on('beast:preview_attack_range', (data: { beastType: BeastType }) => {
      console.log('AttackRangeRenderer: 显示野兽攻击范围预览', data);
      this.showAttackRangePreview(data.beastType);
    });

    // 监听清除攻击范围预览事件
    this.eventSystem.on('beast:clear_attack_range', (data: { clearSpawnPosition?: boolean } = {}) => {
      console.log('AttackRangeRenderer: 清除野兽攻击范围预览', data);
      this.clearAttackRangePreview(data.clearSpawnPosition);
    });

    // 监听野兽入场事件，清除攻击范围预览（包括出场位置信息）
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.clearAttackRangePreview(true);
    });

    // 监听野兽退场事件，清除攻击范围预览（包括出场位置信息）
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => {
      this.clearAttackRangePreview(true);
    });

    // 监听拖拽过程中更新预览位置的事件
    this.eventSystem.on('beast:update_preview_position', (data: { x: number, y: number }) => {
      console.log('AttackRangeRenderer: 更新预览位置', data);
      this.updatePreviewPosition(data.x, data.y);
    });

    // 不再监听游戏状态更新事件，避免循环触发
    // 预览效果应该保持不变，直到用户主动取消或确认
  }

  /**
   * 显示野兽攻击范围预览
   * @param beastType 野兽类型
   */
  public showAttackRangePreview(beastType: BeastType): void {
    // 清除之前的预览
    this.clearAttackRangePreview();

    // 保存当前野兽类型
    this.currentBeastType = beastType;

    // 获取农场网格元素
    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById('farm-grid');
      if (!this.farmGridElement) {
        console.error('AttackRangeRenderer: 无法找到农场网格元素');
        return;
      }
    }

    // 获取农场尺寸
    const { rows, cols } = this.gameState.farmSize;

    // 找出所有空地块
    const emptyTiles = this.gameState.tiles.filter(tile =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    // 找出所有有效的出场位置（攻击范围不越界）
    const validPositions: number[] = [];

    for (const tile of emptyTiles) {
      const tileIndex = tile.index;

      // 获取该位置的攻击范围
      const attackRange = BeastAttackRangeHelper.getAttackRange(
        beastType,
        tileIndex,
        cols,
        rows
      );

      // 检查攻击范围是否完全在农场内
      const isRangeValid = attackRange.every((index: number) => index >= 0 && index < rows * cols);

      if (isRangeValid) {
        validPositions.push(tileIndex);
      }
    }

    // 随机选择一个有效位置
    let spawnPositionIndex: number;

    if (validPositions.length > 0) {
      const randomIndex = Math.floor(Math.random() * validPositions.length);
      spawnPositionIndex = validPositions[randomIndex];
      console.log(`AttackRangeRenderer: 随机选择位置 ${spawnPositionIndex} 作为野兽出场位置`);
    } else {
      // 如果没有有效位置，使用中心位置
      const centerRow = Math.floor(rows / 2);
      const centerCol = Math.floor(cols / 2);
      spawnPositionIndex = centerRow * cols + centerCol;
      console.log(`AttackRangeRenderer: 没有有效的随机位置，使用中心位置 ${spawnPositionIndex}`);
    }

    // 获取攻击范围
    const rangeIndices = BeastAttackRangeHelper.getAttackRange(
      beastType,
      spawnPositionIndex,
      cols,
      rows
    );

    // 确定野兽出场位置
    this.beastSpawnPositionIndex = spawnPositionIndex;

    // 不再发送野兽出场位置信息事件，避免循环触发
    // 只在拖动结束时发送该事件
    // 直接在本地保存出场位置信息
    console.log(`AttackRangeRenderer: 本地保存野兽出场位置，类型=${beastType}，位置=${spawnPositionIndex}`);

    // 创建攻击范围覆盖层
    this.createRangeOverlays(rangeIndices);
  }

  /**
   * 创建攻击范围覆盖层
   * @param rangeIndices 攻击范围内的地块索引数组
   */
  private createRangeOverlays(rangeIndices: number[]): void {
    // 获取所有地块元素
    const plotElements = this.farmGridElement?.querySelectorAll('.plot');
    if (!plotElements) {
      console.error('AttackRangeRenderer: 无法找到地块元素');
      return;
    }

    // 创建一个容器来包含所有攻击范围覆盖层，方便整体拖动
    this.dragContainer = document.createElement('div');
    this.dragContainer.className = 'attack-range-container';
    this.dragContainer.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 100;
    `;

    // 将容器添加到农场网格元素
    this.farmGridElement?.appendChild(this.dragContainer);

    // 为每个在攻击范围内的地块创建覆盖层
    rangeIndices.forEach(index => {
      if (index >= 0 && index < plotElements.length) {
        const plotElement = plotElements[index] as HTMLElement;
        const overlay = document.createElement('div');

        // 判断是否是野兽出场位置
        const isSpawnPosition = index === this.beastSpawnPositionIndex;

        // 根据是否是出场位置设置不同的样式
        overlay.className = isSpawnPosition ? 'attack-range-overlay spawn-position' : 'attack-range-overlay';
        overlay.dataset.tileIndex = index.toString();

        // 获取地块的位置信息
        const rect = plotElement.getBoundingClientRect();
        const farmGridRect = this.farmGridElement!.getBoundingClientRect();

        // 计算相对于农场网格的位置
        const left = rect.left - farmGridRect.left;
        const top = rect.top - farmGridRect.top;

        // 设置基本样式
        let bgColor = isSpawnPosition ? 'rgba(0, 128, 255, 0.4)' : 'rgba(255, 0, 0, 0.3)';
        let borderColor = isSpawnPosition ? 'rgba(0, 128, 255, 0.8)' : 'rgba(255, 0, 0, 0.6)';

        overlay.style.cssText = `
          position: absolute;
          top: ${top}px;
          left: ${left}px;
          width: ${rect.width}px;
          height: ${rect.height}px;
          background-color: ${bgColor};
          border: 2px solid ${borderColor};
          border-radius: 8px;
          pointer-events: auto;
          z-index: 10;
        `;

        // 添加野兽头像指示器
        if (this.currentBeastType) {
          const beastIndicator = document.createElement('div');
          beastIndicator.className = 'beast-indicator';

          // 为出场位置的指示器设置不同样式
          const indicatorBgColor = isSpawnPosition ? '#4A90E2' : '#E8C07D';
          const indicatorSize = isSpawnPosition ? '30px' : '20px';
          const indicatorFontSize = isSpawnPosition ? '16px' : '12px';

          beastIndicator.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: ${indicatorSize};
            height: ${indicatorSize};
            background-color: ${indicatorBgColor};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: #FFFFFF;
            font-size: ${indicatorFontSize};
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
            z-index: 11;
          `;

          // 为出场位置添加特殊标记
          if (isSpawnPosition) {
            beastIndicator.textContent = '出';

            // 添加野兽图标
            const beastIcon = document.createElement('div');
            beastIcon.className = 'beast-icon';
            beastIcon.style.cssText = `
              position: absolute;
              top: -15px;
              left: 50%;
              transform: translateX(-50%);
              background-color: #FFFFFF;
              border-radius: 50%;
              width: 24px;
              height: 24px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
              z-index: 12;
            `;
            beastIcon.textContent = this.getBeastInitial(this.currentBeastType);
            overlay.appendChild(beastIcon);
          } else {
            beastIndicator.textContent = this.getBeastInitial(this.currentBeastType);
          }

          overlay.appendChild(beastIndicator);
        }

        // 添加到拖动容器
        if (this.dragContainer) {
          this.dragContainer.appendChild(overlay);
          this.rangeOverlayElements.push(overlay);
        }
      }
    });

    // 设置拖动事件
    this.setupDragEvents();
  }

  /**
   * 设置拖动事件
   */
  private setupDragEvents(): void {
    if (!this.dragContainer) return;

    // 设置拖动容器的鼠标样式
    this.dragContainer.style.cursor = 'move';

    // 鼠标按下事件
    this.dragContainer.addEventListener('mousedown', (e: MouseEvent) => {
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;

      // 防止事件冒泡和默认行为
      e.stopPropagation();
      e.preventDefault();

      // 添加鼠标移动和松开事件
      document.addEventListener('mousemove', this.handleMouseMove);
      document.addEventListener('mouseup', this.handleMouseUp);
    });
  }

  /**
   * 处理鼠标移动事件
   */
  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isDragging || !this.dragContainer) return;

    // 计算移动距离
    const deltaX = e.clientX - this.dragStartX;
    const deltaY = e.clientY - this.dragStartY;

    // 更新拖动起点
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;

    // 移动所有覆盖层
    this.rangeOverlayElements.forEach(overlay => {
      const currentLeft = parseInt(overlay.style.left) || 0;
      const currentTop = parseInt(overlay.style.top) || 0;

      overlay.style.left = `${currentLeft + deltaX}px`;
      overlay.style.top = `${currentTop + deltaY}px`;
    });
  };

  /**
   * 处理鼠标松开事件
   */
  private handleMouseUp = (_e: MouseEvent): void => {
    if (!this.isDragging || !this.dragContainer || !this.farmGridElement || !this.currentBeastType) return;

    this.isDragging = false;

    // 移除鼠标移动和松开事件
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);

    // 获取所有地块元素
    const plotElements = this.farmGridElement.querySelectorAll('.plot');
    if (!plotElements.length) return;

    // 找到当前野兽出场位置的覆盖层
    const spawnOverlay = this.rangeOverlayElements.find(overlay =>
      overlay.classList.contains('spawn-position')
    );

    if (!spawnOverlay) return;

    // 获取覆盖层的中心点
    const overlayRect = spawnOverlay.getBoundingClientRect();
    const centerX = overlayRect.left + overlayRect.width / 2;
    const centerY = overlayRect.top + overlayRect.height / 2;

    // 找到最近的地块
    let closestPlot: HTMLElement | null = null;
    let minDistance = Number.MAX_VALUE;

    plotElements.forEach((plot) => {
      const plotRect = plot.getBoundingClientRect();
      const plotCenterX = plotRect.left + plotRect.width / 2;
      const plotCenterY = plotRect.top + plotRect.height / 2;

      const distance = Math.sqrt(
        Math.pow(centerX - plotCenterX, 2) +
        Math.pow(centerY - plotCenterY, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestPlot = plot as HTMLElement;
      }
    });

    if (!closestPlot) return;

    // 获取最近地块的索引
    const newPositionIndex = Array.from(plotElements).indexOf(closestPlot);

    // 检查新位置是否有效（攻击范围不越界）
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      this.currentBeastType,
      newPositionIndex,
      cols,
      rows
    );

    const isRangeValid = attackRange.every((index: number) =>
      index >= 0 && index < rows * cols
    );

    if (isRangeValid) {
      // 更新野兽出场位置
      this.beastSpawnPositionIndex = newPositionIndex;

      // 保存当前野兽类型
      const currentBeastType = this.currentBeastType;

      // 发送野兽出场位置信息事件
      this.eventSystem.emit('beast:spawn_position_selected', {
        beastType: currentBeastType,
        positionIndex: newPositionIndex
      });

      console.log(`AttackRangeRenderer: 更新野兽出场位置为 ${newPositionIndex}`);

      // 延迟一帧再重新显示攻击范围预览，避免与事件处理冲突
      setTimeout(() => {
        if (this.currentBeastType === null && currentBeastType) {
          // 如果当前野兽类型已被清除，但我们仍然需要显示预览
          this.showAttackRangePreview(currentBeastType);
        }
      }, 0);
    } else {
      console.log(`AttackRangeRenderer: 新位置 ${newPositionIndex} 的攻击范围会越界，恢复原位置`);

      // 恢复原位置
      this.showAttackRangePreview(this.currentBeastType);
    }
  };

  /**
   * 根据鼠标位置更新预览位置
   * @param x 鼠标相对于农场的X坐标
   * @param y 鼠标相对于农场的Y坐标
   */
  private updatePreviewPosition(x: number, y: number): void {
    if (!this.farmGridElement || !this.currentBeastType) return;

    // 获取所有地块元素
    const plotElements = this.farmGridElement.querySelectorAll('.plot');
    if (!plotElements.length) return;

    // 找到最接近鼠标位置的地块
    let closestPlot: HTMLElement | null = null;
    let minDistance = Number.MAX_VALUE;

    plotElements.forEach((plot) => {
      const plotRect = plot.getBoundingClientRect();
      const farmRect = this.farmGridElement!.getBoundingClientRect();

      // 计算地块中心点相对于农场的坐标
      const plotCenterX = (plotRect.left - farmRect.left) + plotRect.width / 2;
      const plotCenterY = (plotRect.top - farmRect.top) + plotRect.height / 2;

      // 计算距离
      const distance = Math.sqrt(
        Math.pow(x - plotCenterX, 2) +
        Math.pow(y - plotCenterY, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestPlot = plot as HTMLElement;
      }
    });

    if (!closestPlot) return;

    // 获取最近地块的索引
    const newPositionIndex = Array.from(plotElements).indexOf(closestPlot);

    // 如果位置没有变化，不需要更新
    if (newPositionIndex === this.beastSpawnPositionIndex) return;

    // 检查新位置是否有效（攻击范围不越界）
    const { rows, cols } = this.gameState.farmSize;
    const attackRange = BeastAttackRangeHelper.getAttackRange(
      this.currentBeastType,
      newPositionIndex,
      cols,
      rows
    );

    const isRangeValid = attackRange.every((index: number) =>
      index >= 0 && index < rows * cols
    );

    if (isRangeValid) {
      // 更新野兽出场位置
      this.beastSpawnPositionIndex = newPositionIndex;

      // 保存当前野兽类型
      const currentBeastType = this.currentBeastType;

      // 发送野兽出场位置信息事件
      this.eventSystem.emit('beast:spawn_position_selected', {
        beastType: currentBeastType,
        positionIndex: newPositionIndex
      });

      console.log(`AttackRangeRenderer: 拖拽更新野兽出场位置为 ${newPositionIndex}`);

      // 重新显示攻击范围预览
      this.showAttackRangePreview(currentBeastType);
    }
  }

  /**
   * 清除攻击范围预览
   * @param clearSpawnPosition 是否清除出场位置信息，默认为false
   * @param keepBeastType 是否保留当前野兽类型，默认为false
   */
  public clearAttackRangePreview(clearSpawnPosition: boolean = false, keepBeastType: boolean = false): void {
    // 移除所有覆盖层
    this.rangeOverlayElements.forEach(overlay => {
      overlay.parentElement?.removeChild(overlay);
    });
    this.rangeOverlayElements = [];

    // 移除拖动容器
    if (this.dragContainer) {
      this.dragContainer.parentElement?.removeChild(this.dragContainer);
      this.dragContainer = null;
    }

    // 移除鼠标事件监听器
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    this.isDragging = false;

    // 保存当前野兽类型和出场位置
    const savedBeastType = this.currentBeastType;
    const savedSpawnPosition = this.beastSpawnPositionIndex;

    // 根据参数决定是否清除当前野兽类型
    if (!keepBeastType) {
      this.currentBeastType = null;
    }

    // 根据参数决定是否清除出场位置信息
    if (clearSpawnPosition) {
      this.beastSpawnPositionIndex = null;
      console.log('AttackRangeRenderer: 清除攻击范围预览和出场位置信息');
    } else {
      console.log(`AttackRangeRenderer: 清除攻击范围预览，保留出场位置信息: 类型=${savedBeastType}, 位置=${savedSpawnPosition}`);
    }
  }

  /**
   * 获取野兽名称首字母
   * @param beastType 野兽类型
   * @returns 野兽名称首字母
   */
  private getBeastInitial(beastType: BeastType): string {
    const beastNames: Record<BeastType, string> = {
      [BeastType.RAT]: '鼠',
      [BeastType.BOAR]: '猪',
      [BeastType.FOX]: '狐',
      [BeastType.RABBIT]: '兔',
      [BeastType.CHICKEN]: '鸡',
      [BeastType.WILD_CAT]: '猫',
      [BeastType.WATER_BIRD]: '鸟',
      [BeastType.SCORPION]: '蝎',
      [BeastType.GOAT]: '羊',
      [BeastType.BAT]: '蝠',
      [BeastType.BEAR_KING]: '熊',
      [BeastType.GHOST_OWL]: '鸮',
      [BeastType.SQUIRREL_PACK]: '松',
      [BeastType.ANCIENT_TURTLE]: '龟',
      [BeastType.PEACOCK]: '孔',
      [BeastType.WOLF]: '狼',
      [BeastType.BEAR]: '熊',
      [BeastType.SPIDER]: '蛛',
      [BeastType.SNAKE]: '蛇',
      [BeastType.ANCIENT_BULL]: '牛',
      [BeastType.MOON_DEER]: '鹿',
      [BeastType.FIRE_BIRD]: '凤',
      [BeastType.DRAGON]: '龙',
      [BeastType.TREE_SPIRIT]: '树'
    };

    return beastNames[beastType] || '兽';
  }
}
