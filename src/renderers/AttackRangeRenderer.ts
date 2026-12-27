import { EventSystem } from '../systems/EventSystem';
import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { BeastType, TileType } from '../constants/GameConstants';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';
import { BattleEvents, GameEvents } from '../constants/EventConstants';
import { getBeastVisualProfile } from '../ui/ArtAssets';
import { getBeastTraitProfile } from '../data/beastTraitsData';

/**
 * 方案 A：2.5D 微缩沙盘异兽觅食与落点预览渲染器
 * 独立挂载于 .farm-board-frame 顶层舞台（不受 #farm-grid innerHTML 重绘销毁影响），
 * 以半透明黏土异兽手办虚影标示落点、暖赤陶兽爪边框标示觅食波及泥垄，并支持拖拽移位、确认入场与顶部木牌收起。
 */
export class AttackRangeRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private rangeStageElement: HTMLElement | null = null;
  private previewBannerElement: HTMLElement | null = null;
  private rangeOverlayElements: HTMLElement[] = [];
  private currentBeastType: BeastType | null = null;
  private pendingDeployBeast: Beast | null = null;
  private beastSpawnPositionIndex: number | null = null;
  private isDragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;

  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;
    this.injectStylesOnce();
    this.setupEventListeners();
  }

  private injectStylesOnce(): void {
    if (document.getElementById('diorama-attack-range-styles')) return;
    const style = document.createElement('style');
    style.id = 'diorama-attack-range-styles';
    style.textContent = `
      .attack-range-stage {
        position: absolute;
        pointer-events: none;
        z-index: 42;
      }

      .diorama-range-cell {
        position: absolute;
        border-radius: 9px;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: left 0.08s ease-out, top 0.08s ease-out;
      }

      .diorama-range-cell.forage-zone {
        background: radial-gradient(circle at 50% 50%, rgba(226, 92, 52, 0.24) 0%, rgba(196, 62, 30, 0.38) 100%);
        border: 2px dashed #FFC2A8;
        box-shadow: 0 0 10px rgba(224, 82, 46, 0.55), inset 0 0 8px rgba(255, 168, 132, 0.35);
        pointer-events: none;
      }

      .diorama-range-cell.spawn-position {
        background: radial-gradient(circle at 50% 60%, rgba(255, 236, 148, 0.38) 0%, rgba(224, 158, 42, 0.42) 100%);
        border: 2.5px solid #FFF2A6;
        box-shadow: 0 0 14px rgba(255, 212, 84, 0.88), inset 0 0 10px rgba(255, 244, 190, 0.55);
        pointer-events: auto;
        cursor: grab;
        z-index: 5;
      }

      .diorama-range-cell.spawn-position:active {
        cursor: grabbing;
      }

      .spawn-ghost-figurine {
        width: 88%;
        height: 88%;
        object-fit: contain;
        opacity: 0.92;
        filter: drop-shadow(0 4px 6px rgba(20, 10, 3, 0.58));
        pointer-events: none;
        animation: ghostFloat 1.5s ease-in-out infinite alternate;
      }

      .spawn-ghost-tag {
        position: absolute;
        bottom: -5px;
        left: 50%;
        transform: translateX(-50%);
        padding: 0 6px;
        border-radius: 999px;
        background: linear-gradient(180deg, #FFE484 0%, #CC861E 100%);
        border: 1.4px solid #45250B;
        color: #381C06;
        font-size: 9px;
        font-weight: 900;
        white-space: nowrap;
        pointer-events: none;
      }

      .forage-paw-mark {
        width: 18px;
        height: 18px;
        opacity: 0.9;
        pointer-events: none;
        filter: drop-shadow(0 1px 2px rgba(42, 12, 4, 0.65));
      }

      .range-preview-banner {
        position: absolute;
        top: -11px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 56;
        display: none;
        align-items: center;
        gap: 7px;
        padding: 4px 8px 4px 11px;
        border-radius: 999px;
        background: linear-gradient(180deg, #FFF3DF 0%, #E7C496 100%);
        border: 2px solid #4E2B11;
        box-shadow: 0 6px 14px rgba(18, 9, 3, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.8);
        color: #3D210A;
        font-size: 11.5px;
        font-weight: 800;
        white-space: nowrap;
        max-width: calc(100% - 16px);
      }

      .range-preview-confirm-btn {
        padding: 2px 9px;
        border-radius: 999px;
        background: linear-gradient(180deg, #6EA85C 0%, #3E7835 100%);
        border: 1.4px solid #264B1F;
        color: #FFFDF6;
        font-size: 10.5px;
        font-weight: 900;
        cursor: pointer;
        line-height: 1.3;
        box-shadow: 0 2px 5px rgba(24, 52, 18, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.38);
      }

      .range-preview-confirm-btn:hover {
        filter: brightness(1.08);
      }

      .range-preview-close-btn {
        padding: 1.5px 8px;
        border-radius: 999px;
        background: linear-gradient(180deg, #8B5732 0%, #5E371B 100%);
        border: 1.4px solid #381D0A;
        color: #FFF7E8;
        font-size: 10.5px;
        font-weight: 800;
        cursor: pointer;
        line-height: 1.3;
      }

      @keyframes ghostFloat {
        0% { transform: translateY(0) scale(0.98); }
        100% { transform: translateY(-3px) scale(1.04); }
      }
    `;
    document.head.appendChild(style);
  }

  private setupEventListeners(): void {
    this.eventSystem.on(
      'beast:preview_attack_range',
      (data: { beastType: BeastType; positionIndex?: number; deployBeast?: Beast }) => {
        this.showAttackRangePreview(data.beastType, data.positionIndex, data.deployBeast);
      }
    );

    this.eventSystem.on('beast:clear_attack_range', (data: { clearSpawnPosition?: boolean } = {}) => {
      this.clearAttackRangePreview(data.clearSpawnPosition);
    });

    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.clearAttackRangePreview(true);
    });

    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => {
      this.clearAttackRangePreview(true);
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode;
      if (mode && mode !== 'farm') {
        this.clearAttackRangePreview(true);
      }
    });

    this.eventSystem.on('beast:update_preview_position', (data: { x: number; y: number }) => {
      this.updatePreviewPosition(data.x, data.y);
    });
  }

  private ensureRangeStage(): HTMLElement | null {
    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById('farm-grid');
    }
    const boardFrame = this.farmGridElement?.closest('.farm-board-frame') as HTMLElement | null;
    if (!this.farmGridElement || !boardFrame) return null;

    if (!this.rangeStageElement || !boardFrame.contains(this.rangeStageElement)) {
      this.rangeStageElement = document.createElement('div');
      this.rangeStageElement.className = 'attack-range-stage';
      boardFrame.appendChild(this.rangeStageElement);
    }

    const frameRect = boardFrame.getBoundingClientRect();
    const gridRect = this.farmGridElement.getBoundingClientRect();
    if (frameRect.width > 0 && gridRect.width > 0) {
      this.rangeStageElement.style.left = `${gridRect.left - frameRect.left}px`;
      this.rangeStageElement.style.top = `${gridRect.top - frameRect.top}px`;
      this.rangeStageElement.style.width = `${gridRect.width}px`;
      this.rangeStageElement.style.height = `${gridRect.height}px`;
    }

    return this.rangeStageElement;
  }

  private showPreviewBanner(beastType: BeastType): void {
    const boardFrame = this.farmGridElement?.closest('.farm-board-frame') as HTMLElement | null;
    if (!boardFrame) return;

    if (!this.previewBannerElement || !boardFrame.contains(this.previewBannerElement)) {
      this.previewBannerElement = document.createElement('div');
      this.previewBannerElement.className = 'range-preview-banner';
      boardFrame.appendChild(this.previewBannerElement);
    }

    const profile = getBeastVisualProfile(beastType);
    const trait = getBeastTraitProfile(beastType);
    const deployBeast = this.pendingDeployBeast;

    if (deployBeast) {
      this.previewBannerElement.innerHTML = `
        <span style="overflow:hidden;text-overflow:ellipsis;">召唤<strong style="color:#A63B1C;">「${profile.name} Lv.${deployBeast.level}」</strong><span style="display:inline-block;padding:0 5px;border-radius:999px;background:${trait.accentColor};color:#FFFDF8;font-size:10px;font-weight:800;margin:0 3px;">${trait.shortTag}</span><span style="font-size:10px;color:#6A4524;">${trait.counterLabel}</span></span>
        <button type="button" class="range-preview-confirm-btn">确认入场</button>
        <button type="button" class="range-preview-close-btn">取消</button>
      `;
      this.previewBannerElement.style.display = 'inline-flex';

      const confirmBtn = this.previewBannerElement.querySelector('.range-preview-confirm-btn');
      confirmBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const beastToDeploy = this.pendingDeployBeast;
        if (beastToDeploy) {
          this.eventSystem.emit('beast:confirm_deploy', { beast: beastToDeploy });
        }
      });

      const closeBtn = this.previewBannerElement.querySelector('.range-preview-close-btn');
      closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      });
      return;
    }

    this.previewBannerElement.innerHTML = `
      <span style="overflow:hidden;text-overflow:ellipsis;">预览<strong style="color:#A63B1C;">「${profile.name}」</strong><span style="display:inline-block;padding:0 5px;border-radius:999px;background:${trait.accentColor};color:#FFFDF8;font-size:10px;font-weight:800;margin:0 3px;">${trait.shortTag}</span>${trait.counterLabel}</span>
      <button type="button" class="range-preview-close-btn">收起</button>
    `;
    this.previewBannerElement.style.display = 'inline-flex';

    const closeBtn = this.previewBannerElement.querySelector('.range-preview-close-btn');
    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.clearAttackRangePreview(true);
    });
  }

  private hidePreviewBanner(): void {
    if (this.previewBannerElement) {
      this.previewBannerElement.style.display = 'none';
    }
  }

  public showAttackRangePreview(
    beastType: BeastType,
    preferredPositionIndex?: number,
    deployBeast?: Beast
  ): void {
    const preservedPos =
      typeof preferredPositionIndex === 'number'
        ? preferredPositionIndex
        : this.currentBeastType === beastType && this.beastSpawnPositionIndex !== null
        ? this.beastSpawnPositionIndex
        : null;

    this.clearAttackRangePreview(false, true);
    this.currentBeastType = beastType;
    this.pendingDeployBeast = deployBeast ?? null;

    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById('farm-grid');
      if (!this.farmGridElement) return;
    }

    const { rows, cols } = this.gameState.farmSize;
    let spawnPositionIndex: number;

    if (preservedPos !== null && preservedPos >= 0 && preservedPos < rows * cols) {
      spawnPositionIndex = preservedPos;
    } else {
      // 若非召唤模式且该异兽已在田间，默认以其当前所在泥垄为预览中心
      const activeTile = !deployBeast
        ? this.gameState.tiles.find(t => t.beast && t.beast.type === beastType)
        : undefined;
      if (activeTile) {
        spawnPositionIndex = activeTile.index;
      } else {
        // 优先空地 → 杂草 → 成长中作物 → 其他空位，确保初始落点虚影同样避开已种作物
        const availableTiles = this.gameState.tiles.filter(tile => !tile.beast);
        const emptyTiles = availableTiles.filter(tile => tile.type === TileType.EMPTY);
        const weedTiles = availableTiles.filter(tile => tile.type === TileType.WEED);
        const growingCropTiles = availableTiles.filter(
          tile => tile.type === TileType.CROP && !tile.crop?.isFruit()
        );
        const preferredTier =
          emptyTiles.length > 0
            ? emptyTiles
            : weedTiles.length > 0
            ? weedTiles
            : growingCropTiles.length > 0
            ? growingCropTiles
            : availableTiles;

        const validPositions = preferredTier
          .map(t => t.index)
          .filter(idx => {
            const range = BeastAttackRangeHelper.getAttackRange(beastType, idx, cols, rows);
            return range.every((rIdx: number) => rIdx >= 0 && rIdx < rows * cols);
          });

        const candidates = validPositions.length > 0 ? validPositions : preferredTier.map(t => t.index);
        if (candidates.length > 0) {
          let bestScore = -1;
          let bestList: number[] = [];
          for (const idx of candidates) {
            const range = BeastAttackRangeHelper.getAttackRange(beastType, idx, cols, rows);
            let score = 0;
            for (const rIdx of range) {
              const t = this.gameState.tiles[rIdx];
              if (t && t.type === TileType.CROP && t.crop && t.crop.stats.health > 0) {
                score++;
              }
            }
            if (score > bestScore) {
              bestScore = score;
              bestList = [idx];
            } else if (score === bestScore) {
              bestList.push(idx);
            }
          }
          spawnPositionIndex = bestList[Math.floor(Math.random() * bestList.length)];
        } else {
          spawnPositionIndex = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
        }
      }
    }

    this.beastSpawnPositionIndex = spawnPositionIndex;
    this.eventSystem.emit('beast:spawn_position_selected', {
      beastType,
      positionIndex: spawnPositionIndex
    });

    const rangeIndices = BeastAttackRangeHelper.getAttackRange(beastType, spawnPositionIndex, cols, rows);
    this.createRangeOverlays(rangeIndices, beastType);
    this.showPreviewBanner(beastType);
  }

  private createRangeOverlays(rangeIndices: number[], beastType: BeastType): void {
    const stage = this.ensureRangeStage();
    const plotElements = this.farmGridElement?.querySelectorAll('.plot');
    if (!stage || !plotElements || !this.farmGridElement) return;

    stage.innerHTML = '';
    this.rangeOverlayElements = [];

    const profile = getBeastVisualProfile(beastType);
    const farmGridRect = this.farmGridElement.getBoundingClientRect();

    const uniqueIndices = Array.from(new Set([this.beastSpawnPositionIndex ?? -1, ...rangeIndices])).filter(
      idx => idx >= 0 && idx < plotElements.length
    );

    // 通知 FarmRenderer 预览危险区地块，让被框住的满血作物同步弹出底部血条
    this.eventSystem.emit('farm:preview_danger_tiles', { indices: rangeIndices });

    uniqueIndices.forEach(index => {
      const plotElement = plotElements[index] as HTMLElement;
      const rect = plotElement.getBoundingClientRect();
      const left = rect.left - farmGridRect.left;
      const top = rect.top - farmGridRect.top;

      const isSpawn = index === this.beastSpawnPositionIndex;
      const overlay = document.createElement('div');
      overlay.className = isSpawn ? 'diorama-range-cell spawn-position' : 'diorama-range-cell forage-zone';
      overlay.dataset.tileIndex = index.toString();
      overlay.style.left = `${left}px`;
      overlay.style.top = `${top}px`;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;

      if (isSpawn) {
        overlay.innerHTML = `
          <img class="spawn-ghost-figurine" src="${profile.figurineUrl}" alt="${profile.name}" draggable="false" />
          <span class="spawn-ghost-tag">落点</span>
        `;
        this.bindSpawnOverlayDrag(overlay);
      } else {
        overlay.innerHTML = `
          <svg class="forage-paw-mark" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="12" cy="15.5" rx="4.5" ry="3.6" fill="#FFE6D8"/>
            <circle cx="7" cy="10" r="1.9" fill="#FFE6D8"/>
            <circle cx="12" cy="8.2" r="2" fill="#FFE6D8"/>
            <circle cx="17" cy="10" r="1.9" fill="#FFE6D8"/>
          </svg>
        `;
      }

      stage.appendChild(overlay);
      this.rangeOverlayElements.push(overlay);
    });
  }

  private bindSpawnOverlayDrag(spawnOverlay: HTMLElement): void {
    spawnOverlay.addEventListener('mousedown', (e: MouseEvent) => {
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      e.stopPropagation();
      e.preventDefault();

      document.addEventListener('mousemove', this.handleMouseMove);
      document.addEventListener('mouseup', this.handleMouseUp);
    });
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isDragging) return;
    const deltaX = e.clientX - this.dragStartX;
    const deltaY = e.clientY - this.dragStartY;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;

    this.rangeOverlayElements.forEach(overlay => {
      const currentLeft = parseFloat(overlay.style.left) || 0;
      const currentTop = parseFloat(overlay.style.top) || 0;
      overlay.style.left = `${currentLeft + deltaX}px`;
      overlay.style.top = `${currentTop + deltaY}px`;
    });
  };

  private handleMouseUp = (): void => {
    if (!this.isDragging || !this.farmGridElement || !this.currentBeastType) return;
    this.isDragging = false;
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);

    const plotElements = this.farmGridElement.querySelectorAll('.plot');
    if (!plotElements.length) return;

    const spawnOverlay = this.rangeOverlayElements.find(el => el.classList.contains('spawn-position'));
    if (!spawnOverlay) return;

    const overlayRect = spawnOverlay.getBoundingClientRect();
    const centerX = overlayRect.left + overlayRect.width / 2;
    const centerY = overlayRect.top + overlayRect.height / 2;

    let closestIdx = this.beastSpawnPositionIndex ?? 0;
    let minDistance = Number.MAX_VALUE;

    plotElements.forEach((plot, idx) => {
      const plotRect = plot.getBoundingClientRect();
      const dist = Math.hypot(centerX - (plotRect.left + plotRect.width / 2), centerY - (plotRect.top + plotRect.height / 2));
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    this.showAttackRangePreview(this.currentBeastType, closestIdx, this.pendingDeployBeast ?? undefined);
  };

  private updatePreviewPosition(x: number, y: number): void {
    if (!this.farmGridElement || !this.currentBeastType) return;
    const plotElements = this.farmGridElement.querySelectorAll('.plot');
    if (!plotElements.length) return;

    const farmRect = this.farmGridElement.getBoundingClientRect();
    let closestIdx = -1;
    let minDistance = Number.MAX_VALUE;

    plotElements.forEach((plot, idx) => {
      const plotRect = plot.getBoundingClientRect();
      const plotCenterX = plotRect.left - farmRect.left + plotRect.width / 2;
      const plotCenterY = plotRect.top - farmRect.top + plotRect.height / 2;
      const dist = Math.hypot(x - plotCenterX, y - plotCenterY);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx < 0 || closestIdx === this.beastSpawnPositionIndex) return;
    this.showAttackRangePreview(this.currentBeastType, closestIdx, this.pendingDeployBeast ?? undefined);
  }

  public clearAttackRangePreview(clearSpawnPosition: boolean = false, keepBeastType: boolean = false): void {
    this.eventSystem.emit('farm:preview_danger_tiles', { indices: [] });
    this.rangeOverlayElements.forEach(overlay => overlay.remove());
    this.rangeOverlayElements = [];

    if (this.rangeStageElement) {
      this.rangeStageElement.innerHTML = '';
    }

    this.hidePreviewBanner();

    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    this.isDragging = false;

    if (!keepBeastType) {
      this.currentBeastType = null;
      this.pendingDeployBeast = null;
    }

    if (clearSpawnPosition) {
      this.beastSpawnPositionIndex = null;
    }
  }
}
