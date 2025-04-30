import { GameState } from '../core/GameState';
import { TileType } from '../constants/GameConstants';
import { GameEvents } from '../constants/EventConstants';
import { Crop } from '../entities/Crop';
import { FarmRenderer } from '../renderers/FarmRenderer';
import { EventSystem } from '../systems/EventSystem';
import { EffectsRenderer } from '../renderers/EffectsRenderer';
import { TooltipRenderer } from '../renderers/TooltipRenderer';
import { NavigationRenderer } from '../renderers/NavigationRenderer';
import { SkillCardsRenderer } from '../renderers/SkillCardsRenderer';
import { TopBarRenderer } from '../renderers/TopBarRenderer';
import { FarmEvents } from '../constants/EventConstants';


/**
 * UI管理器类
 * 负责管理游戏界面的交互
 */
export class UIManager {
  private gameState: GameState;
  private farmRenderer: FarmRenderer;
  private eventSystem: EventSystem;
  
  // 渲染器
  private effectsRenderer: EffectsRenderer;
  private tooltipRenderer: TooltipRenderer;
  private navigationRenderer: NavigationRenderer;
  private skillCardsRenderer: SkillCardsRenderer;
  private topBarRenderer: TopBarRenderer;
  
  private elements: {
    plots: NodeListOf<HTMLElement>;
    navButtons: NodeListOf<HTMLElement>;
    skillCards: NodeListOf<HTMLElement>;
  };

