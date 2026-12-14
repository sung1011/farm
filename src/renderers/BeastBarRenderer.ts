import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { EventSystem } from '../systems/EventSystem';
import { getBeastSocketSvg, getBeastVisualProfile } from '../ui/ArtAssets';

/**
 * 方案 A：场外异兽立体羊皮卷轴渲染器
 * 1:1 还原参考图卷轴造型：左右立体卷纸轴头、顶部黄铜铆钉铭牌与圆木币 2.5D 黏土异兽徽章
 */
export class BeastBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private beastBarElement: HTMLElement | null = null;
  private pendingDeployBeastId: string | null = null;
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
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.pendingDeployBeastId = null;
      this.render();
    });
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => this.render());
    this.eventSystem.on('beast:satiety_updated', () => this.render());
    this.eventSystem.on('beast:tamed', () => this.render());

    this.eventSystem.on('beast:confirm_deploy', (data: { beast?: Beast }) => {
      if (data?.beast) {
        this.beastEnter(data.beast);
      }
    });

    this.eventSystem.on('beast:clear_attack_range', () => {
      if (this.pendingDeployBeastId !== null) {
        this.pendingDeployBeastId = null;
        this.syncSelectedDeployHighlight();
      }
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode || 'farm';
      if (mode !== 'farm') {
        this.pendingDeployBeastId = null;
      }
      this.updateVisibility(mode);
    });

    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.render();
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

  private syncSelectedDeployHighlight(): void {
    if (!this.beastBarElement) return;
    const cards = this.beastBarElement.querySelectorAll('.beast-card');
    cards.forEach(card => {
      const id = card.getAttribute('data-beast-id');
      card.classList.toggle('selected-deploy', !!this.pendingDeployBeastId && id === this.pendingDeployBeastId);
    });
  }

  private renderBeasts(): void {
    if (!this.beastBarElement) return;

    this.beastBarElement.innerHTML = '';

    const outsideBeasts = this.gameState.outsideBeasts || [];
    const insideBeasts = this.gameState.insideBeasts || [];

    if (this.pendingDeployBeastId && !outsideBeasts.some(b => b.id === this.pendingDeployBeastId)) {
      this.pendingDeployBeastId = null;
    }

    // 顶部黄铜图钉固定的卷轴铭牌
    const plaque = document.createElement('div');
    plaque.className = 'beast-scroll-plaque';
    plaque.textContent =
      outsideBeasts.length > 0
        ? `森境来客 · 候场 ${outsideBeasts.length}`
        : insideBeasts.length > 0
        ? `森境来客 · 田内 ${insideBeasts.length} 只觅食中`
        : '森境来客 · 即将造访';
    this.beastBarElement.appendChild(plaque);

    if (outsideBeasts.length === 0) {
      const sockets = document.createElement('div');
      sockets.className = 'beast-empty-sockets';
      sockets.title = '异兽每隔片刻将从森林边缘现身，点击预览落点或直接拖拽引入沙盘';
      sockets.innerHTML = `
        <div class="beast-socket-ring">${getBeastSocketSvg('paw')}</div>
        <div class="beast-socket-ring">${getBeastSocketSvg('acorn')}</div>
        <div class="beast-socket-ring">${getBeastSocketSvg('paw')}</div>
      `;
      this.beastBarElement.appendChild(sockets);
      return;
    }

    const beastList = document.createElement('div');
    beastList.className = 'beast-list';
    if (outsideBeasts.length > 5) {
      beastList.style.justifyContent = 'flex-start';
    }

    outsideBeasts.forEach((beast: Beast) => {
      const beastElement = this.createBeastElement(beast);
      beastList.appendChild(beastElement);
    });

    this.beastBarElement.appendChild(beastList);
  }

  private createBeastElement(beast: Beast): HTMLElement {
    const profile = getBeastVisualProfile(beast.type);
    const isSelected = this.pendingDeployBeastId === beast.id;
    const beastElement = document.createElement('div');
    beastElement.className = `beast-card beast-card-outside tier-${profile.tierKey}${isSelected ? ' selected-deploy' : ''}`;
    beastElement.setAttribute('data-beast-type', beast.type);
    beastElement.setAttribute('data-beast-id', beast.id);
    beastElement.title = `${profile.name} (Lv.${beast.level}) · 点一次预览落点与范围，再点确认入场（也可直接拖入沙盘）`;

    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.innerHTML = profile.crestSvg;

    const lvlTag = document.createElement('span');
    lvlTag.className = 'beast-coin-lvl';
    lvlTag.textContent = `L${beast.level}`;

    beastElement.appendChild(avatar);
    beastElement.appendChild(lvlTag);

    this.setupDragEvents(beastElement, avatar, beast);
    beastElement.addEventListener('click', () => {
      if (this.pendingDeployBeastId === beast.id) {
        this.beastEnter(beast);
      } else {
        this.pendingDeployBeastId = beast.id;
        this.syncSelectedDeployHighlight();
        this.eventSystem.emit('beast:preview_attack_range', {
          beastType: beast.type,
          deployBeast: beast
        });
      }
    });

    return beastElement;
  }

  private beastEnter(beast: Beast): void {
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      this.pendingDeployBeastId = null;
      this.eventSystem.emit('beast:clear_attack_range', {});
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
      width: 46px;
      height: 46px;
      border-radius: 50%;
      pointer-events: none;
      z-index: 9999;
    `;
    preview.innerHTML = profile.crestSvg;
    document.body.appendChild(preview);
    this.dragPreviewElement = preview;

    if (e.dataTransfer) {
      try {
        e.dataTransfer.setDragImage(preview, 23, 23);
      } catch (_err) {
        // 忽略部分浏览器拖拽图像异常
      }
    }
  }
}