import { EventSystem } from '../../systems/EventSystem';
import { GameEvents } from '../../constants/EventConstants';
import { IHealingSkill, IHealingSkillSlot } from '../../types/index';
import { getSkillsBySlot, getSkillById, getSlotName } from '../../data/healingSkillsData';
import { ILLUSTRATION_ASSETS, getHealingSkillSvg } from '../ArtAssets';

/**
 * 治疗系统主界面组件（森之草药灵愈所）
 * 集成森林草药师立绘横幅、四象灵术装配祭坛与手绘草本技能秘典
 */
export class HealingSystemUI {
  private container: HTMLElement;
  private eventSystem: EventSystem;
  private currentPlayerSkills: string[] = [];
  private isSelectingSkill: boolean = false;
  private selectedSlotIndex: number = 0;

  constructor(container: HTMLElement, eventSystem: EventSystem) {
    this.container = container;
    this.eventSystem = eventSystem;
    this.initialize();
  }

  private initialize(): void {
    this.createMainInterface();
    this.setupEventListeners();
    this.eventSystem.emit('healing:request_player_skills', {});
  }

  private createMainInterface(): void {
    this.container.innerHTML = `
      <div class="healing-system-container">
        <!-- 森林草药灵愈师立绘横幅 -->
        <div class="ghibli-hero-banner" style="margin-bottom: 0;">
          <img class="ghibli-hero-portrait" src="${ILLUSTRATION_ASSETS.healerPortrait}" alt="草药灵愈师立绘" />
          <div class="ghibli-hero-body">
            <span class="ghibli-hero-tag">🌿 森之草药灵愈师 · 艾琳</span>
            <h3 class="ghibli-hero-heading">调和晨露与草本，编织守护果园的四象灵术</h3>
            <p class="ghibli-hero-desc">点击下方 1~4 号灵术祭坛即可更换出战灵术；点击秘典中的任意符文卡可查阅详细消耗与治愈功效。</p>
          </div>
        </div>

        <!-- 已装备技能区域 -->
        <div class="equipped-skills-section">
          <h2 class="equipped-skills-title">
            <span>出战四象灵术槽</span>
            <span class="equipped-skills-hint">点击槽位替换技能</span>
          </h2>
          <div class="equipped-skills-grid">
            ${[1, 2, 3, 4].map(slotIdx => `
              <div class="equipped-skill-slot empty" data-slot="${slotIdx}">
                <div class="slot-number">${slotIdx}</div>
                <div class="skill-icon">${getHealingSkillSvg('', slotIdx)}</div>
                <div class="skill-name">点击装配</div>
                <div class="slot-role-tag">${getSlotName(slotIdx)}系</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 技能选择抽屉 -->
        <div class="skill-selection-section">
          <div class="skill-selection-header">
            <h3 class="selection-title">选择装配灵术 · <span class="selected-slot-info"></span></h3>
            <button class="close-selection-btn" type="button">收起</button>
          </div>
          <div class="selection-skills-grid"></div>
        </div>

        <!-- 全部技能秘典区域 -->
        <div class="all-skills-section">
          <h2 class="all-skills-title">草本灵术秘典全录</h2>
          <div class="skills-by-slot">
            ${[1, 2, 3, 4].map(slotIdx => `
              <div class="skill-slot-category" data-slot="${slotIdx}">
                <div class="category-header">
                  <h3 class="category-title">槽位 ${slotIdx} · ${getSlotName(slotIdx)}灵术</h3>
                  <span class="category-count">0</span>
                </div>
                <div class="category-skills-grid" data-slot="${slotIdx}"></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    this.renderAllSkills();
  }

  private setupEventListeners(): void {
    const skillSlots = this.container.querySelectorAll('.equipped-skill-slot');
    skillSlots.forEach(slot => {
      slot.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const slotIndex = parseInt(target.getAttribute('data-slot') || '0', 10);
        this.openSkillSelection(slotIndex);
      });
    });

    const closeBtn = this.container.querySelector('.close-selection-btn');
    closeBtn?.addEventListener('click', () => {
      this.closeSkillSelection();
    });

    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const skillCard = target.closest('.skill-card-simple');

      if (skillCard) {
        const skillId = skillCard.getAttribute('data-skill-id');
        const inSelectionDrawer = skillCard.closest('.selection-skills-grid') !== null;
        if (skillId) {
          if (this.isSelectingSkill && inSelectionDrawer) {
            this.equipSkill(skillId, this.selectedSlotIndex);
          } else {
            this.showSkillDetailsModal(skillId);
          }
        }
      }
    });

    this.eventSystem.on('healing:player_skills_updated', (data: { ownedSkillIds: string[] }) => {
      this.setPlayerSkills(data.ownedSkillIds);
    });

    this.eventSystem.on('healing:slots_updated', (data: { skillSlots: IHealingSkillSlot[] }) => {
      this.updateSkillSlots(data.skillSlots);
      this.renderAllSkills();
    });
  }

  private renderAllSkills(): void {
    [1, 2, 3, 4].forEach(slotIndex => {
      const skills = getSkillsBySlot(slotIndex);
      const skillsGrid = this.container.querySelector(`.category-skills-grid[data-slot="${slotIndex}"]`);
      const categoryCount = this.container.querySelector(`.skill-slot-category[data-slot="${slotIndex}"] .category-count`);

      if (skillsGrid) {
        skillsGrid.innerHTML = skills.map(skill => this.createSkillCard(skill)).join('');
      }

      if (categoryCount) {
        categoryCount.textContent = `${skills.length} 项`;
      }
    });
  }

  private createSkillCard(skill: IHealingSkill): string {
    const isOwned = this.currentPlayerSkills.includes(skill.id.toString());
    const isEquipped = skill.isEquipped;

    return `
      <div class="skill-card-simple ${!isOwned ? 'disabled' : ''} ${isEquipped ? 'equipped' : ''}"
           data-skill-id="${skill.id}">
        <div class="skill-icon-wrapper">
          <div class="skill-icon" data-skill-id="${skill.id}">
            ${getHealingSkillSvg(skill.name, skill.slotIndex)}
          </div>
          ${!isOwned ? '<div class="skill-locked-overlay">未习得</div>' : ''}
        </div>
        <div class="skill-name">${skill.name}</div>
        <div class="skill-mini-cost">耗灵 ${skill.manaCost}% · ${skill.cooldown}s</div>
      </div>
    `;
  }

  private openSkillSelection(slotIndex: number): void {
    this.isSelectingSkill = true;
    this.selectedSlotIndex = slotIndex;

    this.container.querySelectorAll('.equipped-skill-slot').forEach(el => {
      el.classList.toggle('selected-slot', el.getAttribute('data-slot') === slotIndex.toString());
    });

    const selectionSection = this.container.querySelector('.skill-selection-section') as HTMLElement;
    const slotInfo = this.container.querySelector('.selected-slot-info') as HTMLElement;
    const skillsGrid = this.container.querySelector('.selection-skills-grid') as HTMLElement;

    if (selectionSection && slotInfo && skillsGrid) {
      slotInfo.textContent = `槽位 ${slotIndex}（${getSlotName(slotIndex)}）`;
      const skills = getSkillsBySlot(slotIndex);
      const ownedSkills = skills.filter(skill => this.currentPlayerSkills.includes(skill.id.toString()));

      skillsGrid.innerHTML =
        ownedSkills.length > 0
          ? ownedSkills.map(skill => this.createSkillCard(skill)).join('')
          : '<div style="grid-column:1/-1;text-align:center;color:#7D6C5E;font-size:12px;padding:12px;">该槽位暂无已习得的可替换灵术</div>';

      selectionSection.classList.add('active');
      selectionSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  private closeSkillSelection(): void {
    this.isSelectingSkill = false;
    this.container.querySelectorAll('.equipped-skill-slot').forEach(el => el.classList.remove('selected-slot'));
    const selectionSection = this.container.querySelector('.skill-selection-section') as HTMLElement;
    if (selectionSection) {
      selectionSection.classList.remove('active');
    }
  }

  private showSkillDetailsModal(skillId: string): void {
    const skill = getSkillById(parseInt(skillId, 10));
    if (!skill) return;

    const isOwned = this.currentPlayerSkills.includes(skill.id.toString());
    const isEquipped = Boolean(skill.isEquipped);

    const modalElement = document.createElement('div');
    modalElement.innerHTML = `
      <div class="skill-detail-modal-overlay">
        <div class="skill-detail-modal">
          <div class="skill-detail-header">
            <div class="skill-detail-icon">
              ${getHealingSkillSvg(skill.name, skill.slotIndex)}
            </div>
            <div class="skill-detail-title">
              <h3>${skill.name}</h3>
              <div class="skill-detail-type">槽位 ${skill.slotIndex} · ${getSlotName(skill.slotIndex)}系灵术</div>
            </div>
            <button class="skill-detail-close" type="button" aria-label="关闭">×</button>
          </div>

          <div class="skill-detail-content">
            <div class="skill-detail-description">
              <h4>秘典释义</h4>
              <p>${skill.description}</p>
            </div>

            <div class="skill-detail-stats">
              <div class="skill-stat">
                <span class="stat-label">灵力消耗</span>
                <span class="stat-value">${skill.manaCost} 点</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">调息冷却</span>
                <span class="stat-value">${skill.cooldown} 秒</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">施术目标</span>
                <span class="stat-value">${this.getTargetTypeName(skill.targetType)}</span>
              </div>
              <div class="skill-stat">
                <span class="stat-label">灵术效能</span>
                <span class="stat-value">${this.getSkillEffectName(skill.effect)}</span>
              </div>
            </div>

            <div class="skill-detail-actions">
              <button
                class="skill-detail-equip-btn"
                type="button"
                ${!isOwned || isEquipped ? 'disabled' : ''}
              >
                ${
                  isEquipped
                    ? `✓ 已装配在槽位 ${skill.slotIndex}`
                    : isOwned
                    ? `✦ 装配至槽位 ${skill.slotIndex}（${getSlotName(skill.slotIndex)}）`
                    : '尚未习得此灵术'
                }
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modalElement);

    const closeBtn = modalElement.querySelector('.skill-detail-close');
    const equipBtn = modalElement.querySelector('.skill-detail-equip-btn');
    const overlay = modalElement.querySelector('.skill-detail-modal-overlay');
    const closeModal = () => {
      if (document.body.contains(modalElement)) {
        document.body.removeChild(modalElement);
      }
    };

    closeBtn?.addEventListener('click', closeModal);
    equipBtn?.addEventListener('click', () => {
      if (isOwned && !isEquipped) {
        this.equipSkill(skill.id.toString(), skill.slotIndex);
        closeModal();
      }
    });
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
  }

  private getTargetTypeName(targetType: string): string {
    const map: Record<string, string> = {
      self: '自身',
      single_ally: '单个友方',
      single_enemy: '单个异兽',
      all_allies: '全体友方',
      all_enemies: '全体异兽',
      any_tile: '任意田垄',
      specified_crop: '指定作物',
      specified_fruit: '指定成熟仙果',
      specified_empty: '指定空白泥垄',
      specified_weed: '指定杂草泥垄',
      specified_beast: '指定场内异兽',
      random_crop: '随机场内作物',
      random_beast: '随机场内异兽',
      random_weed: '随机杂草地块',
      all_crops: '全田所有作物',
      area_crops: '范围作物',
      nearby_crops: '邻近作物',
      no_target: '全田即时生效'
    };
    return map[targetType] || '沙盘目标';
  }

  private getSkillEffectName(effect: string): string {
    const parts = effect.split(':');
    const head = parts[0];
    const cleanPct = (v?: string) => (v ? v.replace(/%/g, '') : '');
    switch (head) {
      case 'heal':
        return `恢复 ${parts[1]} 点生命`;
      case 'nature_force':
        return `随机 ${parts[2]} 株作物恢复 ${cleanPct(parts[1])}% 生命`;
      case 'heal_with_debuff':
      case 'emergency_heal':
        return `急疗恢复 ${parts[1]} 点生命`;
      case 'life_drain':
        return `汲取周围 ${parts[2]} 格各 ${parts[1]} 生命汇聚目标`;
      case 'fruit_heal':
        return `转化仙果，周围 ${parts[2]} 格恢复 ${parts[1]} 生命`;
      case 'heal_gamble':
        return `50% 大吉 +${parts[1]} / 50% 保底 +${parts[2]}`;
      case 'murphy_law':
        return `${parts[2]}s 内承伤补偿恢复 ${parts[1]}%`;
      case 'chain_heal':
      case 'heal_chain':
        return `最多弹射 ${parts[2]} 株作物各 +${parts[1]} 生命`;
      case 'life_share':
        return '均衡并提升全田作物生命';
      case 'chain_reaction_buff':
        return `${parts[2]}s 内治疗量 ${parts[1]}% 连锁传导`;
      case 'explosion':
      case 'elemental_explosion':
        return `菱形 ${parts[2]} 格治愈作物/震退异兽 (${parts[1]})`;
      case 'sacrifice':
      case 'life_sacrifice':
        return '献祭单株作物，全田共享其生机';
      case 'fusion':
      case 'elemental_fusion':
        return '融合邻格灵气，大幅突破生命上限';
      case 'dice':
      case 'fate_dice':
        return '掷出 1~6 点触发阶梯神迹治愈';
      case 'quantum_entangle':
      case 'quantum_entanglement':
        return `缔结量子共振，共享 ${parts[1] || 40}% 治疗余波`;
      case 'quantum_leap':
        return `瞬移生机波峰，点亮多株作物 (+${parts[1] || 40})`;
      case 'comfort':
      case 'pacify':
      case 'debuff_attack':
        return `安抚异兽 ${parts[2] || parts[1]}s，攻击 -${parts[1]}% 并增好感`;
      case 'enrage':
      case 'buff_attack':
        return `${parts[2]}s 内激发斗志，攻击 +${parts[1]}%`;
      case 'curse':
      case 'chaos_curse':
        return `削弱随机异兽 ${parts[1]}% 威力 (${parts[2]}s)`;
      case 'tame_ally':
      case 'tame_beast':
        return `感化异兽 ${parts[1] || 5}s 助战清理杂草并增好感`;
      case 'purify':
      case 'purify_rage':
        return '平息异兽怒火，驱散负面并增进好感';
      case 'weed_to_crop':
      case 'weed_transform':
        return '点草成苗，将杂草炼化为新生作物';
      case 'matter_reconstruct':
      case 'matter_reconstruction':
        return `重组周围 ${parts[2] || 1} 格物质，范围恢复 +${parts[1] || 30}`;
      case 'time_pause':
        return `凝滞时空 ${parts[1] || 5}s，冻结异兽行动`;
      case 'dimension_gate':
        return '开启维度门将异兽迁跃至远端空地';
      case 'fourth_wall':
        return `赋予维度闪避圣盾 (${parts[2] || 10}s)`;
      case 'schrodinger_state':
        return `${parts[2]}s 量子叠加态，每 2s 持续 +${parts[1]}`;
      case 'life_spring':
        return `石砌涌泉每 ${parts[2]}s 恢复 ${cleanPct(parts[1])}% (${parts[3]}s)`;
      case 'heal_rain':
      case 'heal_area_over_time':
        return `甘霖云幕持续 ${parts[3]}s 滋养菱形 ${parts[2]} 格 (+${parts[1]})`;
      case 'shield':
      case 'shield_barrier':
        return `全田作物披挂金晶圣盾 (${parts[2] || parts[1] || 20}s)`;
      case 'time_accel':
      case 'time_acceleration':
        return `${parts[2] || parts[1] || 10}s 内全田作物生长倍增`;
      case 'fertilizer':
      case 'magic_fertilizer':
        return `铭刻黄金沃土，下株作物上限 +${parts[1] || 50}%`;
      case 'nature_blessing':
        return `随机 ${parts[1] || 3} 株作物获圣盾与甘露 (${parts[2] || 15}s)`;
      case 'thorns':
      case 'thorns_effect':
        return `披挂翡翠反伤荆棘护环 (${parts[2] || parts[1] || 12}s)`;
      case 'time_capsule':
        return `${parts[1] || 10}s 后回溯守护并恢复饱满生机`;
      case 'time_rewind':
        return '回溯全田时光，集体恢复饱满生机';
      case 'mana_efficiency':
        return `${parts[2]}s 内全技能灵力消耗减免 ${parts[1]}%`;
      case 'chaos_heal':
        return '混沌洪流席卷全田，触发随机洗礼';
      case 'rapid_cooldown':
      case 'skill_reset':
        return '雷霆灌注，立即重置其余技能冷却';
      case 'luck_twist':
        return '强化后续施法，获得高额治疗增幅';
      case 'entropy_reversal':
        return `逆转熵增，批量净化 ${parts[1] || 3} 处杂草并赠良种`;
      default:
        return '施展森之草本秘术守护沙盘';
    }
  }

  public updateSkillSlots(skillSlots: IHealingSkillSlot[]): void {
    skillSlots.forEach(slot => {
      const slotElement = this.container.querySelector(`.equipped-skill-slot[data-slot="${slot.index}"]`);
      if (!slotElement) return;

      if (slot.skill) {
        slotElement.innerHTML = `
          <div class="slot-number">${slot.index}</div>
          <div class="skill-icon">${getHealingSkillSvg(slot.skill.name, slot.index)}</div>
          <div class="skill-name">${slot.skill.name}</div>
          <div class="slot-role-tag">耗灵 ${slot.skill.manaCost}%</div>
        `;
        slotElement.classList.remove('empty');
        slotElement.classList.toggle('active', slot.isActive);
      } else {
        slotElement.innerHTML = `
          <div class="slot-number">${slot.index}</div>
          <div class="skill-icon">${getHealingSkillSvg('', slot.index)}</div>
          <div class="skill-name">点击装配</div>
          <div class="slot-role-tag">${getSlotName(slot.index)}系</div>
        `;
        slotElement.classList.add('empty');
        slotElement.classList.remove('active');
      }
    });
  }

  public setPlayerSkills(skillIds: string[]): void {
    this.currentPlayerSkills = skillIds;
    this.renderAllSkills();
  }

  public updateOwnedSkills(skills: IHealingSkill[]): void {
    const ownedSkillIds = skills
      .filter(skill => skill.isEquipped || this.currentPlayerSkills.includes(skill.id.toString()))
      .map(skill => skill.id.toString());
    this.setPlayerSkills(ownedSkillIds);
  }

  public show(): void {
    this.container.style.display = 'block';
  }

  public hide(): void {
    this.container.style.display = 'none';
  }

  public update(skillSlots: IHealingSkillSlot[], skills: IHealingSkill[]): void {
    this.updateSkillSlots(skillSlots);
    this.updateOwnedSkills(skills);
  }

  private equipSkill(skillId: string, slotIndex: number): void {
    this.eventSystem.emit(GameEvents.HEALING_SKILL_EQUIPPED, {
      slotIndex,
      skillId: skillId || null
    });
    this.closeSkillSelection();
  }
}
