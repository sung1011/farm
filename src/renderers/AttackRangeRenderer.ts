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

    // 发送野兽出场位置信息事件
    this.eventSystem.emit('beast:spawn_position_selected', {
      beastType: beastType,
      positionIndex: spawnPositionIndex
    });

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

    // 为每个在攻击范围内的地块创建覆盖层
    rangeIndices.forEach(index => {
      if (index >= 0 && index < plotElements.length) {
        const plotElement = plotElements[index] as HTMLElement;
        const overlay = document.createElement('div');

        // 判断是否是野兽出场位置
        const isSpawnPosition = index === this.beastSpawnPositionIndex;

        // 根据是否是出场位置设置不同的样式
        overlay.className = isSpawnPosition ? 'attack-range-overlay spawn-position' : 'attack-range-overlay';

        // 设置基本样式
        let bgColor = isSpawnPosition ? 'rgba(0, 128, 255, 0.4)' : 'rgba(255, 0, 0, 0.3)';
        let borderColor = isSpawnPosition ? 'rgba(0, 128, 255, 0.8)' : 'rgba(255, 0, 0, 0.6)';

        overlay.style.cssText = `
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: ${bgColor};
          border: 2px solid ${borderColor};
          border-radius: 8px;
          pointer-events: none;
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

        // 设置相对定位，以便覆盖层能够正确定位
        if (plotElement.style.position !== 'relative') {
          plotElement.style.position = 'relative';
        }

        // 添加到地块元素
        plotElement.appendChild(overlay);
        this.rangeOverlayElements.push(overlay);
      }
    });
  }

  /**
   * 清除攻击范围预览
   * @param clearSpawnPosition 是否清除出场位置信息，默认为false
   */
  public clearAttackRangePreview(clearSpawnPosition: boolean = false): void {
    // 移除所有覆盖层
    this.rangeOverlayElements.forEach(overlay => {
      overlay.parentElement?.removeChild(overlay);
    });
    this.rangeOverlayElements = [];

    // 保存当前野兽类型和出场位置
    const savedBeastType = this.currentBeastType;
    const savedSpawnPosition = this.beastSpawnPositionIndex;

    // 清除当前野兽类型
    this.currentBeastType = null;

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
