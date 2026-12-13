import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { IHealingSkillSlot } from '../types/index';
import { GameState } from '../core/GameState';
import { getHealingSkillSvg, getManaDropletSvg } from '../ui/ArtAssets';

/**
 * 方案 A：雕花木法术台渲染器
 * 1:1 还原参考图：大号 3D 水晶灵露液管条 + 4 枚彩色辉光斜切浮雕方块技能卡 + 木台奶油白技能名
 */
export class HealingSkillSlotsRenderer {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private skillSlotsContainer: HTMLElement | null = null;
  private skillSlots: IHealingSkillSlot[] = [];
  private mana: number = 100;
  private maxMana: number = 100;
  private manaCostMultiplier: number = 1;

  constructor(eventSystem: EventSystem, gameState: GameState) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.initialize();
    this.setupEventListeners();
  }

  private initialize(): void {
    this.createSkillSlotsContainer();
    setTimeout(() => {
      this.requestInitialSkillSlots();
    }, 80);
  }

  private requestInitialSkillSlots(): void {
    this.eventSystem.emit('healing:request_initial_slots', {});
  }

  private createSkillSlotsContainer(): void {
    this.skillSlotsContainer = document.createElement('div');
    this.skillSlotsContainer.className = 'healing-skill-slots';
    this.skillSlotsContainer.id = 'healing-skill-slots';

    const dock = document.getElementById('farm-bottom-dock');
    if (dock) {
      dock.appendChild(this.skillSlotsContainer);
    } else {
      document.body.appendChild(this.skillSlotsContainer);
    }

    this.createSkillSlotsUI();
    this.updateVisibility(this.gameState.activePage || 'farm');
  }

  private updateVisibility(page: string): void {
    if (!this.skillSlotsContainer) return;
    this.skillSlotsContainer.style.display = page === 'farm' ? 'flex' : 'none';
  }

  private createSkillSlotsUI(): void {
    if (!this.skillSlotsContainer) return;

    this.skillSlotsContainer.innerHTML = `
      <div class="skill-slots-header">
        <div class="mana-bar-container">
          <div class="mana-crystal-gem">${getManaDropletSvg()}</div>
          <div class="mana-bar">
            <div class="mana-bar-fill" style="width: 100%"></div>
            <div class="mana-text">100/100 灵力</div>
          </div>
        </div>
        <div class="skill-slots-buffs"></div>
      </div>
      <div class="skill-slots-grid">
        ${Array.from({ length: 4 }, (_, i) => `
          <div class="skill-slot-col" data-slot-col="${i + 1}">
            <div class="healing-skill-slot" data-slot="${i + 1}" title="快捷键 ${i + 1}">
              <div class="slot-number">${i + 1}</div>
              <div class="slot-content">
                <div class="empty-slot">未装配</div>
              </div>
              <div class="slot-cooldown-overlay"></div>
            </div>
            <div class="skill-outer-name" data-slot-name="${i + 1}">未装配</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  private getEffectiveManaCost(baseCost: number): number {
    if (this.manaCostMultiplier < 1) {
      return Math.max(1, Math.round(baseCost * this.manaCostMultiplier));
    }
    return baseCost;
  }

  private setupEventListeners(): void {
    if (!this.skillSlotsContainer) return;

    const cols = this.skillSlotsContainer.querySelectorAll('.skill-slot-col');
    cols.forEach(col => {
      col.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const slotIndex = parseInt(target.getAttribute('data-slot-col') || '0', 10);
        this.handleSlotClick(slotIndex);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (this.gameState.activePage !== 'farm') return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
        this.handleSlotClick(parseInt(e.key, 10));
      }
    });

    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (payload: { mode?: string } | string) => {
      const mode = typeof payload === 'string' ? payload : payload?.mode || 'farm';
      this.updateVisibility(mode);
    });

    this.eventSystem.on(GameEvents.MANA_UPDATED, (data: { mana: number; maxMana: number }) => {
      this.updateManaBar(data.mana, data.maxMana);
      this.updateSkillSlots();
    });

    this.eventSystem.on(GameEvents.SKILL_COOLDOWN_UPDATED, () => {
      this.updateSkillSlots();
    });

    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number }) => {
      this.highlightActiveSlot(data.slotIndex);
    });

    this.eventSystem.on('healing:exit_target_selection', () => {
      const allSlots = this.skillSlotsContainer?.querySelectorAll('.healing-skill-slot');
      allSlots?.forEach(s => s.classList.remove('active'));
    });

    this.eventSystem.on('healing:mana_efficiency_buff_start', (data: { duration: number; percentage?: number }) => {
      const pct = typeof data.percentage === 'number' ? data.percentage : 50;
      this.manaCostMultiplier = Math.max(0.1, 1 - pct / 100);
      this.showManaEfficiencyBuff(data.duration);
      this.updateSkillSlots();
    });

    this.eventSystem.on('healing:mana_efficiency_buff_end', () => {
      this.manaCostMultiplier = 1;
      this.hideManaEfficiencyBuff();
      this.updateSkillSlots();
    });

    this.eventSystem.on('healing:skills_cooldown_reset', () => {
      this.updateSkillSlots();
    });

    this.eventSystem.on('healing:slots_updated', (data: { skillSlots: IHealingSkillSlot[] }) => {
      this.updateSkillSlots(data.skillSlots);
    });
  }

  private handleSlotClick(slotIndex: number): void {
    const slot = this.skillSlots.find(s => s.index === slotIndex);
    if (!slot || !slot.skill) return;

    const effectiveCost = this.getEffectiveManaCost(slot.skill.manaCost);
    if (this.mana < effectiveCost) {
      this.showInsufficientManaEffect(slotIndex);
      return;
    }

    if (slot.skill.currentCooldown > 0) {
      this.showCooldownEffect(slotIndex);
      return;
    }

    this.eventSystem.emit(GameEvents.HEALING_SKILL_ACTIVATED, { slotIndex });
  }

  private showInsufficientManaEffect(slotIndex: number): void {
    const slotElement = this.skillSlotsContainer?.querySelector(`[data-slot="${slotIndex}"]`);
    if (slotElement) {
      slotElement.classList.add('insufficient-mana');
      setTimeout(() => {
        slotElement.classList.remove('insufficient-mana');
      }, 450);
    }
  }

  private showCooldownEffect(slotIndex: number): void {
    const slotElement = this.skillSlotsContainer?.querySelector(`[data-slot="${slotIndex}"]`);
    if (slotElement) {
      slotElement.classList.add('on-cooldown-click');
      setTimeout(() => {
        slotElement.classList.remove('on-cooldown-click');
      }, 300);
    }
  }

  private highlightActiveSlot(slotIndex: number): void {
    if (!this.skillSlotsContainer) return;
    const slots = this.skillSlotsContainer.querySelectorAll('.healing-skill-slot');
    slots.forEach(slot => slot.classList.remove('active'));

    const activeSlot = this.skillSlotsContainer.querySelector(`[data-slot="${slotIndex}"]`);
    if (activeSlot) {
      activeSlot.classList.add('active');
    }
  }

  private updateManaBar(mana: number, maxMana: number): void {
    this.mana = mana;
    this.maxMana = maxMana || 100;
    if (!this.skillSlotsContainer) return;

    const percentage = this.maxMana > 0 ? Math.max(0, Math.min(100, (mana / this.maxMana) * 100)) : 0;
    const fillEl = this.skillSlotsContainer.querySelector('.mana-bar-fill') as HTMLElement | null;
    const textEl = this.skillSlotsContainer.querySelector('.mana-text') as HTMLElement | null;

    if (fillEl) {
      fillEl.style.width = `${percentage}%`;
      fillEl.classList.toggle('low', percentage < 25);
      fillEl.classList.toggle('medium', percentage >= 25 && percentage < 50);
    }

    if (textEl) {
      textEl.textContent = `${Math.round(mana)}/${Math.round(this.maxMana)} 灵力`;
    }
  }

  public updateSkillSlots(skillSlots?: IHealingSkillSlot[]): void {
    if (skillSlots) {
      this.skillSlots = skillSlots;
    }

    if (!this.skillSlotsContainer) return;

    const isDiscounted = this.manaCostMultiplier < 1;

    this.skillSlots.forEach(slot => {
      const slotElement = this.skillSlotsContainer!.querySelector(`[data-slot="${slot.index}"]`);
      const nameElement = this.skillSlotsContainer!.querySelector(`[data-slot-name="${slot.index}"]`);
      if (!slotElement) return;

      const slotContent = slotElement.querySelector('.slot-content') as HTMLElement;
      const cooldownOverlay = slotElement.querySelector('.slot-cooldown-overlay') as HTMLElement;

      if (slot.skill) {
        const effectiveCost = this.getEffectiveManaCost(slot.skill.manaCost);
        slotContent.innerHTML = `
          <div class="skill-icon">${getHealingSkillSvg(slot.skill.name, slot.index)}</div>
          <div class="skill-cost-pill${isDiscounted ? ' discounted' : ''}"><span class="skill-cost-drop"></span>${effectiveCost}</div>
        `;
        if (nameElement) {
          nameElement.textContent = slot.skill.name;
        }

        if (slot.skill.currentCooldown > 0) {
          slotElement.classList.add('on-cooldown');
          const totalCd = Math.max(0.1, slot.skill.cooldown || slot.skill.currentCooldown);
          const ratio = Math.max(0, Math.min(1, slot.skill.currentCooldown / totalCd));
          const sweepDeg = Math.round(ratio * 360);
          const cdText =
            slot.skill.currentCooldown < 3
              ? `${slot.skill.currentCooldown.toFixed(1)}s`
              : `${Math.ceil(slot.skill.currentCooldown)}s`;
          cooldownOverlay.style.background = `conic-gradient(rgba(22, 12, 5, 0.8) ${sweepDeg}deg, rgba(22, 12, 5, 0.18) ${sweepDeg}deg)`;
          cooldownOverlay.innerHTML = `<div class="cooldown-text">${cdText}</div>`;
          cooldownOverlay.style.display = 'flex';
        } else {
          slotElement.classList.remove('on-cooldown');
          cooldownOverlay.style.display = 'none';
        }

        slotElement.classList.toggle('insufficient-mana-state', this.mana < effectiveCost);
      } else {
        slotContent.innerHTML = '<div class="empty-slot">未装配</div>';
        if (nameElement) {
          nameElement.textContent = '未装配';
        }
        slotElement.classList.remove('on-cooldown', 'insufficient-mana-state');
        cooldownOverlay.style.display = 'none';
      }

      slotElement.classList.toggle('active', slot.isActive);
    });
  }

  public show(): void {
    if (this.skillSlotsContainer) {
      this.skillSlotsContainer.style.display = 'flex';
    }
  }

  public hide(): void {
    if (this.skillSlotsContainer) {
      this.skillSlotsContainer.style.display = 'none';
    }
  }

  public forceRender(): void {
    this.updateSkillSlots();
  }

  public showManaEfficiencyBuff(duration: number): void {
    const skillBuffsContainer = this.skillSlotsContainer?.querySelector('.skill-slots-buffs') as HTMLElement;
    if (!skillBuffsContainer) return;

    const existingBuff = skillBuffsContainer.querySelector('.mana-efficiency-buff');
    if (existingBuff) {
      existingBuff.remove();
    }

    const buffIcon = document.createElement('div');
    buffIcon.className = 'mana-efficiency-buff';
    buffIcon.title = '节流施法：技能灵力消耗减少50%';
    buffIcon.innerHTML = '✦ 节流 ';

    const countdown = document.createElement('span');
    countdown.className = 'buff-countdown';
    countdown.textContent = `${duration}s`;

    buffIcon.appendChild(countdown);
    skillBuffsContainer.appendChild(buffIcon);

    const startTime = Date.now();
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil(duration - (Date.now() - startTime) / 1000));
      countdown.textContent = remaining > 0 ? `${remaining}s` : '';
      if (remaining <= 0) {
        buffIcon.remove();
      } else {
        requestAnimationFrame(updateCountdown);
      }
    };
    updateCountdown();
  }

  public hideManaEfficiencyBuff(): void {
    const skillBuffsContainer = this.skillSlotsContainer?.querySelector('.skill-slots-buffs') as HTMLElement;
    if (!skillBuffsContainer) return;
    skillBuffsContainer.querySelector('.mana-efficiency-buff')?.remove();
  }
}
