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

interface ActiveSelectionContext {
  slotIndex: number;
  targetType: string;
  skillId?: number;
  skillName?: string;
  skillEffect?: string;
}

/**
 * 方案 A：2.5D 微缩立体沙盘农田渲染器
 * 36 枚 3D 泥土软垫块上直接生长透明黏土嫩芽/雏菊杂草/胡萝卜/迷你西瓜，
 * 2.5D 黏土异兽手办直接站立在泥土块上并带头顶悬浮红宝石 HP 条，灵愈地块绽放翡翠水滴光涡，
 * 并支持跨帧保留 2.5D 石砌涌泉/圣盾穹顶装置、顶部木雕施法引导横幅、以及范围/治疗链跳数实时悬停预览。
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
    this.hideCastingGuideBanner();
    this.isInTargetSelectionMode = false;
    this.activeSelectionContext = null;
    this.farmGridElement = null;
    this.tileElements = [];
  }
}