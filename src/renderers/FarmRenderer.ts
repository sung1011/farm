import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { TileType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { DOMElementId } from '../constants/UIConstants';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';
import {
  ILLUSTRATION_ASSETS,
  getBeastVisualProfile,
  getCorpseTileSvg,
  getCropStageSvg,
  getEmptySoilSvg,
  getFruitSvg,
  getWeedTileSvg
} from '../ui/ArtAssets';

const GROWTH_RING_CIRCUMFERENCE = 2 * Math.PI * 6;

const MATURE_STAR_SVG = `<svg viewBox="0 0 20 20" class="mature-star-svg" aria-hidden="true">
  <circle cx="10" cy="10" r="8.5" fill="#F5C24C" stroke="#4A3525" stroke-width="1.8"/>
  <path d="M10 3.6 L11.7 8.3 L16.4 10 L11.7 11.7 L10 16.4 L8.3 11.7 L3.6 10 L8.3 8.3 Z" fill="#FFFBEB"/>
</svg>`;

const SHIELD_CORNER_SVG = `<svg viewBox="0 0 24 24" class="shield-badge-svg" aria-hidden="true">
  <path d="M12 2 L20 5.5 V11.5 C20 16.5 16.6 20.4 12 22 C7.4 20.4 4 16.5 4 11.5 V5.5 Z" fill="#38BDF8" stroke="#4A3525" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M12 4.5 L17.5 7 V11.5 C17.5 15 15.1 17.9 12 19.3" fill="none" stroke="#BAE6FD" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

interface ActiveSelectionContext {
  slotIndex: number;
  targetType: string;
  skillId?: number;
  skillName?: string;
  skillEffect?: string;
}

/**
 * 方案 A：2.5D 微缩立体沙盘农田渲染器 + 方案 3（右上角金色生长圆环 / 成熟星标 + 满血隐藏按需血条）
 */
export class FarmRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private tileElements: HTMLElement[] = [];
  private isInTargetSelectionMode: boolean = false;
  private activeSelectionContext: ActiveSelectionContext | null = null;
  private hoveredPreviewTileIndex: number | null = null;
  private castingBannerElement: HTMLElement | null = null;
  private globalClickListener: ((event: MouseEvent) => void) | null = null;
  private healedGlowUntil: Map<number, number> = new Map();
  private previewDangerTiles: Set<number> = new Set();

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
    this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
    if (this.farmGridElement) {
      this.farmGridElement.addEventListener('mouseleave', () => {
        this.hoveredPreviewTileIndex = null;
        this.clearSkillHoverPreview();
      });
      this.checkAndRenderCurrentState();
    }
  }

  private checkAndRenderCurrentState(): void {
    const state = this.store.getState();
    if (state && state.tiles && state.tiles.length > 0) {
      this.renderTiles(state.tiles);
    }
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (tiles: Tile[]) => {
      this.renderTiles(tiles);
    });

    this.eventSystem.on(GameEvents.TILE_UPDATED, (data?: { index?: number }) => {
      if (data && typeof data.index === 'number') {
        this.refreshSpecificCropVisuals([data.index]);
      } else {
        this.forceRender();
      }
    });

    this.eventSystem.on('farm:tiles_visual_refresh', (data?: { indices?: number[] }) => {
      if (data && Array.isArray(data.indices) && data.indices.length > 0) {
        this.refreshSpecificCropVisuals(data.indices);
      } else {
        this.forceRender();
      }
    });

    this.eventSystem.on('farm:preview_danger_tiles', (data?: { indices?: number[] }) => {
      const prev = new Set(this.previewDangerTiles);
      this.previewDangerTiles = new Set(data?.indices || []);
      const affected = Array.from(new Set([...prev, ...this.previewDangerTiles]));
      if (affected.length > 0) {
        this.refreshSpecificCropVisuals(affected);
      }
    });

    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, () => this.forceRender());
    this.eventSystem.on(GameEvents.FARMER_FINISHED, () => this.forceRender());
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => this.forceRender());

    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      const state = this.store.getState();
      if (state && state.tiles && state.tiles.length > 0) {
        this.renderTiles(state.tiles);
      }
    });

    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.forceRender();
    });

    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => {
      this.forceRender();
    });

    this.eventSystem.on('battle:beast_attack_executed', (data?: { beast?: any; targetIndex?: number }) => {
      if (data?.beast?.id) {
        this.refreshInsideBeastHud(data.beast.id);
      }
      if (data && typeof data.targetIndex === 'number') {
        this.refreshSpecificCropVisuals([data.targetIndex]);
      } else {
        this.forceRender();
      }
    });

    this.eventSystem.on('beast:satiety_updated', (data?: { beastId?: string }) => {
      this.refreshInsideBeastHud(data?.beastId);
    });

    this.eventSystem.on('beast:likability_updated', (data?: { beastId?: string }) => {
      this.refreshInsideBeastHud(data?.beastId);
    });

    // 灵愈技能命中地块时点亮参考图同款「翡翠水滴旋转光涡」（支持单目标、多跳链式与范围技能）
    this.eventSystem.on(
      GameEvents.HEALING_EFFECT_APPLIED,
      (data: { targetTileIndex?: number; affectedTileIndices?: number[] }) => {
        const expireAt = Date.now() + 6000;
        const state = this.store.getState();

        if (Array.isArray(data?.affectedTileIndices) && data.affectedTileIndices.length > 0) {
          data.affectedTileIndices.forEach(idx => {
            if (typeof idx === 'number' && idx >= 0) {
              this.healedGlowUntil.set(idx, expireAt);
            }
          });
          if (typeof data.targetTileIndex === 'number' && data.targetTileIndex >= 0) {
            this.healedGlowUntil.set(data.targetTileIndex, expireAt);
          }
        } else if (typeof data?.targetTileIndex === 'number' && data.targetTileIndex >= 0) {
          this.healedGlowUntil.set(data.targetTileIndex, expireAt);
        } else if (state?.tiles) {
          state.tiles.forEach((t, idx) => {
            if (t.type === TileType.CROP) {
              this.healedGlowUntil.set(idx, expireAt);
            }
          });
        }
        this.forceRender();
        setTimeout(() => this.forceRender(), 6100);
      }
    );

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: ActiveSelectionContext) => {
      this.enterTargetSelectionMode(data);
    });

    this.eventSystem.on('healing:exit_target_selection', () => {
      this.exitTargetSelectionMode();
    });

    this.eventSystem.on('farm:add_tile_overlay', (data: { tileIndex: number; overlayType: string }) => {
      this.healedGlowUntil.set(data.tileIndex, Date.now() + 8000);
      this.addTileOverlay(data.tileIndex, data.overlayType);
    });

    this.eventSystem.on('farm:remove_tile_overlay', (data: { tileIndex: number; overlayType: string }) => {
      this.removeTileOverlay(data.tileIndex, data.overlayType);
    });
  }

  private getCurrentFarmFruitName(): string {
    const state = this.store.getState();
    const farmLevel = state?.farmLevel || 1;
    const config = state?.getGameConfig ? state.getGameConfig() : null;
    return config?.farmLevelDetails?.[farmLevel - 1]?.fruit || '萝卜';
  }

  private getDangerTileSet(state: any): Set<number> {
    const dangerSet = new Set<number>(this.previewDangerTiles);
    if (!state || !state.tiles || !state.farmSize) {
      return dangerSet;
    }

    const { rows, cols } = state.farmSize;
    state.tiles.forEach((tile: Tile) => {
      if (tile.beast) {
        const range = BeastAttackRangeHelper.getAttackRange(
          tile.beast.type,
          tile.index,
          cols,
          rows
        );
        range.forEach((idx: number) => {
          if (idx !== tile.index) {
            dangerSet.add(idx);
          }
        });
      }
    });

    return dangerSet;
  }

  private buildGrowthBadgeHtml(crop: Crop): string {
    const growthPercent = crop.getGrowthProgress();
    if (crop.isFruit()) {
      return `<div class="crop-growth-badge is-mature" data-state="mature" title="已成熟 · 点击采摘">${MATURE_STAR_SVG}</div>`;
    }
    const offset = GROWTH_RING_CIRCUMFERENCE * (1 - growthPercent / 100);
    return `
      <div class="crop-growth-badge" data-state="growing" title="生长进度 ${Math.round(growthPercent)}%">
        <svg viewBox="0 0 18 18" class="growth-ring-svg" aria-hidden="true">
          <circle cx="9" cy="9" r="7.5" fill="#4A3525" opacity="0.92"/>
          <circle cx="9" cy="9" r="6" fill="none" stroke="#6B503B" stroke-width="2.4"/>
          <circle class="growth-ring-progress" cx="9" cy="9" r="6" fill="none" stroke="#F5C24C" stroke-width="2.4" stroke-linecap="round"
            stroke-dasharray="${GROWTH_RING_CIRCUMFERENCE.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            transform="rotate(-90 9 9)"/>
        </svg>
      </div>
    `;
  }

  private buildCropHpBarHtml(crop: Crop, isInDanger: boolean, now: number, healFadeMs: number): string {
    const showHp = crop.shouldShowHealthBar(isInDanger, now, healFadeMs);
    const hpPercent = crop.getHealthPercentage();
    const colorClass = hpPercent > 60 ? 'hp-high' : hpPercent >= 30 ? 'hp-mid' : 'hp-low';
    const visibleClass = showHp ? ' is-visible' : '';
    const pulseClass = showHp && hpPercent < 30 ? ' is-low-pulse' : '';
    return `
      <div class="crop-hp-bar${visibleClass}${pulseClass}">
        <div class="crop-hp-fill ${colorClass}" style="width: ${hpPercent}%;"></div>
      </div>
    `;
  }

  private buildShieldBadgeHtml(crop: Crop): string {
    const activeClass = crop.hasValidShield() ? ' is-active' : '';
    return `
      <div class="tile-buffs-tl">
        <div class="crop-shield-badge${activeClass}" title="护盾保护">${SHIELD_CORNER_SVG}</div>
      </div>
    `;
  }

  /**
   * 对指定地块执行局部原地刷新（用于生长进度推进、受击血条弹出、满血 1.5s 后淡出），
   * 避免高频整网重建 DOM 导致闪烁或冲掉特效。
   */
  private refreshSpecificCropVisuals(indices: number[]): void {
    const state = this.store.getState();
    if (!state || !state.tiles || this.tileElements.length !== state.tiles.length) {
      this.forceRender();
      return;
    }

    const dangerSet = this.getDangerTileSet(state);
    const now = Date.now();
    const healFadeMs = state.getGameConfig?.()?.cropHealBarDisplayDuration ?? 1500;
    const currentFruitName = this.getCurrentFarmFruitName();
    let needsFullRender = false;

    indices.forEach(index => {
      const tile = state.tiles[index];
      const tileEl = this.tileElements[index];
      if (!tile || !tileEl) return;

      const isInDanger = dangerSet.has(index);
      tileEl.classList.toggle('plot-in-danger', isInDanger && !tile.beast);

      if (tile.beast || tile.type !== TileType.CROP || !tile.crop) {
        // 如果地块类型已变更（例如作物死亡变成空地或变成野兽），走一次完整渲染确保结构一致
        const wasCropEl = tileEl.classList.contains('plot-crop') || tileEl.classList.contains('plot-fruit');
        if (wasCropEl || tile.beast) {
          needsFullRender = true;
        }
        return;
      }

      const crop = tile.crop;
      const isFruit = crop.isFruit();
      const wasFruit = tileEl.classList.contains('plot-fruit');
      const wasCrop = tileEl.classList.contains('plot-crop');

      // 如果刚从未成熟变成熟、或原本不是作物格，走完整渲染切换贴图与状态
      if (!wasCrop && !wasFruit) {
        needsFullRender = true;
        return;
      }

      const growthPercent = crop.getGrowthProgress();
      const stage = crop.getGrowthStage();
      tileEl.classList.toggle('plot-fruit', isFruit);
      tileEl.classList.toggle('plot-crop', !isFruit);
      tileEl.classList.toggle('plot-critical', crop.isCritical());

      // 若成熟状态切换或阶段跨档，原地替换中间贴图
      const artWrap = tileEl.querySelector('.tile-art-wrap') as HTMLElement | null;
      const artKey = isFruit ? `fruit-${currentFruitName}` : `stage-${stage}`;
      if (artWrap && artWrap.dataset.artKey !== artKey) {
        artWrap.dataset.artKey = artKey;
        artWrap.innerHTML = isFruit
          ? getFruitSvg(currentFruitName, index + (crop.quality || 1))
          : getCropStageSvg(growthPercent);
        if (isFruit) {
          tileEl.title = `成熟${currentFruitName} · 点击采摘`;
        }
      }

      // 原地更新右上角生长圆环 / 成熟星标
      const growthBadge = tileEl.querySelector('.crop-growth-badge') as HTMLElement | null;
      if (growthBadge) {
        if (isFruit) {
          if (growthBadge.dataset.state !== 'mature') {
            growthBadge.dataset.state = 'mature';
            growthBadge.classList.add('is-mature');
            growthBadge.title = '已成熟 · 点击采摘';
            growthBadge.innerHTML = MATURE_STAR_SVG;
          }
        } else {
          if (growthBadge.dataset.state !== 'growing') {
            growthBadge.outerHTML = this.buildGrowthBadgeHtml(crop);
          } else {
            const offset = GROWTH_RING_CIRCUMFERENCE * (1 - growthPercent / 100);
            const circle = growthBadge.querySelector('.growth-ring-progress') as SVGCircleElement | null;
            if (circle) {
              circle.style.strokeDashoffset = offset.toFixed(2);
            }
            growthBadge.title = `生长进度 ${Math.round(growthPercent)}%`;
          }
        }
      } else {
        needsFullRender = true;
      }

      // 原地更新底部按需血条
      const hpBar = tileEl.querySelector('.crop-hp-bar') as HTMLElement | null;
      const hpFill = tileEl.querySelector('.crop-hp-fill') as HTMLElement | null;
      if (hpBar && hpFill) {
        const showHp = crop.shouldShowHealthBar(isInDanger, now, healFadeMs);
        const hpPercent = crop.getHealthPercentage();
        hpBar.classList.toggle('is-visible', showHp);
        hpBar.classList.toggle('is-low-pulse', showHp && hpPercent < 30);
        hpFill.style.width = `${hpPercent}%`;
        hpFill.classList.remove('hp-high', 'hp-mid', 'hp-low');
        hpFill.classList.add(hpPercent > 60 ? 'hp-high' : hpPercent >= 30 ? 'hp-mid' : 'hp-low');
      } else {
        needsFullRender = true;
      }

      // 原地同步左上角护盾角标与穹顶
      const hasShield = crop.hasValidShield();
      const shieldBadge = tileEl.querySelector('.crop-shield-badge') as HTMLElement | null;
      if (shieldBadge) {
        shieldBadge.classList.toggle('is-active', hasShield);
      }
      const existingDome = tileEl.querySelector('.shield-dome-prop');
      if (hasShield && !existingDome) {
        tileEl.appendChild(this.buildShieldDomePropElement());
      } else if (!hasShield && existingDome) {
        existingDome.remove();
      }
    });

    if (needsFullRender) {
      this.forceRender();
    }
  }

  /**
   * 参考图右侧标志性的「翡翠灵露旋风 + 悬浮 3D 绿水滴 + 金色星芒」特效层 SVG
   */
  private buildEmeraldHealingAuraHtml(): string {
    return `
      <div class="healing-emerald-aura" aria-hidden="true">
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="emeraldSwirlGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#58F29C" stop-opacity="0.15"/>
              <stop offset="50%" stop-color="#9EFFC6" stop-opacity="0.88"/>
              <stop offset="100%" stop-color="#D8FFF0" stop-opacity="0.2"/>
            </linearGradient>
            <radialGradient id="emeraldDropGrad" cx="35%" cy="35%" r="68%">
              <stop offset="0%" stop-color="#E4FFE8"/>
              <stop offset="50%" stop-color="#5CE37E"/>
              <stop offset="100%" stop-color="#1E8A42"/>
            </radialGradient>
          </defs>
          <!-- 底部翡翠光环 -->
          <rect x="8" y="8" width="64" height="64" rx="13" fill="none" stroke="#8CFFC0" stroke-width="2.2" stroke-opacity="0.72"/>
          <!-- 螺旋上升翠光绸带 -->
          <path d="M15 58 C6 42 22 28 42 24 C58 20 68 10 61 4" fill="none" stroke="url(#emeraldSwirlGrad)" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M22 66 C42 68 66 56 62 38 C59 25 38 22 30 12" fill="none" stroke="url(#emeraldSwirlGrad)" stroke-width="3" stroke-linecap="round"/>
          <!-- 悬浮晶莹 3D 翡翠水珠 -->
          <path d="M20 10 C20 10 14 18 14 22 C14 25.3 16.7 28 20 28 C23.3 28 26 25.3 26 22 C26 18 20 10 20 10 Z" fill="url(#emeraldDropGrad)" stroke="#E8FFF0" stroke-width="1.2"/>
          <path d="M62 24 C62 24 58 30 58 33 C58 35.2 59.8 37 62 37 C64.2 37 66 35.2 66 33 C66 30 62 24 62 24 Z" fill="url(#emeraldDropGrad)" stroke="#E8FFF0" stroke-width="1"/>
          <!-- 四角星芒闪烁 -->
          <path d="M63 11 L64.2 14 L67.2 15.2 L64.2 16.4 L63 19.4 L61.8 16.4 L58.8 15.2 L61.8 14 Z" fill="#FFFBE0"/>
          <path d="M15 36 L15.9 38.2 L18.1 39.1 L15.9 40 L15 42.2 L14.1 40 L11.9 39.1 L14.1 38.2 Z" fill="#FFFBE0"/>
        </svg>
      </div>
    `;
  }

  /**
   * 构造持久琥珀金晶护盾穹顶元素（与 EffectsRenderer.playShieldEffect 保持 1:1 视觉一致）
   */
  private buildShieldDomePropElement(): HTMLElement {
    const dome = document.createElement('div');
    dome.className = 'persistent-skill-prop shield-dome-prop shield-effect';
    dome.innerHTML = `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="aegisDomeGrad" cx="38%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.58"/>
            <stop offset="60%" stop-color="#FFD56B" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#E59C24" stop-opacity="0.52"/>
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="26" fill="url(#aegisDomeGrad)" stroke="#FFE484" stroke-width="2.2"/>
        <path d="M17 22 A20 20 0 0 1 45 18" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
      </svg>
    `;
    return dome;
  }

  private isNodeNotExpired(node: Element, now: number): boolean {
    const expAttr = node.getAttribute('data-expiration-time');
    if (!expAttr) return true;
    const exp = parseInt(expAttr, 10);
    return !exp || exp > now;
  }

  renderTiles(tiles: Tile[]): void {
    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
      if (!this.farmGridElement) return;
    }

    const now = Date.now();
    const existingBuffIcons: { [index: number]: HTMLElement[] } = {};
    const existingOverlays: { [index: number]: HTMLElement[] } = {};
    const existingSkillProps: { [index: number]: HTMLElement[] } = {};

    if (this.tileElements.length > 0) {
      this.tileElements.forEach((element, index) => {
        if (!element) return;

        const buffIcons = Array.from(element.querySelectorAll('.buff-icon')).filter(el =>
          this.isNodeNotExpired(el, now)
        ) as HTMLElement[];
        if (buffIcons.length > 0) {
          existingBuffIcons[index] = buffIcons.map(icon => icon.cloneNode(true) as HTMLElement);
        }

        const overlays = Array.from(element.querySelectorAll('.tile-overlay')) as HTMLElement[];
        if (overlays.length > 0) {
          existingOverlays[index] = overlays.map(ov => ov.cloneNode(true) as HTMLElement);
        }

        const props = Array.from(element.querySelectorAll('.persistent-skill-prop')).filter(el =>
          this.isNodeNotExpired(el, now)
        ) as HTMLElement[];
        if (props.length > 0) {
          existingSkillProps[index] = props.map(p => p.cloneNode(true) as HTMLElement);
        }
      });
    }

    this.farmGridElement.innerHTML = '';
    this.tileElements = [];

    const state = this.store.getState();
    const { cols, rows } = state.farmSize;
    this.farmGridElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    this.farmGridElement.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    const currentFruitName = this.getCurrentFarmFruitName();
    const dangerSet = this.getDangerTileSet(state);
    const healFadeMs = state.getGameConfig?.()?.cropHealBarDisplayDuration ?? 1500;

    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');
      tileElement.setAttribute('data-index', index.toString());
      tileElement.setAttribute('data-row', Math.floor(index / cols).toString());

      const workingFarmer = state.farmers
        ? state.farmers.find((farmer: any) => farmer.status === 'working' && farmer.targetTileIndex === index)
        : null;
      const isBeingWorkedOn = workingFarmer !== null && workingFarmer !== undefined;
      const isInDanger = dangerSet.has(index);
      const workingBadgeHtml = isBeingWorkedOn
        ? `<div class="working-indicator" title="农夫正在劳作"><img class="farmer-mini-avatar" src="${ILLUSTRATION_ASSETS.farmerPortrait}" alt="农夫" /></div>`
        : '';

      const hasActiveHealAura =
        (this.healedGlowUntil.get(index) || 0) > now ||
        Boolean(existingOverlays[index]?.length) ||
        Boolean(tile.crop && (tile.crop.quality >= 3 || (tile.crop.isFruit() && index % 7 === 4)));
      const healAuraHtml = hasActiveHealAura ? this.buildEmeraldHealingAuraHtml() : '';

      if (tile.beast) {
        const beastProfile = getBeastVisualProfile(tile.beast.type);
        tileElement.className = `plot plot-beast tier-${beastProfile.tierKey}${hasActiveHealAura ? ' plot-healed-glow' : ''}`;
        tileElement.setAttribute('data-has-beast', 'true');
        tileElement.setAttribute('data-beast-id', tile.beast.id);
        tileElement.setAttribute('data-beast-type', tile.beast.type);

        const beastContainer = this.createBeastContainer(tile.beast, beastProfile.figurineHtml);
        tileElement.appendChild(beastContainer);

        tileElement.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.isInTargetSelectionMode) {
            this.eventSystem.emit(GameEvents.TARGET_SELECTED, { tileIndex: index });
          } else {
            this.eventSystem.emit('beast:show_details', { beast: tile.beast });
          }
        });
      } else {
        switch (tile.type) {
          case TileType.EMPTY:
            tileElement.className = `plot plot-empty${isInDanger ? ' plot-in-danger' : ''}`;
            tileElement.innerHTML = `<div class="tile-art-wrap">${getEmptySoilSvg()}</div>`;
            break;

          case TileType.WEED: {
            tileElement.className = `plot plot-weed${isBeingWorkedOn ? ' plot-working' : ''}${isInDanger ? ' plot-in-danger' : ''}`;
            const healthPercent = Math.max(0, Math.min(100, (tile.stats.health / tile.stats.maxHealth) * 100));
            tileElement.innerHTML = `
              <div class="tile-art-wrap">${getWeedTileSvg()}</div>
              <div class="health-bar">
                <div class="health-bar-fill" style="width: ${healthPercent}%;"></div>
              </div>
              ${workingBadgeHtml}
            `;
            break;
          }

          case TileType.CROP: {
            const crop = tile.crop;
            if (crop) {
              const isFruit = crop.isFruit();
              const growthPercent = crop.getGrowthProgress();
              const stage = crop.getGrowthStage();
              const artKey = isFruit ? `fruit-${currentFruitName}` : `stage-${stage}`;
              const artHtml = isFruit
                ? getFruitSvg(currentFruitName, index + (crop.quality || 1))
                : getCropStageSvg(growthPercent);

              const tierNames = ['凡品', '良品', '优品', '珍品', '灵品', '仙品', '圣品', '神品', '天品', '传说'];
              const q = Math.max(1, crop.quality || 1);
              const qName = tierNames[Math.min(tierNames.length - 1, q - 1)] || `${q}星`;
              const rarityClass = q >= 3 ? 'crop-rarity-high' : q === 2 ? 'crop-rarity-mid' : '';

              const cropClasses = [
                'plot',
                isFruit ? 'plot-fruit' : 'plot-crop',
                rarityClass,
                hasActiveHealAura ? 'plot-healed-glow' : '',
                isInDanger ? 'plot-in-danger' : '',
                crop.isCritical() ? 'plot-critical' : ''
              ].filter(Boolean);

              tileElement.className = cropClasses.join(' ');
              tileElement.title = isFruit
                ? `${qName}·成熟${currentFruitName} · 点击采摘`
                : `${qName}${currentFruitName} · 生长 ${Math.round(growthPercent)}% · 血量 ${Math.round(crop.stats.health)}/${crop.stats.maxHealth}`;
              tileElement.innerHTML = `
                ${this.buildShieldBadgeHtml(crop)}
                ${this.buildGrowthBadgeHtml(crop)}
                <div class="tile-art-wrap" data-art-key="${artKey}">${artHtml}</div>
                ${healAuraHtml}
                ${this.buildCropHpBarHtml(crop, isInDanger, now, healFadeMs)}
              `;
            } else {
              tileElement.className = 'plot plot-crop';
              tileElement.innerHTML = `<div class="tile-art-wrap">${getCropStageSvg(0)}</div>`;
            }
            break;
          }

          case TileType.CORPSE:
            tileElement.className = isBeingWorkedOn ? 'plot plot-corpse plot-working' : 'plot plot-corpse';
            tileElement.innerHTML = `
              <div class="tile-art-wrap">${getCorpseTileSvg()}</div>
              ${workingBadgeHtml}
            `;
            break;

          default:
            tileElement.className = 'plot';
        }

        tileElement.addEventListener('click', () => {
          if (this.isInTargetSelectionMode) {
            this.eventSystem.emit(GameEvents.TARGET_SELECTED, { tileIndex: index });
          } else {
            this.eventSystem.emit(GameEvents.TILE_CLICKED, { index, tile });
          }
        });
      }

      // 目标选择悬停战术范围 / 链式弹射路径预览
      tileElement.addEventListener('mouseenter', () => {
        if (!this.isInTargetSelectionMode || !this.activeSelectionContext) return;
        const currentTile = this.store.getState()?.tiles?.[index];
        if (currentTile && this.isValidTargetForType(currentTile, this.activeSelectionContext.targetType)) {
          this.hoveredPreviewTileIndex = index;
          this.updateSkillHoverPreview(index);
        } else {
          this.hoveredPreviewTileIndex = null;
          this.clearSkillHoverPreview();
        }
      });

      this.farmGridElement?.appendChild(tileElement);
      this.tileElements[index] = tileElement;

      // 恢复持久 2.5D 地面装置（生命之泉石泉、魔法沃土金符、反伤荆棘藤环、金晶圣盾穹顶）
      if (existingSkillProps[index]) {
        existingSkillProps[index].forEach(prop => {
          if (prop.classList.contains('shield-dome-prop') && !tile.crop?.hasShield) return;
          if (prop.classList.contains('fertilizer-rune-prop') && tile.type !== TileType.EMPTY) return;
          if (prop.classList.contains('thorns-ring-prop') && tile.type !== TileType.CROP) return;
          tileElement.appendChild(prop);
        });
      }

      // 若作物处于护盾状态，确保始终佩戴立体金晶护盾穹顶
      if (tile.crop?.hasShield && !tileElement.querySelector('.shield-dome-prop')) {
        tileElement.appendChild(this.buildShieldDomePropElement());
      }

      if (existingBuffIcons[index]) {
        existingBuffIcons[index].forEach((buffIcon, bIdx) => {
          buffIcon.style.left = `${-3 + bIdx * 15}px`;
          tileElement.appendChild(buffIcon);
        });
      }

      if (existingOverlays[index]) {
        existingOverlays[index].forEach(ov => tileElement.appendChild(ov));
      }

      // 动态同步目标选择可用/禁用态
      if (this.isInTargetSelectionMode && this.activeSelectionContext) {
        const isValid = this.isValidTargetForType(tile, this.activeSelectionContext.targetType);
        tileElement.classList.add(isValid ? 'target-selection-enabled' : 'target-selection-disabled');
      }
    });

    // 若重绘时玩家鼠标正悬停在有效目标上，无缝恢复范围/链式预览
    if (
      this.isInTargetSelectionMode &&
      this.activeSelectionContext &&
      this.hoveredPreviewTileIndex !== null &&
      tiles[this.hoveredPreviewTileIndex] &&
      this.isValidTargetForType(tiles[this.hoveredPreviewTileIndex], this.activeSelectionContext.targetType)
    ) {
      this.updateSkillHoverPreview(this.hoveredPreviewTileIndex);
    }
  }

  public forceRender(): void {
    const state = this.store.getState();
    if (state && state.tiles) {
      const tilesWithBeasts = state.tiles.filter(tile => tile.beast);
      if (tilesWithBeasts.length === 0 && state.insideBeasts && state.insideBeasts.length > 0) {
        this.eventSystem.emit(BattleEvents.BEAST_PLACEMENT_NEEDED, { beasts: state.insideBeasts });
      }
      this.renderTiles(state.tiles);
    }
  }

  private getTargetHintText(targetType: string): string {
    switch (targetType) {
      case 'specified_crop':
        return '请点击目标作物';
      case 'specified_fruit':
        return '请点击成熟果实';
      case 'specified_empty':
        return '请点击空白泥垄';
      case 'specified_weed':
        return '请点击杂草地块';
      case 'specified_beast':
        return '请点击场内异兽';
      case 'any_tile':
        return '请点击任意地块';
      default:
        return '请选择目标地块';
    }
  }

  private showCastingGuideBanner(ctx: ActiveSelectionContext): void {
    const boardFrame = this.farmGridElement?.closest('.farm-board-frame') as HTMLElement | null;
    if (!boardFrame) return;

    if (!this.castingBannerElement) {
      this.castingBannerElement = document.createElement('div');
      this.castingBannerElement.className = 'casting-guide-banner';
      boardFrame.appendChild(this.castingBannerElement);
    }

    const skillLabel = ctx.skillName ? `「${ctx.skillName}」` : '灵术';
    const hintText = this.getTargetHintText(ctx.targetType);

    this.castingBannerElement.innerHTML = `
      <span class="casting-guide-dot" aria-hidden="true"></span>
      <span class="casting-guide-text">正在施放<strong>${skillLabel}</strong>· ${hintText}</span>
      <button type="button" class="casting-cancel-btn">取消</button>
    `;
    this.castingBannerElement.style.display = 'inline-flex';

    const cancelBtn = this.castingBannerElement.querySelector('.casting-cancel-btn');
    cancelBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.eventSystem.emit('healing:cancel_target_selection', {});
    });
  }

  private hideCastingGuideBanner(): void {
    if (this.castingBannerElement) {
      this.castingBannerElement.style.display = 'none';
    }
  }

  /**
   * 实时计算并高亮范围溅射或治疗链 ①→②→③→④ 弹射轨迹
   */
  private updateSkillHoverPreview(centerIndex: number): void {
    this.clearSkillHoverPreview();
    if (!this.activeSelectionContext) return;

    const state = this.store.getState();
    if (!state || !state.tiles) return;

    const { cols, rows } = state.farmSize;
    const centerEl = this.tileElements[centerIndex];
    if (centerEl) {
      centerEl.classList.add('skill-preview-origin');
    }

    const skillId = this.activeSelectionContext.skillId;
    const skillName = this.activeSelectionContext.skillName || '';

    // 1. 治疗链 (ID: 2)：预演最多 4 跳最近作物弹射路径并标注 ①②③④ 水晶序号
    if (skillId === 2 || skillName === '治疗链') {
      const bouncePath = this.computeChainBouncePreview(centerIndex, 4, state.tiles, cols);
      bouncePath.forEach((tileIdx, stepOffset) => {
        const el = this.tileElements[tileIdx];
        if (!el) return;
        el.classList.add('skill-preview-aoe', 'preview-aqua');
        const stepBadge = document.createElement('div');
        stepBadge.className = 'chain-step-badge';
        stepBadge.textContent = `${stepOffset + 1}`;
        el.appendChild(stepBadge);
      });
      return;
    }

    const cRow = Math.floor(centerIndex / cols);
    const cCol = centerIndex % cols;

    // 2. 切比雪夫方形邻域范围技能：生命汲取(102, r=2)、果实治疗(103, r=1)、物质重组(306, r=1)
    if (skillId === 102 || skillId === 103 || skillId === 306) {
      const chebyshevRange = skillId === 102 ? 2 : 1;
      const variantClass = skillId === 102 ? 'preview-siphon' : skillId === 103 ? 'preview-gold' : 'preview-emerald';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const dist = Math.max(Math.abs(r - cRow), Math.abs(c - cCol));
          if (dist <= chebyshevRange && this.tileElements[idx]) {
            this.tileElements[idx].classList.add('skill-preview-aoe', variantClass);
          }
        }
      }
      return;
    }

    // 3. 曼哈顿菱形范围技能：治疗大雨(401, r=2)、元素爆炸(204, r=2)、元素融合(206, r=1)
    if (skillId === 401 || skillId === 204 || skillId === 206) {
      const manhattanRange = skillId === 206 ? 1 : 2;
      const variantClass = skillId === 401 ? 'preview-aqua' : skillId === 204 ? 'preview-nova' : 'preview-gold';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const dist = Math.abs(r - cRow) + Math.abs(c - cCol);
          if (dist <= manhattanRange && this.tileElements[idx]) {
            this.tileElements[idx].classList.add('skill-preview-aoe', variantClass);
          }
        }
      }
    }
  }

  private computeChainBouncePreview(startIdx: number, maxTargets: number, tiles: Tile[], cols: number): number[] {
    const visited = new Set<number>();
    const path: number[] = [];
    let current = startIdx;

    if (!tiles[current]?.crop) return path;

    while (current !== -1 && path.length < maxTargets) {
      visited.add(current);
      path.push(current);
      if (path.length >= maxTargets) break;

      const curRow = Math.floor(current / cols);
      const curCol = current % cols;
      let nearestIdx = -1;
      let nearestDist = Infinity;

      for (let i = 0; i < tiles.length; i++) {
        if (!visited.has(i) && tiles[i]?.crop) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const dist = Math.abs(r - curRow) + Math.abs(c - curCol);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIdx = i;
          }
        }
      }
      current = nearestIdx;
    }

    return path;
  }

  private clearSkillHoverPreview(): void {
    this.tileElements.forEach(el => {
      if (!el) return;
      el.classList.remove(
        'skill-preview-origin',
        'skill-preview-aoe',
        'preview-aqua',
        'preview-gold',
        'preview-siphon',
        'preview-nova',
        'preview-emerald'
      );
      el.querySelectorAll('.chain-step-badge').forEach(b => b.remove());
    });
  }

  private enterTargetSelectionMode(ctx: ActiveSelectionContext): void {
    if (!this.tileElements || this.tileElements.length === 0) return;

    const state = this.store.getState();
    if (!state || !state.tiles) return;

    this.isInTargetSelectionMode = true;
    this.activeSelectionContext = ctx;
    this.hoveredPreviewTileIndex = null;
    this.clearSkillHoverPreview();
    this.showCastingGuideBanner(ctx);
    this.addGlobalClickListener();

    this.tileElements.forEach((tileElement, index) => {
      if (!tileElement) return;
      const tile = state.tiles[index];
      const isValidTarget = this.isValidTargetForType(tile, ctx.targetType);
      tileElement.classList.remove('target-selection-enabled', 'target-selection-disabled');
      tileElement.classList.add(isValidTarget ? 'target-selection-enabled' : 'target-selection-disabled');
    });
  }

  private exitTargetSelectionMode(): void {
    this.isInTargetSelectionMode = false;
    this.activeSelectionContext = null;
    this.hoveredPreviewTileIndex = null;
    this.hideCastingGuideBanner();
    this.clearSkillHoverPreview();
    this.removeGlobalClickListener();

    if (!this.tileElements || this.tileElements.length === 0) return;
    this.tileElements.forEach(tileElement => {
      if (tileElement) {
        tileElement.classList.remove('target-selection-enabled', 'target-selection-disabled');
      }
    });
  }

  private addGlobalClickListener(): void {
    if (this.globalClickListener) {
      this.removeGlobalClickListener();
    }
    this.globalClickListener = (event: MouseEvent) => {
      this.handleGlobalClick(event);
    };
    setTimeout(() => {
      if (this.globalClickListener) {
        document.addEventListener('click', this.globalClickListener as EventListener, true);
      }
    }, 100);
  }

  private removeGlobalClickListener(): void {
    if (this.globalClickListener) {
      document.removeEventListener('click', this.globalClickListener as EventListener, true);
      this.globalClickListener = null;
    }
  }

  private handleGlobalClick(event: MouseEvent): void {
    if (!this.isInTargetSelectionMode) return;

    const target = event.target as HTMLElement;
    if (this.farmGridElement && this.farmGridElement.contains(target)) return;
    if (this.castingBannerElement && this.castingBannerElement.contains(target)) return;

    const clickedOnTile = this.tileElements.some(tileElement => tileElement && tileElement.contains(target));
    if (clickedOnTile) return;

    const clickedOnSkillSlot = target.closest('.skill-slot, .healing-skill-slot, .skill-slot-col') !== null;
    const clickedOnDebugPanel = target.closest('.debug-dropdown-panel') !== null;
    if (clickedOnSkillSlot || clickedOnDebugPanel) return;

    this.eventSystem.emit('healing:cancel_target_selection', {});
  }

  private isValidTargetForType(tile: Tile, targetType: string): boolean {
    switch (targetType) {
      case 'specified_crop':
        return tile.type === TileType.CROP;
      case 'specified_fruit':
        return tile.type === TileType.CROP && tile.crop !== null && tile.crop.isFruit();
      case 'specified_empty':
        return tile.type === TileType.EMPTY && !tile.beast;
      case 'specified_weed':
        return tile.type === TileType.WEED;
      case 'specified_beast':
        return tile.beast !== null;
      case 'any_tile':
        return true;
      default:
        return false;
    }
  }

  private createBeastContainer(beast: any, figurineHtml: string): HTMLElement {
    const container = document.createElement('div');
    container.className = 'beast-container';

    const satietyPct = Math.max(0, Math.min(100, Math.round(beast.satiety ?? 0)));
    const bountyCoins = beast.bountyCoins || 45;
    const isNearPayout = satietyPct >= 75;

    // 头顶悬浮「饱腹悬赏条」：直观表达饱腹满 100% 即结算悬赏金币的核心机制
    const satietyHeader = document.createElement('div');
    satietyHeader.className = `beast-floating-hp beast-satiety-header${isNearPayout ? ' is-near-payout' : ''}`;
    satietyHeader.innerHTML = `
      <span class="beast-hp-label">饱${satietyPct}%·${bountyCoins}金</span>
      <div class="beast-hp-track">
        <div class="beast-hp-fill beast-satiety-fill" style="width: ${Math.max(4, satietyPct)}%;"></div>
      </div>
    `;

    const figurineHolder = document.createElement('div');
    figurineHolder.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;';
    figurineHolder.innerHTML = figurineHtml;

    container.appendChild(satietyHeader);
    container.appendChild(figurineHolder);

    // 底部极细粉色条表达好感度（投喂/安抚提升收服概率）
    const likabilityPct = Math.max(0, Math.min(100, Math.round(beast.likability ?? 0)));
    if (likabilityPct > 0) {
      const tameBar = document.createElement('div');
      tameBar.className = 'beast-tame-dots';
      tameBar.innerHTML = `<div class="beast-tame-fill" style="width: ${likabilityPct}%;"></div>`;
      container.appendChild(tameBar);
    }

    return container;
  }

  /**
   * 原地刷新场内指定异兽的饱腹悬赏条与好感度底条，避免全盘重建 DOM
   */
  private refreshInsideBeastHud(beastId?: string): void {
    const state = this.store.getState();
    if (!state || !state.tiles) return;

    state.tiles.forEach((tile, index) => {
      if (!tile.beast) return;
      if (beastId && tile.beast.id !== beastId) return;
      const tileEl = this.tileElements[index];
      if (!tileEl) return;

      const satietyPct = Math.max(0, Math.min(100, Math.round(tile.beast.satiety ?? 0)));
      const bountyCoins = tile.beast.bountyCoins || 45;
      const header = tileEl.querySelector('.beast-satiety-header') as HTMLElement | null;
      const label = tileEl.querySelector('.beast-hp-label') as HTMLElement | null;
      const fill = tileEl.querySelector('.beast-satiety-fill') as HTMLElement | null;

      if (header) header.classList.toggle('is-near-payout', satietyPct >= 75);
      if (label) label.textContent = `饱${satietyPct}%·${bountyCoins}金`;
      if (fill) fill.style.width = `${Math.max(4, satietyPct)}%`;

      const likabilityPct = Math.max(0, Math.min(100, Math.round(tile.beast.likability ?? 0)));
      let tameBar = tileEl.querySelector('.beast-tame-dots') as HTMLElement | null;
      if (likabilityPct > 0) {
        if (!tameBar) {
          const container = tileEl.querySelector('.beast-container');
          if (container) {
            tameBar = document.createElement('div');
            tameBar.className = 'beast-tame-dots';
            tameBar.innerHTML = `<div class="beast-tame-fill" style="width: ${likabilityPct}%;"></div>`;
            container.appendChild(tameBar);
          }
        } else {
          const tameFill = tameBar.querySelector('.beast-tame-fill') as HTMLElement | null;
          if (tameFill) tameFill.style.width = `${likabilityPct}%`;
        }
      }
    });
  }

  private addTileOverlay(tileIndex: number, overlayType: string): void {
    if (!this.tileElements[tileIndex]) return;
    const tileElement = this.tileElements[tileIndex];
    if (tileElement.querySelector(`.tile-overlay-${overlayType}`)) return;

    const overlayElement = document.createElement('div');
    overlayElement.className = `tile-overlay tile-overlay-${overlayType}`;

    if (overlayType === 'life_spring') {
      overlayElement.innerHTML = '💧';
      overlayElement.title = '生命之泉';
    } else {
      overlayElement.innerHTML = '✦';
      overlayElement.title = '灵术加持';
    }

    tileElement.appendChild(overlayElement);
  }

  private removeTileOverlay(tileIndex: number, overlayType: string): void {
    if (!this.tileElements[tileIndex]) return;
    const overlayElement = this.tileElements[tileIndex].querySelector(`.tile-overlay-${overlayType}`);
    if (overlayElement) {
      overlayElement.remove();
    }
  }

  public destroy(): void {
    this.removeGlobalClickListener();
    this.hideCastingGuideBanner();
    this.isInTargetSelectionMode = false;
    this.activeSelectionContext = null;
    this.farmGridElement = null;
    this.tileElements = [];
  }
}