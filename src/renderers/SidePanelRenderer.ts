import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { TileType } from '../constants/GameConstants';
import { getCropStageSvg, getFruitSvg } from '../ui/ArtAssets';

/**
 * 田间作物生长日志渲染器（绑定顶栏右侧木雕信封按钮 #crop-log-btn）
 * 集成 2.5D 微缩作物/果实缩略图、圣盾状态标识与「一键采摘成熟仙果」快捷操作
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
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;padding-bottom:6px;border-bottom:1.5px dashed #B59264;">
        <strong style="font-size:13px;color:#3E230E;">田间生长卷宗</strong>
        <div style="display:flex;align-items:center;gap:6px;">
          <span id="crop-popover-season" style="font-size:11px;font-weight:800;color:#4D8427;">当季：萝卜</span>
          <button type="button" id="crop-drawer-close-btn" aria-label="关闭田间卷宗" style="width:22px;height:22px;border-radius:50%;border:1.4px solid #8C633A;background:#F3E2C2;color:#4A2A11;font-size:14px;font-weight:900;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;">×</button>
        </div>
      </div>
      <div class="crop-buff-summary-box" style="margin-bottom:8px;"></div>
      <div class="crop-harvest-all-slot"></div>
      <div class="crop-progress" style="display:flex;flex-direction:column;gap:6px;"></div>
    `;
    document.body.appendChild(this.cropPanelElement);

    const closeBtn = this.cropPanelElement.querySelector('#crop-drawer-close-btn');
    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cropPanelElement?.classList.remove('visible');
    });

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
    this.eventSystem.on('talent:updated', () => this.update());
    this.eventSystem.on('ui:toggle_crop_log', () => this.togglePanel());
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

    const growingCrops = state.tiles.filter(tile => tile.type === TileType.CROP && tile.crop);
    const ripeCount = growingCrops.filter(t => t.crop?.isFruit() && !t.beast).length;

    const badgeDot = document.getElementById('crop-log-dot');
    if (badgeDot) {
      const countToShow = ripeCount > 0 ? ripeCount : growingCrops.length;
      badgeDot.textContent = countToShow.toString();
      badgeDot.classList.toggle('has-items', countToShow > 0);
    }

    const farmLevel = state.farmLevel || 1;
    const detail = state.getGameConfig ? state.getGameConfig()?.farmLevelDetails?.[farmLevel - 1] : null;
    const currentFruit = detail?.fruit || '萝卜';

    const seasonLabel = document.getElementById('crop-popover-season');
    if (seasonLabel && detail) {
      seasonLabel.textContent = `Lv.${farmLevel} · ${detail.fruit}`;
    }

    if (!this.cropPanelElement) return;

    // 渲染当前农庄已激活的天赋与羁绊守护增益摘要
    const buffBox = this.cropPanelElement.querySelector('.crop-buff-summary-box') as HTMLElement | null;
    if (buffBox && typeof state.getFarmBuffSummary === 'function') {
      const buffs = state.getFarmBuffSummary();
      const tags: string[] = [];
      if (buffs.growthSpeedPct > 0) tags.push(`生长 +${buffs.growthSpeedPct}%`);
      if (buffs.harvestBonusPct > 0) tags.push(`收益 +${buffs.harvestBonusPct}%`);
      if (buffs.seedDropPct > 0) tags.push(`掉种 +${buffs.seedDropPct}%`);
      if (buffs.healPowerPct > 0) tags.push(`灵愈 +${buffs.healPowerPct}%`);
      if (buffs.manaRegenPct > 0) tags.push(`回灵 +${buffs.manaRegenPct}%`);
      if (buffs.cropDamageReductionPct > 0) tags.push(`减伤 -${buffs.cropDamageReductionPct}%`);
      if (buffs.beastAffinityPct > 0) tags.push(`亲和 +${buffs.beastAffinityPct}%`);

      if (tags.length > 0) {
        buffBox.innerHTML = `
          <div style="padding:6px 8px;border-radius:9px;background:rgba(94,158,52,0.12);border:1px solid rgba(78,138,36,0.35);">
            <div style="font-size:10.5px;font-weight:800;color:#356418;margin-bottom:4px;white-space:nowrap;">✦ 守护增益 · 伙伴${buffs.activePetCount} 天赋${buffs.activeTalentCount} 羁绊${buffs.activeBondCount}</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
              ${tags.map(t => `<span style="font-size:10px;font-weight:800;color:#2E5914;background:#F3FCE6;border:1px solid #96C96A;border-radius:999px;padding:1px 6px;">${t}</span>`).join('')}
            </div>
          </div>
        `;
      } else {
        buffBox.innerHTML = `
          <div style="padding:5px 8px;border-radius:8px;background:rgba(180,142,95,0.16);font-size:10.5px;color:#6E5136;font-weight:700;">
            ✦ 收服牧灵伙伴、点亮「天赋」或激活「羁绊」即可获得全局农庄加成
          </div>
        `;
      }
    }

    const harvestSlot = this.cropPanelElement.querySelector('.crop-harvest-all-slot') as HTMLElement | null;
    const cropProgressElement = this.cropPanelElement.querySelector('.crop-progress');
    if (!cropProgressElement) return;

    if (harvestSlot) {
      if (ripeCount > 0) {
        harvestSlot.innerHTML = `
          <button type="button" class="harvest-all-journal-btn" style="width:100%;margin-bottom:8px;padding:7px 10px;border-radius:9px;border:2px solid #5C360C;border-bottom-width:3px;background:linear-gradient(180deg,#FFE48A 0%,#DA9627 100%);color:#3B2009;font-size:12px;font-weight:900;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,0.75);">
            ✦ 一键采摘成熟仙果 (${ripeCount})
          </button>
        `;
        const btn = harvestSlot.querySelector('.harvest-all-journal-btn');
        btn?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.eventSystem.emit('farm:harvest_all_ripe', {});
        });
      } else {
        harvestSlot.innerHTML = '';
      }
    }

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
      const isRipe = Boolean(tile.crop?.isFruit());
      const growthPercent = tile.crop ? Math.round(tile.crop.getGrowthProgress()) : 0;
      const hpCur = tile.crop ? Math.round(tile.crop.stats.health) : 0;
      const hpMax = tile.crop ? Math.round(tile.crop.stats.maxHealth) : 100;
      const isInjured = hpCur < hpMax;
      const thumbHtml = isRipe
        ? getFruitSvg(currentFruit, tileIndex + (tile.crop?.quality || 1))
        : getCropStageSvg(growthPercent);
      const shieldTag = tile.crop?.hasShield
        ? '<span style="font-size:10px;padding:0 5px;border-radius:999px;background:#FFE896;border:1px solid #8C5C14;color:#4D2C08;margin-left:4px;">圣盾</span>'
        : '';
      const hpTag = isInjured
        ? `<span style="font-size:10px;padding:0 5px;border-radius:999px;background:${hpCur < hpMax * 0.3 ? '#FFE4E6' : '#FFF3DC'};border:1px solid ${hpCur < hpMax * 0.3 ? '#DC2626' : '#D97706'};color:${hpCur < hpMax * 0.3 ? '#991B1B' : '#92400E'};margin-left:4px;">HP ${hpCur}/${hpMax}</span>`
        : '';

      const cropElement = document.createElement('div');
      cropElement.style.cssText = `
        padding: 6px 8px;
        border-radius: 9px;
        background: ${isRipe ? 'linear-gradient(180deg,#FFFDF0 0%,#F6E3AF 100%)' : '#FFF9EC'};
        border: 1.5px solid ${isRipe ? '#C98A24' : '#C9A97C'};
        font-size: 11px;
        display: flex;
        align-items: center;
        gap: 8px;
      `;
      cropElement.innerHTML = `
        <div style="width:28px;height:28px;flex-shrink:0;border-radius:6px;background:radial-gradient(circle at 38% 32%,#AD7F59 0%,#815737 100%);border:1px solid #5D3B21;padding:1px;">
          ${thumbHtml}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;font-weight:800;color:#422713;">
            <span>泥垄 (${x + 1}, ${y + 1})${shieldTag}${hpTag}</span>
            <span style="color:${isRipe ? '#B86E0B' : '#4E8A2F'};">${this.getCropStageName(growthPercent)} · ${growthPercent}%</span>
          </div>
          <div style="height:5.5px;background:#DEC9A6;border-radius:999px;overflow:hidden;">
            <div style="height:100%;width:${growthPercent}%;background:${isRipe ? 'linear-gradient(90deg,#F5B83D,#FFD970)' : 'linear-gradient(90deg,#5BA336,#8CD657)'};border-radius:999px;"></div>
          </div>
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