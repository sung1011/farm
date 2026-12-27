import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameState, CODEX_MILESTONES } from '../core/GameState';
import { Pet } from '../entities/Pet';
import { PetType } from '../constants/GameConstants';
import { IPetBond } from '../types';
import { GameEvents } from '../constants/EventConstants';
import { ToastUtil } from '../utils/ToastUtil';
import { ILLUSTRATION_ASSETS, getPetVisualProfile } from '../ui/ArtAssets';

/**
 * 牧灵伙伴、招募工坊与羁绊渲染器
 * 采用吉卜力手绘水彩立绘横幅、生灵花环纹章与绘本卡片体系
 */
export class PetRenderer {
  private gameStore: GameStore;
  private eventSystem: EventSystem;
  private gameState: GameState;
  private petPanelElement: HTMLElement | null;
  private currentTabId: string = 'pets';

  constructor(gameStore: GameStore, eventSystem: EventSystem) {
    this.gameStore = gameStore;
    this.eventSystem = eventSystem;
    this.gameState = gameStore.getState();
    this.petPanelElement = document.querySelector('.pet-panel');

    this.injectStylesOnce();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventSystem.on('pet:obtained', () => {
      this.render();
    });

    this.eventSystem.on('pet:upgraded', (data: any) => {
      if (data.pet) {
        this.playPetUpgradeAnimation(data.pet);
      }
    });

    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.gameState = this.gameStore.getState();
    });

    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      this.render();
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode;
      if (mode === 'pet') {
        this.render();
      }
    });
  }

  private injectStylesOnce(): void {
    if (document.getElementById('ghibli-pet-renderer-styles')) return;
    const style = document.createElement('style');
    style.id = 'ghibli-pet-renderer-styles';
    style.textContent = `
      .pets-main-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .owned-pets-section,
      .unlocked-pets-section {
        background: var(--surface-card);
        border-radius: 16px;
        padding: 14px;
        border: 1.5px solid var(--border-warm);
        box-shadow: 0 3px 10px rgba(74, 60, 51, 0.06);
      }

      .pets-section-title {
        margin: 0 0 12px 0;
        font-family: var(--serif-font);
        font-size: 15px;
        font-weight: 700;
        color: var(--text-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 8px;
        border-bottom: 1px dashed var(--border-warm);
      }

      .pets-section-count {
        font-family: var(--sans-font);
        font-size: 11px;
        font-weight: 700;
        color: var(--primary-deep);
        background: rgba(94, 140, 106, 0.14);
        padding: 2px 9px;
        border-radius: 999px;
      }

      .pets-container {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
        gap: 10px;
      }

      @media (max-width: 420px) {
        .pets-container {
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }
      }

      .pet-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: 13px;
        background: linear-gradient(180deg, #FFFDF9 0%, #F4EDE0 100%);
        border: 1.5px solid #D3C3AA;
        box-shadow: 0 2px 6px rgba(74, 60, 51, 0.06);
        cursor: pointer;
        transition: all 0.2s ease;
        margin: 0;
      }

      .pet-card.active {
        background: linear-gradient(180deg, #FFFDF9 0%, #EFE6D2 100%);
      }

      .pet-card.cat-assistant { border-color: #84AA8D; }
      .pet-card.cat-guardian { border-color: #D48C66; }
      .pet-card.cat-mystic { border-color: #6FA3B5; }
      .pet-card.cat-legendary {
        border-color: #DDA648;
        background: linear-gradient(180deg, #FFFDF4 0%, #F7E8C1 100%);
      }

      .pet-card.unlocked {
        opacity: 0.68;
        background: #F1ECE1;
        border-color: #CFC3B0;
      }

      .pet-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 14px rgba(74, 60, 51, 0.14);
      }

      .pet-compact-header {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .pet-avatar-container {
        position: relative;
        width: 40px;
        height: 40px;
        flex-shrink: 0;
      }

      .pet-crest-box {
        width: 40px;
        height: 40px;
      }

      .pet-crest-box svg {
        width: 100%;
        height: 100%;
      }

      .pet-card.unlocked .pet-crest-box {
        filter: grayscale(0.45);
      }

      .pet-level-badge {
        position: absolute;
        bottom: -2px;
        right: -3px;
        background: #5E8C6A;
        color: #FFFDF8;
        font-size: 9px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 8px;
        border: 1px solid #FFFDF8;
        line-height: 1.1;
      }

      .pet-card.unlocked .pet-level-badge {
        background: #8D7F71;
      }

      .pet-info-section {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .pet-card .pet-name {
        font-size: 13px;
        font-weight: 700;
        color: var(--text-color);
        margin: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .pet-ability-mini {
        font-size: 11px;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .pet-progress-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .upgrade-progress-bar-mini {
        position: relative;
        flex: 1;
        height: 14px;
        background-color: #E7DFCE;
        border-radius: 999px;
        overflow: hidden;
        border: 1px solid #CFC0A8;
      }

      .upgrade-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #67A374, #8EC580);
        border-radius: 999px;
        transition: width 0.3s ease;
      }

      .upgrade-progress-text-mini {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 9px;
        font-weight: 700;
        color: #3F332B;
      }

      .pet-upgrade-btn-mini {
        background: linear-gradient(180deg, #F5CE82, #E0AB4F);
        color: #4A351E;
        border: 1px solid #B58332;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        height: 16px;
        cursor: pointer;
        flex-shrink: 0;
      }

      .no-pets {
        grid-column: 1 / -1;
        text-align: center;
        color: var(--text-muted);
        padding: 24px 16px;
        background: rgba(255, 255, 255, 0.5);
        border-radius: 12px;
        border: 1.5px dashed var(--border-warm);
        font-size: 13px;
      }

      /* 招募商店样式 */
      .recruit-container {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .recruit-shop-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 12px 16px;
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 14px;
      }

      .recruit-shop-bar p {
        margin: 0;
        font-size: 13px;
        color: var(--text-muted);
      }

      .refresh-btn {
        background: linear-gradient(180deg, #6FA27B 0%, #51805D 100%);
        color: #FFFDF8;
        border: none;
        padding: 8px 16px;
        border-radius: 999px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        transition: all 0.2s ease;
      }

      .refresh-btn:hover {
        filter: brightness(1.05);
        transform: translateY(-1px);
      }

      .recruit-items {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        width: 100%;
      }

      @media (max-width: 560px) {
        .recruit-items {
          grid-template-columns: 1fr;
        }
      }

      .shop-pet {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        padding: 16px 14px;
        border: 1.5px solid #D3C3AA;
        border-radius: 16px;
        text-align: center;
        background: linear-gradient(180deg, #FFFDF9 0%, #F4EDE0 100%);
        box-shadow: 0 4px 12px rgba(74, 60, 51, 0.08);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        transition: all 0.2s ease;
      }

      .shop-pet:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 20px rgba(74, 60, 51, 0.14);
      }

      .shop-pet.rare {
        border-color: #6EA3B8;
        background: linear-gradient(180deg, #F7FCFE 0%, #DFEEF4 100%);
      }

      .shop-pet.epic {
        border-color: #D4885C;
        background: linear-gradient(180deg, #FFF9F5 0%, #F5E2D3 100%);
      }

      .shop-pet.legendary {
        border-color: #DDA648;
        background: linear-gradient(180deg, #FFFDF3 0%, #F7E5B4 100%);
      }

      .shop-pet-crest {
        width: 68px;
        height: 68px;
      }

      .shop-pet-crest svg {
        width: 100%;
        height: 100%;
      }

      .shop-pet .item-name {
        font-family: var(--serif-font);
        font-weight: 700;
        color: var(--text-color);
        font-size: 16px;
        margin: 0;
      }

      .shop-pet .item-rarity {
        font-size: 11px;
        padding: 2px 10px;
        border-radius: 999px;
        font-weight: 700;
        background: rgba(94, 140, 106, 0.16);
        color: var(--primary-deep);
      }

      .shop-pet.rare .item-rarity { background: rgba(76, 134, 158, 0.18); color: #36697E; }
      .shop-pet.epic .item-rarity { background: rgba(196, 109, 59, 0.18); color: #9A4A1E; }
      .shop-pet.legendary .item-rarity { background: #E5B869; color: #4A351E; }

      .shop-pet .item-price {
        color: #A66E18;
        font-weight: 700;
        font-size: 14px;
        margin: 2px 0;
      }

      .shop-pet .buy-btn {
        width: 100%;
        padding: 9px 14px;
        border-radius: 10px;
        border: 1.5px solid #B58332;
        background: linear-gradient(180deg, #F6D590 0%, #E2AF57 100%);
        color: #4A3620;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .shop-pet .buy-btn:hover {
        filter: brightness(1.04);
      }

      /* 宠物立绘详情弹窗 */
      .pet-details-modal {
        position: fixed;
        inset: 0;
        z-index: 2100;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }

      .pet-details-modal .modal-backdrop {
        position: absolute;
        inset: 0;
        background-color: rgba(40, 32, 26, 0.58);
        backdrop-filter: blur(4px);
      }

      .pet-details-modal .modal-content {
        position: relative;
        background: var(--light-color);
        background-image: var(--paper-texture);
        border-radius: 20px;
        box-shadow: 0 20px 50px rgba(38, 29, 21, 0.36);
        width: 100%;
        max-width: 520px;
        max-height: 88dvh;
        overflow: hidden;
        border: 2px solid var(--border-warm);
        display: flex;
        flex-direction: column;
      }

      .pet-modal-hero {
        position: relative;
        height: 148px;
        flex-shrink: 0;
        overflow: hidden;
        border-bottom: 1.5px solid var(--border-warm);
      }

      .pet-modal-hero-bg {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 40%;
      }

      .pet-modal-hero-shade {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(35, 28, 22, 0.16) 0%, rgba(35, 28, 22, 0.78) 100%);
      }

      .pet-details-modal .modal-close {
        position: absolute;
        top: 10px;
        right: 12px;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.5);
        background: rgba(42, 33, 25, 0.55);
        color: #FFFDF8;
        font-size: 20px;
        cursor: pointer;
        z-index: 4;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .pet-modal-hero-info {
        position: absolute;
        left: 16px;
        right: 16px;
        bottom: 12px;
        display: flex;
        align-items: flex-end;
        gap: 12px;
        z-index: 3;
      }

      .pet-avatar-large {
        width: 68px;
        height: 68px;
        flex-shrink: 0;
        filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.32));
      }

      .pet-avatar-large svg {
        width: 100%;
        height: 100%;
      }

      .pet-basic-info {
        flex: 1;
        min-width: 0;
        color: #FFFDF8;
      }

      .pet-modal-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 4px;
      }

      .pet-level-info,
      .pet-count-info {
        font-size: 11px;
        font-weight: 700;
        padding: 1px 8px;
        border-radius: 999px;
      }

      .pet-level-info {
        background: #E5B869;
        color: #4A3620;
      }

      .pet-count-info {
        background: rgba(255, 253, 248, 0.9);
        color: #4A3C33;
      }

      .pet-name-large {
        margin: 0;
        font-family: var(--serif-font);
        font-size: 20px;
        font-weight: 700;
        color: #FFFDF8;
      }

      .pet-type-info {
        margin: 2px 0 0 0;
        font-size: 12px;
        color: rgba(255, 253, 248, 0.88);
      }

      .pet-details-modal .modal-body {
        padding: 14px 16px;
        overflow-y: auto;
        overflow-x: hidden;
        flex: 1;
      }

      .pet-detailed-info {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
      }

      .pet-detailed-info > div {
        width: 100%;
        background: var(--surface-card);
        padding: 12px 14px;
        border-radius: 13px;
        border: 1.5px solid var(--border-warm);
      }

      .pet-detailed-info h5 {
        margin: 0 0 8px 0;
        font-family: var(--serif-font);
        font-size: 14px;
        font-weight: 700;
        color: var(--primary-deep);
      }

      .skill-content, .description-content, .bonds-content, .upgrade-content {
        font-size: 12px;
        line-height: 1.55;
        color: var(--text-color);
      }

      .pet-details-modal .bond-item {
        background: #F4EFE2;
        border: 1px solid #D8CBB5;
        border-radius: 10px;
        padding: 9px 11px;
        margin-bottom: 8px;
      }

      .pet-details-modal .bond-item:last-child {
        margin-bottom: 0;
      }

      .pet-details-modal .bond-item.activated {
        background: #EAF4E9;
        border-color: #79A882;
      }

      .pet-details-modal .bond-name {
        font-weight: 700;
        color: var(--text-color);
        margin-bottom: 3px;
      }

      .pet-details-modal .upgrade-progress {
        background: #E8E0CE;
        border-radius: 999px;
        height: 16px;
        margin: 8px 0;
        overflow: hidden;
        position: relative;
        border: 1px solid #CFC0A8;
      }

      .pet-details-modal .upgrade-progress-text {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 700;
        color: #3E3129;
      }

      .pet-details-modal .modal-footer {
        background: #EFE7D4;
        padding: 12px 16px;
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        border-top: 1.5px solid var(--border-warm);
        flex-shrink: 0;
      }

      .upgrade-btn-modal, .close-btn-modal {
        padding: 9px 18px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        border: 1.5px solid transparent;
      }

      .upgrade-btn-modal {
        background: linear-gradient(180deg, #F6D590 0%, #E2AF57 100%);
        border-color: #B58332;
        color: #4A3620;
      }

      .upgrade-btn-modal:disabled {
        background: #DDD5C7;
        border-color: #C2B8A7;
        color: #8A7E70;
        cursor: not-allowed;
      }

      .close-btn-modal {
        background: #FFFDF8;
        border-color: #B7A489;
        color: var(--text-color);
      }
    `;
    document.head.appendChild(style);
  }

  public render(): void {
    if (!this.petPanelElement) {
      this.petPanelElement = document.querySelector('.pet-panel');
      if (!this.petPanelElement) return;
    }

    this.gameState = this.gameStore.getState();
    const player = this.gameState.player;
    const ownedCount = player?.pets?.length || 0;
    const totalSpecies = Object.values(PetType).length;
    const activeBondCount = player?.activatedBonds?.length || 0;
    const totalBonds = player?.petBonds?.length || 0;

    this.petPanelElement.innerHTML = '';

    // 牧灵伙伴向导角色立绘横幅
    const heroBanner = document.createElement('div');
    heroBanner.className = 'ghibli-hero-banner';
    heroBanner.style.marginBottom = '4px';
    heroBanner.innerHTML = `
      <img class="ghibli-hero-portrait" src="${ILLUSTRATION_ASSETS.ranchKeeperPortrait}" alt="牧灵向导立绘" />
      <div class="ghibli-hero-body">
        <span class="ghibli-hero-tag">🐾 牧灵向导 · 亚伦 ｜ 伙伴 ${ownedCount}/${totalSpecies} · 羁绊 ${activeBondCount}/${totalBonds}</span>
        <h3 class="ghibli-hero-heading">驯化森灵伙伴，共筑田园守护羁绊</h3>
        <p class="ghibli-hero-desc">在农田投喂偏爱仙果收服异兽，或在招募工坊结识新伙伴。集齐指定伙伴组合即可激活永久田园羁绊！</p>
      </div>
    `;
    this.petPanelElement.appendChild(heroBanner);

    // 三页签切换栏
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'pet-tabs';

    const tabs = [
      { id: 'pets', name: '伙伴与图鉴' },
      { id: 'recruit', name: '招募工坊' },
      { id: 'bond', name: '牧灵羁绊' }
    ];

    tabs.forEach((tab) => {
      const tabElement = document.createElement('div');
      tabElement.className = `pet-tab ${tab.id === this.currentTabId ? 'active' : ''}`;
      tabElement.setAttribute('data-tab', tab.id);
      tabElement.textContent = tab.name;
      tabElement.addEventListener('click', () => this.switchTab(tab.id));
      tabsContainer.appendChild(tabElement);
    });

    this.petPanelElement.appendChild(tabsContainer);

    const contentContainer = document.createElement('div');
    contentContainer.className = 'pet-content';
    this.petPanelElement.appendChild(contentContainer);

    this.createPetDetailsModal();
    this.switchTab(this.currentTabId);
  }

  private switchTab(tabId: string): void {
    this.currentTabId = tabId;
    const tabs = this.petPanelElement?.querySelectorAll('.pet-tab') || [];
    tabs.forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === tabId);
    });

    const contentContainer = this.petPanelElement?.querySelector('.pet-content') as HTMLElement | null;
    if (!contentContainer) return;

    contentContainer.innerHTML = '';
    contentContainer.scrollTop = 0;
    if (this.petPanelElement) {
      this.petPanelElement.scrollTop = 0;
    }
    const parentSidePanel = this.petPanelElement?.closest('.side-panel') as HTMLElement | null;
    if (parentSidePanel) {
      parentSidePanel.scrollTop = 0;
    }

    switch (tabId) {
      case 'pets':
        this.renderPetsTab(contentContainer);
        break;
      case 'recruit':
        this.renderRecruitTab(contentContainer);
        break;
      case 'bond':
        this.renderBondTab(contentContainer);
        break;
    }
  }

  private renderPetsTab(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const ownedPets = player.pets || [];
    const allPetTypes = Object.values(PetType);

    const mainContainer = document.createElement('div');
    mainContainer.className = 'pets-main-container';

    // 图鉴收集里程碑奖励条（接待异兽种类 + 结伴牧灵种类）
    const discoveredCount = this.gameState.discoveredBeasts ? this.gameState.discoveredBeasts.size : 0;
    const claimedSet = this.gameState.claimedMilestones || new Set<string>();
    const milestoneSection = document.createElement('div');
    milestoneSection.className = 'owned-pets-section codex-milestones-section';

    const milestoneCardsHtml = CODEX_MILESTONES.map((def) => {
      const cur = typeof this.gameState.getCodexMilestoneProgress === 'function'
        ? this.gameState.getCodexMilestoneProgress(def)
        : 0;
      const isClaimed = claimedSet.has(def.id);
      const isReady = !isClaimed && cur >= def.target;
      const clampedCur = Math.min(def.target, cur);
      const bg = isClaimed
        ? '#EDE6D8'
        : isReady
        ? 'linear-gradient(180deg, #FFF7CE 0%, #F4D272 100%)'
        : '#FFFBF2';
      const border = isReady ? '#B87616' : '#D2C0A4';
      const statusHtml = isClaimed
        ? '<span style="font-size:10px;font-weight:800;color:#7D6C5E;">已领取 ✓</span>'
        : isReady
        ? `<button type="button" class="codex-claim-btn" data-milestone-id="${def.id}" style="padding:2px 8px;border-radius:999px;border:1.5px solid #2A5B14;background:linear-gradient(180deg,#9EE052 0%,#59A324 100%);color:#FFFDF8;font-size:10px;font-weight:900;cursor:pointer;">领取 ${def.rewardLabel}</button>`
        : `<span style="font-size:10px;font-weight:800;color:#8A5A1E;">${clampedCur}/${def.target} · ${def.rewardLabel}</span>`;

      return `
        <div style="padding:7px 9px;border-radius:10px;background:${bg};border:1.5px solid ${border};display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span style="font-size:11.5px;font-weight:800;color:#3E2410;">${def.category === 'beast' ? '🦌' : '🐾'} ${def.title}</span>
          ${statusHtml}
        </div>
      `;
    }).join('');

    milestoneSection.innerHTML = `
      <h3 class="pets-section-title">
        <span>🏆 图鉴收集里程碑</span>
        <span class="pets-section-count">异兽 ${discoveredCount} 种 · 伙伴 ${ownedPets.length} 种</span>
      </h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:7px;">
        ${milestoneCardsHtml}
      </div>
    `;

    milestoneSection.querySelectorAll('.codex-claim-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-milestone-id');
        if (!id) return;
        const claimed = this.gameState.claimCodexMilestone(id);
        if (claimed) {
          if (claimed.rewardTalentPoints && claimed.rewardTalentPoints > 0) {
            this.eventSystem.emit('talent:updated', {});
          }
          this.eventSystem.emit('codex:updated', { milestoneId: id });
          this.eventSystem.emit('message:show', {
            type: 'success',
            content: `🏆 图鉴里程碑「${claimed.title}」达成，领取 ${claimed.rewardLabel}！`
          });
          this.render();
        }
      });
    });

    mainContainer.appendChild(milestoneSection);

    // 已结伴宠物（同时展示伙伴与羁绊带来的实时农庄被动加成）
    const buffs = this.gameState.getFarmBuffSummary ? this.gameState.getFarmBuffSummary() : null;
    const buffTags: string[] = [];
    if (buffs) {
      if (buffs.growthSpeedPct > 0) buffTags.push(`生长 +${buffs.growthSpeedPct}%`);
      if (buffs.harvestBonusPct > 0) buffTags.push(`收益 +${buffs.harvestBonusPct}%`);
      if (buffs.cropDamageReductionPct > 0) buffTags.push(`减伤 -${buffs.cropDamageReductionPct}%`);
      if (buffs.healPowerPct > 0) buffTags.push(`灵愈 +${buffs.healPowerPct}%`);
      if (buffs.seedDropPct > 0) buffTags.push(`掉种 +${buffs.seedDropPct}%`);
      if (buffs.manaRegenPct > 0) buffTags.push(`回灵 +${buffs.manaRegenPct}%`);
    }
    const buffBannerHtml =
      ownedPets.length > 0 && buffTags.length > 0
        ? `<div style="margin-bottom:10px;padding:7px 10px;border-radius:10px;background:rgba(94,158,52,0.12);border:1px solid rgba(78,138,36,0.32);font-size:11px;color:#2E5914;font-weight:700;display:flex;flex-wrap:wrap;align-items:center;gap:5px;">
             <span>🐾 伙伴每12秒自动照料田间 · 当前总增益：</span>
             ${buffTags.map(t => `<span style="background:#F3FCE6;border:1px solid #96C96A;border-radius:999px;padding:1px 7px;font-size:10.5px;font-weight:800;">${t}</span>`).join('')}
           </div>`
        : '';

    const ownedSection = document.createElement('div');
    ownedSection.className = 'owned-pets-section';
    ownedSection.innerHTML = `
      <h3 class="pets-section-title">
        <span>我的牧灵伙伴</span>
        <span class="pets-section-count">已拥有 ${ownedPets.length} 只</span>
      </h3>
      ${buffBannerHtml}
      <div class="pets-container owned-pets"></div>
    `;
    const ownedContainer = ownedSection.querySelector('.owned-pets') as HTMLElement;

    if (ownedPets.length === 0) {
      ownedContainer.innerHTML = '<div class="no-pets">尚未结识伙伴，前往农田收服异兽或在招募工坊寻访吧！拥有伙伴后将提供全局农庄被动加成与每 12 秒自动田间照料。</div>';
    } else {
      ownedPets.forEach((pet: Pet) => {
        ownedContainer.appendChild(this.createPetElement(pet, true));
      });
    }

    // 未拥有图鉴
    const unlockedSection = document.createElement('div');
    unlockedSection.className = 'unlocked-pets-section';
    const unownedCount = Math.max(0, allPetTypes.length - new Set(ownedPets.map(p => p.type)).size);
    unlockedSection.innerHTML = `
      <h3 class="pets-section-title">
        <span>森灵生态图鉴</span>
        <span class="pets-section-count">待结识 ${unownedCount} 种</span>
      </h3>
      <div class="pets-container unlocked-pets"></div>
    `;
    const unlockedContainer = unlockedSection.querySelector('.unlocked-pets') as HTMLElement;
    this.renderUnlockedPets(unlockedContainer, ownedPets);

    mainContainer.appendChild(ownedSection);
    mainContainer.appendChild(unlockedSection);
    container.appendChild(mainContainer);

    this.addPetClickHandlers(mainContainer);
  }

  private createPetElement(pet: Pet, isOwned: boolean = true): HTMLElement {
    const profile = getPetVisualProfile(pet.type);
    const petElement = document.createElement('div');
    petElement.className = isOwned
      ? `pet-card active cat-${profile.categoryKey}`
      : `pet-card unlocked cat-${profile.categoryKey}`;
    petElement.setAttribute('data-pet-id', pet.id);
    petElement.setAttribute('data-pet-type', pet.type);

    const currentCount = pet.count;
    const requiredCount = pet.getUpgradeRequirement();
    const canUpgrade = isOwned && pet.canUpgrade();
    const progressPercent = Math.min((currentCount / requiredCount) * 100, 100);

    petElement.innerHTML = `
      <div class="pet-compact-header">
        <div class="pet-avatar-container">
          <div class="pet-crest-box">${profile.crestSvg}</div>
          <div class="pet-level-badge">${isOwned ? `Lv.${pet.level}` : '图鉴'}</div>
        </div>
        <div class="pet-info-section">
          <div class="pet-name">${pet.getPetTypeName()}</div>
          <div class="pet-ability-mini">${pet.ability.name}</div>
        </div>
      </div>
      <div class="pet-progress-row">
        <div class="upgrade-progress-bar-mini">
          <div class="upgrade-progress-fill" style="width: ${isOwned ? progressPercent : 0}%"></div>
          <div class="upgrade-progress-text-mini">${isOwned ? `${currentCount}/${requiredCount}` : profile.categoryLabel}</div>
        </div>
        ${canUpgrade ? `<button class="pet-upgrade-btn-mini" data-pet-id="${pet.id}" type="button">升阶</button>` : ''}
      </div>
    `;

    return petElement;
  }

  private renderUnlockedPets(container: HTMLElement, ownedPets: Pet[]): void {
    const allPetTypes = Object.values(PetType);
    const ownedPetTypes = new Set(ownedPets.map(pet => pet.type));
    const unlockedButNotOwnedTypes = allPetTypes.filter(petType => !ownedPetTypes.has(petType));

    if (unlockedButNotOwnedTypes.length === 0) {
      container.innerHTML = '<div class="no-pets">恭喜！所有田园牧灵伙伴均已结伴同行！</div>';
      return;
    }

    unlockedButNotOwnedTypes.forEach((petType) => {
      const dummyPet = this.createDummyPet(petType);
      container.appendChild(this.createPetElement(dummyPet, false));
    });
  }

  private createDummyPet(petType: PetType): Pet {
    const dummyPet = new Pet(petType);
    dummyPet.count = 0;
    return dummyPet;
  }

  private addPetClickHandlers(scope: HTMLElement): void {
    const petCards = scope.querySelectorAll('.pet-card');
    petCards.forEach((card) => {
      card.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        if (target.classList.contains('pet-upgrade-btn-mini')) {
          event.stopPropagation();
          const petId = target.getAttribute('data-pet-id');
          if (petId) {
            this.handlePetUpgrade(petId);
          }
          return;
        }

        const petId = card.getAttribute('data-pet-id') || '';
        const petType = (card.getAttribute('data-pet-type') || '') as PetType;
        this.showPetDetailsModal(petId, petType);
      });
    });
  }

  private renderRecruitTab(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const recruitContainer = document.createElement('div');
    recruitContainer.className = 'recruit-container';

    recruitContainer.innerHTML = `
      <div class="recruit-shop-bar">
        <p>每次刷新工坊将到访 <strong>3 位</strong> 不同品阶的牧灵伙伴，可直接结缘招募。</p>
        <button class="refresh-btn" type="button">刷新访客 (120 金币)</button>
      </div>
      <div class="recruit-items" id="shop-pets"></div>
    `;

    container.appendChild(recruitContainer);
    this.renderShopPets(recruitContainer);
    this.addRecruitClickHandlers(recruitContainer);
  }

  private renderShopPets(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const shopPetsContainer = container.querySelector('#shop-pets');
    if (!shopPetsContainer) return;

    shopPetsContainer.innerHTML = '';

    if (!player.petRecruitShop || !player.petRecruitShop.pets || player.petRecruitShop.pets.length === 0) {
      shopPetsContainer.innerHTML = '<div class="no-pets">本轮访客已全部结缘，点击上方按钮刷新工坊吧</div>';
      return;
    }

    player.petRecruitShop.pets.forEach((shopPet: any, index: number) => {
      const profile = getPetVisualProfile(shopPet.type);
      let rarityClass = 'common';
      if (shopPet.rarity === '稀有') rarityClass = 'rare';
      else if (shopPet.rarity === '史诗') rarityClass = 'epic';
      else if (shopPet.rarity === '传说') rarityClass = 'legendary';

      const petElement = document.createElement('div');
      petElement.className = `shop-pet ${rarityClass}`;
      petElement.setAttribute('data-pet-index', index.toString());

      petElement.innerHTML = `
        <div class="shop-pet-crest">${profile.crestSvg}</div>
        <div class="item-name">${profile.name}</div>
        <div class="item-rarity">${shopPet.rarity} · ${profile.categoryLabel}</div>
        <div style="font-size:11px;color:#7D6C5E;">${profile.title}</div>
        <div class="item-price">${shopPet.price} 金币</div>
        <button class="buy-btn" data-pet-index="${index}" type="button">结缘招募</button>
      `;

      shopPetsContainer.appendChild(petElement);
    });
  }

  private addRecruitClickHandlers(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const refreshBtn = container.querySelector('.refresh-btn');
    refreshBtn?.addEventListener('click', () => {
      if (this.gameState.coins < 120) {
        ToastUtil.error('金币不足，刷新工坊需要 120 金币。');
        return;
      }
      this.gameState.updateCoins(-120);
      player.refreshRecruitShop();
      this.renderShopPets(container);
      ToastUtil.success('招募工坊迎来了新的牧灵访客！');
    });

    container.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains('buy-btn')) {
        const petIndex = parseInt(target.getAttribute('data-pet-index') || '-1', 10);
        if (petIndex >= 0) {
          const purchaseResult = player.buyPetFromShop(petIndex, this.gameState);
          if (purchaseResult.success) {
            ToastUtil.success(purchaseResult.message);
            if (purchaseResult.pet) {
              this.playPetRecruitAnimation(purchaseResult.pet);
            }
            this.renderShopPets(container);
            this.eventSystem.emit('pet:obtained', { pet: purchaseResult.pet });
          } else {
            ToastUtil.error(purchaseResult.message);
          }
        }
      }
    });
  }

  private playPetRecruitAnimation(pet: Pet): void {
    if (!pet) return;
    const profile = getPetVisualProfile(pet.type);

    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(40, 32, 26, 0.62);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2300;
      padding: 16px;
    `;

    overlay.innerHTML = `
      <div style="background:#FCF9F2;border:3px solid #C98A28;border-radius:20px;padding:24px;text-align:center;max-width:340px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,0.4);">
        <div style="width:84px;height:84px;margin:0 auto 10px;">${profile.crestSvg}</div>
        <div style="font-size:12px;font-weight:800;color:#4D8427;margin-bottom:4px;">✦ 新伙伴结缘成功 ✦</div>
        <div style="font-family:var(--serif-font);font-size:22px;font-weight:800;color:#3E2410;margin-bottom:4px;">${profile.name}</div>
        <div style="font-size:12px;color:#755336;margin-bottom:10px;">${profile.categoryLabel} · ${profile.title}</div>
        <div style="font-size:12px;color:#3E2410;background:#F3E7CC;border:1.5px solid #C9A97C;padding:8px 12px;border-radius:10px;">
          <strong>${pet.ability.name}</strong>：${pet.ability.description}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const remove = () => {
      if (document.body.contains(overlay)) overlay.remove();
    };
    overlay.addEventListener('click', remove);
    setTimeout(remove, 2400);
  }

  private renderBondTab(container: HTMLElement): void {
    const player = this.gameState.player;
    if (!player) return;

    const bondContainer = document.createElement('div');
    bondContainer.className = 'bond-container';
    bondContainer.innerHTML = `
      <div class="bond-tabs">
        <div class="bond-tab active" data-tab="available">待激活羁绊</div>
        <div class="bond-tab" data-tab="activated">已激活羁绊</div>
      </div>
      <div class="bond-content">
        <div class="bond-groups available-bonds active"></div>
        <div class="bond-groups activated-bonds"></div>
      </div>
    `;

    container.appendChild(bondContainer);
    this.renderAvailableBonds();
    this.renderActivatedBonds();
    this.addBondTabSwitchHandlers(bondContainer);
  }

  private renderAvailableBonds(): void {
    const player = this.gameState.player;
    if (!player) return;

    const availableBondsContainer = document.querySelector('.available-bonds');
    if (!availableBondsContainer) return;

    availableBondsContainer.innerHTML = '';

    let visibleBonds = player.getActivatableBonds();
    const allUnactivatedBonds = player.petBonds.filter(bond => !player.activatedBonds.includes(bond.id));

    if (allUnactivatedBonds.length === 0) {
      availableBondsContainer.innerHTML = '<div class="no-bonds">恭喜！你已点亮全部牧灵羁绊！</div>';
      return;
    }

    if (visibleBonds.length === 0) {
      player.updateVisibleBonds(false, this.gameState);
      visibleBonds = player.getActivatableBonds();
      if (visibleBonds.length === 0 && player.visibleBonds.length > 0) {
        visibleBonds = player.petBonds.filter(
          bond => player.visibleBonds.includes(bond.id) && !player.activatedBonds.includes(bond.id)
        );
      }
    }

    const bondCountInfo = document.createElement('div');
    bondCountInfo.className = 'bond-count-info';
    bondCountInfo.innerHTML = `
      <span>已激活羁绊: ${player.activatedBonds.length} / ${player.petBonds.length}</span>
      <button class="refresh-bonds-btn" type="button">换一批羁绊 · 30 金币</button>
    `;
    availableBondsContainer.appendChild(bondCountInfo);

    const refreshButton = bondCountInfo.querySelector('.refresh-bonds-btn');
    refreshButton?.addEventListener('click', () => {
      if (player.updateVisibleBonds(true, this.gameState)) {
        this.renderAvailableBonds();
        ToastUtil.success('已刷新待激活羁绊列表！');
      } else {
        ToastUtil.error('金币不足，刷新羁绊列表需要 30 金币。');
      }
    });

    if (visibleBonds.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'no-bonds';
      empty.textContent = '继续结识更多种类的牧灵伙伴，即可解锁新的羁绊共鸣！';
      availableBondsContainer.appendChild(empty);
      return;
    }

    visibleBonds.forEach(bond => {
      availableBondsContainer.appendChild(this.createBondElement(bond, true));
    });

    this.addActivateBondHandlers();
  }

  private renderActivatedBonds(): void {
    const player = this.gameState.player;
    if (!player) return;

    const activatedBondsContainer = document.querySelector('.activated-bonds');
    if (!activatedBondsContainer) return;

    activatedBondsContainer.innerHTML = '';
    const activatedBonds = player.getActivatedBonds();

    if (activatedBonds.length === 0) {
      activatedBondsContainer.innerHTML = '<div class="no-bonds">尚未激活任何牧灵羁绊，集齐伙伴组合后即可一键点亮</div>';
      return;
    }

    activatedBonds.forEach(bond => {
      activatedBondsContainer.appendChild(this.createBondElement(bond, false));
    });
  }

  private createBondElement(bond: IPetBond, showActivateButton: boolean): HTMLElement {
    const player = this.gameState.player;
    if (!player) return document.createElement('div');

    const ownedPets = bond.requiredPets.filter(petType =>
      player.pets.some(pet => pet.type === petType)
    );
    const isReady = ownedPets.length >= bond.requiredPets.length;

    const bondElement = document.createElement('div');
    bondElement.className = 'bond-group';
    bondElement.setAttribute('data-bond-id', bond.id);

    bondElement.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div class="bond-title">${bond.name}</div>
        <span class="bond-status">${bond.isActivated ? '✦ 已共鸣' : `收集 ${ownedPets.length}/${bond.requiredPets.length}`}</span>
      </div>
      <div class="bond-description">${bond.description}</div>
      <div class="bond-pets">
        ${this.renderBondPets(bond, player)}
      </div>
      <div class="bond-reward">共鸣加成：${this.getBondEffectDescription(bond)}</div>
      ${
        showActivateButton
          ? `<button class="activate-bond-btn" type="button" ${!isReady ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>${
              isReady ? '✦ 激活牧灵羁绊' : `还差 ${bond.requiredPets.length - ownedPets.length} 位伙伴`
            }</button>`
          : ''
      }
    `;

    return bondElement;
  }

  private renderBondPets(bond: IPetBond, player: any): string {
    return bond.requiredPets
      .map(petType => {
        const owned = player.pets.some((pet: { type: PetType }) => pet.type === petType);
        const profile = getPetVisualProfile(petType);
        return `
          <div class="bond-pet ${owned ? 'owned' : 'empty'}" title="${profile.name}${owned ? ' (已结伴)' : ' (待结伴)'}">
            <img src="${profile.figurineUrl}" alt="${profile.name}" style="width:84%;height:84%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(24,12,4,0.35));" draggable="false" />
          </div>
        `;
      })
      .join('');
  }

  private getBondEffectDescription(bond: IPetBond): string {
    switch (bond.effect.type) {
      case 'farmEfficiency':
        return `农庄生产效率 +${bond.effect.magnitude}%`;
      case 'combatPower':
        return `伙伴守护战力 +${bond.effect.magnitude}%`;
      case 'growthSpeed':
        return `作物生长速度 +${bond.effect.magnitude}%`;
      case 'waterEfficiency':
        return `清泉灌溉效率 +${bond.effect.magnitude}%`;
      case 'harvestBonus':
        return `仙果收获收益 +${bond.effect.magnitude}%`;
      default:
        return `田园祝福效果 +${bond.effect.magnitude}%`;
    }
  }

  private addBondTabSwitchHandlers(scope: HTMLElement): void {
    const tabs = scope.querySelectorAll('.bond-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const tabId = tab.getAttribute('data-tab');
        const availableBonds = scope.querySelector('.available-bonds');
        const activatedBonds = scope.querySelector('.activated-bonds');

        if (availableBonds && activatedBonds) {
          availableBonds.classList.toggle('active', tabId === 'available');
          activatedBonds.classList.toggle('active', tabId === 'activated');
        }
      });
    });
  }

  private addActivateBondHandlers(): void {
    const activateButtons = document.querySelectorAll('.activate-bond-btn');
    activateButtons.forEach(button => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const bondGroup = (button as HTMLElement).closest('.bond-group');
        const bondId = bondGroup?.getAttribute('data-bond-id');
        if (!bondId) return;

        const player = this.gameState.player;
        if (player && player.activateBond(bondId)) {
          this.render();
          this.switchTab('bond');
          ToastUtil.success(`成功点亮羁绊：${player.petBonds.find(b => b.id === bondId)?.name}`);
        }
      });
    });
  }

  public forceRender(): void {
    this.render();
  }

  private handlePetUpgrade(petId: string): void {
    const player = this.gameState.player;
    if (!player) return;

    const result = player.upgradePet(petId);
    if (result.success) {
      ToastUtil.success(result.message);
      this.render();
      this.eventSystem.emit('pet:upgraded', { pet: result.pet });
    } else {
      ToastUtil.error(result.message);
    }
  }

  private playPetUpgradeAnimation(pet: Pet): void {
    if (!pet) return;
    const profile = getPetVisualProfile(pet.type);

    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(40, 32, 26, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2300;
      padding: 16px;
    `;

    overlay.innerHTML = `
      <div style="background:linear-gradient(180deg,#FFFDF4,#F6E4B2);border:3px solid #C98A28;border-radius:20px;padding:24px;text-align:center;max-width:340px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,0.4);">
        <div style="width:84px;height:84px;margin:0 auto 10px;">${profile.crestSvg}</div>
        <div style="font-size:13px;font-weight:800;color:#9A6512;margin-bottom:4px;">✦ 伙伴升阶成功 ✦</div>
        <div style="font-family:var(--serif-font);font-size:22px;font-weight:800;color:#3E2410;margin-bottom:4px;">${profile.name} · Lv.${pet.level}</div>
        <div style="font-size:12px;color:#594A41;">天赋强化：${pet.ability.name}</div>
      </div>
    `;

    document.body.appendChild(overlay);
    const remove = () => {
      if (document.body.contains(overlay)) overlay.remove();
    };
    overlay.addEventListener('click', remove);
    setTimeout(remove, 2400);
  }

  private createPetDetailsModal(): void {
    if (document.querySelector('.pet-details-modal')) return;

    const modal = document.createElement('div');
    modal.className = 'pet-details-modal';
    modal.style.display = 'none';

    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-content">
        <div class="pet-modal-hero">
          <div class="pet-modal-hero-bg"></div>
          <div class="pet-modal-hero-shade"></div>
          <button class="modal-close" type="button" aria-label="关闭">×</button>
          <div class="pet-modal-hero-info">
            <div class="pet-avatar-large"></div>
            <div class="pet-basic-info">
              <div class="pet-modal-pills">
                <span class="pet-level-info"></span>
                <span class="pet-count-info"></span>
              </div>
              <h4 class="pet-name-large"></h4>
              <p class="pet-type-info"></p>
            </div>
          </div>
        </div>
        <div class="modal-body">
          <div class="pet-detailed-info">
            <div class="skill-section">
              <h5>伙伴天赋技艺</h5>
              <div class="skill-content"></div>
            </div>
            <div class="description-section">
              <h5>生态绘本志</h5>
              <div class="description-content"></div>
            </div>
            <div class="bonds-section">
              <h5>共鸣羁绊谱</h5>
              <div class="bonds-content"></div>
            </div>
            <div class="upgrade-section">
              <h5>成长升阶进度</h5>
              <div class="upgrade-content"></div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="upgrade-btn-modal" type="button">立即升阶</button>
          <button class="close-btn-modal" type="button">返回</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.addModalEventListeners(modal);
  }

  private addModalEventListeners(modal: HTMLElement): void {
    const backdrop = modal.querySelector('.modal-backdrop');
    const closeBtn = modal.querySelector('.modal-close');
    const closeBtnModal = modal.querySelector('.close-btn-modal');
    const upgradeBtnModal = modal.querySelector('.upgrade-btn-modal');

    backdrop?.addEventListener('click', () => this.hidePetDetailsModal());
    closeBtn?.addEventListener('click', () => this.hidePetDetailsModal());
    closeBtnModal?.addEventListener('click', () => this.hidePetDetailsModal());

    upgradeBtnModal?.addEventListener('click', () => {
      const petId = modal.getAttribute('data-pet-id');
      if (petId) {
        this.handlePetUpgrade(petId);
        this.hidePetDetailsModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display !== 'none') {
        this.hidePetDetailsModal();
      }
    });
  }

  private showPetDetailsModal(petId: string, fallbackType?: PetType): void {
    const player = this.gameState.player;
    if (!player) return;

    const ownedPet = player.pets.find(p => p.id === petId);
    const pet = ownedPet || (fallbackType ? this.createDummyPet(fallbackType) : null);
    if (!pet) return;

    const isOwned = Boolean(ownedPet);
    const profile = getPetVisualProfile(pet.type);

    const modal = document.querySelector('.pet-details-modal') as HTMLElement;
    if (!modal) return;

    modal.setAttribute('data-pet-id', isOwned ? petId : '');

    const heroBg = modal.querySelector('.pet-modal-hero-bg') as HTMLElement | null;
    const avatarLarge = modal.querySelector('.pet-avatar-large');
    const nameLarge = modal.querySelector('.pet-name-large');
    const typeInfo = modal.querySelector('.pet-type-info');
    const levelInfo = modal.querySelector('.pet-level-info');
    const countInfo = modal.querySelector('.pet-count-info');

    if (heroBg) {
      heroBg.style.backgroundImage = `url('${profile.portraitUrl}')`;
      heroBg.style.backgroundPosition = profile.portraitFocus;
    }
    if (avatarLarge) avatarLarge.innerHTML = profile.crestSvg;
    if (nameLarge) nameLarge.textContent = profile.name;
    if (typeInfo) typeInfo.textContent = `${profile.categoryLabel} · ${profile.title}`;
    if (levelInfo) levelInfo.textContent = isOwned ? `等级 Lv.${pet.level}` : '未结伴图鉴';
    if (countInfo) countInfo.textContent = isOwned ? `同行数量 ${pet.count} 只` : '可通过收服或招募获得';

    const skillContent = modal.querySelector('.skill-content');
    if (skillContent) {
      skillContent.innerHTML = `
        <div style="font-weight:700;color:#436E4E;margin-bottom:4px;">${pet.ability.name}</div>
        <div>${pet.ability.description}</div>
      `;
    }

    const descriptionContent = modal.querySelector('.description-content');
    if (descriptionContent) {
      descriptionContent.innerHTML = pet.getDescription();
    }

    this.fillPetBonds(modal, pet);
    this.fillUpgradeInfo(modal, pet, isOwned);

    modal.style.display = 'flex';
  }

  private fillPetBonds(modal: HTMLElement, pet: Pet): void {
    const bondsContent = modal.querySelector('.bonds-content');
    if (!bondsContent || !this.gameState.player) return;

    const relatedBonds = this.gameState.player.petBonds.filter(bond =>
      bond.requiredPets.includes(pet.type)
    );

    if (relatedBonds.length === 0) {
      bondsContent.innerHTML = '<div style="color:#7D6C5E;">独立自由的森灵伙伴（无特定组合羁绊）</div>';
      return;
    }

    bondsContent.innerHTML = relatedBonds
      .map(bond => {
        const isActivated = this.gameState.player!.activatedBonds.includes(bond.id);
        const ownedPets = bond.requiredPets.filter(petType =>
          this.gameState.player!.pets.some(p => p.type === petType)
        );
        return `
          <div class="bond-item ${isActivated ? 'activated' : ''}">
            <div class="bond-name">${bond.name} ${isActivated ? '✦ 已激活' : `(${ownedPets.length}/${bond.requiredPets.length})`}</div>
            <div style="color:#6E5E50;">${bond.description}</div>
            <div style="margin-top:4px;font-weight:700;color:#436E4E;">加成：${this.getBondEffectDescription(bond)}</div>
          </div>
        `;
      })
      .join('');
  }

  private fillUpgradeInfo(modal: HTMLElement, pet: Pet, isOwned: boolean): void {
    const upgradeContent = modal.querySelector('.upgrade-content');
    const upgradeBtnModal = modal.querySelector('.upgrade-btn-modal') as HTMLButtonElement;
    if (!upgradeContent || !upgradeBtnModal) return;

    const currentCount = isOwned ? pet.count : 0;
    const requiredCount = pet.getUpgradeRequirement();
    const canUpgrade = isOwned && pet.canUpgrade();
    const progressPercent = Math.min((currentCount / requiredCount) * 100, 100);

    let upgradeHtml = `
      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
          <span>同名伙伴印记收集</span>
          <strong>${currentCount} / ${requiredCount}</strong>
        </div>
        <div class="upgrade-progress">
          <div class="upgrade-progress-fill" style="width:${progressPercent}%"></div>
          <div class="upgrade-progress-text">${progressPercent.toFixed(0)}%</div>
        </div>
      </div>
    `;

    if (canUpgrade) {
      upgradeHtml += `<div style="color:#436E4E;font-weight:700;">✦ 印记已集齐，可立即升阶至 Lv.${pet.level + 1}！</div>`;
      upgradeBtnModal.disabled = false;
      upgradeBtnModal.textContent = '✦ 立即升阶';
    } else if (!isOwned) {
      upgradeHtml += `<div style="color:#7D6C5E;">在农田投喂异兽收服，或前往招募工坊结缘后即可培养升阶。</div>`;
      upgradeBtnModal.disabled = true;
      upgradeBtnModal.textContent = '尚未结伴';
    } else {
      const needed = requiredCount - currentCount;
      upgradeHtml += `<div style="color:#7D6C5E;">再结伴 <strong>${needed}</strong> 只同名伙伴即可晋升下一等级。</div>`;
      upgradeBtnModal.disabled = true;
      upgradeBtnModal.textContent = `还需 ${needed} 只升阶`;
    }

    upgradeContent.innerHTML = upgradeHtml;
  }

  private hidePetDetailsModal(): void {
    const modal = document.querySelector('.pet-details-modal') as HTMLElement;
    if (modal) {
      modal.style.display = 'none';
    }
  }
}
