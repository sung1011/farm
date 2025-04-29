import { GameState } from '../core/GameState';
import { TileType, ItemType } from '../types/index.d';
import { GameEvents } from '../constants/EventConstants';
import { DOMElementId } from '../constants/UIConstants';
import { Crop } from '../entities/Crop';
import { BeastType } from '../types/index.d';

/**
 * UI管理器类
 * 负责管理游戏界面的渲染和交互
 */
export class UIManager {
  private gameState: GameState;
  private elements: {
    plots: NodeListOf<HTMLElement>;
    navButtons: NodeListOf<HTMLElement>;
    manaFill: HTMLElement | null;
    farmerCount: HTMLElement | null;
    waterCount: HTMLElement | null;
    coinCount: HTMLElement | null;
    skillCards: NodeListOf<HTMLElement>;
  };

  /**
   * 构造函数
   * @param gameState 游戏状态实例
   */
  constructor(gameState: GameState) {
    this.gameState = gameState;
    
    // 获取UI元素
    this.elements = {
      plots: document.querySelectorAll('.plot'),
      navButtons: document.querySelectorAll('.nav-btn'),
      manaFill: document.getElementById(DOMElementId.MANA_FILL),
      farmerCount: document.querySelector('.resource:nth-child(1) span'),
      waterCount: document.querySelector('.resource:nth-child(2) span'),
      coinCount: document.querySelector('.resource:nth-child(3) span'),
      skillCards: document.querySelectorAll('.skill-card')
    };
    
    // 初始化UI事件监听
    this.initEventListeners();
    
    // 首次更新UI
    this.updateUI();
  }
  
