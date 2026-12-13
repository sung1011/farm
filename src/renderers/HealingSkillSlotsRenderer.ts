import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { IHealingSkillSlot } from '../types/index';
import { GameState } from '../core/GameState';

/**
 * 治疗技能槽位渲染器
 * 负责在农场界面显示技能槽位
 */
export class HealingSkillSlotsRenderer {
  private eventSystem: EventSystem;
  private gameState: GameState;
  private skillSlotsContainer: HTMLElement | null = null;
  private skillSlots: IHealingSkillSlot[] = [];
  private mana: number = 100;

  constructor(eventSystem: EventSystem, gameState: GameState) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.initialize();
    this.setupEventListeners();
  }

  /**
   * 初始化渲染器
   */
  private initialize(): void {
    this.createSkillSlotsContainer();

    // 延迟获取初始技能槽位数据
    setTimeout(() => {
      this.requestInitialSkillSlots();
    }, 100);
  }

  /**
   * 请求初始技能槽位数据
   */
  private requestInitialSkillSlots(): void {
    // 发送事件请求初始技能槽位数据
    this.eventSystem.emit('healing:request_initial_slots', {});
  }

  /**
   * 创建技能槽位容器
   */
  private createSkillSlotsContainer(): void {
    // 创建技能槽位容器
    this.skillSlotsContainer = document.createElement('div');
    this.skillSlotsContainer.className = 'healing-skill-slots';
    this.skillSlotsContainer.id = 'healing-skill-slots';
    
    // 只设置关键的定位样式，让CSS文件控制display属性
    this.skillSlotsContainer.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 500px;
      z-index: 999;
    `;

    document.body.appendChild(this.skillSlotsContainer);

    // 获取初始页面状态
    const currentPage = this.gameState.activePage;
    this.updateVisibility(currentPage);

    this.createSkillSlotsUI();
  }

  /**
   * 根据当前页面更新显示状态
   */
  private updateVisibility(page: string): void {
    if (!this.skillSlotsContainer) return;
    
    if (page === 'farm') {
      this.skillSlotsContainer.style.display = 'block';
    } else {
      this.skillSlotsContainer.style.display = 'none';
    }
  }

  /**
   * 创建技能槽位UI
   */
  private createSkillSlotsUI(): void {
    if (!this.skillSlotsContainer) return;

    this.skillSlotsContainer.innerHTML = `
      <div class="skill-slots-header">
        <div class="mana-bar-container">
          <div class="mana-label">魔法值</div>
          <div class="mana-bar">
            <div class="mana-bar-fill" style="width: 100%"></div>
            <div class="mana-text">100%</div>
          </div>
        </div>
      </div>
      <div class="skill-slots-grid">
        <div class="skill-slots-buffs"></div>
        ${Array.from({ length: 4 }, (_, i) => `
          <div class="healing-skill-slot" data-slot="${i + 1}">
            <div class="slot-number">${i + 1}</div>
            <div class="slot-hotkey">${i + 1}</div>
            <div class="slot-content">
              <div class="empty-slot">空</div>
            </div>
            <div class="slot-cooldown-overlay"></div>
          </div>
        `).join('')}
      </div>
    `;
  }

  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    if (!this.skillSlotsContainer) return;

    // 技能槽位点击事件
    const slots = this.skillSlotsContainer.querySelectorAll('.healing-skill-slot');
    slots.forEach(slot => {
      slot.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const slotIndex = parseInt(target.getAttribute('data-slot') || '0');
        this.handleSlotClick(slotIndex);
      });
    });

    // 监听页面切换事件，控制显示/隐藏
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, ({ mode }: { mode: string }) => {
      this.updateVisibility(mode);
    });

    // 监听魔法值更新
    this.eventSystem.on(GameEvents.MANA_UPDATED, (data: { mana: number; maxMana: number }) => {
      this.updateManaBar(data.mana, data.maxMana);
    });

    // 监听技能冷却更新
    this.eventSystem.on(GameEvents.SKILL_COOLDOWN_UPDATED, () => {
      this.updateSkillSlots();
    });

    // 监听目标选择模式
    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number }) => {
      this.highlightActiveSlot(data.slotIndex);
    });

    // 监听节流施法buff事件
    this.eventSystem.on('healing:mana_efficiency_buff_start', (data: { duration: number }) => {
      this.showManaEfficiencyBuff(data.duration);
    });

    this.eventSystem.on('healing:mana_efficiency_buff_end', () => {
      this.hideManaEfficiencyBuff();
    });

    // 监听急速冷却事件
    this.eventSystem.on('healing:skills_cooldown_reset', (data: { excludeSkillId: number, resetCount: number }) => {
      console.log(`急速冷却事件: 重置了${data.resetCount}个技能的冷却时间`);
      this.updateSkillSlots(); // 刷新技能槽位显示
    });

    // 监听技能槽位更新
    this.eventSystem.on('healing:slots_updated', (data: { skillSlots: IHealingSkillSlot[] }) => {
      console.log('HealingSkillSlotsRenderer: 收到技能槽位更新', data.skillSlots);
      this.updateSkillSlots(data.skillSlots);
    });
  }

  /**
   * 处理槽位点击
   */
  private handleSlotClick(slotIndex: number): void {
    const slot = this.skillSlots.find(s => s.index === slotIndex);
    if (!slot || !slot.skill) return;

    // 检查魔法值是否足够
    if (this.mana < slot.skill.manaCost) {
      this.showInsufficientManaEffect(slotIndex);
      return;
    }

    // 检查是否在冷却中
    if (slot.skill.currentCooldown > 0) {
      this.showCooldownEffect(slotIndex);
      return;
    }

    // 发送技能激活事件
    this.eventSystem.emit(GameEvents.HEALING_SKILL_ACTIVATED, { slotIndex });
  }

  /**
   * 显示魔法值不足效果
   */
  private showInsufficientManaEffect(slotIndex: number): void {
    const slotElement = this.skillSlotsContainer?.querySelector(`[data-slot="${slotIndex}"]`);
    if (slotElement) {
      slotElement.classList.add('insufficient-mana');
      setTimeout(() => {
        slotElement.classList.remove('insufficient-mana');
      }, 500);
    }
  }

  /**
   * 显示冷却中效果
   */
  private showCooldownEffect(slotIndex: number): void {
    const slotElement = this.skillSlotsContainer?.querySelector(`[data-slot="${slotIndex}"]`);
    if (slotElement) {
      slotElement.classList.add('on-cooldown-click');
      setTimeout(() => {
        slotElement.classList.remove('on-cooldown-click');
      }, 300);
    }
  }

  /**
   * 高亮激活的槽位
   */
  private highlightActiveSlot(slotIndex: number): void {
    if (!this.skillSlotsContainer) return;

    // 移除所有激活状态
    const slots = this.skillSlotsContainer.querySelectorAll('.healing-skill-slot');
    slots.forEach(slot => slot.classList.remove('active'));

    // 激活指定槽位
    const activeSlot = this.skillSlotsContainer.querySelector(`[data-slot="${slotIndex}"]`);
    if (activeSlot) {
      activeSlot.classList.add('active');
    }
  }

  /**
   * 更新魔法值显示
   */
  private updateManaBar(mana: number, maxMana: number): void {
    this.mana = mana;

    if (!this.skillSlotsContainer) return;

    const skillSlotsGrid = this.skillSlotsContainer.querySelector('.skill-slots-grid') as HTMLElement;

    if (skillSlotsGrid) {
      const percentage = Math.max(0, Math.min(100, (mana / maxMana) * 100));
      
      // 根据魔法值设置不同的颜色主题
      let primaryColor, secondaryColor;
      if (percentage < 25) {
        primaryColor = '#D0021B'; // 红色 - 低魔法值
        secondaryColor = '#E74C3C';
      } else if (percentage < 50) {
        primaryColor = '#F39C12'; // 橙色 - 中等魔法值
        secondaryColor = '#E67E22';
      } else {
        primaryColor = '#4A90E2'; // 蓝色 - 充足魔法值
        secondaryColor = '#5BA3F5';
      }

      // 更新背景渐变
      skillSlotsGrid.style.background = `linear-gradient(90deg, 
        ${primaryColor} 0%, 
        ${secondaryColor} ${percentage}%, 
        rgba(200, 200, 200, 0.3) ${percentage}%, 
        rgba(200, 200, 200, 0.3) 100%
      )`;
      
      // 更新CSS自定义属性（如果需要在其他地方使用）
      skillSlotsGrid.style.setProperty('--mana-percentage', `${percentage}%`);
    }
  }

  /**
   * 更新技能槽位显示
   */
  public updateSkillSlots(skillSlots?: IHealingSkillSlot[]): void {
    if (skillSlots) {
      this.skillSlots = skillSlots;
    }

    if (!this.skillSlotsContainer) return;

    this.skillSlots.forEach(slot => {
      const slotElement = this.skillSlotsContainer!.querySelector(`[data-slot="${slot.index}"]`);
      if (!slotElement) return;

      const slotContent = slotElement.querySelector('.slot-content') as HTMLElement;
      const cooldownOverlay = slotElement.querySelector('.slot-cooldown-overlay') as HTMLElement;

      if (slot.skill) {
        // 更新技能信息
        slotContent.innerHTML = `
          <div class="skill-info">
            <div class="skill-icon">${this.getSkillIcon(slot.skill.name)}</div>
            <div class="skill-name">${slot.skill.name}</div>
            <div class="skill-mana">${slot.skill.manaCost}%</div>
          </div>
        `;

        // 更新冷却状态
        if (slot.skill.currentCooldown > 0) {
          slotElement.classList.add('on-cooldown');
          cooldownOverlay.innerHTML = `<div class="cooldown-text">${Math.ceil(slot.skill.currentCooldown)}s</div>`;
          cooldownOverlay.style.display = 'flex';
        } else {
          slotElement.classList.remove('on-cooldown');
          cooldownOverlay.style.display = 'none';
        }

        // 更新魔法值不足状态
        slotElement.classList.toggle('insufficient-mana-state', this.mana < slot.skill.manaCost);
      } else {
        slotContent.innerHTML = '<div class="empty-slot">空</div>';
        slotElement.classList.remove('on-cooldown', 'insufficient-mana-state');
        cooldownOverlay.style.display = 'none';
      }

      // 更新激活状态
      slotElement.classList.toggle('active', slot.isActive);
    });
  }

  /**
   * 获取技能图标
   */
  private getSkillIcon(skillName: string): string {
    const iconMap: { [key: string]: string } = {
      '疗伤': '💚',
      '治疗链': '🔗',
      '安抚': '😌',
      '治疗大雨': '🌧️',
      '薛定谔状态': '🔮'
    };
    return iconMap[skillName] || '✨';
  }

  /**
   * 显示技能槽位
   */
  public show(): void {
    if (this.skillSlotsContainer) {
      this.skillSlotsContainer.style.display = 'block';
    }
  }

  /**
   * 隐藏技能槽位
   */
  public hide(): void {
    if (this.skillSlotsContainer) {
      this.skillSlotsContainer.style.display = 'none';
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.updateSkillSlots();
  }

  /**
   * 显示节流施法buff图标
   * @param duration 持续时间（秒）
   */
  public showManaEfficiencyBuff(duration: number): void {
    const skillBuffsContainer = this.skillSlotsContainer?.querySelector('.skill-slots-buffs') as HTMLElement;
    if (!skillBuffsContainer) return;

    // 移除已存在的节流施法buff图标
    const existingBuff = skillBuffsContainer.querySelector('.mana-efficiency-buff');
    if (existingBuff) {
      existingBuff.remove();
    }

    // 创建节流施法buff图标
    const buffIcon = document.createElement('div');
    buffIcon.className = 'mana-efficiency-buff';
    buffIcon.innerHTML = '✨';
    buffIcon.title = '节流施法：技能魔法消耗减少50%';
    
    // 确保CSS动画已添加
    this.addManaBuffAnimations();

    // 添加倒计时显示
    const countdown = document.createElement('span');
    countdown.className = 'buff-countdown';
    countdown.textContent = duration.toString();
    
    buffIcon.appendChild(countdown);
    skillBuffsContainer.appendChild(buffIcon);

    // 更新倒计时
    const startTime = Date.now();
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil(duration - (Date.now() - startTime) / 1000));
      countdown.textContent = remaining > 0 ? remaining.toString() : '';
      
      if (remaining <= 0) {
        buffIcon.remove();
      } else {
        requestAnimationFrame(updateCountdown);
      }
    };
    
    updateCountdown();

    console.log(`✨ 技能槽位显示节流施法buff图标，持续${duration}秒`);
  }

  /**
   * 隐藏节流施法buff图标
   */
  public hideManaEfficiencyBuff(): void {
    const skillBuffsContainer = this.skillSlotsContainer?.querySelector('.skill-slots-buffs') as HTMLElement;
    if (!skillBuffsContainer) return;

    const buffIcon = skillBuffsContainer.querySelector('.mana-efficiency-buff');
    if (buffIcon) {
      buffIcon.remove();
      console.log(`✨ 技能槽位隐藏节流施法buff图标`);
    }
  }

  /**
   * 添加魔法buff动画样式
   */
  private addManaBuffAnimations(): void {
    // 检查是否已经添加过动画样式
    if (document.getElementById('mana-buff-animations')) {
      return;
    }

    // CSS文件中已经定义了样式，这里只是确保样式ID存在，避免重复添加
    const style = document.createElement('style');
    style.id = 'mana-buff-animations';
    style.textContent = `
      /* 样式已在CSS文件中定义 */
    `;
    document.head.appendChild(style);
  }
}
