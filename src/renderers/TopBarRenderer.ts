import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { FarmLevelUI } from '../ui/components/FarmLevelUI';
import { getSkillsBySlot } from '../data/healingSkillsData';
import { ILLUSTRATION_ASSETS } from '../ui/ArtAssets';

declare global {
  interface Window {
    feather: {
      replace(): void;
    };
  }
}

/**
 * 顶部信息栏渲染器
 * 展示农场主手绘立绘头像、等级铭牌、实时农夫/种子/金币资源胶囊与调试控制台
 */
export class TopBarRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private topBarElement: HTMLElement | null = null;
  private resourcesElement: HTMLElement | null = null;
  private playerInfoElement: HTMLElement | null = null;
  private farmLevelUI: FarmLevelUI | null = null;

  private get gameState() {
    return this.store.getState();
  }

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
    this.topBarElement = document.querySelector('.top-bar');

    if (!this.topBarElement) {
      const mainContent = document.querySelector('.main-content');
      if (!mainContent) return;

      this.topBarElement = document.createElement('header');
      this.topBarElement.className = 'top-bar';
      this.topBarElement.id = DOMElementId.TOP_BAR;

      this.createTopBarContent();
      document.body.insertBefore(this.topBarElement, mainContent);
    } else {
      this.createTopBarContent();
    }

    // 绑定农田舞台铭牌点击打开农场等级系统
    const stageLevelTrigger = document.getElementById('stage-level-trigger');
    if (stageLevelTrigger) {
      stageLevelTrigger.addEventListener('click', (e) => this.showFarmLevelInfo(e as MouseEvent));
    }

    this.initializeFarmLevelUI();
    this.update();
  }

  private initializeFarmLevelUI(): void {
    let farmLevelContainer = document.querySelector('.farm-level-container') as HTMLElement;
    if (!farmLevelContainer) {
      farmLevelContainer = document.createElement('div');
      farmLevelContainer.className = 'farm-level-container';
      document.body.appendChild(farmLevelContainer);
    }

    try {
      this.farmLevelUI = new FarmLevelUI(farmLevelContainer, this.store.getState());
    } catch (error) {
      console.error('TopBarRenderer: 创建农场等级UI组件时出错:', error);
    }
  }

  private createTopBarContent(): void {
    if (!this.topBarElement) return;

    const state = this.store.getState();
    const totalFarmers = state.farmers ? state.farmers.length : 0;
    const idleFarmers = state.farmers ? state.farmers.filter(f => f.status === 'idle').length : 0;

    this.topBarElement.innerHTML = `
      <div class="player-info" title="点击查看农场等级与仙果图鉴">
        <div class="player-avatar">
          <img class="player-avatar-img" src="${ILLUSTRATION_ASSETS.farmerPortrait}" alt="农场主立绘" />
        </div>
        <div class="player-meta">
          <span class="player-name-label">农场主</span>
          <span class="player-level-sub" id="topbar-farm-level">Lv.${state.farmLevel || 1}</span>
        </div>
      </div>
      <div class="resources" id="${DOMElementId.RESOURCES_PANEL}">
        <div class="resource farmers" title="空闲农夫 / 总农夫">
          <div class="resource-icon">
            <i data-feather="users"></i>
          </div>
          <span>${idleFarmers}/${totalFarmers}</span>
        </div>
        <div class="resource seeds" title="持有种子数量">
          <div class="resource-icon">
            <i data-feather="sun"></i>
          </div>
          <span>${state.seeds || 0}</span>
        </div>
        <div class="resource coins" title="持有金币">
          <div class="resource-icon">
            <i data-feather="disc"></i>
          </div>
          <span>${state.coins || 0}</span>
        </div>
      </div>
      <div class="debug-button-container">
        <button class="debug-button" id="debug-btn" type="button">
          <i data-feather="sliders"></i>
          <span>调试</span>
        </button>
      </div>
    `;

    if (typeof window !== 'undefined' && window.feather) {
      window.feather.replace();
    }

    this.resourcesElement = this.topBarElement.querySelector('.resources');
    this.playerInfoElement = this.topBarElement.querySelector('.player-info');

    if (this.playerInfoElement) {
      this.playerInfoElement.addEventListener('click', this.showFarmLevelInfo.bind(this));
    }

    const debugButton = this.topBarElement.querySelector('#debug-btn');
    if (debugButton) {
      debugButton.addEventListener('click', (event) => this.showDebugModal(event as MouseEvent));
    }

    this.initializeTopBarEnhancer();
  }

  private showFarmLevelInfo(event: MouseEvent): void {
    event.stopPropagation();
    if (this.farmLevelUI) {
      this.farmLevelUI.showFarmLevelDetails();
    }
  }

  private showDebugModal(event: MouseEvent): void {
    event.stopPropagation();

    const existingPanel = document.querySelector('.debug-dropdown-panel');
    if (existingPanel) {
      this.hideDebugPanel();
      return;
    }

    const debugButton = event.currentTarget as HTMLElement;
    const buttonRect = debugButton.getBoundingClientRect();

    const panel = document.createElement('div');
    panel.className = 'debug-dropdown-panel';
    const rightOffset = Math.max(10, window.innerWidth - buttonRect.right);
    panel.style.cssText = `
      position: fixed;
      top: ${buttonRect.bottom + 8}px;
      right: ${rightOffset}px;
      width: min(380px, calc(100vw - 20px));
      max-height: calc(100dvh - 80px);
      background-color: #FCF9F2;
      border: 2px solid #B8A58B;
      border-radius: 16px;
      box-shadow: 0 14px 36px rgba(48, 38, 28, 0.24);
      z-index: 10000;
      overflow: hidden;
      transform: translateY(-8px);
      opacity: 0;
      transition: all 0.22s ease;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding: 12px 16px;
      background: linear-gradient(135deg, #EDE4CE 0%, #DAE7D7 100%);
      border-bottom: 1.5px solid #CBBBA0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const title = document.createElement('h3');
    title.style.cssText = `
      margin: 0;
      color: #4A3C33;
      font-size: 15px;
      font-weight: 700;
    `;
    title.textContent = '田园调试工坊';

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
      background: rgba(255, 255, 255, 0.75);
      border: 1px solid #CBBBA0;
      font-size: 18px;
      color: #4A3C33;
      cursor: pointer;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    `;
    closeBtn.addEventListener('click', () => this.hideDebugPanel());

    header.appendChild(title);
    header.appendChild(closeBtn);

    const content = document.createElement('div');
    content.style.cssText = `
      padding: 14px;
      overflow-y: auto;
      overflow-x: hidden;
      max-height: calc(100dvh - 140px);
    `;

    const tabContainer = document.createElement('div');
    tabContainer.style.cssText = `
      display: flex;
      gap: 6px;
      padding: 4px;
      background: #EFE7D4;
      border-radius: 10px;
      margin-bottom: 12px;
    `;

    const tabs = [
      { id: 'farm', name: '🌾 农场', content: () => this.createFarmDebugContent() },
      { id: 'beast', name: '🦌 异兽', content: () => this.createBeastDebugContent() },
      { id: 'healing', name: '🌿 灵愈', content: () => this.createHealingDebugContent() }
    ];

    let activeTabId = 'farm';
    const contentArea = document.createElement('div');

    tabs.forEach(tab => {
      const tabBtn = document.createElement('button');
      tabBtn.textContent = tab.name;
      tabBtn.type = 'button';
      const applyTabStyle = (isActive: boolean) => {
        tabBtn.style.cssText = `
          flex: 1;
          padding: 7px 8px;
          border: none;
          border-radius: 8px;
          background: ${isActive ? '#FCF9F2' : 'transparent'};
          color: ${isActive ? '#436E4E' : '#6D5D50'};
          cursor: pointer;
          font-size: 13px;
          font-weight: 700;
          box-shadow: ${isActive ? '0 2px 5px rgba(74, 60, 51, 0.1)' : 'none'};
          transition: all 0.18s ease;
        `;
      };
      applyTabStyle(tab.id === activeTabId);

      tabBtn.addEventListener('click', () => {
        activeTabId = tab.id;
        Array.from(tabContainer.children).forEach((btn, idx) => {
          const b = btn as HTMLButtonElement;
          const isCurrent = tabs[idx].id === activeTabId;
          b.style.background = isCurrent ? '#FCF9F2' : 'transparent';
          b.style.color = isCurrent ? '#436E4E' : '#6D5D50';
          b.style.boxShadow = isCurrent ? '0 2px 5px rgba(74, 60, 51, 0.1)' : 'none';
        });
        contentArea.innerHTML = '';
        contentArea.appendChild(tab.content());
      });

      tabContainer.appendChild(tabBtn);
    });

    const initialTab = tabs.find(tab => tab.id === activeTabId);
    if (initialTab) {
      contentArea.appendChild(initialTab.content());
    }

    content.appendChild(tabContainer);
    content.appendChild(contentArea);
    panel.appendChild(header);
    panel.appendChild(content);
    document.body.appendChild(panel);

    requestAnimationFrame(() => {
      panel.style.transform = 'translateY(0)';
      panel.style.opacity = '1';
    });

    const handleClickOutside = (e: Event) => {
      if (!panel.contains(e.target as Node) && !debugButton.contains(e.target as Node)) {
        this.hideDebugPanel();
        document.removeEventListener('click', handleClickOutside);
      }
    };
    setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 100);
  }

  private hideDebugPanel(): void {
    const panel = document.querySelector('.debug-dropdown-panel') as HTMLElement;
    if (panel) {
      panel.style.transform = 'translateY(-8px)';
      panel.style.opacity = '0';
      setTimeout(() => {
        if (document.body.contains(panel)) {
          document.body.removeChild(panel);
        }
      }, 220);
    }
  }

  private createFarmDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 12px;';

    const totalFarmers = this.gameState?.farmers?.length || 0;
    const idleFarmers = this.gameState?.farmers?.filter(f => f.status === 'idle').length || 0;

    const statusSection = document.createElement('div');
    statusSection.style.cssText = 'background: #F4EFE2; border: 1px solid #D8CBB5; border-radius: 10px; padding: 10px 12px;';
    statusSection.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; color: #4A3C33;">
        <div>农场等级: <strong style="color: #466E51;">Lv.${this.gameState?.farmLevel || 1}</strong></div>
        <div>持有金币: <strong style="color: #A66E18;">${this.gameState?.coins || 0}</strong></div>
        <div>持有种子: <strong style="color: #466E51;">${this.gameState?.seeds || 0}</strong></div>
        <div>空闲农夫: <strong style="color: #466E51;">${idleFarmers}/${totalFarmers}</strong></div>
      </div>
    `;
    container.appendChild(statusSection);

    const resourceButtons = document.createElement('div');
    resourceButtons.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px;';

    const debugActions = [
      { name: '+100 金币', action: () => this.debugAddCoins(100) },
      { name: '+10 种子', action: () => this.debugAddSeeds(10) },
      { name: '一键清除杂草', action: () => this.debugClearAllWeeds() },
      { name: '一键催熟作物', action: () => this.debugMatureAllCrops() }
    ];

    debugActions.forEach(action => {
      resourceButtons.appendChild(this.createDebugActionButton(action.name, action.action));
    });

    container.appendChild(resourceButtons);
    return container;
  }

  private createBeastDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 12px;';

    const insideBeasts = this.gameState?.insideBeasts || [];
    const outsideBeasts = this.gameState?.outsideBeasts || [];

    const statusSection = document.createElement('div');
    statusSection.style.cssText = 'background: #F4EFE2; border: 1px solid #D8CBB5; border-radius: 10px; padding: 10px 12px;';
    statusSection.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; color: #4A3C33;">
        <div>场内异兽: <strong style="color: #B9583B;">${insideBeasts.length}</strong></div>
        <div>候场异兽: <strong style="color: #466E51;">${outsideBeasts.length}</strong></div>
        <div>最大容量: <strong style="color: #594A41;">25</strong></div>
        <div>刷新间隔: <strong style="color: #594A41;">10秒</strong></div>
      </div>
    `;
    container.appendChild(statusSection);

    const beastButtons = document.createElement('div');
    beastButtons.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px;';

    const debugActions = [
      { name: '生成候场异兽', action: () => this.debugSpawnBeast() },
      { name: '清除全部异兽', action: () => this.debugClearAllBeasts() },
      { name: '全部异兽入场', action: () => this.debugMoveAllBeastsToFarm() },
      { name: '全部异兽离场', action: () => this.debugMoveAllBeastsOut() }
    ];

    debugActions.forEach(action => {
      beastButtons.appendChild(this.createDebugActionButton(action.name, action.action));
    });

    container.appendChild(beastButtons);
    return container;
  }

  private createHealingDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 10px; max-height: 320px; overflow-y: auto;';

    for (let slotIndex = 1; slotIndex <= 4; slotIndex++) {
      const slotSkills = getSkillsBySlot(slotIndex);
      container.appendChild(this.createCompactSkillSlotGroup(slotIndex, slotSkills));
    }

    return container;
  }

  private createCompactSkillSlotGroup(slotIndex: number, skills: any[]): HTMLElement {
    const slotNames = ['', '单体', '群体', '控制', '增益'];
    const group = document.createElement('div');
    group.style.cssText = 'background: #F4EFE2; border: 1px solid #D8CBB5; border-radius: 10px; padding: 8px; min-width: 0;';

    const slotTitle = document.createElement('h4');
    slotTitle.textContent = `槽${slotIndex} · ${slotNames[slotIndex]}`;
    slotTitle.style.cssText = 'margin: 0 0 6px 0; font-size: 12px; color: #436E4E; text-align: center;';

    const skillList = document.createElement('div');
    skillList.style.cssText = 'display: flex; flex-direction: column; gap: 4px; max-height: 140px; overflow-y: auto;';

    skills.forEach(skill => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = skill.name + (skill.isEquipped ? ' ✓' : '');
      btn.style.cssText = `
        height: 28px;
        padding: 0 6px;
        border-radius: 6px;
        border: 1px solid ${skill.isEquipped ? '#5E8C6A' : '#CBBBA0'};
        background: ${skill.isEquipped ? '#E4F0E3' : '#FFFDF8'};
        color: #4A3C33;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      btn.addEventListener('click', () => this.useDebugSkill(skill));
      skillList.appendChild(btn);
    });

    group.appendChild(slotTitle);
    group.appendChild(skillList);
    return group;
  }

  private createDebugActionButton(label: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.style.cssText = `
      padding: 8px 10px;
      background: linear-gradient(180deg, #FFFDF8 0%, #EFE6D2 100%);
      border: 1.5px solid #B7A489;
      border-radius: 9px;
      color: #4A3C33;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.18s ease;
    `;
    btn.addEventListener('mouseenter', () => {
      btn.style.background = '#5E8C6A';
      btn.style.borderColor = '#466E51';
      btn.style.color = '#FFFDF8';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.background = 'linear-gradient(180deg, #FFFDF8 0%, #EFE6D2 100%)';
      btn.style.borderColor = '#B7A489';
      btn.style.color = '#4A3C33';
    });
    btn.addEventListener('click', onClick);
    return btn;
  }

  private useDebugSkill(skill: any): void {
    this.hideDebugPanel();
    if (skill.targetType === 'random_crop' || skill.targetType === 'all_crops' || skill.targetType === 'no_target') {
      this.eventSystem.emit('healing:debug_use_skill', {
        skillId: skill.id.toString(),
        skillName: skill.name,
        targetTileIndex: -1
      });
      this.showSkillUsedToast(`施展灵术: ${skill.name}`);
    } else {
      this.eventSystem.emit(GameEvents.HEALING_SKILL_ACTIVATED, {
        slotIndex: skill.slotIndex,
        isDebugMode: true,
        debugSkill: skill
      });
      this.showSkillUsedToast(`请选择地块施展「${skill.name}」`);
    }
  }

  private showSkillUsedToast(messageText: string): void {
    this.eventSystem.emit('message:show', {
      type: 'info',
      content: messageText
    });
  }

  private debugAddCoins(amount: number): void {
    this.eventSystem.emit('debug:add_coins', { amount });
    this.showSkillUsedToast(`获得 ${amount} 金币`);
  }

  private debugAddSeeds(amount: number): void {
    this.eventSystem.emit('debug:add_seeds', { amount });
    this.showSkillUsedToast(`获得 ${amount} 种子`);
  }

  private debugClearAllWeeds(): void {
    this.eventSystem.emit('debug:clear_all_weeds', {});
    this.showSkillUsedToast('已清理农田全部杂草');
  }

  private debugMatureAllCrops(): void {
    this.eventSystem.emit('debug:mature_all_crops', {});
    this.showSkillUsedToast('农田作物已全部成熟');
  }

  private debugSpawnBeast(): void {
    this.eventSystem.emit('debug:spawn_beast', {});
    this.showSkillUsedToast('森林边缘出现了一只新异兽');
  }

  private debugClearAllBeasts(): void {
    this.eventSystem.emit('debug:clear_all_beasts', {});
    this.showSkillUsedToast('已驱散全部异兽');
  }

  private debugMoveAllBeastsToFarm(): void {
    this.eventSystem.emit('debug:move_beasts_to_farm', {});
    this.showSkillUsedToast('候场异兽已进入农田');
  }

  private debugMoveAllBeastsOut(): void {
    this.eventSystem.emit('debug:move_beasts_out', {});
    this.showSkillUsedToast('场内异兽已退回森林边缘');
  }

  private initializeTopBarEnhancer(): void {
    if (!this.topBarElement) return;
    const avatar = this.topBarElement.querySelector('.player-avatar');
    if (avatar) {
      avatar.classList.add('avatar-breath');
    }
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => this.update());
    this.eventSystem.on(GameEvents.PLAYER_UPDATED, () => this.update());
    this.eventSystem.on(GameEvents.SEED_OBTAINED, () => this.update());
    this.eventSystem.on(GameEvents.RESOURCE_UPDATED, () => this.update());
    this.eventSystem.on('farm:levelup', () => this.update());
  }

  public update(): void {
    if (!this.resourcesElement) return;

    const state = this.store.getState();
    if (!state) return;

    const resources = this.resourcesElement.querySelectorAll('.resource span');
    const totalFarmers = state.farmers ? state.farmers.length : 0;
    const idleFarmers = state.farmers ? state.farmers.filter(f => f.status === 'idle').length : 0;

    if (resources[0]) resources[0].textContent = `${idleFarmers}/${totalFarmers}`;
    if (resources[1]) resources[1].textContent = state.seeds?.toString() || '0';
    if (resources[2]) resources[2].textContent = state.coins?.toString() || '0';

    const levelBadge = document.getElementById('topbar-farm-level');
    const farmLevel = state.farmLevel || 1;
    if (levelBadge) {
      levelBadge.textContent = `Lv.${farmLevel}`;
    }

    // 同步农田舞台顶部环境铭牌
    const stageFarmTitle = document.getElementById('stage-farm-title');
    const stageFruitPill = document.getElementById('stage-fruit-pill');
    const config = state.getGameConfig ? state.getGameConfig() : null;
    const levelDetail = config?.farmLevelDetails?.[farmLevel - 1];
    if (stageFarmTitle) {
      stageFarmTitle.textContent = `晨曦果园 · Lv.${farmLevel}`;
    }
    if (stageFruitPill && levelDetail) {
      stageFruitPill.textContent = `当季：${levelDetail.fruit}`;
    }
  }

  public forceRender(): void {
    this.update();
  }
}