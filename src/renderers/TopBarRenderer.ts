import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { FarmLevelUI } from '../ui/components/FarmLevelUI';
import { getSkillsBySlot } from '../data/healingSkillsData';
import { ILLUSTRATION_ASSETS, getTopBarIconSvg } from '../ui/ArtAssets';

declare global {
  interface Window {
    feather: {
      replace(): void;
    };
  }
}

/**
 * 方案 A 顶部雕花木梁 HUD 渲染器
 * 展示外凸麻绳编织圆环黏土农夫头像、深木内凹资源胶囊（安全帽农夫/麻布种子袋/立体金币）与木雕方块工具钮
 */
export class TopBarRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private topBarElement: HTMLElement | null = null;
  private resourcesElement: HTMLElement | null = null;
  private playerInfoElement: HTMLElement | null = null;
  private farmLevelUI: FarmLevelUI | null = null;
  private debugOutsideClickHandler: ((e: Event) => void) | null = null;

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

  private buildRopeBezelSvg(): string {
    // 16 段立体麻绳绞花圆环外框
    const segments: string[] = [];
    const cx = 34;
    const cy = 34;
    const r = 29.5;
    const count = 18;
    for (let i = 0; i < count; i++) {
      const angleDeg = (i * 360) / count;
      const rad = (angleDeg * Math.PI) / 180;
      const sx = (cx + r * Math.cos(rad)).toFixed(2);
      const sy = (cy + r * Math.sin(rad)).toFixed(2);
      segments.push(
        `<ellipse cx="${sx}" cy="${sy}" rx="5.2" ry="3.3" transform="rotate(${(angleDeg + 62).toFixed(1)} ${sx} ${sy})" fill="url(#ropeStrandGrad)" stroke="#4A2A11" stroke-width="1.25"/>`
      );
    }
    return `
      <svg class="player-rope-bezel" viewBox="0 0 68 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="ropeStrandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#E6BF86"/>
            <stop offset="55%" stop-color="#B5834B"/>
            <stop offset="100%" stop-color="#7A4D25"/>
          </linearGradient>
        </defs>
        <circle cx="34" cy="34" r="29.5" fill="none" stroke="#3F220D" stroke-width="6.5"/>
        ${segments.join('')}
        <circle cx="34" cy="34" r="25.8" fill="none" stroke="#472811" stroke-width="1.6"/>
      </svg>
    `;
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
      <div class="player-info" title="点击查看农场品阶与商队订单升级">
        ${this.buildRopeBezelSvg()}
        <div class="player-avatar">
          <img class="player-avatar-img" src="${ILLUSTRATION_ASSETS.farmerPortrait}" alt="农场主黏土立绘" />
        </div>
        <span class="player-upgrade-indicator" id="topbar-upgrade-dot" title="可交付商队订单或立即晋升">▲</span>
        <span class="player-level-pill" id="topbar-farm-level">Lv.${state.farmLevel || 1}</span>
      </div>
      <div class="resources" id="${DOMElementId.RESOURCES_PANEL}">
        <div class="resource farmers" title="空闲农夫 / 总农夫 · 点击查看田间卷宗与农庄增益">
          <div class="resource-icon">${getTopBarIconSvg('worker')}</div>
          <span>${idleFarmers}/${totalFarmers}</span>
        </div>
        <div class="resource seeds" title="持有种子数量 · 点击前往育种木工坊补给">
          <div class="resource-icon">${getTopBarIconSvg('seed')}</div>
          <span>${(state.seeds || 0).toLocaleString()}</span>
        </div>
        <div class="resource coins" title="持有金币 · 点击交付果园升级订单">
          <div class="resource-icon">${getTopBarIconSvg('coin')}</div>
          <span>${(state.coins || 0).toLocaleString()}</span>
        </div>
      </div>
      <div class="debug-button-container">
        <button class="weather-pill-btn weather-pill-sunny" id="weather-pill-btn" type="button" title="当前森境天象 · 点击查看增益详情">
          <span class="weather-pill-icon">☀️</span>
          <span class="weather-pill-name">晴风和煦</span>
        </button>
        <button class="wood-square-btn debug-button" id="debug-btn" type="button" title="设置与调试工坊" aria-label="设置与调试工坊">
          ${getTopBarIconSvg('gear')}
        </button>
        <button class="wood-square-btn crop-log-btn" id="crop-log-btn" type="button" title="田间生长卷宗与农庄增益" aria-label="田间生长日志">
          ${getTopBarIconSvg('log')}
          <span class="crop-log-dot" id="crop-log-dot">0</span>
        </button>
      </div>
    `;

    this.resourcesElement = this.topBarElement.querySelector('.resources');
    this.playerInfoElement = this.topBarElement.querySelector('.player-info');

    if (this.playerInfoElement) {
      this.playerInfoElement.addEventListener('click', this.showFarmLevelInfo.bind(this));
    }

    // 顶栏三枚资源胶囊快捷直达路由
    const farmersPill = this.topBarElement.querySelector('.resource.farmers');
    farmersPill?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.eventSystem.emit('ui:toggle_crop_log', {});
    });

    const seedsPill = this.topBarElement.querySelector('.resource.seeds');
    seedsPill?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.eventSystem.emit('ui:navigate_page', { page: 'seed' });
    });

    const coinsPill = this.topBarElement.querySelector('.resource.coins');
    coinsPill?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showFarmLevelInfo(e as MouseEvent);
    });

    const weatherBtn = this.topBarElement.querySelector('#weather-pill-btn');
    weatherBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const w = this.gameState?.currentWeather;
      if (w) {
        this.eventSystem.emit('message:show', {
          type: w.id === 'beast_moon' ? 'warning' : 'success',
          content: `${w.icon} 当前天象「${w.name}」：${w.shortDesc}`
        });
      }
    });

    const debugButton = this.topBarElement.querySelector('#debug-btn');
    if (debugButton) {
      debugButton.addEventListener('click', (event) => this.showDebugModal(event as MouseEvent));
    }

    this.initializeTopBarEnhancer();
  }

  private showFarmLevelInfo(event?: MouseEvent): void {
    event?.stopPropagation();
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
    const panelWidth = Math.min(360, window.innerWidth - 20);
    const maxRightOffset = Math.max(10, window.innerWidth - panelWidth - 10);
    const rightOffset = Math.min(maxRightOffset, Math.max(10, window.innerWidth - buttonRect.right));
    panel.style.cssText = `
      position: fixed;
      top: ${buttonRect.bottom + 8}px;
      right: ${rightOffset}px;
      width: ${panelWidth}px;
      max-height: calc(100dvh - 100px);
      background: linear-gradient(180deg, #F6E7CA 0%, #E7D0A7 100%);
      border: 3px solid #59351A;
      border-radius: 16px;
      box-shadow: 0 16px 38px rgba(24, 14, 5, 0.45);
      z-index: 10000;
      overflow: hidden;
      transform: translateY(-8px);
      opacity: 0;
      transition: all 0.22s ease;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding: 11px 15px;
      background: linear-gradient(180deg, #8F5E38 0%, #6D4324 100%);
      border-bottom: 2px solid #452711;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    `;

    const title = document.createElement('h3');
    title.style.cssText = `
      margin: 0;
      color: #FFF6E4;
      font-size: 14.5px;
      font-weight: 800;
      text-shadow: 0 1.5px 2px rgba(28, 14, 4, 0.85);
      flex: 1;
    `;
    title.textContent = '⚙ 设置与箱庭调试工坊';

    const headerControls = document.createElement('div');
    headerControls.style.cssText = 'display:flex;align-items:center;gap:6px;';

    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    const isSoundOn = () => localStorage.getItem('topBarSounds') !== 'false';
    const syncSoundLabel = () => {
      soundBtn.textContent = isSoundOn() ? '🔊 音效开' : '🔇 音效关';
    };
    syncSoundLabel();
    soundBtn.style.cssText = `
      padding: 3px 8px;
      border-radius: 7px;
      background: #4E2E17;
      border: 1.4px solid #C99660;
      color: #FFF6E4;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
    `;
    soundBtn.addEventListener('click', () => {
      const next = !isSoundOn();
      localStorage.setItem('topBarSounds', next.toString());
      const enhancer = (window as any).topBarEnhancer;
      if (enhancer && typeof enhancer.setSoundEnabled === 'function') {
        enhancer.setSoundEnabled(next);
      }
      this.eventSystem.emit('audio:toggled', { enabled: next });
      syncSoundLabel();
    });

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
      background: #4E2E17;
      border: 1.5px solid #C99660;
      font-size: 18px;
      color: #FFF6E4;
      cursor: pointer;
      width: 26px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 7px;
    `;
    closeBtn.addEventListener('click', () => this.hideDebugPanel());

    headerControls.appendChild(soundBtn);
    headerControls.appendChild(closeBtn);
    header.appendChild(title);
    header.appendChild(headerControls);

    const content = document.createElement('div');
    content.style.cssText = `
      padding: 13px;
      overflow-y: auto;
      overflow-x: hidden;
      max-height: calc(100dvh - 160px);
    `;

    const tabContainer = document.createElement('div');
    tabContainer.style.cssText = `
      display: flex;
      gap: 5px;
      padding: 4px;
      background: #674023;
      border: 1.5px solid #442712;
      border-radius: 10px;
      margin-bottom: 12px;
    `;

    const tabs = [
      { id: 'farm', name: '🌾 沙盘', content: () => this.createFarmDebugContent() },
      { id: 'stats', name: '📊 战绩', content: () => this.createStatsChronicleContent() },
      { id: 'beast', name: '🦌 异兽', content: () => this.createBeastDebugContent() },
      { id: 'healing', name: '💧 灵术', content: () => this.createHealingDebugContent() }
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
          padding: 6px 4px;
          border: none;
          border-radius: 7px;
          background: ${isActive ? 'linear-gradient(180deg, #F8D57E 0%, #D49635 100%)' : 'transparent'};
          color: ${isActive ? '#3D220D' : '#EAD5B7'};
          cursor: pointer;
          font-size: 12px;
          font-weight: 800;
          box-shadow: ${isActive ? '0 2px 4px rgba(0, 0, 0, 0.25)' : 'none'};
          transition: all 0.18s ease;
          white-space: nowrap;
        `;
      };
      applyTabStyle(tab.id === activeTabId);

      tabBtn.addEventListener('click', () => {
        activeTabId = tab.id;
        Array.from(tabContainer.children).forEach((btn, idx) => {
          const b = btn as HTMLButtonElement;
          const isCurrent = tabs[idx].id === activeTabId;
          b.style.background = isCurrent ? 'linear-gradient(180deg, #F8D57E 0%, #D49635 100%)' : 'transparent';
          b.style.color = isCurrent ? '#3D220D' : '#EAD5B7';
          b.style.boxShadow = isCurrent ? '0 2px 4px rgba(0, 0, 0, 0.25)' : 'none';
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

    if (this.debugOutsideClickHandler) {
      document.removeEventListener('click', this.debugOutsideClickHandler);
      this.debugOutsideClickHandler = null;
    }

    const handleClickOutside = (e: Event) => {
      if (!panel.contains(e.target as Node) && !debugButton.contains(e.target as Node)) {
        this.hideDebugPanel();
      }
    };
    this.debugOutsideClickHandler = handleClickOutside;
    setTimeout(() => {
      if (this.debugOutsideClickHandler === handleClickOutside && document.body.contains(panel)) {
        document.addEventListener('click', handleClickOutside);
      }
    }, 100);
  }

  private hideDebugPanel(): void {
    if (this.debugOutsideClickHandler) {
      document.removeEventListener('click', this.debugOutsideClickHandler);
      this.debugOutsideClickHandler = null;
    }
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

  private createStatsChronicleContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 10px;';

    const stats = this.gameState?.farmStats || {
      totalCoinsEarned: 0,
      totalCropsHarvested: 0,
      totalBeastsHosted: 0,
      totalBeastsTamed: 0,
      bestSurvivalStreak: 0,
      totalHealsCast: 0
    };
    const weather = this.gameState?.currentWeather;
    const discoveredCount = this.gameState?.discoveredBeasts?.size || 0;
    const petCount = this.gameState?.player?.pets?.length || 0;

    const weatherCard = document.createElement('div');
    weatherCard.style.cssText = 'background: #FAF0DC; border: 1.5px solid #B59264; border-radius: 10px; padding: 9px 11px; display: flex; align-items: center; justify-content: space-between; gap: 8px;';
    weatherCard.innerHTML = `
      <div>
        <div style="font-size:12px;font-weight:800;color:#432814;">${weather?.icon || '☀️'} 当前天象：${weather?.name || '晴风和煦'}</div>
        <div style="font-size:10.5px;color:#6E4E2E;font-weight:700;margin-top:2px;">${weather?.shortDesc || '农田稳步生长'}</div>
      </div>
      <button type="button" id="btn-cycle-weather" style="padding:5px 9px;border-radius:8px;border:1.5px solid #8A6034;background:linear-gradient(180deg,#FFF3CE 0%,#E8BE6B 100%);color:#3D210B;font-size:11px;font-weight:800;cursor:pointer;flex-shrink:0;">切换天象</button>
    `;
    weatherCard.querySelector('#btn-cycle-weather')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.eventSystem.emit('debug:cycle_weather', {});
      const updated = this.gameState?.currentWeather;
      if (updated) {
        const titleDiv = weatherCard.querySelector('div > div:first-child');
        const descDiv = weatherCard.querySelector('div > div:last-child');
        if (titleDiv) titleDiv.textContent = `${updated.icon} 当前天象：${updated.name}`;
        if (descDiv) descDiv.textContent = updated.shortDesc;
      }
    });
    container.appendChild(weatherCard);

    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 7px;';
    const items = [
      { label: '累计赚取金币', val: `${stats.totalCoinsEarned.toLocaleString()} 金`, color: '#B36E10' },
      { label: '累计采摘仙果', val: `${stats.totalCropsHarvested} 株`, color: '#46782C' },
      { label: '接待森境异兽', val: `${stats.totalBeastsHosted} 次 (${discoveredCount}种)`, color: '#9C4B1A' },
      { label: '成功收服伙伴', val: `${stats.totalBeastsTamed} 次 (${petCount}种)`, color: '#2F6F4E' },
      { label: '最高连奶爆金', val: `${stats.bestSurvivalStreak} 连击`, color: '#B84A24' },
      { label: '累计施放灵术', val: `${stats.totalHealsCast} 次`, color: '#1E6E96' }
    ];
    items.forEach(item => {
      const card = document.createElement('div');
      card.style.cssText = 'background:#FFF9EC;border:1.5px solid #C8A77A;border-radius:9px;padding:7px 9px;';
      card.innerHTML = `
        <div style="font-size:10px;color:#7A5A3A;font-weight:700;">${item.label}</div>
        <div style="font-size:13px;font-weight:900;color:${item.color};margin-top:2px;">${item.val}</div>
      `;
      grid.appendChild(card);
    });
    container.appendChild(grid);

    return container;
  }

  private createFarmDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 11px;';

    const totalFarmers = this.gameState?.farmers?.length || 0;
    const idleFarmers = this.gameState?.farmers?.filter(f => f.status === 'idle').length || 0;

    const statusSection = document.createElement('div');
    statusSection.style.cssText = 'background: #FAF0DC; border: 1.5px solid #B59264; border-radius: 10px; padding: 10px 12px;';
    statusSection.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; color: #432814;">
        <div>农场等级: <strong id="debug-live-level" style="color: #46782C;">Lv.${this.gameState?.farmLevel || 1}</strong></div>
        <div>持有金币: <strong id="debug-live-coins" style="color: #B36E10;">${(this.gameState?.coins || 0).toLocaleString()}</strong></div>
        <div>持有种子: <strong id="debug-live-seeds" style="color: #46782C;">${this.gameState?.seeds || 0}</strong></div>
        <div>空闲农夫: <strong id="debug-live-farmers" style="color: #46782C;">${idleFarmers}/${totalFarmers}</strong></div>
      </div>
    `;
    container.appendChild(statusSection);

    const resourceButtons = document.createElement('div');
    resourceButtons.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px;';

    const debugActions = [
      { name: '+500 金币', action: () => this.debugAddCoins(500) },
      { name: '+20 种子', action: () => this.debugAddSeeds(20) },
      { name: '一键清除杂草', action: () => this.debugClearAllWeeds() },
      { name: '一键催熟作物', action: () => this.debugMatureAllCrops() }
    ];

    debugActions.forEach(action => {
      resourceButtons.appendChild(this.createDebugActionButton(action.name, action.action));
    });

    container.appendChild(resourceButtons);

    // 存档管理区（自动保存提示 + 手动保存 + 导出/导入存档码 + 二次确认重置存档）
    const saveSection = document.createElement('div');
    saveSection.style.cssText = 'border-top: 1.5px dashed #B59264; padding-top: 10px; display: flex; flex-direction: column; gap: 7px;';

    const saveHint = document.createElement('div');
    saveHint.style.cssText = 'font-size: 11px; color: #6E4A28; font-weight: 700;';
    saveHint.textContent = '💾 本地自动存档与离线生长已开启，支持跨设备存档码迁移';
    saveSection.appendChild(saveHint);

    const saveButtons = document.createElement('div');
    saveButtons.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 7px;';

    const manualSaveBtn = this.createDebugActionButton('立即保存进度', () => {
      this.eventSystem.emit('game:manual_save', {});
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'btn-reset-save';
    resetBtn.textContent = '🗑️ 重置存档';
    resetBtn.style.cssText = `
      padding: 8px 10px;
      border: 1.5px solid #963324;
      border-bottom-width: 2.5px;
      border-radius: 9px;
      background: linear-gradient(180deg, #F5A391 0%, #D45642 100%);
      color: #FFFDF8;
      cursor: pointer;
      font-size: 12px;
      font-weight: 800;
      text-shadow: 0 1px 1px rgba(60, 12, 6, 0.55);
      transition: all 0.16s ease;
    `;

    let armed = false;
    let armTimeout: number | null = null;
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!armed) {
        armed = true;
        resetBtn.textContent = '⚠️ 再次点击确认重置';
        resetBtn.style.background = 'linear-gradient(180deg, #E84B35 0%, #A81F12 100%)';
        armTimeout = window.setTimeout(() => {
          armed = false;
          resetBtn.textContent = '🗑️ 重置存档';
          resetBtn.style.background = 'linear-gradient(180deg, #F5A391 0%, #D45642 100%)';
        }, 4000);
        return;
      }

      if (armTimeout !== null) {
        window.clearTimeout(armTimeout);
        armTimeout = null;
      }
      armed = false;
      this.hideDebugPanel();
      this.eventSystem.emit('game:reset_save', {});
    });

    // 跨设备存档码导出 / 导入区（内嵌文本框，无需弹窗）
    const transferBox = document.createElement('div');
    transferBox.style.cssText = 'display: none; flex-direction: column; gap: 6px; background: #FFF8EA; border: 1.5px solid #C29C6B; border-radius: 9px; padding: 8px;';

    const codeInput = document.createElement('textarea');
    codeInput.id = 'save-code-textarea';
    codeInput.rows = 3;
    codeInput.placeholder = '粘贴以 FARM2: 开头的存档码后点击「确认导入」';
    codeInput.style.cssText = 'width: 100%; box-sizing: border-box; font-size: 10.5px; font-family: monospace; padding: 6px; border: 1.2px solid #B59264; border-radius: 6px; background: #FFFDF8; color: #3D220D; resize: none;';

    const transferActions = document.createElement('div');
    transferActions.style.cssText = 'display: flex; gap: 6px;';
    const confirmImportBtn = this.createDebugActionButton('确认导入存档码', () => {
      const code = codeInput.value.trim();
      if (!code) {
        this.showSkillUsedToast('请先粘贴 FARM2: 存档码');
        return;
      }
      this.eventSystem.emit('game:import_save_code', { code });
      this.hideDebugPanel();
    });
    confirmImportBtn.style.flex = '1';
    transferActions.appendChild(confirmImportBtn);
    transferBox.appendChild(codeInput);
    transferBox.appendChild(transferActions);

    const exportBtn = this.createDebugActionButton('📤 导出存档码', () => {
      const code = this.store.exportSaveCode();
      transferBox.style.display = 'flex';
      codeInput.value = code;
      codeInput.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      this.showSkillUsedToast('存档码已生成并尝试复制到剪贴板');
    });

    const importToggleBtn = this.createDebugActionButton('📥 导入存档码', () => {
      const isHidden = transferBox.style.display === 'none';
      transferBox.style.display = isHidden ? 'flex' : 'none';
      if (isHidden) {
        codeInput.value = '';
        codeInput.focus();
      }
    });

    saveButtons.appendChild(manualSaveBtn);
    saveButtons.appendChild(resetBtn);
    saveButtons.appendChild(exportBtn);
    saveButtons.appendChild(importToggleBtn);
    saveSection.appendChild(saveButtons);
    saveSection.appendChild(transferBox);
    container.appendChild(saveSection);

    return container;
  }

  private createBeastDebugContent(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 11px;';

    const insideBeasts = this.gameState?.insideBeasts || [];
    const outsideBeasts = this.gameState?.outsideBeasts || [];

    const statusSection = document.createElement('div');
    statusSection.style.cssText = 'background: #FAF0DC; border: 1.5px solid #B59264; border-radius: 10px; padding: 10px 12px;';
    statusSection.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; color: #432814;">
        <div>场内异兽: <strong style="color: #BF4E28;">${insideBeasts.length}</strong></div>
        <div>候场异兽: <strong style="color: #46782C;">${outsideBeasts.length}</strong></div>
        <div>最大容量: <strong style="color: #593A22;">25</strong></div>
        <div>刷新间隔: <strong style="color: #593A22;">10秒</strong></div>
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
    group.style.cssText = 'background: #FAF0DC; border: 1.5px solid #B59264; border-radius: 10px; padding: 8px; min-width: 0;';

    const slotTitle = document.createElement('h4');
    slotTitle.textContent = `槽${slotIndex} · ${slotNames[slotIndex]}`;
    slotTitle.style.cssText = 'margin: 0 0 6px 0; font-size: 12px; color: #59351A; text-align: center; font-weight: 800;';

    const skillList = document.createElement('div');
    skillList.style.cssText = 'display: flex; flex-direction: column; gap: 5px; max-height: 156px; overflow-y: auto; padding-right: 2px;';

    skills.forEach(skill => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = skill.name + (skill.isEquipped ? ' ✓' : '');
      btn.style.cssText = `
        flex-shrink: 0;
        min-height: 28px;
        height: 28px;
        padding: 0 6px;
        border-radius: 6px;
        border: 1.5px solid ${skill.isEquipped ? '#589436' : '#B59264'};
        background: ${skill.isEquipped ? '#E4F4D8' : '#FFFDF8'};
        color: #432814;
        font-size: 11px;
        font-weight: 700;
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
      background: linear-gradient(180deg, #91C94E 0%, #5F9E29 100%);
      border: 1.8px solid #355E14;
      border-bottom-width: 3px;
      border-radius: 9px;
      color: #FFFDF5;
      font-size: 12px;
      font-weight: 800;
      text-shadow: 0 1px 2px rgba(24, 48, 8, 0.85);
      cursor: pointer;
      transition: all 0.16s ease;
    `;
    btn.addEventListener('mouseenter', () => {
      btn.style.filter = 'brightness(1.08)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.filter = 'none';
    });
    btn.addEventListener('click', onClick);
    return btn;
  }

  private useDebugSkill(skill: any): void {
    this.hideDebugPanel();
    const directCastTypes = ['random_crop', 'all_crops', 'no_target', 'random_beast', 'random_weed'];
    if (directCastTypes.includes(skill.targetType)) {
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
    this.eventSystem.on('ui:open_farm_level', () => this.showFarmLevelInfo());
    this.eventSystem.on('weather:changed', (data?: { weather?: any; remainingSec?: number }) => {
      this.syncWeatherPill(data?.weather, data?.remainingSec);
    });
    this.eventSystem.on('weather:tick', (data?: { weather?: any; remainingSec?: number }) => {
      this.syncWeatherPill(data?.weather, data?.remainingSec);
    });
  }

  private syncWeatherPill(weather?: any, remainingSec?: number): void {
    const btn = document.getElementById('weather-pill-btn');
    if (!btn) return;
    const w = weather || this.gameState?.currentWeather;
    if (!w) return;

    btn.className = `weather-pill-btn${w.id && w.id !== 'sunny' ? ` weather-pill-${w.id}` : ''}`;
    btn.title = `${w.name}：${w.shortDesc || ''}`;
    const iconEl = btn.querySelector('.weather-pill-icon');
    const nameEl = btn.querySelector('.weather-pill-name');
    if (iconEl) iconEl.textContent = w.icon || '☀️';
    if (nameEl) {
      const rem = typeof remainingSec === 'number' && remainingSec > 0 ? ` ${remainingSec}s` : '';
      nameEl.textContent = w.id === 'sunny' ? w.name : `${w.name}${rem}`;
    }
  }

  private lastDisplayedSeeds: number | null = null;
  private lastDisplayedCoins: number | null = null;

  private pulseResourceSpan(el: Element | undefined): void {
    if (!el) return;
    el.classList.remove('updated');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('updated');
  }

  public update(): void {
    if (!this.resourcesElement) return;

    const state = this.store.getState();
    if (!state) return;

    const resources = this.resourcesElement.querySelectorAll('.resource span');
    const totalFarmers = state.farmers ? state.farmers.length : 0;
    const idleFarmers = state.farmers ? state.farmers.filter(f => f.status === 'idle').length : 0;
    const seedsNow = state.seeds ?? 0;
    const coinsNow = state.coins ?? 0;

    if (resources[0]) resources[0].textContent = `${idleFarmers}/${totalFarmers}`;
    if (resources[1]) {
      resources[1].textContent = seedsNow.toLocaleString();
      if (this.lastDisplayedSeeds !== null && seedsNow > this.lastDisplayedSeeds) {
        this.pulseResourceSpan(resources[1]);
      }
      this.lastDisplayedSeeds = seedsNow;
    }
    if (resources[2]) {
      resources[2].textContent = coinsNow.toLocaleString();
      if (this.lastDisplayedCoins !== null && coinsNow > this.lastDisplayedCoins) {
        this.pulseResourceSpan(resources[2]);
      }
      this.lastDisplayedCoins = coinsNow;
    }

    const levelBadge = document.getElementById('topbar-farm-level');
    const farmLevel = state.farmLevel || 1;
    if (levelBadge) {
      levelBadge.textContent = `Lv.${farmLevel}`;
    }

    const upgradeDot = document.getElementById('topbar-upgrade-dot');
    if (upgradeDot && typeof state.canAdvanceFarmUpgrade === 'function') {
      const upg = state.canAdvanceFarmUpgrade();
      const showDot = upg.readyToLevelUp || upg.canSubmitOrder;
      upgradeDot.classList.toggle('visible', showDot);
      upgradeDot.classList.toggle('ready', upg.readyToLevelUp);
      upgradeDot.title = upg.readyToLevelUp
        ? `订单已满！点击立即晋升 Lv.${upg.nextLevel}`
        : `金币充足，点击交付商队订单 (${upg.ordersDone}/${upg.ordersRequired})`;
    }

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

    this.syncWeatherPill();

    const liveLv = document.getElementById('debug-live-level');
    if (liveLv) liveLv.textContent = `Lv.${farmLevel}`;
    const liveCoins = document.getElementById('debug-live-coins');
    if (liveCoins) liveCoins.textContent = coinsNow.toLocaleString();
    const liveSeeds = document.getElementById('debug-live-seeds');
    if (liveSeeds) liveSeeds.textContent = String(seedsNow);
    const liveFarmers = document.getElementById('debug-live-farmers');
    if (liveFarmers) liveFarmers.textContent = `${idleFarmers}/${totalFarmers}`;
  }

  public forceRender(): void {
    this.update();
  }
}