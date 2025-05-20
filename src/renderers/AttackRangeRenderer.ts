import { EventSystem } from '../core/EventSystem';
import { GameState } from '../core/GameState';
import { BeastType } from '../constants/GameConstants';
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
    this.eventSystem.on('beast:clear_attack_range', (data: any) => {
      console.log('AttackRangeRenderer: 清除野兽攻击范围预览');
      this.clearAttackRangePreview();
    });

    // 监听野兽入场事件，清除攻击范围预览
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: any) => {
      this.clearAttackRangePreview();
    });

    // 监听野兽退场事件，清除攻击范围预览
    this.eventSystem.on(BattleEvents.BEAST_EXITED, (data: any) => {
      this.clearAttackRangePreview();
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

    // 获取农场中心位置
    const { rows, cols } = this.gameState.farmSize;
    const centerRow = Math.floor(rows / 2);
    const centerCol = Math.floor(cols / 2);
    const centerIndex = centerRow * cols + centerCol;

    // 获取攻击范围
    const rangeIndices = BeastAttackRangeHelper.getAttackRange(
      beastType,
      centerIndex,
      cols,
      rows
    );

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
        overlay.className = 'attack-range-overlay';
        overlay.style.cssText = `
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba(255, 0, 0, 0.3);
          border: 2px solid rgba(255, 0, 0, 0.6);
          border-radius: 8px;
          pointer-events: none;
          z-index: 10;
        `;

        // 添加野兽头像指示器
        if (this.currentBeastType) {
          const beastIndicator = document.createElement('div');
          beastIndicator.className = 'beast-indicator';
          beastIndicator.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 20px;
            height: 20px;
            background-color: #E8C07D;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: #594A41;
            font-size: 12px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          `;
          beastIndicator.textContent = this.getBeastInitial(this.currentBeastType);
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
   */
  public clearAttackRangePreview(): void {
    // 移除所有覆盖层
    this.rangeOverlayElements.forEach(overlay => {
      overlay.parentElement?.removeChild(overlay);
    });
    this.rangeOverlayElements = [];
    this.currentBeastType = null;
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
