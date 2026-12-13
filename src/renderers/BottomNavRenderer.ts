import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { getBottomNavIconSvg } from '../ui/ArtAssets';

/**
 * 方案 A：底部五连雕花橡木牌导航栏渲染器
 * 注入 3D 玩具盒立体图标并管理五页切换与激活态琥珀金木块高亮
 */
export class BottomNavRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private bottomNavElement: HTMLElement | null = null;
  private navButtons: HTMLElement[] = [];

  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      setTimeout(() => {
        this.initializeDOM();
      }, 30);
    }

    this.setupEventListeners();
  }

  private initializeDOM(): void {
    this.bottomNavElement = document.getElementById('bottom-nav') || document.querySelector('.bottom-nav');

    if (!this.bottomNavElement) {
      this.bottomNavElement = document.createElement('nav');
      this.bottomNavElement.className = 'bottom-nav';
      this.bottomNavElement.id = DOMElementId.BOTTOM_NAV;
      this.createBottomNavContent();
      document.body.appendChild(this.bottomNavElement);
    } else {
      const buttons = this.bottomNavElement.querySelectorAll('.nav-btn');
      this.navButtons = Array.from(buttons).map((btn) => {
        const newBtn = btn.cloneNode(true) as HTMLElement;
        const page = (newBtn.getAttribute('data-page') || 'farm') as 'seed' | 'pet' | 'farm' | 'rescue' | 'talent';
        const iconSlot = newBtn.querySelector('.nav-icon');
        if (iconSlot) {
          iconSlot.innerHTML = getBottomNavIconSvg(page);
        }
        if (btn.parentNode) {
          btn.parentNode.replaceChild(newBtn, btn);
        }
        newBtn.addEventListener('click', () => {
          this.changePage(page);
        });
        return newBtn;
      });
    }

    const backButtons = document.querySelectorAll('[data-return-farm="true"]');
    backButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.changePage('farm');
      });
    });

    this.updateActiveButton('farm');
  }

  private createBottomNavContent(): void {
    if (!this.bottomNavElement) return;

    const navItems: { page: 'seed' | 'pet' | 'farm' | 'rescue' | 'talent'; text: string; isMain?: boolean }[] = [
      { text: '种子', page: 'seed' },
      { text: '宠物', page: 'pet' },
      { text: '农场', page: 'farm', isMain: true },
      { text: '治疗', page: 'rescue' },
      { text: '天赋', page: 'talent' }
    ];

    this.navButtons = [];

    navItems.forEach((item) => {
      const navBtn = document.createElement('button');
      navBtn.type = 'button';
      navBtn.className = `nav-btn${item.isMain ? ' nav-btn-farm' : ''}`;
      navBtn.setAttribute('data-page', item.page);

      navBtn.innerHTML = `
        <div class="nav-icon">${getBottomNavIconSvg(item.page)}</div>
        <span>${item.text}</span>
      `;

      navBtn.addEventListener('click', () => {
        this.changePage(item.page);
      });

      this.bottomNavElement?.appendChild(navBtn);
      this.navButtons.push(navBtn);
    });
  }

  private setupEventListeners(): void {
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data: { mode: string } | string) => {
      const mode = typeof data === 'string' ? data : data.mode;
      if (mode) {
        this.updateActiveButton(mode);
      }
    });
  }

  public changePage(page: string): void {
    const state = this.store.getState();
    if (state) {
      state.setActivePage(page);
    }

    this.handlePanelSwitch(page);
    this.eventSystem.emit(GameEvents.GAME_MODE_CHANGED, { mode: page });
    this.updateActiveButton(page);
  }

  private handlePanelSwitch(page: string): void {
    const allPanels = document.querySelectorAll('.side-panel');
    allPanels.forEach(panel => {
      panel.classList.remove('show');
    });

    if (page !== 'farm') {
      const panelMap: Record<string, string> = {
        seed: 'seedPanel',
        pet: 'petPanel',
        rescue: 'rescuePanel',
        talent: 'talentPanel'
      };
      const panelId = panelMap[page];
      if (panelId) {
        const panel = document.getElementById(panelId);
        if (panel) {
          panel.classList.add('show');
        }
      }
    }
  }

  private updateActiveButton(page: string): void {
    if (this.navButtons.length === 0) return;

    this.navButtons.forEach(btn => {
      const btnPage = btn.getAttribute('data-page');
      btn.classList.toggle('active', btnPage === page);
    });
  }

  public forceRender(): void {
    const state = this.store.getState();
    const activePage = state ? state.activePage || 'farm' : 'farm';
    this.updateActiveButton(activePage);
  }
}