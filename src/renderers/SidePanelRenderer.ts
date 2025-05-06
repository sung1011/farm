import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { TileType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';

/**
 * 侧滑面板渲染器
 * 负责渲染游戏侧滑面板，包括作物生长进度等信息
 */
export class SidePanelRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private cropPanelElement: HTMLElement | null = null;

  /**
   * 构造函数
   * @param store 游戏状态存储
   * @param eventSystem 事件系统
   */
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    // 在document加载完成后初始化DOM
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    // 设置事件监听器
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    // 创建侧滑面板
    this.cropPanelElement = document.createElement('div');
    this.cropPanelElement.className = 'side-panel';
    this.cropPanelElement.id = DOMElementId.CROP_PANEL;

    // 构建侧滑面板内容
    this.cropPanelElement.innerHTML = `
      <div class="panel-title">作物生长进度</div>
      <div class="crop-progress">
        <!-- 生长进度内容会在update方法中更新 -->
      </div>
    `;

    // 将侧滑面板添加到文档中
    document.body.appendChild(this.cropPanelElement);

    // 添加面板切换按钮（可选）
    const panelToggleBtn = document.createElement('div');
    panelToggleBtn.className = 'panel-toggle-btn';
    panelToggleBtn.textContent = '>';
    panelToggleBtn.addEventListener('click', () => {
      this.togglePanel();
    });
    this.cropPanelElement.appendChild(panelToggleBtn);

    // 初始渲染
    this.update();
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听地块更新事件
    this.eventSystem.on(GameEvents.TILE_UPDATED, () => {
      this.update();
    });

    // 监听作物操作事件
    this.eventSystem.on(GameEvents.CROP_ACTION, () => {
      this.update();
    });

    // 监听状态更新事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.update();
    });
  }

  /**
   * 切换面板显示/隐藏
   */
  private togglePanel(): void {
    if (!this.cropPanelElement) return;

    if (this.cropPanelElement.classList.contains('visible')) {
      this.cropPanelElement.classList.remove('visible');
    } else {
      this.cropPanelElement.classList.add('visible');
      this.update(); // 显示时更新内容
    }
  }

  /**
   * 更新侧滑面板内容
   */
  public update(): void {
    if (!this.cropPanelElement) return;

    const cropProgressElement = this.cropPanelElement.querySelector('.crop-progress');
    if (!cropProgressElement) return;

    // 获取当前游戏状态
    const state = this.store.getState();
    if (!state) return;

    // 清空现有内容
    cropProgressElement.innerHTML = '';

    // 获取所有正在生长的作物
    const growingCrops = state.tiles.filter(
      tile => tile.type === TileType.CROP && tile.crop
    );

    if (growingCrops.length === 0) {
      // 没有正在生长的作物
      cropProgressElement.innerHTML = '<div class="no-crops">没有正在生长的作物</div>';
      return;
    }

    // 为每个正在生长的作物创建进度元素
    growingCrops.forEach((tile, index) => {
      // 计算x,y坐标
      const cols = state.farmSize.cols;
      const tileIndex = state.tiles.indexOf(tile);
      const x = tileIndex % cols;
      const y = Math.floor(tileIndex / cols);

      // 创建作物进度元素
      const cropElement = document.createElement('div');
      cropElement.className = 'crop-item';

      // 获取健康值百分比作为生长进度
      const healthPercent = tile.crop ? (tile.crop.stats.health / tile.crop.stats.maxHealth) * 100 : 0;

      // 设置作物内容
      cropElement.innerHTML = `
        <div class="crop-location">位置: (${x+1}, ${y+1})</div>
        <div class="crop-health">生长度: ${tile.crop?.stats.health || 0}</div>
        <div class="crop-progress-bar">
          <div class="progress-fill" style="width: ${healthPercent}%"></div>
        </div>
        <div class="crop-stage">阶段: ${this.getCropStageName(healthPercent)}</div>
      `;

      // 添加到面板
      cropProgressElement.appendChild(cropElement);
    });
  }

  /**
   * 获取作物生长阶段名称
   * @param progress 生长进度百分比
   * @returns 生长阶段名称
   */
  private getCropStageName(progress: number): string {
    if (progress < 25) {
      return '发芽期';
    } else if (progress < 50) {
      return '幼苗期';
    } else if (progress < 75) {
      return '生长期';
    } else if (progress < 100) {
      return '成熟期';
    } else {
      return '完全成熟';
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
} 