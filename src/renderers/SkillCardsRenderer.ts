/**
 * 技能卡渲染器
 * 负责渲染技能卡片状态
 */
export class SkillCardsRenderer {
  private elements: {
    skillCards: NodeListOf<HTMLElement>;
  };
  
  /**
   * 构造函数
   */
  constructor() {
    // 获取UI元素
    this.elements = {
      skillCards: document.querySelectorAll('.skill-card')
    };
  }
  
  /**
   * 更新技能卡状态
   * @param activeIndex 当前激活的技能索引
   */
  public updateSkillCards(activeIndex: number): void {
    // 如果点击的是已激活的技能，不做任何处理
    if (activeIndex === 0 && this.elements.skillCards[activeIndex].classList.contains('active')) {
      return;
    }
    
    // 更新技能卡状态
    this.elements.skillCards.forEach(card => {
      card.classList.remove('active');
      card.classList.remove('next');
    });
    
    const activeCard = this.elements.skillCards[activeIndex];
    activeCard.classList.add('active');
    
    // 如果有下一个卡，标记为next
    if (activeIndex + 1 < this.elements.skillCards.length && !this.elements.skillCards[activeIndex + 1].classList.contains('deck')) {
      this.elements.skillCards[activeIndex + 1].classList.add('next');
    }
  }
} 