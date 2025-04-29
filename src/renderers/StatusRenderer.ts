import { GameState } from '../core/GameState';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 状态渲染器
 * 负责渲染游戏资源状态
 */
export class StatusRenderer {
  private gameState: GameState;
  private elements: {
    manaFill: HTMLElement | null;
    farmerCount: HTMLElement | null;
    waterCount: HTMLElement | null;
    coinCount: HTMLElement | null;
  };
  
  /**
   * 构造函数
   * @param gameState 游戏状态实例
   */
  constructor(gameState: GameState) {
    this.gameState = gameState;
    
    // 获取UI元素
    this.elements = {
      manaFill: document.getElementById(DOMElementId.MANA_FILL),
      farmerCount: document.querySelector('.resource:nth-child(1) span'),
      waterCount: document.querySelector('.resource:nth-child(2) span'),
      coinCount: document.querySelector('.resource:nth-child(3) span')
    };
  }
  
  /**
   * 更新资源显示
   */
  public updateResources(): void {
    // 更新魔力条
    if (this.elements.manaFill) {
      this.elements.manaFill.style.width = (this.gameState.mana / this.gameState.maxMana * 100) + '%';
    }
    
    // 更新资源显示
    if (this.elements.farmerCount) {
      this.elements.farmerCount.textContent = `${this.gameState.getAvailableFarmers()}/${this.gameState.farmers}`;
    }
    
    if (this.elements.waterCount) {
      this.elements.waterCount.textContent = this.gameState.water.toString();
    }
    
    if (this.elements.coinCount) {
      this.elements.coinCount.textContent = this.gameState.coins.toString();
    }
  }
} 