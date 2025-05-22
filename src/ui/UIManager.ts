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
import { FarmEvents, BattleEvents } from '../constants/EventConstants';
import { BeastDetailUI } from './components/BeastDetailUI';
import { Beast } from '../entities/Beast';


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

  // 野兽UI组件
  private beastDetailUI: BeastDetailUI;

  private elements: {
    plots: NodeListOf<HTMLElement>;
    navButtons: NodeListOf<HTMLElement>;
    skillCards: NodeListOf<HTMLElement>;
    outsideBeastsList: HTMLElement | null;
    activeBeastsList: HTMLElement | null;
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
      skillCards: document.querySelectorAll('.skill-card'),
      outsideBeastsList: document.querySelector('.outside-beasts-list'),
      activeBeastsList: document.querySelector('.active-beasts-list')
    };

    // 初始化野兽详情UI
    const detailContainer = document.querySelector('.beast-detail-wrapper') as HTMLElement;
    if (detailContainer) {
      this.beastDetailUI = new BeastDetailUI(detailContainer);
    } else {
      // 如果容器不存在，创建一个
      const newContainer = document.createElement('div');
      newContainer.className = 'beast-detail-wrapper';
      document.body.appendChild(newContainer);
      this.beastDetailUI = new BeastDetailUI(newContainer);
    }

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

    // 监听野兽相关事件
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, (data) => {
      this.updateBeastsLists();
    });

    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data) => {
      console.log('UIManager: 收到野兽入场事件', data);
      this.updateBeastsLists();

      // 强制重新渲染农场，确保野兽显示在地块上
      if (this.farmRenderer && typeof this.farmRenderer.forceRender === 'function') {
        console.log('UIManager: 强制重新渲染农场');
        this.farmRenderer.forceRender();
      }
    });

    this.eventSystem.on(BattleEvents.BEAST_EXITED, (data) => {
      this.updateBeastsLists();
    });

    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, (data) => {
      this.updateBeastsLists();
    });

    // 监听请求野兽入场事件（来自BeastBarRenderer）
    this.eventSystem.on('beast:request_enter', (data: { beast: Beast }) => {
      console.log('UIManager: 接收到请求野兽入场事件', data);
      if (data.beast) {
        this.placeBeastOnFarm(data.beast);
      }
    });

    // 添加野兽点击事件处理
    this.addBeastClickHandlers();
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
        health: 1, // 初始生长度为1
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

      // 增加生命值（生长度）
      if (tile.crop) {
        const oldHealth = tile.crop.stats.health;
        tile.crop.stats.health = Math.min(oldHealth + 1, 100);
        this.gameState.updateTile(index, tile);
      }

      // 如果生长完成，更新状态
      if (tile.crop && tile.crop.stats.health >= 100) {
        clearInterval(growthInterval);
        this.updateUI();
      }
    }, 3000);
  }

  /**
   * 浇水促进作物生长
   * 点击作物消耗水量并增加作物生命值（生长度）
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

    // 直接调用作物的water方法增加生命值（生长度）
    tile.crop.water();

    // 更新地块状态
    this.gameState.updateTile(index, tile);

    // 显示浇水特效
    this.effectsRenderer.showWaterEffect(plotElement);

    // 如果生长完成，更新状态
    if (tile.crop.getGrowthProgress() >= 100) {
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
    // 通过事件系统更新游戏状态中的激活技能
    const skillName = this.elements.skillCards[index].querySelector('text')?.textContent || '';
    this.eventSystem.emit('skillActivated', { skillId: index, skillName });

    console.log('激活技能:', this.gameState.activeSkill);
  }

  /**
   * 添加野兽点击事件处理
   */
  private addBeastClickHandlers(): void {
    // 为场外野兽添加点击事件
    const outsideBeastItems = document.querySelectorAll('.outside-beast-item');
    outsideBeastItems.forEach((item, index) => {
      item.addEventListener('click', () => {
        if (this.gameState.outsideBeasts[index]) {
          const beast = this.gameState.outsideBeasts[index];

          // 先清除之前的攻击范围预览（包括出场位置信息）
          this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });

          // 显示野兽详情
          this.beastDetailUI.showBeastDetails(beast);

          // 显示攻击范围预览
          console.log(`UIManager: 显示野兽攻击范围预览，类型=${beast.type}，ID=${beast.id}`);
          this.eventSystem.emit('beast:preview_attack_range', { beastType: beast.type });

          // 创建确认按钮
          this.createBeastPlacementConfirmation(beast);
        }
      });
    });

    // 为场内野兽添加点击事件
    const activeBeastItems = document.querySelectorAll('.active-beast-item');
    activeBeastItems.forEach((item, index) => {
      item.addEventListener('click', () => {
        if (this.gameState.insideBeasts[index]) {
          this.showBeastDetails(this.gameState.insideBeasts[index], false);
        }
      });
    });
  }

  /**
   * 显示野兽详情
   * @param beast 要显示详情的野兽
   * @param isOutside 是否为场外野兽
   */
  private showBeastDetails(beast: Beast, isOutside: boolean): void {
    // 显示野兽详情
    this.beastDetailUI.showBeastDetails(beast);
  }

  /**
   * 创建野兽放置确认界面
   * @param beast 要放置的野兽
   */
  private createBeastPlacementConfirmation(beast: Beast): void {
    // 检查是否有空白地块
    const hasEmptyTiles = this.gameState.tiles.some(tile =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (!hasEmptyTiles) {
      // 如果没有空白地块，显示错误提示
      this.tooltipRenderer.showTooltip(document.body, '没有可用的空白地块来放置野兽');
      return;
    }

    // 创建确认容器
    const confirmationContainer = document.createElement('div');
    confirmationContainer.className = 'beast-placement-confirmation';
    confirmationContainer.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 10px;
      z-index: 1000;
    `;

    // 创建确认按钮
    const confirmButton = document.createElement('button');
    confirmButton.textContent = '确认放置';
    confirmButton.style.cssText = `
      padding: 10px 20px;
      background-color: #4CAF50;
      color: white;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-size: 16px;
    `;

    // 创建取消按钮
    const cancelButton = document.createElement('button');
    cancelButton.textContent = '取消';
    cancelButton.style.cssText = `
      padding: 10px 20px;
      background-color: #f44336;
      color: white;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-size: 16px;
    `;

    // 添加确认按钮点击事件
    confirmButton.addEventListener('click', () => {
      // 先不要清除攻击范围预览，保留预选位置信息
      console.log(`UIManager: 确认放置野兽，类型=${beast.type}，ID=${beast.id}`);

      // 确认放置野兽
      this.placeBeastOnFarm(beast);

      // 移除确认按钮
      confirmationContainer?.remove();
    });

    // 添加取消按钮点击事件
    cancelButton.addEventListener('click', () => {
      // 清除攻击范围预览（包括出场位置信息）
      this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });

      // 移除确认按钮
      confirmationContainer?.remove();
    });

    // 添加按钮到容器
    confirmationContainer.appendChild(confirmButton);
    confirmationContainer.appendChild(cancelButton);

    // 添加到页面
    document.body.appendChild(confirmationContainer);
  }

  /**
   * 将野兽放置到农场
   * @param beast 要放置的野兽
   */
  private placeBeastOnFarm(beast: Beast): void {
    // 检查是否有空白地块
    const hasEmptyTiles = this.gameState.tiles.some(tile =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (!hasEmptyTiles) {
      // 如果没有空白地块，显示错误提示
      this.tooltipRenderer.showTooltip(document.body, '没有可用的空白地块来放置野兽');
      return;
    }

    // 触发野兽入场事件，由BeastSystem处理野兽放置逻辑
    console.log(`UIManager: 触发野兽入场事件，类型=${beast.type}，ID=${beast.id}`);
    this.eventSystem.emit(BattleEvents.BEAST_ENTERED, { beast });

    // 清除攻击范围预览（入场事件会自动清除，这里是为了确保）
    this.eventSystem.emit('beast:clear_attack_range', { clearSpawnPosition: true });

    // 更新UI
    this.updateUI();
  }

  /**
   * 更新野兽列表
   */
  private updateBeastsLists(): void {
    // 更新场外野兽列表
    if (this.elements.outsideBeastsList) {
      this.elements.outsideBeastsList.innerHTML = '';

      this.gameState.outsideBeasts.forEach((beast: Beast, index: number) => {
        const beastElement = document.createElement('div');
        beastElement.className = 'outside-beast-item';
        beastElement.innerHTML = `
          <span class="beast-name">${this.getBeastName(beast.type)}</span>
          <span class="beast-level">Lv.${beast.level}</span>
        `;
        this.elements.outsideBeastsList?.appendChild(beastElement);
      });
    }

    // 更新场内野兽列表
    if (this.elements.activeBeastsList) {
      this.elements.activeBeastsList.innerHTML = '';

      this.gameState.insideBeasts.forEach((beast: Beast, index: number) => {
        const beastElement = document.createElement('div');
        beastElement.className = 'active-beast-item';
        beastElement.innerHTML = `
          <span class="beast-name">${this.getBeastName(beast.type)}</span>
          <span class="beast-level">Lv.${beast.level}</span>
          <div class="beast-satiety">饱腹感: ${beast.satiety}%</div>
          <div class="beast-likability">好感度: ${beast.likability}%</div>
        `;
        this.elements.activeBeastsList?.appendChild(beastElement);
      });
    }

    // 重新添加野兽点击事件处理
    this.addBeastClickHandlers();
  }

  /**
   * 获取野兽中文名称
   * @param type 野兽类型
   * @returns 野兽中文名称
   */
  private getBeastName(type: string): string {
    const nameMap: {[key: string]: string} = {
      'rat': '田鼠',
      'boar': '野猪',
      'fox': '狐狸',
      'rabbit': '野兔',
      'chicken': '山鸡',
      'wildCat': '草原猫',
      'waterBird': '水鸟',
      'scorpion': '蝎子',
      'goat': '山羊',
      'spider': '蜘蛛',
      'bat': '蝙蝠',
      'bearKing': '森林熊王',
      'ghostOwl': '幽灵猫头鹰',
      'squirrelPack': '野松鼠群',
      'ancientTurtle': '远古乌龟',
      'peacock': '华丽孔雀'
    };

    return nameMap[type] || '未知野兽';
  }

  /**
   * 更新UI
   * 更新所有UI元素的显示状态
   */
  public updateUI(): void {
    // 更新资源显示
    this.topBarRenderer.update();

    // 通过FarmRenderer更新农场渲染
    this.farmRenderer.forceRender();

    // 更新野兽详情（如果有）
    if (this.beastDetailUI) {
      this.beastDetailUI.update();
    }
  }
}