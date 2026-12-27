import { GameState } from '../core/GameState';
import { Beast } from '../entities/Beast';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { EventSystem } from '../systems/EventSystem';
import { getBeastSocketSvg, getBeastVisualProfile } from '../ui/ArtAssets';
import { getBeastTraitProfile } from '../data/beastTraitsData';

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
  private countdownTimerId: number | null = null;

  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;

    this.initializeView();
    this.bindDocumentDropListenersOnce();
    this.startCountdownTicker();

    this.eventSystem.on(GameEvents.BEAST_ATTACKED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, () => {
      this.pendingDeployBeastId = null;
      this.render();
    });
    this.eventSystem.on(BattleEvents.BEAST_EXITED, () => this.render());
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, () => this.render());
    this.eventSystem.on('beast:visitor_expired', () => this.render());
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

  private startCountdownTicker(): void {
    if (this.countdownTimerId !== null) return;
    this.countdownTimerId = window.setInterval(() => {
      this.syncCountdownBadges();
    }, 500);
  }

  /**
   * 仅原地刷新候场异兽的倒计时进度与紧急闪烁样式，不重绘 DOM，避免打断点击或拖拽
   */
  private syncCountdownBadges(): void {
    if (!this.beastBarElement || this.beastBarElement.style.display === 'none') return;
    const outsideBeasts = this.gameState.outsideBeasts || [];
    if (outsideBeasts.length === 0) return;

    const now = Date.now();
    outsideBeasts.forEach((beast) => {
      const card = this.beastBarElement?.querySelector(`.beast-card[data-beast-id="${beast.id}"]`) as HTMLElement | null;
      if (!card) return;
      const remainSec = typeof beast.getRemainingWaitSeconds === 'function' ? beast.getRemainingWaitSeconds(now) : 0;
      const progress = typeof beast.getWaitProgress === 'function' ? beast.getWaitProgress(now) : 0;

      const fill = card.querySelector('.beast-coin-timer-fill') as HTMLElement | null;
      if (fill) {
        fill.style.width = `${Math.round(progress * 100)}%`;
      }
      card.classList.toggle('expiring-soon', remainSec > 0 && remainSec <= 10);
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

    const multiLabel = insideBeasts.length >= 3 ? '×2.0' : insideBeasts.length === 2 ? '×1.5' : '';

    // 顶部黄铜图钉固定的卷轴铭牌（实时反映限时悬赏与多兽爆金倍率）
    const plaque = document.createElement('div');
    plaque.className = `beast-scroll-plaque${multiLabel ? ' plaque-boosted' : ''}`;
    if (multiLabel) {
      plaque.textContent =
        outsideBeasts.length > 0
          ? `田内 ${insideBeasts.length} 只 · 爆金 ${multiLabel} · 候场 ${outsideBeasts.length}`
          : `田内 ${insideBeasts.length} 只觅食 · 奶住爆金 ${multiLabel}`;
    } else if (outsideBeasts.length > 0) {
      plaque.textContent =
        insideBeasts.length > 0
          ? `森境悬赏 · 候场 ${outsideBeasts.length} · 奶住爆金`
          : `森境悬赏 · 候场 ${outsideBeasts.length} · 引入爆金`;
    } else if (insideBeasts.length > 0) {
      plaque.textContent = `田内 ${insideBeasts.length} 只觅食 · 奶住作物即爆金`;
    } else {
      plaque.textContent = '森境悬赏 · 访客即将造访';
    }
    this.beastBarElement.appendChild(plaque);

    if (outsideBeasts.length === 0) {
      const sockets = document.createElement('div');
      sockets.className = 'beast-empty-sockets';
      sockets.title = '异兽每隔片刻将携悬赏金现身，引入田间并奶住作物即可持续爆金与领取悬赏';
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
    const trait = getBeastTraitProfile(beast.type);
    const isSelected = this.pendingDeployBeastId === beast.id;
    const now = Date.now();
    const remainSec = typeof beast.getRemainingWaitSeconds === 'function' ? beast.getRemainingWaitSeconds(now) : 0;
    const waitProgress = typeof beast.getWaitProgress === 'function' ? beast.getWaitProgress(now) : 1;
    const bountyCoins = beast.bountyCoins || 45;
    const bountySeeds = beast.bountySeeds || 1;
    const isUrgent = remainSec > 0 && remainSec <= 10;

    const beastElement = document.createElement('div');
    beastElement.className = `beast-card beast-card-outside tier-${profile.tierKey}${isSelected ? ' selected-deploy' : ''}${isUrgent ? ' expiring-soon' : ''}`;
    beastElement.setAttribute('data-beast-type', beast.type);
    beastElement.setAttribute('data-beast-id', beast.id);
    beastElement.title = `${profile.name} (Lv.${beast.level}) [${trait.shortTag}·${trait.counterLabel}] · 悬赏 ${bountyCoins}金+${bountySeeds}种 · 剩余${remainSec}s`;

    const avatar = document.createElement('div');
    avatar.className = 'beast-avatar';
    avatar.innerHTML = profile.crestSvg;

    const bountyTag = document.createElement('span');
    bountyTag.className = 'beast-coin-bounty';
    bountyTag.textContent = `${bountyCoins}金`;

    const lvlTag = document.createElement('span');
    lvlTag.className = 'beast-coin-lvl';
    lvlTag.textContent = `L${beast.level}`;

    const timerBar = document.createElement('div');
    timerBar.className = 'beast-coin-timer-bar';
    timerBar.innerHTML = `<div class="beast-coin-timer-fill" style="width:${Math.round(waitProgress * 100)}%"></div>`;

    beastElement.appendChild(avatar);
    beastElement.appendChild(bountyTag);
    beastElement.appendChild(lvlTag);
    beastElement.appendChild(timerBar);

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