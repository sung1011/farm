import { EventSystem } from '../../systems/EventSystem';
import { GameEvents } from '../../constants/EventConstants';
import { IHealingSkill, IHealingSkillSlot } from '../../types/index';

/**
 * 治疗系统UI组件
 * 负责治疗系统主界面的渲染和交互
 */
export class HealingSystemUI {
  private container: HTMLElement;
  private eventSystem: EventSystem;

  constructor(container: HTMLElement, eventSystem: EventSystem) {
    this.container = container;
    this.eventSystem = eventSystem;
    this.initialize();
  }

  /**
   * 初始化UI
   */
  private initialize(): void {
    this.createMainInterface();
    this.setupEventListeners();
  }

  /**
   * 创建主界面
   */
  private createMainInterface(): void {
    this.container.innerHTML = `
      <div class="healing-system-ui">
        <div class="healing-tabs">
          <button class="healing-tab active" data-tab="skills">技能</button>
          <button class="healing-tab" data-tab="research">研制</button>
        </div>

        <div class="healing-content">
          <div class="healing-tab-content active" data-content="skills">
            <div class="equipped-skills-section">
              <h3>已装备技能</h3>
              <div class="equipped-skills-grid">
                <div class="skill-slot" data-slot="1">
                  <div class="slot-number">1</div>
                  <div class="slot-content"></div>
                  <div class="slot-label">单体</div>
                </div>
                <div class="skill-slot" data-slot="2">
                  <div class="slot-number">2</div>
                  <div class="slot-content"></div>
                  <div class="slot-label">群体</div>
                </div>
                <div class="skill-slot" data-slot="3">
                  <div class="slot-number">3</div>
                  <div class="slot-content"></div>
                  <div class="slot-label">控制</div>
                </div>
                <div class="skill-slot" data-slot="4">
                  <div class="slot-number">4</div>
                  <div class="slot-content"></div>
                  <div class="slot-label">增益</div>
                </div>
              </div>
            </div>

            <div class="owned-skills-section">
              <h3>拥有的技能</h3>
              <div class="owned-skills-list">
                <!-- 技能列表将动态生成 -->
              </div>
            </div>
          </div>

          <div class="healing-tab-content" data-content="research">
            <div class="research-placeholder">
              <p>研制功能开发中...</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    // 标签切换
    const tabs = this.container.querySelectorAll('.healing-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const tabName = target.getAttribute('data-tab') as 'skills' | 'research';
        this.switchTab(tabName);
      });
    });

    // 技能槽位点击
    const skillSlots = this.container.querySelectorAll('.skill-slot');
    skillSlots.forEach(slot => {
      slot.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const slotIndex = parseInt(target.getAttribute('data-slot') || '0');
        this.handleSkillSlotClick(slotIndex);
      });
    });
  }

  /**
   * 切换标签
   */
  private switchTab(tabName: 'skills' | 'research'): void {
    // 更新标签状态
    const tabs = this.container.querySelectorAll('.healing-tab');
    tabs.forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === tabName);
    });

    // 更新内容显示
    const contents = this.container.querySelectorAll('.healing-tab-content');
    contents.forEach(content => {
      content.classList.toggle('active', content.getAttribute('data-content') === tabName);
    });
  }

  /**
   * 处理技能槽位点击
   */
  private handleSkillSlotClick(slotIndex: number): void {
    // 发送技能槽位激活事件
    this.eventSystem.emit(GameEvents.HEALING_SKILL_ACTIVATED, { slotIndex });
  }

  /**
   * 更新技能槽位显示
   */
  public updateSkillSlots(skillSlots: IHealingSkillSlot[]): void {
    skillSlots.forEach(slot => {
      const slotElement = this.container.querySelector(`[data-slot="${slot.index}"]`);
      if (!slotElement) return;

      const slotContent = slotElement.querySelector('.slot-content') as HTMLElement;

      if (slot.skill) {
        slotContent.innerHTML = `
          <div class="skill-info">
            <div class="skill-name">${slot.skill.name}</div>
            <div class="skill-mana">${slot.skill.manaCost}%</div>
            ${slot.skill.currentCooldown > 0 ?
              `<div class="skill-cooldown">${Math.ceil(slot.skill.currentCooldown)}s</div>` :
              ''
            }
          </div>
        `;

        // 更新状态样式
        slotElement.classList.toggle('active', slot.isActive);
        slotElement.classList.toggle('on-cooldown', slot.skill.currentCooldown > 0);
      } else {
        slotContent.innerHTML = '<div class="empty-slot">空</div>';
        slotElement.classList.remove('active', 'on-cooldown');
      }
    });
  }

  /**
   * 更新拥有的技能列表
   */
  public updateOwnedSkills(skills: IHealingSkill[]): void {
    const skillsList = this.container.querySelector('.owned-skills-list') as HTMLElement;
    if (!skillsList) return;

    skillsList.innerHTML = skills.map(skill => `
      <div class="owned-skill-item ${skill.isEquipped ? 'equipped' : ''}" data-skill-id="${skill.id}">
        <div class="skill-header">
          <div class="skill-name">${skill.name}</div>
          <div class="skill-slot-indicator">槽${skill.slotIndex}</div>
        </div>
        <div class="skill-description">${skill.description}</div>
        <div class="skill-stats">
          <span class="skill-mana">魔法: ${skill.manaCost}%</span>
          <span class="skill-cooldown">冷却: ${skill.cooldown}s</span>
        </div>
        <div class="skill-effect">${skill.effect}</div>
      </div>
    `).join('');
  }

  /**
   * 显示界面
   */
  public show(): void {
    this.container.style.display = 'block';
  }

  /**
   * 隐藏界面
   */
  public hide(): void {
    this.container.style.display = 'none';
  }

  /**
   * 更新界面
   */
  public update(skillSlots: IHealingSkillSlot[], skills: IHealingSkill[]): void {
    this.updateSkillSlots(skillSlots);
    this.updateOwnedSkills(skills);
  }
}
