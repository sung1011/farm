import { GameState } from '../core/GameState';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents, UIEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 技能栏渲染器
 * 负责渲染游戏底部的技能栏和魔力条
 */
export class SkillBarRenderer {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private skillBarElement: HTMLElement | null = null;
  private manaBarElement: HTMLElement | null = null;
  private manaFillElement: HTMLElement | null = null;

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   */
  constructor(gameState: GameState, eventSystem: EventSystem) {
    this.gameState = gameState;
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
    // 获取主容器
    const mainContent = document.querySelector('.main-content');
    if (!mainContent) {
      console.error('找不到主内容区域元素');
      return;
    }

    // 创建技能栏
    this.skillBarElement = document.createElement('div');
    this.skillBarElement.className = 'skill-bar';
    this.skillBarElement.id = DOMElementId.SKILL_BAR;

    // 构建技能栏内容
    this.skillBarElement.innerHTML = `
      <div class="skill-card active" style="background-image: url('data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'100\\' height=\\'140\\' viewBox=\\'0 0 100 140\\'%3E%3Crect width=\\'100\\' height=\\'140\\' fill=\\'%23ef4444\\'/%3E%3Ccircle cx=\\'50\\' cy=\\'50\\' r=\\'30\\' fill=\\'%23fff\\'/%3E%3Cpath d=\\'M30,50 L70,50 M50,30 L50,70\\' stroke=\\'%23ef4444\\' stroke-width=\\'8\\' stroke-linecap=\\'round\\'/%3E%3Ctext x=\\'50\\' y=\\'120\\' text-anchor=\\'middle\\' fill=\\'%23fff\\' font-size=\\'14\\'>生命涌动</text%3E%3C/svg%3E');"></div>
      <div class="skill-card next" style="background-image: url('data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'100\\' height=\\'140\\' viewBox=\\'0 0 100 140\\'%3E%3Crect width=\\'100\\' height=\\'140\\' fill=\\'%233b82f6\\'/%3E%3Cpath d=\\'M30,40 Q50,20 70,40 M30,60 Q50,80 70,60\\' stroke=\\'%23fff\\' stroke-width=\\'6\\' stroke-linecap=\\'round\\' fill=\\'none\\'/%3E%3Ctext x=\\'50\\' y=\\'120\\' text-anchor=\\'middle\\' fill=\\'%23fff\\' font-size=\\'12\\'>生命之雨</text%3E%3C/svg%3E');"></div>
      <div class="skill-card deck"></div>
      <div class="skill-card deck"></div>
      <div class="skill-card deck"></div>
    `;

    // 创建魔力条
    this.manaBarElement = document.createElement('div');
    this.manaBarElement.className = 'mana-bar';
    this.manaBarElement.id = DOMElementId.MANA_BAR;
    
    this.manaFillElement = document.createElement('div');
    this.manaFillElement.className = 'mana-fill';
    this.manaFillElement.id = DOMElementId.MANA_FILL;
    this.manaBarElement.appendChild(this.manaFillElement);

    // 将元素添加到主容器中
    mainContent.appendChild(this.skillBarElement);
    mainContent.appendChild(this.manaBarElement);

    // 添加技能卡点击事件
    const skillCards = this.skillBarElement.querySelectorAll('.skill-card');
    skillCards.forEach((card, index) => {
      if (!card.classList.contains('deck')) {
        card.addEventListener('click', () => {
          this.activateSkill(index);
        });
      }
    });

    // 初始渲染
    this.update();
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听魔力变化事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.update();
    });

    // 监听技能使用事件
    this.eventSystem.on(UIEvents.SKILL_USED, () => {
      this.update();
    });
  }

  /**
   * 激活技能
   * @param index 技能索引
   */
  private activateSkill(index: number): void {
    // 检查魔力是否足够
    if (this.gameState.mana < 3) {
      // 显示魔力不足提示
      const card = this.skillBarElement?.querySelectorAll('.skill-card')[index];
      if (card) {
        this.showTooltip(card as HTMLElement, '魔力不足');
      }
      return;
    }

    // 使用技能
    this.gameState.updateMana(-3);
    
    // 触发技能使用事件
    this.eventSystem.emit(UIEvents.SKILL_USED, { skillIndex: index });
    
    // 更新UI
    this.update();
  }

  /**
   * 显示提示
   * @param element 元素
   * @param message 消息
   */
  private showTooltip(element: HTMLElement, message: string): void {
    // 创建提示元素
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = message;
    
    // 定位提示
    const rect = element.getBoundingClientRect();
    tooltip.style.top = `${rect.top - 30}px`;
    tooltip.style.left = `${rect.left + rect.width / 2}px`;
    
    // 添加到文档
    document.body.appendChild(tooltip);
    
    // 淡出动画
    setTimeout(() => {
      tooltip.style.opacity = '0';
      setTimeout(() => {
        document.body.removeChild(tooltip);
      }, 500);
    }, 1500);
  }

  /**
   * 更新技能栏和魔力条显示
   */
  public update(): void {
    // 更新魔力条
    if (this.manaFillElement) {
      const manaPercentage = (this.gameState.mana / this.gameState.maxMana) * 100;
      this.manaFillElement.style.width = `${manaPercentage}%`;
    }

    // 更新技能卡状态
    if (this.skillBarElement) {
      const skillCards = this.skillBarElement.querySelectorAll('.skill-card');
      
      // 检查魔力是否足够使用技能
      const hasSufficientMana = this.gameState.mana >= 3;
      
      // 更新激活状态
      skillCards.forEach((card, index) => {
        if (!card.classList.contains('deck')) {
          if (!hasSufficientMana) {
            card.classList.add('disabled');
          } else {
            card.classList.remove('disabled');
          }
        }
      });
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    this.update();
  }
} 