  /**
   * 构造函数
   * @param gameState 游戏状态实例
   * @param farmRenderer 农场渲染器
   * @param eventSystem 事件系统
   * @param topBarRenderer 顶部栏渲染器
   */
  constructor(gameState: GameState, farmRenderer: FarmRenderer, eventSystem: EventSystem, topBarRenderer: TopBarRenderer) {
    this.gameState = gameState;
    this.farmRenderer = farmRenderer;
    this.eventSystem = eventSystem;
    this.topBarRenderer = topBarRenderer;
    
    // 创建各类渲染器
    this.effectsRenderer = new EffectsRenderer();
    this.tooltipRenderer = new TooltipRenderer();
    this.navigationRenderer = new NavigationRenderer();
    this.skillCardsRenderer = new SkillCardsRenderer();
    
    // 获取UI元素
    this.elements = {
      plots: document.querySelectorAll('.plot'),
      navButtons: document.querySelectorAll('.nav-btn'),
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
   * 处理地块点击
   * @param index 地块索引
   */
  private handleTileClick(index: number): void {
    // 获取地块数据
    const tile = this.gameState.tiles[index];
    if (!tile) return;
    
    // 获取地块DOM元素
    const plotElements = document.querySelectorAll('.plot');
    if (!plotElements || plotElements.length <= index) return;
    const plotElement = plotElements[index] as HTMLElement;
    
    // 根据地块类型执行不同操作
    switch (tile.type) {
      case TileType.EMPTY:
        this.plantCrop(index, plotElement);
        break;
      case TileType.WEED:
        this.clearWeed(index, plotElement);
        break;
      case TileType.CROP:
        if (tile.crop?.isFruit()) {
            this.harvestFruit(index, plotElement);
        } else {
            this.waterCrop(index, plotElement);
        }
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
    // 检查该地块是否已有农民正在工作
    const isTileBeingWorkedOn = this.gameState.farmers.some(
      farmer => farmer.status === 'working' && farmer.targetTileIndex === index
    );
    
    if (isTileBeingWorkedOn) {
      this.tooltipRenderer.showTooltip(plotElement, '正在清理中');
      return;
    }
    
    // 检查是否有空闲农民
    if (this.gameState.getAvailableFarmers() <= 0) {
      this.tooltipRenderer.showTooltip(plotElement, '没有空闲农民');
      return;
    }
    
    // 使用全局事件系统通知FarmSystem处理地块点击
    this.eventSystem.emit(GameEvents.TILE_CLICKED, { index });
    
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
      this.tooltipRenderer.showTooltip(plotElement, '魔力不足');
      return;
    }
    
    // 消耗魔力
    this.gameState.updateMana(-3);
    
    // 创建新作物
    const crop = new Crop(1, 1); // 品质1，地块等级1
    
    // 添加作物信息
    this.gameState.updateTile(index, {
      crop,
      type: TileType.CROP as TileType,
      beast: null,
      pet: null,
      effects: [],
      stats: {
        health: 100,
        maxHealth: 100
      }
    });
    
    // 更新UI
    this.updateUI();
    
    // 作物生长
    const growthInterval = setInterval(() => {
      // 获取当前地块的最新状态
      const tile = this.gameState.tiles[index];
      if (!tile || !tile.crop || tile.type !== TileType.CROP) {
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
      
      // 如果生长完成，更新状态
      if (newGrowth >= 100) {
        clearInterval(growthInterval);
        this.updateUI();
      }
    }, 3000);
  }
  
  /**
   * 浇水促进作物生长
   * 点击作物消耗水量并增加作物生命值
   * @param index 地块索引
   * @param plotElement 地块DOM元素
   */
  private waterCrop(index: number, plotElement: HTMLElement): void {
    // 检查是否有水
    if (this.gameState.water <= 0) {
      this.tooltipRenderer.showTooltip(plotElement, '没有水了');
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
    
    // 增加作物生长度和生命值
    const currentGrowth = tile.crop.getGrowthProgress();
    const newGrowth = Math.min(currentGrowth + 5, 100);
    this.gameState.setTileGrowth(x, y, newGrowth);
    
    // 显示浇水特效
    this.effectsRenderer.showWaterEffect(plotElement);
    
    // 如果生长完成，更新状态
    if (newGrowth >= 100) {
      this.updateUI();
    }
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
    this.effectsRenderer.showHarvestEffect(plotElement, '+20');
    
    // 地块变为空地
    this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
    this.updateUI();
  }
  
  /**
   * 炸弹倒计时
   * @param index 地块索引
   * @param bombElement 炸弹DOM元素
   */
  private startBombCountdown(index: number, bombElement: HTMLElement): void {
    // 启动炸弹倒计时
    this.effectsRenderer.startBombCountdown(bombElement, 3, () => {
      // 爆炸完成后清理周围杂草
      this.clearNearbyWeeds(index, bombElement);
      
      // 更新地块状态
      this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
      this.updateUI();
    });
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
    
    // 受影响的地块信息（发送到事件系统）
    const affectedTileInfo = validIndices.map(index => {
      const tile = this.gameState.tiles[index];
      const wasWeed = tile && tile.type === TileType.WEED;
      return { index, wasWeed };
    });
    
    // 首先处理中心地块 - 显示大爆炸特效
    const centerTile = this.gameState.tiles[centerIndex];
    if (centerTile) {
      this.gameState.changeTileTypeByIndex(centerIndex, TileType.EMPTY);
      this.effectsRenderer.showBigExplosion(centerElement);
    }
    
    // 对周围地块显示小爆炸特效并清理杂草
    validIndices.forEach(index => {
      const tile = this.gameState.tiles[index];
      const plot = this.elements.plots[index];
      
      if (tile && tile.type === TileType.WEED && plot) {
        // 更新状态
        this.gameState.changeTileTypeByIndex(index, TileType.EMPTY);
        
        // 显示小爆炸特效
        this.effectsRenderer.showSmallExplosion(plot);
      } else if (tile && plot) {
        // 对非杂草地块也显示波及效果，但不改变其状态
        this.effectsRenderer.showSmallExplosion(plot);
      }
    });
    
    // 发送炸弹爆炸事件以通知其他系统
    this.eventSystem.emit(FarmEvents.BOMB_EXPLODED, {
      bombExplosion: {
        centerTileIndex: centerIndex,
        affectedTiles: affectedTileInfo,
        range: 1 // 默认爆炸范围
      }
    });
    
    // 播放爆炸音效
    this.playSoundEffect('explosion');
  }
  
  /**
   * 播放音效
   * @param type 音效类型
   */
  private playSoundEffect(type: string): void {
    // 这里可以实现音效播放逻辑，暂时用console.log模拟
    console.log(`播放音效: ${type}`);
  }
  
  /**
   * 切换页面
   * @param page 页面名称
   */
  private changePage(page: string): void {
    // 更新游戏状态
    this.gameState.setActivePage(page);
    
    // 更新UI
    this.navigationRenderer.updateNavButtons(page);
    
    // 实际项目中这里会显示不同的内容面板
    console.log('切换到页面:', page);
  }
  
  /**
   * 激活技能
   * @param index 技能索引
   */
  private activateSkill(index: number): void {
    // 更新技能卡状态
    this.skillCardsRenderer.updateSkillCards(index);
    
    // 通过事件系统更新游戏状态中的激活技能
    const skillName = this.elements.skillCards[index].querySelector('text')?.textContent || '';
    this.eventSystem.emit('skillActivated', { skillId: index, skillName });
    
    console.log('激活技能:', this.gameState.activeSkill);
  }
  
  /**
   * 更新UI
   */
  public updateUI(): void {
    // 更新资源显示
    this.topBarRenderer.update();
    
    // 通过FarmRenderer更新农场渲染
    this.farmRenderer.forceRender();
  }
}