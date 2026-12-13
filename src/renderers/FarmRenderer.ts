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
 * 农场渲染器
 * 将 6×6 农田地块状态渲染为吉卜力手绘风多阶段植物、当季仙果与异兽纹章
 */
export class FarmRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private tileElements: HTMLElement[] = [];
  private isInTargetSelectionMode: boolean = false;
  private globalClickListener: ((event: MouseEvent) => void) | null = null;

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

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number; targetType: string }) => {
      this.enterTargetSelectionMode(data.targetType);
    });

    this.eventSystem.on('healing:exit_target_selection', () => {
      this.exitTargetSelectionMode();
    });

    this.eventSystem.on('farm:add_tile_overlay', (data: { tileIndex: number; overlayType: string }) => {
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

  private getStageShortLabel(percent: number): string {
    if (percent < 25) return '萌芽';
    if (percent < 55) return '幼苗';
    if (percent < 85) return '抽枝';
    return '结蕾';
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

    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');
      tileElement.setAttribute('data-index', index.toString());

      const workingFarmer = state.farmers
        ? state.farmers.find((farmer: any) => farmer.status === 'working' && farmer.targetTileIndex === index)
        : null;
      const isBeingWorkedOn = workingFarmer !== null && workingFarmer !== undefined;
      const workingBadgeHtml = isBeingWorkedOn
        ? `<div class="working-indicator" title="农夫正在劳作"><img class="farmer-mini-avatar" src="${ILLUSTRATION_ASSETS.farmerPortrait}" alt="农夫" /></div>`
        : '';

      if (tile.beast) {
        const beastProfile = getBeastVisualProfile(tile.beast.type);
        tileElement.className = `plot plot-beast tier-${beastProfile.tierKey}`;
        tileElement.setAttribute('data-has-beast', 'true');
        tileElement.setAttribute('data-beast-id', tile.beast.id);
        tileElement.setAttribute('data-beast-type', tile.beast.type);

        const beastContainer = this.createBeastContainer(tile.beast, beastProfile.crestSvg);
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
              tileElement.className = 'plot plot-fruit';
              tileElement.innerHTML = `
                <span class="plot-harvest-tag">可收</span>
                <div class="tile-art-wrap">${getFruitSvg(currentFruitName)}</div>
                <div class="health-bar">
                  <div class="health-bar-fill" style="width: 100%;"></div>
                </div>
              `;
            } else {
              tileElement.className = 'plot plot-crop';
              const healthPercent = tile.crop
                ? Math.max(0, Math.min(100, (tile.crop.stats.health / tile.crop.stats.maxHealth) * 100))
                : 0;
              tileElement.innerHTML = `
                <span class="plot-stage-badge">${this.getStageShortLabel(healthPercent)}</span>
                <div class="tile-art-wrap">${getCropStageSvg(healthPercent)}</div>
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

    const clickedOnSkillSlot = target.closest('.skill-slot, .healing-skill-slot') !== null;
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

  private createBeastContainer(beast: any, crestSvg: string): HTMLElement {
    const container = document.createElement('div');
    container.className = 'beast-container';

    const levelElement = document.createElement('div');
    levelElement.className = 'beast-tile-level';
    levelElement.textContent = `Lv.${beast.level}`;

    const crestElement = document.createElement('div');
    crestElement.className = 'beast-tile-crest';
    crestElement.innerHTML = crestSvg;

    const progressContainer = document.createElement('div');
    progressContainer.className = 'beast-progress-container';
    progressContainer.style.cssText = `
      position: absolute;
      bottom: 3px;
      left: 4px;
      right: 4px;
      display: flex;
      flex-direction: column;
      gap: 1.5px;
    `;

    const satietyBar = this.createProgressBar(beast.satiety, '#589A63');
    satietyBar.title = `饱腹感: ${beast.satiety}%`;

    const rageBar = this.createProgressBar(beast.rage, '#D9644A');
    rageBar.title = `怒气值: ${beast.rage}%`;

    const likabilityBar = this.createProgressBar(beast.likability, '#E37C92');
    likabilityBar.title = `好感度: ${beast.likability}%`;

    progressContainer.appendChild(satietyBar);
    progressContainer.appendChild(rageBar);
    progressContainer.appendChild(likabilityBar);

    container.appendChild(levelElement);
    container.appendChild(crestElement);
    container.appendChild(progressContainer);

    return container;
  }

  private createProgressBar(value: number, color: string): HTMLElement {
    const progressBar = document.createElement('div');
    progressBar.className = 'beast-progress-bar';
    progressBar.style.cssText = `
      width: 100%;
      height: 2.5px;
      background-color: rgba(74, 60, 51, 0.2);
      border-radius: 999px;
      overflow: hidden;
    `;

    const progressFill = document.createElement('div');
    progressFill.className = 'beast-progress-fill';
    progressFill.style.cssText = `
      width: ${Math.max(0, Math.min(100, value))}%;
      height: 100%;
      background-color: ${color};
      border-radius: 999px;
      transition: width 0.3s ease;
    `;

    progressBar.appendChild(progressFill);
    return progressBar;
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