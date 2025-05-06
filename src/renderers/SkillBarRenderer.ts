import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 技能栏渲染器
 * 负责渲染底部上方的水平技能栏
 */
export class SkillBarRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private skillBarElement: HTMLElement | null = null;
  private activeSkill: string | null = null;
  private skillCards: HTMLElement[] = [];

  /**
   * 构造函数
   * @param store 游戏状态存储
   * @param eventSystem 事件系统
   */
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    // 在document加载完成后初始化DOM
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    // 设置事件监听器
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    console.log('SkillBarRenderer: 初始化DOM');
    
    // 尝试获取已存在的技能栏，如果不存在则创建新的
    this.skillBarElement = document.querySelector('.skill-bar-horizontal');
    if (!this.skillBarElement) {
      console.log('SkillBarRenderer: 创建新的技能栏');
      
      // 获取底部导航栏，用于在其前面插入技能栏
      const bottomNav = document.querySelector('.bottom-nav');
      if (!bottomNav) {
        console.error('找不到底部导航栏');
        return;
      }

      // 创建水平技能栏
      this.skillBarElement = document.createElement('div');
      this.skillBarElement.className = 'skill-bar-horizontal ghibli-shadow';
      this.skillBarElement.id = DOMElementId.SKILL_BAR_HORIZONTAL;

      // 在底部导航栏前插入技能栏
      bottomNav.parentNode?.insertBefore(this.skillBarElement, bottomNav);
      
      console.log('SkillBarRenderer: 技能栏已添加到文档');

      // 创建技能卡
      this.createSkillCards();
    } else {
      console.log('SkillBarRenderer: 技能栏已存在，更新内容');
      
      // 清空现有技能栏
      this.skillBarElement.innerHTML = '';
      // 重新创建技能卡
      this.createSkillCards();
    }

    // 初始渲染
    this.update();
  }

  /**
   * 创建技能卡
   */
  private createSkillCards(): void {
    if (!this.skillBarElement) return;

    const skills = [
      { type: 'water', icon: '💧' },
      { type: 'harvest', icon: '🌾' },
      { type: 'special', icon: '✨' }
    ];

    this.skillCards = [];

    skills.forEach(skill => {
      const skillCard = document.createElement('div');
      skillCard.className = 'skill-card ghibli-shadow';
      skillCard.setAttribute('data-skill', skill.type);
      skillCard.textContent = skill.icon;
      
      // 添加点击事件
      skillCard.addEventListener('click', () => {
        this.activateSkill(skill.type);
      });
      
      this.skillBarElement?.appendChild(skillCard);
      this.skillCards.push(skillCard);
    });
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听状态变化事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.update();
    });

    // 监听技能使用事件
    this.eventSystem.on(GameEvents.SKILL_USED, () => {
      this.update();
    });
    
    // 监听技能取消事件
    this.eventSystem.on(GameEvents.SKILL_CANCELED, () => {
      this.cancelActiveSkill();
    });
  }

  /**
   * 激活技能
   * @param skillType 技能类型
   */
  private activateSkill(skillType: string): void {
    // 如果是同一个技能，则取消激活
    if (this.activeSkill === skillType) {
      this.cancelActiveSkill();
      return;
    }
    
    // 设置激活的技能
    this.activeSkill = skillType;
    
    // 更新UI状态
    this.skillCards.forEach((card) => {
      const cardSkillType = card.getAttribute('data-skill');
      if (cardSkillType === skillType) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });
    
    // 触发技能激活事件
    this.eventSystem.emit(GameEvents.SKILL_ACTIVATED, { skillType });
  }
  
  /**
   * 取消当前激活的技能
   */
  private cancelActiveSkill(): void {
    this.activeSkill = null;
    
    // 更新UI状态
    this.skillCards.forEach((card) => {
      card.classList.remove('active');
    });
    
    // 触发技能取消事件
    this.eventSystem.emit(GameEvents.SKILL_CANCELED, {});
  }

  /**
   * 更新技能栏显示
   */
  public update(): void {
    // 可以根据游戏状态更新技能卡显示状态
    // 例如禁用某些技能，或显示冷却时间等
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
} 