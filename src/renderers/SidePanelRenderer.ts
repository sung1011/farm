import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { TileType } from '../constants/GameConstants';

/**
 * 田间作物生长日志渲染器
 * 在农田舞台右上角提供轻量级“田况”徽章与绘本风弹出浮窗，修复旧版越界隐藏问题
 */
export class SidePanelRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private cropPanelElement: HTMLElement | null = null;
  private triggerButton: HTMLButtonElement | null = null;

  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    this.setupEventListeners();
  }

  private initializeDOM(): void {
    // 在农田舞台顶部铭牌右侧挂载“田况”胶囊按钮
    const summarySlot = document.getElementById('stage-crop-summary');
    if (summarySlot) {
      this.triggerButton = document.createElement('button');
      this.triggerButton.type = 'button';
      this.triggerButton.className = 'crop-summary-pill';
      this.triggerButton.style.cssText = `
        padding: 2px 9px;
        border-radius: 999px;
        border: 1px solid rgba(94, 140, 106, 0.45);
        background: rgba(255, 253, 248, 0.9);
        color: #436E4E;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      `;
      this.triggerButton.textContent = '田况 0';
      this.triggerButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePanel();
      });
      summarySlot.innerHTML = '';
      summarySlot.appendChild(this.triggerButton);
    }

    this.cropPanelElement = document.createElement('aside');
    this.cropPanelElement.className = 'crop-drawer-popover';
    this.cropPanelElement.id = DOMElementId.CROP_PANEL;
    this.cropPanelElement.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px dashed #CBBBA0;">
        <strong style="font-size:13px;color:#4A3C33;">田间生长日志</strong>
        <span style="font-size:11px;color:#7D6C5E;">实时监测</span>
      </div>
      <div class="crop-progress" style="display:flex;flex-direction:column;gap:6px;"></div>
    `;
    document.body.appendChild(this.cropPanelElement);

    document.addEventListener('click', (e) => {
      if (
        this.cropPanelElement?.classList.contains('visible') &&
        !this.cropPanelElement.contains(e.target as Node) &&
        e.target !== this.triggerButton
      ) {
        this.cropPanelElement.classList.remove('visible');
      }
    });

    this.update();
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.TILE_UPDATED, () => this.update());
    this.eventSystem.on(GameEvents.CROP_ACTION, () => this.update());
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => this.update());
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode?: string } | string) => {
      const mode = typeof data === 'string' ? data : data?.mode;
      if (mode && mode !== 'farm') {
        this.cropPanelElement?.classList.remove('visible');
      }
    });
  }

  private togglePanel(): void {
    if (!this.cropPanelElement) return;
    this.cropPanelElement.classList.toggle('visible');
    if (this.cropPanelElement.classList.contains('visible')) {
      this.update();
    }
  }

  public update(): void {
    const state = this.store.getState();
    if (!state) return;

    const growingCrops = state.tiles.filter(
      tile => tile.type === TileType.CROP && tile.crop
    );
    const ripeCount = growingCrops.filter(t => t.crop?.isFruit()).length;

    if (this.triggerButton) {
      this.triggerButton.textContent =
        ripeCount > 0
          ? `可收获 ${ripeCount} · 在长 ${growingCrops.length}`
          : `田况 · 作物 ${growingCrops.length}`;
    }

    if (!this.cropPanelElement) return;
    const cropProgressElement = this.cropPanelElement.querySelector('.crop-progress');
    if (!cropProgressElement) return;

    cropProgressElement.innerHTML = '';

    if (growingCrops.length === 0) {
      cropProgressElement.innerHTML =
        '<div style="font-size:12px;color:#7D6C5E;text-align:center;padding:12px 4px;">田垄静谧，点击空白地块播撒种子吧</div>';
      return;
    }

    growingCrops.forEach((tile) => {
      const cols = state.farmSize.cols || 6;
      const tileIndex = state.tiles.indexOf(tile);
      const x = tileIndex % cols;
      const y = Math.floor(tileIndex / cols);
      const healthPercent = tile.crop ? Math.round((tile.crop.stats.health / tile.crop.stats.maxHealth) * 100) : 0;

      const cropElement = document.createElement('div');
      cropElement.style.cssText = `
        padding: 7px 9px;
        border-radius: 9px;
        background: #FFFDF8;
        border: 1px solid #DFD3BE;
        font-size: 11px;
      `;
      cropElement.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-weight:700;color:#4A3C33;">
          <span>田垄 (${x + 1}, ${y + 1})</span>
          <span style="color:${healthPercent >= 100 ? '#C68B2C' : '#5E8C6A'};">${this.getCropStageName(healthPercent)} · ${healthPercent}%</span>
        </div>
        <div style="height:5px;background:#EAE2D1;border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${healthPercent}%;background:${healthPercent >= 100 ? '#E5B869' : '#68A375'};border-radius:999px;"></div>
        </div>
      `;
      cropProgressElement.appendChild(cropElement);
    });
  }

  private getCropStageName(progress: number): string {
    if (progress < 25) return '萌芽期';
    if (progress < 55) return '幼苗期';
    if (progress < 85) return '抽枝期';
    if (progress < 100) return '结蕾期';
    return '可采摘';
  }

  public forceRender(): void {
    this.update();
  }
}