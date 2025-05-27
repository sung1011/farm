import { EventSystem } from '../systems/EventSystem';
import { HealingSystemUI } from '../ui/components/HealingSystemUI';
import { IHealingSkillSlot, IHealingSkill } from '../types/index';

/**
 * 治疗面板渲染器
 * 负责渲染治疗系统主界面
 */
export class HealingPanelRenderer {
  private eventSystem: EventSystem;
  private healingUI: HealingSystemUI | null = null;
  private panelElement: HTMLElement | null = null;

  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;
    this.initialize();
  }

  /**
   * 初始化渲染器
   */
  private initialize(): void {
    this.findOrCreatePanel();
    if (this.panelElement) {
      // 找到rescue-panel容器
      const rescuePanel = this.panelElement.querySelector('.rescue-panel') as HTMLElement;
      if (rescuePanel) {
        this.healingUI = new HealingSystemUI(rescuePanel, this.eventSystem);
      } else {
        console.error('HealingPanelRenderer: 找不到rescue-panel容器');
      }
    }
  }

  /**
   * 查找或创建治疗面板
   */
  private findOrCreatePanel(): void {
    // 查找现有的治疗面板
    this.panelElement = document.querySelector('#rescuePanel') as HTMLElement;

    if (!this.panelElement) {
      // 如果不存在，创建新的面板
      this.panelElement = document.createElement('div');
      this.panelElement.className = 'side-panel';
      this.panelElement.id = 'rescuePanel';
      this.panelElement.innerHTML = `
        <h2 class="panel-title">治疗技能</h2>
        <div class="rescue-panel">
          <!-- 内容将由HealingSystemUI组件填充 -->
        </div>
      `;
      document.body.appendChild(this.panelElement);
    }

    // 确保面板初始状态为隐藏
    this.panelElement.classList.remove('show');
  }

  /**
   * 显示治疗面板
   */
  public show(): void {
    if (this.panelElement) {
      this.panelElement.classList.add('show');
    }
    if (this.healingUI) {
      this.healingUI.show();
    }
  }

  /**
   * 隐藏治疗面板
   */
  public hide(): void {
    if (this.panelElement) {
      this.panelElement.classList.remove('show');
    }
    if (this.healingUI) {
      this.healingUI.hide();
    }
  }

  /**
   * 更新治疗面板
   */
  public update(skillSlots: IHealingSkillSlot[], skills: IHealingSkill[]): void {
    if (this.healingUI) {
      this.healingUI.update(skillSlots, skills);
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    // 治疗面板的渲染由HealingSystemUI组件处理
    // 这里可以添加额外的渲染逻辑
  }
}
