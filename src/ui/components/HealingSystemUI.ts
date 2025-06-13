import { EventSystem } from '../../systems/EventSystem';
import { GameEvents } from '../../constants/EventConstants';
import { IHealingSkill, IHealingSkillSlot } from '../../types/index';
import { getSkillsBySlot, getSkillById, getSlotName } from '../../data/healingSkillsData';

/**
 * 治疗系统UI组件
 * 负责治疗系统主界面的渲染和交互
 */
export class HealingSystemUI {
  private container: HTMLElement;
  private eventSystem: EventSystem;
  private currentPlayerSkills: string[] = []; // 玩家拥有的技能ID列表
  private isSelectingSkill: boolean = false;
  private selectedSlotIndex: number = 0;

  constructor(container: HTMLElement, eventSystem: EventSystem) {
    this.container = container;
    this.eventSystem = eventSystem;
    this.currentPlayerSkills = []; // 初始化为空数组
    this.isSelectingSkill = false;
    this.selectedSlotIndex = 0;
    this.initialize();
  }

  /**
   * 初始化UI
   */
  private initialize(): void {
    this.createMainInterface();
    this.setupEventListeners();
    
    // 请求玩家拥有的技能列表
    this.eventSystem.emit('healing:request_player_skills', {});
  }

  /**
   * 创建主界面
   */
  private createMainInterface(): void {
    this.container.innerHTML = `
      <div class="healing-system-container">
        <!-- 已装备技能区域 -->
        <div class="equipped-skills-section">
          <h2 class="equipped-skills-title">
            <i data-feather="zap"></i>
            已装备技能
          </h2>
          <div class="equipped-skills-grid">
            <div class="equipped-skill-slot empty" data-slot="1">
              <div class="slot-number">1</div>
              <div class="empty-slot">
                <i data-feather="plus"></i>
                <div>点击装备</div>
                <div style="font-size: 8px; color: #666;">${getSlotName(1)}</div>
              </div>
            </div>
            <div class="equipped-skill-slot empty" data-slot="2">
              <div class="slot-number">2</div>
              <div class="empty-slot">
                <i data-feather="plus"></i>
                <div>点击装备</div>
                <div style="font-size: 8px; color: #666;">${getSlotName(2)}</div>
              </div>
            </div>
            <div class="equipped-skill-slot empty" data-slot="3">
              <div class="slot-number">3</div>
              <div class="empty-slot">
                <i data-feather="plus"></i>
                <div>点击装备</div>
                <div style="font-size: 8px; color: #666;">${getSlotName(3)}</div>
              </div>
            </div>
            <div class="equipped-skill-slot empty" data-slot="4">
              <div class="slot-number">4</div>
              <div class="empty-slot">
                <i data-feather="plus"></i>
                <div>点击装备</div>
                <div style="font-size: 8px; color: #666;">${getSlotName(4)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 技能选择区域 -->
        <div class="skill-selection-section">
          <div class="skill-selection-header">
            <h3 class="selection-title">选择技能 - <span class="selected-slot-info"></span></h3>
            <button class="close-selection-btn">
              <i data-feather="x"></i>
              取消
            </button>
          </div>
          <div class="selection-skills-grid">
            <!-- 动态生成技能选择列表 -->
          </div>
        </div>

        <!-- 所有技能区域 -->
        <div class="all-skills-section">
          <h2 class="all-skills-title">
            <i data-feather="book"></i>
            技能列表
          </h2>
          <div class="skills-by-slot">
            <div class="skill-slot-category" data-slot="1">
              <div class="category-header">
                <h3 class="category-title">
                  <i data-feather="target"></i>
                  槽位1 - ${getSlotName(1)}
                </h3>
                <span class="category-count">0</span>
              </div>
              <div class="category-skills-grid" data-slot="1">
                <!-- 动态生成技能 -->
              </div>
            </div>
            <div class="skill-slot-category" data-slot="2">
              <div class="category-header">
                <h3 class="category-title">
                  <i data-feather="users"></i>
                  槽位2 - ${getSlotName(2)}
                </h3>
                <span class="category-count">0</span>
              </div>
              <div class="category-skills-grid" data-slot="2">
                <!-- 动态生成技能 -->
              </div>
            </div>
            <div class="skill-slot-category" data-slot="3">
              <div class="category-header">
                <h3 class="category-title">
                  <i data-feather="shield"></i>
                  槽位3 - ${getSlotName(3)}
                </h3>
                <span class="category-count">0</span>
              </div>
              <div class="category-skills-grid" data-slot="3">
                <!-- 动态生成技能 -->
              </div>
            </div>
            <div class="skill-slot-category" data-slot="4">
              <div class="category-header">
                <h3 class="category-title">
                  <i data-feather="trending-up"></i>
                  槽位4 - ${getSlotName(4)}
                </h3>
                <span class="category-count">0</span>
              </div>
              <div class="category-skills-grid" data-slot="4">
                <!-- 动态生成技能 -->
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // 初始化图标
    this.initializeIcons();
    
    // 渲染所有技能
    this.renderAllSkills();
  }

  /**
   * 设置事件监听
   */
  private setupEventListeners(): void {
    // 技能槽位点击 - 打开技能选择
    const skillSlots = this.container.querySelectorAll('.equipped-skill-slot');
    skillSlots.forEach(slot => {
      slot.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const slotIndex = parseInt(target.getAttribute('data-slot') || '0');
        this.openSkillSelection(slotIndex);
      });
    });

    // 关闭技能选择按钮
    const closeBtn = this.container.querySelector('.close-selection-btn');
    closeBtn?.addEventListener('click', () => {
      this.closeSkillSelection();
    });

    // 技能卡片点击
    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const skillCard = target.closest('.skill-card, .skill-card-simple');

      if (skillCard) {
        const skillId = skillCard.getAttribute('data-skill-id');
        if (skillId) {
          if (this.isSelectingSkill) {
            // 在技能选择区域中点击技能卡片，装备技能
            this.equipSkill(skillId, this.selectedSlotIndex);
          } else {
            // 在技能列表中点击技能卡片，显示详情
            this.showSkillDetailsModal(skillId);
          }
        }
      }
    });

    // 监听玩家拥有技能更新事件
    this.eventSystem.on('healing:player_skills_updated', (data: { ownedSkillIds: string[] }) => {
      console.log('HealingSystemUI: 收到玩家技能更新', data.ownedSkillIds);
      this.setPlayerSkills(data.ownedSkillIds);
    });

    // 监听技能槽位更新事件
    this.eventSystem.on('healing:slots_updated', (data: { skillSlots: IHealingSkillSlot[] }) => {
      console.log('HealingSystemUI: 收到技能槽位更新', data.skillSlots);
      this.updateSkillSlots(data.skillSlots);
      // 重新渲染所有技能以更新装备状态显示
      this.renderAllSkills();
    });
  }

  /**
   * 初始化Feather图标
   */
  private initializeIcons(): void {
    // 如果Feather可用，替换图标
    if (typeof (window as any).feather !== 'undefined') {
      (window as any).feather.replace();
    }
  }

  /**
   * 渲染所有技能
   */
  private renderAllSkills(): void {
    [1, 2, 3, 4].forEach(slotIndex => {
      const skills = getSkillsBySlot(slotIndex);
      const skillsGrid = this.container.querySelector(`.category-skills-grid[data-slot="${slotIndex}"]`);
      const categoryCount = this.container.querySelector(`.skill-slot-category[data-slot="${slotIndex}"] .category-count`);
      
      if (skillsGrid) {
        skillsGrid.innerHTML = skills.map(skill => this.createSkillCard(skill)).join('');
      }
      
      if (categoryCount) {
        categoryCount.textContent = skills.length.toString();
      }
    });
    
    // 初始化图标
    this.initializeIcons();
  }

  /**
   * 创建技能卡片HTML - 简化版，只显示名称和图标
   */
  private createSkillCard(skill: IHealingSkill): string {
    const isOwned = this.currentPlayerSkills.includes(skill.id.toString());
    const isEquipped = skill.isEquipped;
    
    return `
      <div class="skill-card-simple ${!isOwned ? 'disabled' : ''} ${isEquipped ? 'equipped' : ''}" 
           data-skill-id="${skill.id}">
        <div class="skill-icon-wrapper">
          <div class="skill-icon" data-skill-id="${skill.id}">
            <i data-feather="${this.getSkillIcon(skill)}"></i>
          </div>
          ${!isOwned ? '<div class="skill-locked-overlay">未拥有</div>' : ''}
        </div>
        <div class="skill-name">${skill.name}</div>
      </div>
    `;
  }

  /**
   * 获取技能图标
   */
  private getSkillIcon(skill: IHealingSkill): string {
    // 根据技能类型返回不同的图标
    if (skill.name === '薛定谔状态') return 'hexagon'; // 量子状态的几何图标
    if (skill.name.includes('治疗')) return 'heart';
    if (skill.name.includes('护盾') || skill.name.includes('防护')) return 'shield';
    if (skill.name.includes('群体') || skill.name.includes('全体')) return 'users';
    if (skill.name.includes('快速') || skill.name.includes('瞬间')) return 'zap';
    if (skill.name.includes('持续') || skill.name.includes('恢复')) return 'refresh-cw';
    if (skill.name.includes('强化') || skill.name.includes('增强')) return 'trending-up';
    if (skill.name.includes('净化') || skill.name.includes('清除')) return 'sun';
    return 'plus-circle'; // 默认图标
  }

  /**
   * 打开技能选择界面
   */
  private openSkillSelection(slotIndex: number): void {
    this.isSelectingSkill = true;
    this.selectedSlotIndex = slotIndex;
    
    const selectionSection = this.container.querySelector('.skill-selection-section') as HTMLElement;
    const slotInfo = this.container.querySelector('.selected-slot-info') as HTMLElement;
    const skillsGrid = this.container.querySelector('.selection-skills-grid') as HTMLElement;
    
    if (selectionSection && slotInfo && skillsGrid) {
      // 更新标题
      slotInfo.textContent = `槽位${slotIndex} - ${getSlotName(slotIndex)}`;
      
      // 获取该槽位的技能
      const skills = getSkillsBySlot(slotIndex);
      const ownedSkills = skills.filter(skill => this.currentPlayerSkills.includes(skill.id.toString()));
      
      // 渲染技能选择列表（移除清空槽位选项）
      skillsGrid.innerHTML = ownedSkills.map(skill => this.createSkillCard(skill)).join('');
      
      // 显示选择界面
      selectionSection.classList.add('active');
      selectionSection.scrollIntoView({ behavior: 'smooth' });
      
      // 初始化图标
      this.initializeIcons();
    }
  }

  /**
   * 关闭技能选择界面
   */
  private closeSkillSelection(): void {
    this.isSelectingSkill = false;
    const selectionSection = this.container.querySelector('.skill-selection-section') as HTMLElement;
    if (selectionSection) {
      selectionSection.classList.remove('active');
    }
  }

  /**
   * 显示技能详情弹框
   */
  private showSkillDetailsModal(skillId: string): void {
    const skill = getSkillById(parseInt(skillId));
    if (!skill) return;

    // 创建弹框HTML
    const modalHtml = `
      <div class="skill-detail-modal-overlay">
        <div class="skill-detail-modal">
          <div class="skill-detail-header">
            <div class="skill-detail-icon">
              <i data-feather="${this.getSkillIcon(skill)}"></i>
            </div>
            <div class="skill-detail-title">
              <h3>${skill.name}</h3>
              <div class="skill-detail-type">槽位${skill.slotIndex} - ${getSlotName(skill.slotIndex)}</div>
            </div>
            <button class="skill-detail-close">
              <i data-feather="x"></i>
            </button>
          </div>
          
          <div class="skill-detail-content">
            <div class="skill-detail-description">
              <h4>技能描述</h4>
              <p>${skill.description}</p>
            </div>
            
            <div class="skill-detail-stats">
              <div class="skill-stat">
                <span class="stat-label">法力消耗</span>
                <span class="stat-value">${skill.manaCost}%</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">冷却时间</span>
                <span class="stat-value">${skill.cooldown}秒</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">作用目标</span>
                <span class="stat-value">${this.getTargetTypeName(skill.targetType)}</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">技能效果</span>
                <span class="stat-value">${this.getSkillEffectName(skill.effect)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // 添加弹框到页面
    const modalElement = document.createElement('div');
    modalElement.innerHTML = modalHtml;
    document.body.appendChild(modalElement);

    // 初始化图标
    this.initializeIcons();

    // 添加关闭事件
    const closeBtn = modalElement.querySelector('.skill-detail-close');
    const overlay = modalElement.querySelector('.skill-detail-modal-overlay');
    
    const closeModal = () => {
      document.body.removeChild(modalElement);
    };

    closeBtn?.addEventListener('click', closeModal);
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModal();
      }
    });
  }

  /**
   * 获取目标类型名称
   */
  private getTargetTypeName(targetType: string): string {
    switch (targetType) {
      case 'self': return '自身';
      case 'single_ally': return '单个友军';
      case 'single_enemy': return '单个敌人';
      case 'all_allies': return '所有友军';
      case 'all_enemies': return '所有敌人';
      case 'any_tile': return '任意位置';
      case 'specified_crop': return '指定作物';
      case 'specified_fruit': return '指定果实';
      case 'random_crop': return '随机作物';
      case 'all_crops': return '所有作物';
      case 'area_crops': return '范围内作物';
      case 'nearby_crops': return '附近作物';
      default: return targetType;
    }
  }

  /**
   * 获取技能效果的友好显示名称
   */
  private getSkillEffectName(effect: string): string {
    if (effect.startsWith('heal:')) {
      const amount = effect.split(':')[1];
      return `恢复${amount}点生命值`;
    }
    if (effect.startsWith('nature_force:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const count = parts[2];
      return `随机${count}个作物各恢复${amount}最大生命值`;
    }
    if (effect.startsWith('heal_with_debuff:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const duration = parts[2];
      return `恢复${amount}点生命值，产生${duration}秒虚弱状态`;
    }
    if (effect.startsWith('life_drain:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const range = parts[2];
      return `从范围${range}内每个作物汲取${amount}点生命值转移给目标`;
    }
    if (effect.startsWith('fruit_heal:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const range = parts[2];
      return `消耗果实，范围${range}内恢复${amount}点生命值`;
    }
    if (effect.startsWith('heal_gamble:')) {
      const parts = effect.split(':');
      const healAmount = parts[1];
      const damageAmount = parts[2];
      return `50%几率治疗${healAmount}点，50%几率治疗${damageAmount}点生命值`;
    }
    if (effect.startsWith('chain_heal:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const count = parts[2];
      return `治疗链：${count}个目标各恢复${amount}点生命值`;
    }
    if (effect.startsWith('comfort:')) {
      const duration = effect.split(':')[1];
      return `${duration}秒内免疫野兽攻击`;
    }
    if (effect.startsWith('heal_rain:')) {
      const parts = effect.split(':');
      const amount = parts[1];
      const range = parts[2];
      const duration = parts[3];
      return `范围${range}内持续${duration}秒每秒恢复${amount}点生命值`;
    }
    if (effect === 'life_share:all') {
      return `分享所有作物的生命值，使其均衡为平均值`;
    }
    if (effect.startsWith('chain_reaction_buff:')) {
      const parts = effect.split(':');
      const percentage = parts[1];
      const duration = parts[2];
      return `${duration}秒内受到治疗时，${percentage}%治疗量分配给随机作物`;
    }
    if (effect.startsWith('life_spring:')) {
      const parts = effect.split(':');
      const percentage = parts[1];
      const interval = parts[2];
      const duration = parts[3];
      return `创造治疗泉水，每${interval}秒为随机作物恢复${percentage}最大生命值，持续${duration}秒`;
    }
    if (effect.startsWith('mana_efficiency:')) {
      const parts = effect.split(':');
      const percentage = parts[1];
      const duration = parts[2];
      return `${duration}秒内使用任何技能只消耗其原本魔法消耗的${percentage}%`;
    }
    return effect; // 如果没有匹配的格式，返回原始值
  }

  /**
   * 更新技能槽位显示
   */
  public updateSkillSlots(skillSlots: IHealingSkillSlot[]): void {
    skillSlots.forEach(slot => {
      const slotElement = this.container.querySelector(`.equipped-skill-slot[data-slot="${slot.index}"]`);
      if (!slotElement) return;

      if (slot.skill) {
        slotElement.innerHTML = `
          <div class="slot-number">${slot.index}</div>
          <div class="skill-icon">
            <i data-feather="${this.getSkillIcon(slot.skill)}"></i>
          </div>
          <div class="skill-name">${slot.skill.name}</div>
          ${slot.skill.currentCooldown > 0 ?
            `<div class="cooldown-overlay">
              <div class="cooldown-text">${Math.ceil(slot.skill.currentCooldown)}s</div>
            </div>` :
            ''
          }
        `;

        // 更新状态样式
        slotElement.classList.remove('empty');
        slotElement.classList.toggle('active', slot.isActive);
        slotElement.classList.toggle('on-cooldown', slot.skill.currentCooldown > 0);
      } else {
        slotElement.innerHTML = `
          <div class="slot-number">${slot.index}</div>
          <div class="empty-slot">
            <i data-feather="plus"></i>
            <div>点击装备</div>
            <div style="font-size: 8px; color: #666;">${getSlotName(slot.index)}</div>
          </div>
        `;
        slotElement.classList.add('empty');
        slotElement.classList.remove('active', 'on-cooldown');
      }
    });

    // 刷新图标
    this.initializeIcons();
  }

  /**
   * 设置玩家拥有的技能
   */
  public setPlayerSkills(skillIds: string[]): void {
    this.currentPlayerSkills = skillIds;
    this.renderAllSkills();
  }

  /**
   * 更新拥有的技能列表（保持兼容性）
   */
  public updateOwnedSkills(skills: IHealingSkill[]): void {
    // 从技能列表中提取玩家拥有的技能ID
    const ownedSkillIds = skills.filter(skill => skill.isEquipped || 
      this.currentPlayerSkills.includes(skill.id.toString())).map(skill => skill.id.toString());
    this.setPlayerSkills(ownedSkillIds);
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

  /**
   * 装备技能
   */
  private equipSkill(skillId: string, slotIndex: number): void {
    // 发送技能装备事件
    this.eventSystem.emit(GameEvents.HEALING_SKILL_EQUIPPED, { 
      slotIndex, 
      skillId: skillId || null
    });
    
    // 关闭选择界面
    this.closeSkillSelection();
  }
}