  /**
   * 初始化事件监听器
   */
  private initEventListeners(): void {
    // 地块点击事件
    this.elements.plots.forEach((plot, index) => {
      plot.addEventListener('click', () => this.handleTileClick(index));
      
      // 触摸反馈效果
      plot.addEventListener('touchstart', function() {
        this.style.transform = 'scale(0.95)';
      });
      
      plot.addEventListener('touchend', function() {
        this.style.transform = 'scale(1)';
      });
    });
    
    // 导航按钮点击事件
    this.elements.navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.querySelector('span')?.textContent || 'farm';
        this.changePage(page);
      });
    });
    
    // 添加技能卡点击事件
    this.elements.skillCards.forEach((card, index) => {
      if (!card.classList.contains('deck')) {
        card.addEventListener('click', () => {
          this.activateSkill(index);
        });
      }
    });
  }
  
  /**
   * 处理地块点击事件
   * @param index 地块索引
   */
  private handleTileClick(index: number): void {
    if (index < 0 || index >= this.gameState.tiles.length) {
      console.warn(`无效的地块索引: ${index}`);
      return;
    }
    
    const tile = this.gameState.tiles[index];
    const plotElement = this.elements.plots[index];
    
    // 根据地块类型执行相应操作
    switch (tile.type) {
      case TileType.WEED:
        this.clearWeed(index, plotElement);
        break;
      case TileType.EMPTY:
        this.plantCrop(index, plotElement);
        break;
      case TileType.GROWING_CROP:
        this.waterCrop(index, plotElement);
        break;
      case TileType.MATURE_CROP:
        this.harvestFruit(index, plotElement);
        break;
      case TileType.ITEM:
        this.interactWithItem(index, plotElement);
        break;
      default:
        console.log('未处理的地块类型:', tile.type);
    }
  }
  
  /**
   * 清理杂草
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private clearWeed(index: number, plotElement: HTMLElement): void {
    // 检查是否有空闲农民
    if (this.gameState.getAvailableFarmers() <= 0) {
      this.showTooltip(plotElement, '没有空闲农民');
      return;
    }
    
    // 添加正在清理的视觉效果
    plotElement.innerHTML = `
      <div class="plot plot-weed">
        <div class="farmer">👨‍🌾</div>
      </div>
    `;
    plotElement.style.opacity = '0.7';
    
    // 使用全局事件系统通知FarmSystem处理地块点击
    const eventSystem = (window as any).game?.events;
    if (eventSystem) {
      eventSystem.emit(GameEvents.TILE_CLICKED, { index });
    }
    
    // 更新UI
    this.updateUI();
  }
  
  /**
   * 种植作物
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private plantCrop(index: number, plotElement: HTMLElement): void {
    // 检查魔力是否足够
    if (this.gameState.mana < 3) {
      this.showTooltip(plotElement, '魔力不足');
      return;
    }
    
    // 消耗魔力
    this.gameState.updateMana(-3);
    
    // 创建新作物
    const crop = new Crop(1, 1); // 品质1，地块等级1
    
    // 添加作物信息
    this.gameState.updateTile(index, {
      crop,
      type: TileType.GROWING_CROP,
      item: null,
      beast: null,
      pet: null,
      effects: [],
      stats: {
        health: 100,
        maxHealth: 100
      }
    });
    
    // 更新地块外观
    plotElement.innerHTML = this.getTileContent(TileType.GROWING_CROP);
    
    // 作物生长
    const growthInterval = setInterval(() => {
      // 获取当前地块的最新状态
      const tile = this.gameState.tiles[index];
      if (!tile || !tile.crop || tile.type !== TileType.GROWING_CROP) {
        clearInterval(growthInterval);
        return;
      }
      
      const fill = plotElement.querySelector('.health-bar-fill');
      if (!fill) {
        clearInterval(growthInterval);
        return;
      }
      
      // 增加生长值
      const newGrowth = Math.min(tile.crop.getGrowthProgress() + 5, 100);
      // 计算x,y坐标
      const cols = this.gameState.farmSize.cols;
      const x = index % cols;
      const y = Math.floor(index / cols);
      this.gameState.setTileGrowth(x, y, newGrowth);
      
      // 更新生长条
      fill.setAttribute('style', `width: ${newGrowth}%`);
      
      // 如果生长完成，更新外观
      if (newGrowth >= 100) {
        clearInterval(growthInterval);
        plotElement.innerHTML = this.getTileContent(TileType.MATURE_CROP);
        this.gameState.changeTileTypeByIndex(index, TileType.MATURE_CROP);
      }
    }, 3000);
    
    this.updateUI();
  }
  
  /**
   * 浇水促进作物生长
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private waterCrop(index: number, plotElement: HTMLElement): void {
    // 检查是否有水
    if (this.gameState.water <= 0) {
      this.showTooltip(plotElement, '没有水了');
      return;
    }
    
    // 检查是否是作物地块
    const tile = this.gameState.tiles[index];
    if (!tile.crop) return;
    
    // 消耗水
    this.gameState.updateWater(-1);
    
    // 计算x,y坐标
    const cols = this.gameState.farmSize.cols;
    const x = index % cols;
    const y = Math.floor(index / cols);
    
    // 增加作物生长度
    const currentGrowth = tile.crop.getGrowthProgress();
    const newGrowth = Math.min(currentGrowth + 5, 100);
    this.gameState.setTileGrowth(x, y, newGrowth);
    
    // 更新生长条
    const healthBar = plotElement.querySelector('.health-bar-fill');
    if (healthBar) {
      healthBar.setAttribute('style', `width: ${newGrowth}%`);
    }
    
    // 特效
    const waterEffect = document.createElement('div');
    waterEffect.className = 'water-effect';
    waterEffect.textContent = '💧';
    waterEffect.style.position = 'absolute';
    waterEffect.style.animation = 'fadeOut 1s forwards';
    plotElement.appendChild(waterEffect);
    
    setTimeout(() => {
      if (plotElement.contains(waterEffect)) {
        plotElement.removeChild(waterEffect);
      }
    }, 1000);
    
    // 如果生长完成，更新外观和状态
    if (newGrowth >= 100) {
      plotElement.innerHTML = this.getTileContent(TileType.MATURE_CROP);
      this.gameState.changeTileTypeByIndex(index, TileType.MATURE_CROP);
    }
    
    this.updateUI();
  }
  
  /**
   * 收获果实
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private harvestFruit(index: number, plotElement: HTMLElement): void {
    // 获得金币
    this.gameState.updateCoins(20);
    
    // 显示收获特效
    const harvestEffect = document.createElement('div');
    harvestEffect.className = 'harvest-effect';
    harvestEffect.textContent = '+20 💰';
    harvestEffect.style.position = 'absolute';
    harvestEffect.style.animation = 'floatUp 1.5s forwards';
    harvestEffect.style.color = '#fbbf24';
    harvestEffect.style.fontWeight = 'bold';
    plotElement.appendChild(harvestEffect);
    
    setTimeout(() => {
      if (plotElement.contains(harvestEffect)) {
        plotElement.removeChild(harvestEffect);
      }
    }, 1500);
    
    // 地块变为空地
    plotElement.innerHTML = this.getTileContent(TileType.EMPTY);
    this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
    
    this.updateUI();
  }
  
  /**
   * 与特殊物品互动
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private interactWithItem(index: number, plotElement: HTMLElement): void {
    // 判断物品类型
    if (plotElement.classList.contains('plot-spring')) {
      this.collectSpring(index, plotElement);
    } else if (plotElement.classList.contains('plot-relic')) {
      this.interactWithRelic(index, plotElement);
    } else if (plotElement.classList.contains('plot-bomb')) {
      // 炸弹地块已经在倒计时，无法点击操作
      this.showTooltip(plotElement, '炸弹正在倒计时...');
    }
  }
  
  /**
   * 收集泉水
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private collectSpring(index: number, plotElement: HTMLElement): void {
    // 获得水
    this.gameState.updateWater(10);
    
    // 显示收集特效
    const springEffect = document.createElement('div');
    springEffect.className = 'spring-effect';
    springEffect.textContent = '+10 💧';
    springEffect.style.position = 'absolute';
    springEffect.style.animation = 'fadeOut 1s forwards';
    springEffect.style.color = '#3b82f6';
    springEffect.style.fontWeight = 'bold';
    plotElement.appendChild(springEffect);
    
    setTimeout(() => {
      if (plotElement.contains(springEffect)) {
        plotElement.removeChild(springEffect);
      }
    }, 1000);
    
    // 计算x,y坐标
    const cols = this.gameState.farmSize.cols;
    const x = index % cols;
    const y = Math.floor(index / cols);
    
    // 地块变为空地
    plotElement.innerHTML = this.getTileContent(TileType.EMPTY);
    this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
    
    this.updateUI();
  }
  
  /**
   * 与遗物互动
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private interactWithRelic(index: number, plotElement: HTMLElement): void {
    // 显示正在探索的提示
    this.showTooltip(plotElement, '正在探索遗物...');
    
    // 10秒后生成Boss (简化版只改变外观)
    setTimeout(() => {
      // 创建一个新的野兽元素
      const boss = document.createElement('div');
      boss.className = 'beast boss';
      boss.textContent = '🐉';
      boss.style.fontSize = '28px';
      boss.style.left = '50%';
      boss.style.top = '50%';
      
      // 添加到游戏区域
      document.querySelector('.main-content')?.appendChild(boss);
      
      // 地块变为空地
      plotElement.innerHTML = this.getTileContent(TileType.EMPTY);
      this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
      
      // 显示Boss出现的提示
      this.showMessage('Boss出现了！准备战斗！');
    }, 3000);
  }
  
  /**
   * 炸弹倒计时
   * @param index 地块索引
   * @param bombElement 炸弹DOM元素
   */
  private startBombCountdown(index: number, bombElement: HTMLElement): void {
    let countdown = 3; // 3秒倒计时
    
    // 显示倒计时
    const countdownElement = document.createElement('div');
    countdownElement.className = 'countdown';
    countdownElement.textContent = countdown.toString();
    countdownElement.style.position = 'absolute';
    countdownElement.style.fontSize = '20px';
    countdownElement.style.fontWeight = 'bold';
    bombElement.appendChild(countdownElement);
    
    // 倒计时定时器
    const timer = setInterval(() => {
      countdown--;
      
      if (countdown <= 0) {
        // 爆炸
        clearInterval(timer);
        bombElement.innerHTML = this.getTileContent(TileType.EMPTY);
        this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
        
        // 爆炸特效
        const explosionEffect = document.createElement('div');
        explosionEffect.className = 'explosion-effect';
        explosionEffect.textContent = '💥';
        explosionEffect.style.position = 'absolute';
        explosionEffect.style.fontSize = '30px';
        explosionEffect.style.animation = 'explosion 1s forwards';
        bombElement.appendChild(explosionEffect);
        
        setTimeout(() => {
          if (bombElement.contains(explosionEffect)) {
            bombElement.removeChild(explosionEffect);
          }
          
          // 清理周围的杂草
          this.clearNearbyWeeds(index, bombElement);
        }, 1000);
      } else {
        // 更新倒计时显示
        countdownElement.textContent = countdown.toString();
      }
    }, 1000);
  }
  
  /**
   * 清理周围杂草
   * @param centerIndex 中心地块索引
   * @param centerElement 中心地块DOM元素
   */
  private clearNearbyWeeds(centerIndex: number, centerElement: HTMLElement): void {
    const { rows, cols } = this.gameState.farmSize;
    
    // 计算地块在网格中的位置
    const row = Math.floor(centerIndex / cols);
    const col = centerIndex % cols;
    
    // 十字形爆炸范围 (中心加上下左右)
    const impactIndices = [
      centerIndex,              // 中心
      centerIndex - cols,       // 上方
      centerIndex + cols,       // 下方
      centerIndex - 1,          // 左侧
      centerIndex + 1           // 右侧
    ];
    
    // 确保索引有效 (不超出边界)
    const validIndices = impactIndices.filter(index => {
      if (index < 0 || index >= rows * cols) return false;
      
      // 检查左右方向是否越过行边界
      const indexRow = Math.floor(index / cols);
      if ((index === centerIndex - 1 && indexRow !== row) || 
          (index === centerIndex + 1 && indexRow !== row)) {
        return false;
      }
      
      return true;
    });
    
    // 清理爆炸范围内的杂草
    validIndices.forEach(index => {
      const tile = this.gameState.tiles[index];
      const plot = this.elements.plots[index];
      
      if (tile && tile.type === TileType.WEED && plot) {
        // 更新状态
        this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
        
        // 更新UI
        plot.innerHTML = this.getTileContent(TileType.EMPTY);
        
        // 爆炸特效
        const smallExplosion = document.createElement('div');
        smallExplosion.className = 'small-explosion';
        smallExplosion.textContent = '✨';
        smallExplosion.style.position = 'absolute';
        smallExplosion.style.animation = 'fadeOut 1s forwards';
        plot.appendChild(smallExplosion);
        
        setTimeout(() => {
          if (plot.contains(smallExplosion)) {
            plot.removeChild(smallExplosion);
          }
        }, 1000);
      }
    });
  }
  
  /**
   * 切换页面
   * @param page 页面名称
   */
  private changePage(page: string): void {
    // 更新游戏状态
    this.gameState.setActivePage(page);
    
    // 更新导航按钮状态
    this.elements.navButtons.forEach(btn => {
      const btnPage = btn.querySelector('span')?.textContent || '';
      if (btnPage === page) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    
    // 实际项目中这里会显示不同的内容面板
    console.log('切换到页面:', page);
  }
  
  /**
   * 激活技能
   * @param index 技能索引
   */
  private activateSkill(index: number): void {
    // 如果点击的是已激活的技能，不做任何处理
    if (index === 0 && this.elements.skillCards[index].classList.contains('active')) {
      return;
    }
    
    // 更新技能卡状态
    this.elements.skillCards.forEach(card => {
      card.classList.remove('active');
      card.classList.remove('next');
    });
    
    const activeCard = this.elements.skillCards[index];
    activeCard.classList.add('active');
    
    // 如果有下一个卡，标记为next
    if (index + 1 < this.elements.skillCards.length && !this.elements.skillCards[index + 1].classList.contains('deck')) {
      this.elements.skillCards[index + 1].classList.add('next');
    }
    
    // 通过事件系统更新游戏状态中的激活技能
    const eventSystem = (window as any).game?.events;
    if (eventSystem) {
      const skillName = activeCard.querySelector('text')?.textContent || '';
      eventSystem.emit('skillActivated', { skillId: index, skillName });
    }
    
    console.log('激活技能:', this.gameState.activeSkill);
  }
  
  /**
   * 显示工具提示
   * @param element 元素
   * @param message 消息
   */
  private showTooltip(element: HTMLElement, message: string): void {
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = message;
    
    // 定位到元素中心
    const rect = element.getBoundingClientRect();
    tooltip.style.left = rect.left + rect.width / 2 + 'px';
    tooltip.style.top = rect.top - 30 + 'px';
    tooltip.style.transform = 'translateX(-50%)';
    
    document.body.appendChild(tooltip);
    
    // 显示提示
    setTimeout(() => {
      tooltip.style.opacity = '1';
    }, 10);
    
    // 2秒后隐藏
    setTimeout(() => {
      tooltip.style.opacity = '0';
      
      // 移除元素
      setTimeout(() => {
        if (document.body.contains(tooltip)) {
          document.body.removeChild(tooltip);
        }
      }, 300);
    }, 2000);
  }
  
  /**
   * 显示全局消息
   * @param message 消息
   */
  private showMessage(message: string): void {
    const messageElement = document.createElement('div');
    messageElement.className = 'global-message';
    messageElement.textContent = message;
    messageElement.style.position = 'fixed';
    messageElement.style.top = '50%';
    messageElement.style.left = '50%';
    messageElement.style.transform = 'translate(-50%, -50%)';
    messageElement.style.backgroundColor = 'rgba(0,0,0,0.8)';
    messageElement.style.color = 'white';
    messageElement.style.padding = '15px 20px';
    messageElement.style.borderRadius = '8px';
    messageElement.style.zIndex = '100';
    messageElement.style.animation = 'fadeInOut 3s forwards';
    
    document.body.appendChild(messageElement);
    
    // 3秒后移除
    setTimeout(() => {
      if (document.body.contains(messageElement)) {
        document.body.removeChild(messageElement);
      }
    }, 3000);
  }
  
  /**
   * 更新UI
   */
  public updateUI(): void {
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

    // 渲染地块
    this.renderTiles();
  }
  
  /**
   * 渲染农场地图
   */
  private renderTiles(): void {
    const farmGrid = document.getElementById('farm-grid');
    if (!farmGrid) return;

    // 清空现有内容
    farmGrid.innerHTML = '';

    // 获取农场大小
    const { rows, cols } = this.gameState.farmSize;
    const totalTiles = rows * cols;

    // 渲染每个地块
    for (let i = 0; i < totalTiles; i++) {
      const tile = this.gameState.tiles[i];
      const tileElement = document.createElement('div');

      // 根据地块类型设置内容
      switch (tile.type) {
        case TileType.EMPTY:
          tileElement.className = 'plot plot-empty';
          break;
        case TileType.WEED:
          tileElement.className = 'plot plot-weed';
          tileElement.textContent = '🌿';
          break;
        case TileType.GROWING_CROP:
          tileElement.className = 'plot plot-crop';
          tileElement.innerHTML = `
            <div class="health-bar">
              <div class="health-bar-fill" style="width: ${tile.crop?.getGrowthProgress() || 20}%;"></div>
            </div>
            🌱
          `;
          break;
        case TileType.MATURE_CROP:
          tileElement.className = 'plot plot-fruit';
          tileElement.innerHTML = `
            <div class="health-bar">
              <div class="health-bar-fill" style="width: 100%;"></div>
            </div>
            🌾
          `;
          break;
        case TileType.ITEM:
          // 根据物品类型设置不同的显示
          if (tile.item) {
            switch (tile.item.type) {
              case ItemType.SPRING:
                tileElement.className = 'plot plot-spring';
                tileElement.textContent = '💧';
                break;
              case ItemType.RELIC:
                tileElement.className = 'plot plot-relic';
                tileElement.textContent = '🗿';
                break;
              case ItemType.BOMB:
                tileElement.className = 'plot plot-bomb';
                tileElement.textContent = '💣';
                break;
              default:
                tileElement.className = 'plot plot-item';
                tileElement.textContent = '❓';
            }
          }
          break;
        case TileType.BEAST:
          tileElement.className = 'plot plot-beast';
          const beast = tile.beast;
          if (beast) {
            const beastEmoji = this.getBeastEmoji(beast.type);
            tileElement.textContent = beastEmoji;
          }
          break;
        default:
          tileElement.className = 'plot';
      }

      // 添加点击事件
      tileElement.addEventListener('click', () => this.handleTileClick(i));
      
      // 添加触摸反馈效果
      tileElement.addEventListener('touchstart', function() {
        this.style.transform = 'scale(0.95)';
      });
      
      tileElement.addEventListener('touchend', function() {
        this.style.transform = 'scale(1)';
      });

      // 将地块添加到网格中
      farmGrid.appendChild(tileElement);
    }
  }

  /**
   * 获取野兽对应的emoji
   * @param type 野兽类型
   * @returns emoji字符
   */
  private getBeastEmoji(type: string): string {
    switch (type) {
      case 'rat':
        return '🐀';
      case 'boar':
        return '🐗';
      case 'fox':
        return '🦊';
      case 'rabbit':
        return '🐰';
      case 'chicken':
        return '🐔';
      case 'wildCat':
        return '🐱';
      case 'spider':
        return '🕷️';
      case 'bat':
        return '🦇';
      case 'bearKing':
        return '🐻';
      case 'ghostOwl':
        return '🦉';
      case 'ancientTurtle':
        return '🐢';
      case 'peacock':
        return '🦚';
      case 'dragon':
        return '🐉';
      default:
        return '🐾';
    }
  }

  /**
   * 获取UI元素
   */
  public getElements(): Record<string, any> {
    return this.elements;
  }

  /**
   * 获取地块内容
   * @param type 地块类型
   * @returns 地块HTML内容
   */
  private getTileContent(type: TileType): string {
    switch (type) {
      case TileType.EMPTY:
        return `<div class="plot plot-empty"></div>`;
      case TileType.WEED:
        return `<div class="plot plot-weed">🌿</div>`;
      case TileType.GROWING_CROP:
        return `
          <div class="plot plot-crop">
            <div class="health-bar">
              <div class="health-bar-fill" style="width: 20%;"></div>
            </div>
            🌱
          </div>
        `;
      case TileType.MATURE_CROP:
        return `
          <div class="plot plot-fruit">
            <div class="health-bar">
              <div class="health-bar-fill" style="width: 100%;"></div>
            </div>
            🌾
          </div>
        `;
      case TileType.SPRING:
        return `<div class="plot plot-spring">💧</div>`;
      case TileType.RELIC:
        return `<div class="plot plot-relic">🗿</div>`;
      case TileType.BOMB:
        return `<div class="plot plot-bomb">💣</div>`;
      default:
        return `<div class="plot"></div>`;
    }
  }
}