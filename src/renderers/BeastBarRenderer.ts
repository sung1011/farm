import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { BeastType } from '../constants/GameConstants';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { EventSystem } from '../systems/EventSystem';
import { getBeastVisualProfile } from '../ui/ArtAssets';

/**
 * 异兽候场数据栏渲染器
 * 停靠于农场底部停靠区第一层，展示候场与在场异兽计数及手绘纹章胶囊
 */
export class BeastBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private beastBarElement: HTMLElement | null = null;
  private selectedBeastElement: HTMLElement | null = null;
  private draggedBeast: Beast | null = null;
  private dragPreviewElement: HTMLElement | null = null;
  private documentDragBound: boolean = false;

  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;

    this.initializeView();
    this.bindDocumentDropListenersOnce();

    this.eventSystem.on(GameEvents.BEAST_ATTACKED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => this.render());
    this.eventSystem.on('beast:satiety_updated', () => this.render());
    this.eventSystem.on('beast:tamed', () => this.render());

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode || 'farm';
      this.updateVisibility(mode);
    });

    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      const prevSelected = this.selectedBeastElement;
      this.render();
      if (prevSelected) {
        const beastType = prevSelected.getAttribute('data-beast-type') as BeastType | null;
        if (beastType) {
          this.eventSystem.emit('beast:preview_attack_range', { beastType });
        }
      }
    });
  }

  private initializeView(): void {
    this.beastBarElement = document.createElement('div');
    this.beastBarElement.className = 'beast-bar';

    const dock = document.getElementById('farm-bottom-dock');
    if (dock) {
      dock.prepend(this.beastBarElement);
    } else {
      document.body.appendChild(this.beastBarElement);
    }

    this.updateVisibility(this.gameState.activePage || 'farm');
    this.render();
  }

  private updateVisibility(page: string): void {
    if (!this.beastBarElement) return;
    this.beastBarElement.style.display = page === 'farm' ? 'flex' : 'none';
  }

  public render(): void {
    this.renderBeasts();
  }

  private renderBeasts(): void {
    if (!this.beastBarElement) return;

    this.beastBarElement.innerHTML = '';

    const outsideBeasts = this.gameState.outsideBeasts || [];
    const insideBeasts = this.gameState.insideBeasts || [];

    // 左侧固定铭牌
    const header = document.createElement('div');
    header.className = 'beast-bar-header';
    header.innerHTML = `
      <span class="beast-bar-title">森境来客</span>
      <span class="beast-bar-counts">候场 ${outsideBeasts.length} · 田内 ${insideBeasts.length}</span>
    `;
    this.beastBarElement.appendChild(header);

    if (outsideBeasts.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.className = 'empty-message';
      emptyMsg.textContent =
        insideBeasts.length > 0
          ? `已有 ${insideBeasts.length} 只异兽在田间觅食，点击地块可查看立绘详情`
          : '林间微风安宁 · 暂无异兽窥伺果园';
      this.beastBarElement.appendChild(emptyMsg);
      return;
    }

    const beastList = document.createElement('div');
    beastList.className = 'beast-list';

    outsideBeasts.forEach((beast: Beast) => {
      const beastElement = this.createBeastElement(beast);
      beastList.appendChild(beastElement);
    });

    this.beastBarElement.appendChild(beastList);
  }

  private createBeastElement(beast: Beast): HTMLElement {
    const profile = getBeastVisualProfile(beast.type);
    const beastElement = document.createElement('div');
    beastElement.className = `beast-card beast-card-outside tier-${profile.tierKey}`;
    beastElement.setAttribute('data-beast-type', beast.type);
    beastElement.title = `点击或拖拽将「${profile.name}」引入农田`;

    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.innerHTML = profile.crestSvg;

    const meta = document.createElement('div');
    meta.className = 'beast-card-meta';
    meta.innerHTML = `
      <div class="beast-name">${profile.name}</div>
      <div class="beast-card-sub">Lv.${beast.level} · 点击入场</div>
    `;

    beastElement.appendChild(avatar);
    beastElement.appendChild(meta);

    this.setupDragEvents(beastElement, avatar, beast);
    beastElement.addEventListener('click', () => {
      this.beastEnter(beast);
    });

    return beastElement;
  }

  private beastEnter(beast: Beast): void {
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      this.eventSystem.emit('beast:clear_attack_range', {});
      this.selectedBeastElement = null;
      this.eventSystem.emit('beast:request_enter', { beast });
      this.render();
    }
  }

  private bindDocumentDropListenersOnce(): void {
    if (this.documentDragBound) return;
    this.documentDragBound = true;

    document.addEventListener('dragover', (e) => {
      if (!this.draggedBeast) return;
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }

      const farmGrid = document.getElementById('farm-grid');
      if (farmGrid) {
        const farmRect = farmGrid.getBoundingClientRect();
        if (
          e.clientX >= farmRect.left &&
          e.clientX <= farmRect.right &&
          e.clientY >= farmRect.top &&
          e.clientY <= farmRect.bottom
        ) {
          this.eventSystem.emit('beast:update_preview_position', {
            x: e.clientX - farmRect.left,
            y: e.clientY - farmRect.top
          });
        }
      }
    });

    document.addEventListener('drop', (e) => {
      if (!this.draggedBeast) return;
      e.preventDefault();

      const farmGrid = document.getElementById('farm-grid');
      if (farmGrid) {
        const farmRect = farmGrid.getBoundingClientRect();
        if (
          e.clientX >= farmRect.left &&
          e.clientX <= farmRect.right &&
          e.clientY >= farmRect.top &&
          e.clientY <= farmRect.bottom
        ) {
          this.beastEnter(this.draggedBeast);
        } else {
          this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
        }
      } else {
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      }

      this.draggedBeast = null;
    });
  }

  private setupDragEvents(beastElement: HTMLElement, avatar: HTMLElement, beast: Beast): void {
    avatar.setAttribute('draggable', 'true');

    avatar.addEventListener('dragstart', (e) => {
      this.draggedBeast = beast;
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', beast.id);
        this.createDragPreview(beast, e);
      }
      beastElement.classList.add('dragging');
      this.eventSystem.emit('beast:preview_attack_range', { beastType: beast.type });
    });

    avatar.addEventListener('dragend', () => {
      beastElement.classList.remove('dragging');
      if (this.draggedBeast) {
        this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });
      }
      this.draggedBeast = null;
      if (this.dragPreviewElement && this.dragPreviewElement.parentNode) {
        this.dragPreviewElement.parentNode.removeChild(this.dragPreviewElement);
      }
      this.dragPreviewElement = null;
    });
  }

  private createDragPreview(beast: Beast, e: DragEvent): void {
    const profile = getBeastVisualProfile(beast.type);
    const preview = document.createElement('div');
    preview.className = 'beast-drag-preview';
    preview.style.cssText = `
      position: fixed;
      top: -1000px;
      left: -1000px;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      pointer-events: none;
      z-index: 9999;
    `;
    preview.innerHTML = profile.crestSvg;
    document.body.appendChild(preview);
    this.dragPreviewElement = preview;

    if (e.dataTransfer) {
      try {
        e.dataTransfer.setDragImage(preview, 21, 21);
      } catch (_err) {
        // 忽略部分浏览器拖拽图像异常
      }
    }
  }
}