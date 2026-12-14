import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { ILLUSTRATION_ASSETS, getFruitSvg } from '../ui/ArtAssets';

/**
 * 温室种子图鉴与补给渲染器
 * 负责填充 #seedPanel，展示手绘温室立绘横幅、种子补给站与十阶仙果培育谱系
 */
export class SeedRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private container: HTMLElement | null = null;

  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initialize());
    } else {
      this.initialize();
    }

    this.setupEventListeners();
  }

  private initialize(): void {
    this.container = document.querySelector('#seedPanel .seed-panel');
    this.injectStylesOnce();
    this.render();
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => this.renderIfVisible());
    this.eventSystem.on(GameEvents.SEED_OBTAINED, () => this.renderIfVisible());
    this.eventSystem.on(GameEvents.RESOURCE_UPDATED, () => this.renderIfVisible());
    this.eventSystem.on('farm:levelup', () => this.render());
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode;
      if (mode === 'seed') {
        this.render();
      }
    });
  }

  private renderIfVisible(): void {
    const panel = document.getElementById('seedPanel');
    if (panel?.classList.contains('show')) {
      this.render();
    }
  }

  private injectStylesOnce(): void {
    if (document.getElementById('ghibli-seed-panel-styles')) return;
    const style = document.createElement('style');
    style.id = 'ghibli-seed-panel-styles';
    style.textContent = `
      #seedPanel .seed-panel {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .seed-supply-grid {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 12px;
      }

      .seed-supply-card {
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 14px;
        padding: 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        box-shadow: 0 3px 10px rgba(74, 60, 51, 0.06);
      }

      .seed-supply-meta h4 {
        font-family: var(--serif-font);
        font-size: 15px;
        color: var(--text-color);
        margin: 0 0 4px 0;
      }

      .seed-supply-meta p {
        font-size: 12px;
        color: var(--text-muted);
        margin: 0;
      }

      .seed-buy-btn {
        flex-shrink: 0;
        padding: 8px 14px;
        border-radius: 10px;
        border: 2px solid #355E14;
        border-bottom-width: 3.5px;
        background: linear-gradient(180deg, #98CE52 0%, #609F29 100%);
        color: #FFFDF6;
        text-shadow: 0 1px 2px rgba(20, 44, 8, 0.85);
        font-family: var(--sans-font);
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.18s ease;
      }

      .seed-buy-btn:hover:not(:disabled) {
        transform: translateY(-1.5px);
        filter: brightness(1.06);
      }

      .seed-buy-btn:disabled {
        opacity: 0.52;
        cursor: not-allowed;
        filter: grayscale(0.4);
      }

      .seed-atlas-section {
        flex-shrink: 0;
        background: var(--surface-card);
        border: 2px solid var(--border-warm);
        border-radius: 16px;
        padding: 16px;
      }

      .seed-atlas-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }

      .seed-atlas-header h3 {
        font-family: var(--serif-font);
        font-size: 16px;
        font-weight: 800;
        color: var(--text-color);
        margin: 0;
      }

      .seed-atlas-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
        gap: 10px;
      }

      .fruit-atlas-card {
        background: linear-gradient(180deg, #FFFDF7 0%, #EFE0C2 100%);
        border: 2px solid #B89468;
        border-bottom-width: 3.5px;
        border-radius: 13px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        position: relative;
        transition: all 0.2s ease;
      }

      .fruit-atlas-card.current {
        background: linear-gradient(180deg, #FFFDF0 0%, #F5DFA6 100%);
        border-color: #C9861E;
        box-shadow: 0 5px 14px rgba(196, 130, 26, 0.22);
      }

      .fruit-atlas-card.locked {
        opacity: 0.68;
      }

      .fruit-atlas-badge-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }

      .fruit-atlas-top {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .fruit-atlas-icon {
        width: 46px;
        height: 46px;
        flex-shrink: 0;
        background: radial-gradient(circle at 38% 32%, #AD7F59 0%, #835939 100%);
        border: 1.5px solid #5D3B21;
        border-bottom-width: 3px;
        border-radius: 10px;
        padding: 2px;
      }

      .fruit-atlas-icon svg,
      .fruit-atlas-icon .clay-crop-stage {
        width: 100%;
        height: 100%;
      }

      .fruit-atlas-title {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .fruit-atlas-name {
        font-size: 14px;
        font-weight: 700;
        color: var(--text-color);
        white-space: nowrap;
      }

      .fruit-atlas-tier {
        font-size: 11px;
        font-weight: 700;
        color: var(--primary-deep);
      }

      .fruit-atlas-status {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 7px;
        border-radius: 999px;
        background: rgba(94, 140, 106, 0.15);
        color: var(--primary-deep);
        white-space: nowrap;
        flex-shrink: 0;
      }

      .fruit-atlas-card.current .fruit-atlas-status {
        background: #E5B869;
        color: #4A3620;
      }

      .fruit-atlas-card.locked .fruit-atlas-status {
        background: rgba(125, 108, 94, 0.15);
        color: var(--text-muted);
      }

      .fruit-weights-bar {
        display: flex;
        height: 7px;
        border-radius: 999px;
        overflow: hidden;
        background: #E6DEC9;
      }
    `;
    document.head.appendChild(style);
  }

  public render(): void {
    if (!this.container) {
      this.container = document.querySelector('#seedPanel .seed-panel');
      if (!this.container) return;
    }

    const state = this.store.getState();
    if (!state) return;

    const config = state.getGameConfig();
    const farmLevel = state.farmLevel || 1;
    const levelDetails = config?.farmLevelDetails || [];
    const currentDetail = levelDetails[farmLevel - 1] || {
      level: 1,
      quality: '低级果实',
      fruit: '萝卜',
      weights: '79,15,5,1'
    };

    const weightColors = ['#9CA89E', '#67A86E', '#5B95B8', '#A575B8', '#E2A93B', '#DF7D4E', '#D1574A', '#4BA89C'];

    const atlasCardsHtml = levelDetails.map((detail) => {
      const isCurrent = detail.level === farmLevel;
      const isUnlocked = detail.level <= farmLevel;
      const weights = detail.weights.split(',').map(w => parseFloat(w));
      const segmentsHtml = weights
        .map((w, idx) =>
          w > 0
            ? `<div style="width:${w}%;background:${weightColors[idx % weightColors.length]};" title="品质${idx + 1}: ${w}%"></div>`
            : ''
        )
        .join('');

      return `
        <div class="fruit-atlas-card ${isCurrent ? 'current' : ''} ${!isUnlocked ? 'locked' : ''}">
          <div class="fruit-atlas-badge-row">
            <span class="fruit-atlas-tier">${detail.quality}</span>
            <span class="fruit-atlas-status">${isCurrent ? '当季培育' : isUnlocked ? '已解锁' : `Lv.${detail.level} 解锁`}</span>
          </div>
          <div class="fruit-atlas-top">
            <div class="fruit-atlas-icon">${getFruitSvg(detail.fruit)}</div>
            <div class="fruit-atlas-title">
              <span class="fruit-atlas-name">Lv.${detail.level} · ${detail.fruit}</span>
              <span style="font-size:11px;color:#7D6C5E;">订单耗金 ${detail.coins}</span>
            </div>
          </div>
          <div style="font-size:11px;color:#7D6C5E;">高阶品质概率分布</div>
          <div class="fruit-weights-bar">${segmentsHtml}</div>
        </div>
      `;
    }).join('');

    const upg = state.canAdvanceFarmUpgrade();
    const nextDetail = levelDetails[Math.min(levelDetails.length - 1, farmLevel)] || currentDetail;
    const isMaxLevel = farmLevel >= levelDetails.length;
    const upgBtnLabel = isMaxLevel
      ? '已臻最高品阶'
      : state.isUpgrading
      ? '果园扩建晋升中…'
      : upg.readyToLevelUp
      ? `✦ 立即晋升 Lv.${upg.nextLevel}`
      : `交付商队订单 · ${upg.orderCost} 金币`;
    const upgBtnDisabled = isMaxLevel || state.isUpgrading || (!upg.readyToLevelUp && !upg.canSubmitOrder);

    this.container.innerHTML = `
      <div class="ghibli-hero-banner">
        <img class="ghibli-hero-portrait" src="${ILLUSTRATION_ASSETS.seedConservatoryPortrait}" alt="阳光温室立绘" />
        <div class="ghibli-hero-body">
          <span class="ghibli-hero-tag">🌱 阳光育种温室 · 库存 ${state.seeds} 枚种子</span>
          <h3 class="ghibli-hero-heading">当季主产：${currentDetail.fruit}（${currentDetail.quality}）</h3>
          <p class="ghibli-hero-desc">清理农田杂草会随机掉落天然种子，也可在温室直接补充良种。交付商队订单晋升农场品阶，可解锁更高阶的奇幻仙果。</p>
        </div>
      </div>

      <div class="seed-upgrade-banner" style="flex-shrink:0;background:linear-gradient(135deg,#FFFDF2 0%,#F4DFB0 100%);border:2px solid #C68B28;border-bottom-width:3.5px;border-radius:15px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="flex:1;min-width:190px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;flex-wrap:wrap;">
            <strong style="font-family:var(--serif-font);font-size:14.5px;color:#3E2410;">果园品阶晋升 · Lv.${farmLevel}${isMaxLevel ? '' : ` → Lv.${upg.nextLevel}`}</strong>
            <span style="font-size:11px;font-weight:800;padding:1px 8px;border-radius:999px;background:rgba(198,139,40,0.2);color:#7D4B0C;">订单 ${upg.ordersDone}/${upg.ordersRequired || 1}</span>
          </div>
          <div style="font-size:11.5px;color:#6E4E2E;font-weight:700;">
            ${isMaxLevel ? '已解锁全套十阶仙果谱系！' : `晋升后解锁「${nextDetail.fruit}（${nextDetail.quality}）」，并获赠 +1 古树天赋点`}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="seed-upgrade-action-btn" id="seed-inline-upgrade-btn" type="button" ${upgBtnDisabled ? 'disabled' : ''} style="padding:8px 13px;border-radius:10px;border:2px solid #5C360C;border-bottom-width:3px;background:${upg.readyToLevelUp ? 'linear-gradient(180deg,#98CE52 0%,#5F9E28 100%)' : 'linear-gradient(180deg,#FFE48A 0%,#DA9627 100%)'};color:${upg.readyToLevelUp ? '#FFFDF7' : '#3B2009'};font-size:12px;font-weight:900;cursor:${upgBtnDisabled ? 'not-allowed' : 'pointer'};opacity:${upgBtnDisabled ? '0.55' : '1'};">
            ${upgBtnLabel}
          </button>
          <button class="seed-upgrade-detail-btn" id="seed-open-level-modal-btn" type="button" style="padding:7px 10px;border-radius:10px;border:1.5px solid #9E774D;background:#FFF9EC;color:#4A2E14;font-size:11.5px;font-weight:800;cursor:pointer;">
            品阶详情
          </button>
        </div>
      </div>

      <div class="seed-supply-grid">
        <div class="seed-supply-card">
          <div class="seed-supply-meta">
            <h4>晨露良种福袋</h4>
            <p>立即补充 <strong>+5 枚</strong> 当季良种</p>
          </div>
          <button class="seed-buy-btn" data-seed-pack="5" data-seed-cost="50" ${state.coins < 50 ? 'disabled' : ''} type="button">
            50 金币采购
          </button>
        </div>
        <div class="seed-supply-card">
          <div class="seed-supply-meta">
            <h4>丰收园艺木箱</h4>
            <p>批量补充 <strong>+20 枚</strong> 当季良种（九折优惠）</p>
          </div>
          <button class="seed-buy-btn" data-seed-pack="20" data-seed-cost="180" ${state.coins < 180 ? 'disabled' : ''} type="button">
            180 金币采购
          </button>
        </div>
      </div>

      <div class="seed-atlas-section">
        <div class="seed-atlas-header">
          <h3>十阶田园仙果培育谱系</h3>
          <span style="font-size:12px;color:#7D6C5E;">当前农场等级 Lv.${farmLevel}</span>
        </div>
        <div class="seed-atlas-grid">
          ${atlasCardsHtml}
        </div>
      </div>
    `;

    const inlineUpgradeBtn = this.container.querySelector('#seed-inline-upgrade-btn');
    inlineUpgradeBtn?.addEventListener('click', () => {
      if (upg.readyToLevelUp && !state.isUpgrading) {
        state.startUpgrade();
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `果园已开始扩建晋升至 Lv.${upg.nextLevel}！`
        });
      } else if (upg.canSubmitOrder) {
        state.addUpgradeOrder();
        this.eventSystem.emit('message:show', {
          type: 'success',
          content: `商队订单交付成功（${state.farmUpgradeOrders}/${upg.ordersRequired}）`
        });
      }
      this.render();
    });

    const openLevelModalBtn = this.container.querySelector('#seed-open-level-modal-btn');
    openLevelModalBtn?.addEventListener('click', () => {
      this.eventSystem.emit('ui:open_farm_level', {});
    });

    const buyButtons = this.container.querySelectorAll('.seed-buy-btn');
    buyButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pack = parseInt(btn.getAttribute('data-seed-pack') || '0', 10);
        const cost = parseInt(btn.getAttribute('data-seed-cost') || '0', 10);
        if (pack > 0 && state.coins >= cost) {
          state.updateCoins(-cost);
          state.updateSeeds(pack);
          this.eventSystem.emit('message:show', {
            type: 'success',
            content: `温室补给成功：获得 +${pack} 枚良种`
          });
          this.render();
        }
      });
    });
  }

  public forceRender(): void {
    this.render();
  }
}
