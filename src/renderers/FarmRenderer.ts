import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { TileType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { DOMElementId } from '../constants/UIConstants';
import {
  ILLUSTRATION_ASSETS,
  getBeastVisualProfile,
  getCorpseTileSvg,
  getCropStageSvg,
  getEmptySoilSvg,
  getFruitSvg,
  getWeedTileSvg
} from '../ui/ArtAssets';

/**
 * 方案 A：2.5D 微缩立体沙盘农田渲染器
 * 36 枚 3D 泥土软垫块上直接生长透明黏土嫩芽/雏菊杂草/胡萝卜/迷你西瓜，
 * 2.5D 黏土异兽手办直接站立在泥土块上并带头顶悬浮红宝石 HP 条，灵愈地块绽放翡翠水滴光涡
 */
export class FarmRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private tileElements: HTMLElement[] = [];
  private isInTargetSelectionMode: boolean = false;
  private globalClickListener: ((event: MouseEvent) => void) | null = null;
  private healedGlowUntil: Map<number, number> = new Map();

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

    this.eventSystem.on(GameEvents.TILE_UPDATED, () => this.forceRender());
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

    // 灵愈技能命中地块时点亮参考图同款「翡翠水滴旋转光涡」
    this.eventSystem.on(GameEvents.HEALING_EFFECT_APPLIED, (data: { targetTileIndex?: number }) => {
      const expireAt = Date.now() + 6000;
      const state = this.store.getState();
      if (typeof data?.targetTileIndex === 'number' && data.targetTileIndex >= 0) {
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
    });

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number; targetType: string }) => {
      this.enterTargetSelectionMode(data.targetType);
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

  renderTiles(tiles: Tile[]): void {
    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
      if (!this.farmGridElement) return;
    }

    const targetSelectionState = this.isInTargetSelectionMode;
    const targetSelectionClasses: { [index: number]: string[] } = {};

    if (targetSelectionState && this.tileElements.length > 0) {
      this.tileElements.forEach((element, index) => {
        if (element) {
          const classList: string[] = [];
          if (element.classList.contains('target-selection-enabled')) {
            classList.push('target-selection-enabled');
          }
          if (element.classList.contains('target-selection-disabled')) {
            classList.push('target-selection-disabled');
          }
          if (classList.length > 0) {
            targetSelectionClasses[index] = classList;
          }
        }
      });
    }

    const existingBuffIcons: { [index: number]: HTMLElement[] } = {};
    const existingOverlays: { [index: number]: HTMLElement[] } = {};
    if (this.tileElements.length > 0) {
      this.tileElements.forEach((element, index) => {
        if (element) {
          const buffIcons = Array.from(element.querySelectorAll('.buff-icon')) as HTMLElement[];
          if (buffIcons.length > 0) {
            existingBuffIcons[index] = buffIcons.map(icon => icon.cloneNode(true) as HTMLElement);
          }
          const overlays = Array.from(element.querySelectorAll('.tile-overlay')) as HTMLElement[];
          if (overlays.length > 0) {
            existingOverlays[index] = overlays.map(ov => ov.cloneNode(true) as HTMLElement);
          }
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
    const now = Date.now();

    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');
      tileElement.setAttribute('data-index', index.toString());
      tileElement.setAttribute('data-row', Math.floor(index / cols).toString());

      const workingFarmer = state.farmers
        ? state.farmers.find((farmer: any) => farmer.status === 'working' && farmer.targetTileIndex === index)
        : null;
      const isBeingWorkedOn = workingFarmer !== null && workingFarmer !== undefined;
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
            tileElement.className = 'plot plot-empty';
            tileElement.innerHTML = `<div class="tile-art-wrap">${getEmptySoilSvg()}</div>`;
            break;

          case TileType.WEED: {
            tileElement.className = isBeingWorkedOn ? 'plot plot-weed plot-working' : 'plot plot-weed';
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
            if (tile.crop?.isFruit()) {
              tileElement.className = `plot plot-fruit${hasActiveHealAura ? ' plot-healed-glow' : ''}`;
              tileElement.title = `成熟${currentFruitName} · 点击采摘`;
              tileElement.innerHTML = `
                <div class="tile-art-wrap">${getFruitSvg(currentFruitName, index + (tile.crop.quality || 1))}</div>
                ${healAuraHtml}
                <div class="health-bar">
                  <div class="health-bar-fill" style="width: 100%;"></div>
                </div>
              `;
            } else {
              tileElement.className = `plot plot-crop${hasActiveHealAura ? ' plot-healed-glow' : ''}`;
              const healthPercent = tile.crop
                ? Math.max(0, Math.min(100, (tile.crop.stats.health / tile.crop.stats.maxHealth) * 100))
                : 0;
              tileElement.innerHTML = `
                <div class="tile-art-wrap">${getCropStageSvg(healthPercent)}</div>
                ${healAuraHtml}
                <div class="health-bar">
                  <div class="health-bar-fill" style="width: ${healthPercent}%;"></div>
                </div>
              `;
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

      this.farmGridElement?.appendChild(tileElement);
      this.tileElements[index] = tileElement;

      if (existingBuffIcons[index]) {
        existingBuffIcons[index].forEach(buffIcon => tileElement.appendChild(buffIcon));
      }
      if (existingOverlays[index]) {
        existingOverlays[index].forEach(ov => tileElement.appendChild(ov));
      }
      if (targetSelectionState && targetSelectionClasses[index]) {
        targetSelectionClasses[index].forEach(className => tileElement.classList.add(className));
      }
    });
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

  private enterTargetSelectionMode(targetType: string): void {
    if (!this.tileElements || this.tileElements.length === 0) return;

    const state = this.store.getState();
    if (!state || !state.tiles) return;

    this.isInTargetSelectionMode = true;
    this.addGlobalClickListener();

    this.tileElements.forEach((tileElement, index) => {
      if (!tileElement) return;
      const tile = state.tiles[index];
      const isValidTarget = this.isValidTargetForType(tile, targetType);
      tileElement.classList.remove('target-selection-enabled', 'target-selection-disabled');
      tileElement.classList.add(isValidTarget ? 'target-selection-enabled' : 'target-selection-disabled');
    });
  }

  private exitTargetSelectionMode(): void {
    if (!this.tileElements || this.tileElements.length === 0) return;
    this.isInTargetSelectionMode = false;
    this.removeGlobalClickListener();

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

    const clickedOnTile = this.tileElements.some(tileElement => tileElement && tileElement.contains(target));
    if (clickedOnTile) return;

    const clickedOnSkillSlot = target.closest('.skill-slot, .healing-skill-slot, .skill-slot-col') !== null;
    const clickedOnDebugPanel = target.closest('.debug-dropdown-panel') !== null;
    if (clickedOnSkillSlot || clickedOnDebugPanel) return;

    this.eventSystem.emit('healing:exit_target_selection', {});
  }

  private isValidTargetForType(tile: Tile, targetType: string): boolean {
    switch (targetType) {
      case 'specified_crop':
        return tile.type === TileType.CROP;
      case 'specified_fruit':
        return tile.type === TileType.CROP && tile.crop !== null && tile.crop.isFruit();
      case 'specified_empty':
        return tile.type === TileType.EMPTY;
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

    const curHp = Math.max(0, Math.round(beast.stats?.health ?? 100));
    const maxHp = Math.max(1, Math.round(beast.stats?.maxHealth ?? 100));
    const hpPercent = Math.max(6, Math.min(100, (curHp / maxHp) * 100));

    // 头顶悬浮 HP 数值与红宝石血条（1:1 对应参考图 HP 120/120）
    const hpHeader = document.createElement('div');
    hpHeader.className = 'beast-floating-hp';
    hpHeader.innerHTML = `
      <span class="beast-hp-label">HP ${curHp}/${maxHp}</span>
      <div class="beast-hp-track">
        <div class="beast-hp-fill" style="width: ${hpPercent}%;"></div>
      </div>
    `;

    const figurineHolder = document.createElement('div');
    figurineHolder.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;';
    figurineHolder.innerHTML = figurineHtml;

    container.appendChild(hpHeader);
    container.appendChild(figurineHolder);

    // 若已投喂产生好感/饱腹，在底部显示极细的驯服共鸣线
    const tameScore = Math.max(beast.likability || 0, beast.satiety || 0);
    if (tameScore > 0) {
      const tameBar = document.createElement('div');
      tameBar.className = 'beast-tame-dots';
      tameBar.innerHTML = `<div class="beast-tame-fill" style="width: ${Math.min(100, tameScore)}%;"></div>`;
      container.appendChild(tameBar);
    }

    return container;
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
    this.isInTargetSelectionMode = false;
    this.farmGridElement = null;
    this.tileElements = [];
  }
}