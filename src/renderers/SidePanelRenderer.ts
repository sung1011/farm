import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { TileType } from '../constants/GameConstants';

/**
 * 田间作物生长日志渲染器（绑定顶栏右侧木雕信封按钮 #crop-log-btn）
 */
export class SidePanelRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private cropPanelElement: HTMLElement | null = null;
  private boundLogBtn: HTMLElement | null = null;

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

  private ensureLogBtnBound(): void {
    const btn = document.getElementById('crop-log-btn');
    if (btn && btn !== this.boundLogBtn) {
      this.boundLogBtn = btn;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePanel();
      });
    }
  }

  private initializeDOM(): void {
    this.ensureLogBtnBound();

    this.cropPanelElement = document.createElement('aside');
    this.cropPanelElement.className = 'crop-drawer-popover';
    this.cropPanelElement.id = DOMElementId.CROP_PANEL;
    this.cropPanelElement.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1.5px dashed #B59264;">
        <strong style="font-size:13px;color:#3E230E;">📜 田间生长卷宗</strong>
        <span id="crop-popover-season" style="font-size:11px;font-weight:700;color:#5D8C38;">当季：萝卜</span>
      </div>
      <div class="crop-progress" style="display:flex;flex-direction:column;gap:6px;"></div>
    `;
    document.body.appendChild(this.cropPanelElement);

    document.addEventListener('click', (e) => {
      const target = e.target as Node;
      if (
        this.cropPanelElement?.classList.contains('visible') &&
        !this.cropPanelElement.contains(target) &&
        !this.boundLogBtn?.contains(target)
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
    this.ensureLogBtnBound();

    const state = this.store.getState();
    if (!state) return;

    const growingCrops = state.tiles.filter(
      tile => tile.type === TileType.CROP && tile.crop
    );
    const ripeCount = growingCrops.filter(t => t.crop?.isFruit()).length;

    const badgeDot = document.getElementById('crop-log-dot');
    if (badgeDot) {
      const countToShow = ripeCount > 0 ? ripeCount : growingCrops.length;
      badgeDot.textContent = countToShow.toString();
      badgeDot.classList.toggle('has-items', countToShow > 0);
    }

    const seasonLabel = document.getElementById('crop-popover-season');
    if (seasonLabel && state.getGameConfig) {
      const farmLevel = state.farmLevel || 1;
      const detail = state.getGameConfig()?.farmLevelDetails?.[farmLevel - 1];
      if (detail) {
        seasonLabel.textContent = `Lv.${farmLevel} · ${detail.fruit}`;
      }
    }

    if (!this.cropPanelElement) return;
    const cropProgressElement = this.cropPanelElement.querySelector('.crop-progress');
    if (!cropProgressElement) return;

    cropProgressElement.innerHTML = '';

    if (growingCrops.length === 0) {
      cropProgressElement.innerHTML =
        '<div style="font-size:12px;color:#6E5136;text-align:center;padding:12px 4px;">沙盘泥垄静谧，点击空地播撒良种吧</div>';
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
        background: #FFF9EC;
        border: 1.5px solid #C9A97C;
        font-size: 11px;
      `;
      cropElement.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-weight:800;color:#422713;">
          <span>泥垄 (${x + 1}, ${y + 1})</span>
          <span style="color:${healthPercent >= 100 ? '#C47B14' : '#4E8A2F'};">${this.getCropStageName(healthPercent)} · ${healthPercent}%</span>
        </div>
        <div style="height:6px;background:#DEC9A6;border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${healthPercent}%;background:${healthPercent >= 100 ? 'linear-gradient(90deg,#F5B83D,#FFD970)' : 'linear-gradient(90deg,#5BA336,#8CD657)'};border-radius:999px;"></div>
        </div>
      `;
      cropProgressElement.appendChild(cropElement);
    });
  }

  private getCropStageName(progress: number): string {
    if (progress < 25) return '萌芽期';
    if (progress < 58) return '幼苗期';
    if (progress < 85) return '抽枝期';
    if (progress < 100) return '结蕾期';
    return '可采摘';
  }

  public forceRender(): void {
    this.update();
  }
}