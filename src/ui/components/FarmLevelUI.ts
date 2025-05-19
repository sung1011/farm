import { UIComponent } from './UIComponent';
import { GameState } from '../../core/GameState';
import { FarmLevelDetail } from '../../core/GameConfig';

// 定义渲染数据接口
interface FarmLevelData {
  level: number;
}

/**
 * 农场等级UI组件
 * 用于展示农场等级系统的详细信息
 */
export class FarmLevelUI extends UIComponent {
  private levelElement: HTMLElement;
  private nextLevelElement: HTMLElement;
  private descriptionElement: HTMLElement;
  private cropQualityElement: HTMLElement;
  private cropColorElement: HTMLElement;
  private fruitTypeElement: HTMLElement;
  private nextCropQualityElement: HTMLElement;
  private nextCropColorElement: HTMLElement;
  private nextFruitTypeElement: HTMLElement;
  private upgradeOrdersElement: HTMLElement;
  private upgradeCoinsElement: HTMLElement;
  private upgradeTimeElement: HTMLElement;
  private currentWeightDistributionContainer: HTMLElement; // 当前等级权重分布容器
  private nextWeightDistributionContainer: HTMLElement; // 下一等级权重分布容器
  private closeButton: HTMLElement;
  private helpButton: HTMLElement; // 帮助按钮
  private helpPopup: HTMLElement; // 帮助弹窗
  private helpCloseButton: HTMLElement; // 帮助弹窗关闭按钮
  private upgradeButton: HTMLButtonElement; // 升级按钮
  private upgradeProgressElement: HTMLElement; // 升级进度条
  private upgradeProgressTextElement: HTMLElement; // 升级进度文本
  private currentOrdersElement: HTMLElement; // 当前已完成订单数

  private updateTimer: number | null = null; // 更新定时器

  private gameState: GameState;
  private isVisible: boolean = false;

  /**
   * 构造函数
   * @param parent 父级DOM元素
   * @param gameState 游戏状态
   */
  constructor(parent: HTMLElement, gameState: GameState) {
    // 不使用父类的className参数，因为parent已经有了正确的className
    super(parent);
    console.log('FarmLevelUI: 构造函数被调用');
    this.gameState = gameState;

    // 创建基本UI结构
    this.element.innerHTML = `
      <div class="farm-level-panel ghibli-shadow">
        <div class="farm-level-header">
          <button class="help-button">?</button>
          <h2>农场等级系统</h2>
          <button class="close-button">×</button>
        </div>
        <div class="farm-level-content">
          <!-- 等级信息栏 -->
          <div class="level-bar">
            <div class="current-level-container">
              <div class="level-label">当前等级:</div>
              <div class="level-value">1</div>
            </div>
            <div class="next-level-container">
              <div class="level-label">下一等级:</div>
              <div class="next-level-value">2</div>
            </div>
          </div>

          <!-- 等级详情对比 -->
          <div class="level-details-comparison">
            <div class="current-level-details">
              <h3>当前等级详情</h3>
              <div class="detail-row">
                <div class="detail-label">作物品质:</div>
                <div class="detail-value crop-quality">低级果实</div>
              </div>
              <div class="detail-row">
                <div class="detail-label">品质颜色:</div>
                <div class="detail-value crop-color">灰色</div>
              </div>
              <div class="detail-row">
                <div class="detail-label">果实类型:</div>
                <div class="detail-value fruit-type">萝卜</div>
              </div>

              <!-- 当前等级权重分布 -->
              <div class="weight-distribution-title">品质权重分布:</div>
              <div class="current-weight-distribution">
                <!-- 当前等级权重分布将在JS中动态生成 -->
              </div>
            </div>
            <div class="next-level-details">
              <h3>下一等级详情</h3>
              <div class="detail-row">
                <div class="detail-label">作物品质:</div>
                <div class="detail-value next-crop-quality">优质果实</div>
              </div>
              <div class="detail-row">
                <div class="detail-label">品质颜色:</div>
                <div class="detail-value next-crop-color">绿色</div>
              </div>
              <div class="detail-row">
                <div class="detail-label">果实类型:</div>
                <div class="detail-value next-fruit-type">西瓜</div>
              </div>

              <!-- 下一等级权重分布 -->
              <div class="weight-distribution-title">品质权重分布:</div>
              <div class="next-weight-distribution">
                <!-- 下一等级权重分布将在JS中动态生成 -->
              </div>
            </div>
          </div>

          <!-- 升级信息和按钮（放在最下方） -->
          <div class="farm-level-upgrade">
            <h3>升级信息</h3>
            <div class="detail-row">
              <div class="detail-label">已完成订单:</div>
              <div class="detail-value current-orders">0</div>
              <div class="detail-label">/</div>
              <div class="detail-value upgrade-orders">1</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">每笔订单金币:</div>
              <div class="detail-value upgrade-coins">100</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">升级需要时间:</div>
              <div class="detail-value upgrade-time">1分钟</div>
            </div>
          </div>

          <!-- 升级进度条 -->
          <div class="upgrade-progress-container" style="display: none;">
            <div class="upgrade-progress-label">升级进度:</div>
            <div class="upgrade-progress-bar">
              <div class="upgrade-progress-fill"></div>
            </div>
            <div class="upgrade-progress-text">0%</div>
          </div>

          <!-- 升级按钮 -->
          <div class="upgrade-button-container">
            <button class="upgrade-button">购买升级订单</button>
          </div>

          <!-- 帮助说明弹窗 -->
          <div class="help-popup" style="display: none;">
            <div class="help-popup-content">
              <h3>农场等级系统说明</h3>
              <p>1. 农场等级影响种植作物的品质，等级越高，出现高品质作物的概率越大。</p>
              <p>2. 每个等级都有不同的品质权重分布，表示各品质作物出现的概率。</p>
              <p>3. 升级需要完成订单，每笔订单需要消耗一定数量的金币。</p>
              <p>4. 完成所有订单后，农场等级会自动提升。</p>
              <button class="help-close-button">关闭</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // 获取UI元素引用
    this.levelElement = this.element.querySelector('.level-value') as HTMLElement;
    this.nextLevelElement = this.element.querySelector('.next-level-value') as HTMLElement;
    this.cropQualityElement = this.element.querySelector('.crop-quality') as HTMLElement;
    this.cropColorElement = this.element.querySelector('.crop-color') as HTMLElement;
    this.fruitTypeElement = this.element.querySelector('.fruit-type') as HTMLElement;
    this.nextCropQualityElement = this.element.querySelector('.next-crop-quality') as HTMLElement;
    this.nextCropColorElement = this.element.querySelector('.next-crop-color') as HTMLElement;
    this.nextFruitTypeElement = this.element.querySelector('.next-fruit-type') as HTMLElement;
    this.upgradeOrdersElement = this.element.querySelector('.upgrade-orders') as HTMLElement;
    this.upgradeCoinsElement = this.element.querySelector('.upgrade-coins') as HTMLElement;
    this.upgradeTimeElement = this.element.querySelector('.upgrade-time') as HTMLElement;
    this.currentWeightDistributionContainer = this.element.querySelector('.current-weight-distribution') as HTMLElement;
    this.nextWeightDistributionContainer = this.element.querySelector('.next-weight-distribution') as HTMLElement;
    this.descriptionElement = this.element.querySelector('.farm-level-description p') as HTMLElement;
    this.closeButton = this.element.querySelector('.close-button') as HTMLElement;
    this.helpButton = this.element.querySelector('.help-button') as HTMLElement;
    this.helpPopup = this.element.querySelector('.help-popup') as HTMLElement;
    this.helpCloseButton = this.element.querySelector('.help-close-button') as HTMLElement;
    this.upgradeButton = this.element.querySelector('.upgrade-button') as HTMLButtonElement;
    this.upgradeProgressElement = this.element.querySelector('.upgrade-progress-fill') as HTMLElement;
    this.upgradeProgressTextElement = this.element.querySelector('.upgrade-progress-text') as HTMLElement;
    this.currentOrdersElement = this.element.querySelector('.current-orders') as HTMLElement;

    // 添加帮助按钮样式
    if (this.helpButton) {
      this.helpButton.style.position = 'absolute';
      this.helpButton.style.left = '10px';
      this.helpButton.style.top = '10px';
      this.helpButton.style.width = '24px';
      this.helpButton.style.height = '24px';
      this.helpButton.style.borderRadius = '50%';
      this.helpButton.style.backgroundColor = '#8B4513';
      this.helpButton.style.color = '#FFD700';
      this.helpButton.style.border = '2px solid #FFD700';
      this.helpButton.style.fontSize = '16px';
      this.helpButton.style.fontWeight = 'bold';
      this.helpButton.style.cursor = 'pointer';
      this.helpButton.style.display = 'flex';
      this.helpButton.style.alignItems = 'center';
      this.helpButton.style.justifyContent = 'center';
      this.helpButton.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
    }

    // 添加帮助弹窗样式
    if (this.helpPopup) {
      this.helpPopup.style.position = 'absolute';
      this.helpPopup.style.top = '0';
      this.helpPopup.style.left = '0';
      this.helpPopup.style.width = '100%';
      this.helpPopup.style.height = '100%';
      this.helpPopup.style.backgroundColor = 'rgba(0,0,0,0.7)';
      this.helpPopup.style.zIndex = '1000';
      this.helpPopup.style.display = 'none';
    }

    const helpPopupContent = this.element.querySelector('.help-popup-content') as HTMLElement;
    if (helpPopupContent) {
      helpPopupContent.style.position = 'absolute';
      helpPopupContent.style.top = '50%';
      helpPopupContent.style.left = '50%';
      helpPopupContent.style.transform = 'translate(-50%, -50%)';
      helpPopupContent.style.backgroundColor = '#f0e6d2';
      helpPopupContent.style.padding = '20px';
      helpPopupContent.style.borderRadius = '10px';
      helpPopupContent.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
      helpPopupContent.style.maxWidth = '80%';
      helpPopupContent.style.width = '400px';
    }

    if (this.helpCloseButton) {
      this.helpCloseButton.style.padding = '8px 16px';
      this.helpCloseButton.style.backgroundColor = '#8B4513';
      this.helpCloseButton.style.color = '#FFD700';
      this.helpCloseButton.style.border = '2px solid #FFD700';
      this.helpCloseButton.style.borderRadius = '5px';
      this.helpCloseButton.style.fontSize = '14px';
      this.helpCloseButton.style.fontWeight = 'bold';
      this.helpCloseButton.style.cursor = 'pointer';
      this.helpCloseButton.style.display = 'block';
      this.helpCloseButton.style.margin = '15px auto 0 auto';
    }

    // 添加等级信息栏样式
    const levelBar = this.element.querySelector('.level-bar') as HTMLElement;
    if (levelBar) {
      levelBar.style.display = 'flex';
      levelBar.style.marginBottom = '15px';
      levelBar.style.borderRadius = '5px';
      levelBar.style.overflow = 'hidden';
    }

    const currentLevelContainer = this.element.querySelector('.current-level-container') as HTMLElement;
    if (currentLevelContainer) {
      currentLevelContainer.style.flex = '1';
      currentLevelContainer.style.backgroundColor = '#CD853F';
      currentLevelContainer.style.padding = '8px 10px';
      currentLevelContainer.style.display = 'flex';
      currentLevelContainer.style.alignItems = 'center';
      currentLevelContainer.style.justifyContent = 'center';
      currentLevelContainer.style.gap = '10px';
      currentLevelContainer.style.color = '#FFF';
      currentLevelContainer.style.fontWeight = 'bold';
    }

    const nextLevelContainer = this.element.querySelector('.next-level-container') as HTMLElement;
    if (nextLevelContainer) {
      nextLevelContainer.style.flex = '1';
      nextLevelContainer.style.backgroundColor = '#DEB887';
      nextLevelContainer.style.padding = '8px 10px';
      nextLevelContainer.style.display = 'flex';
      nextLevelContainer.style.alignItems = 'center';
      nextLevelContainer.style.justifyContent = 'center';
      nextLevelContainer.style.gap = '10px';
      nextLevelContainer.style.color = '#FFF';
      nextLevelContainer.style.fontWeight = 'bold';
    }

    // 添加等级详情对比样式
    const levelDetailsComparison = this.element.querySelector('.level-details-comparison') as HTMLElement;
    if (levelDetailsComparison) {
      levelDetailsComparison.style.display = 'flex';
      levelDetailsComparison.style.marginBottom = '15px';
      levelDetailsComparison.style.gap = '10px';
    }

    const currentLevelDetails = this.element.querySelector('.current-level-details') as HTMLElement;
    if (currentLevelDetails) {
      currentLevelDetails.style.flex = '1';
      currentLevelDetails.style.backgroundColor = 'rgba(255, 255, 255, 0.5)';
      currentLevelDetails.style.borderRadius = '5px';
      currentLevelDetails.style.padding = '10px';
      currentLevelDetails.style.border = '1px solid var(--dark-color)';
    }

    const nextLevelDetails = this.element.querySelector('.next-level-details') as HTMLElement;
    if (nextLevelDetails) {
      nextLevelDetails.style.flex = '1';
      nextLevelDetails.style.backgroundColor = 'rgba(255, 255, 255, 0.5)';
      nextLevelDetails.style.borderRadius = '5px';
      nextLevelDetails.style.padding = '10px';
      nextLevelDetails.style.border = '1px solid var(--dark-color)';
    }

    // 添加标题样式
    const h3Elements = this.element.querySelectorAll('h3');
    h3Elements.forEach(h3 => {
      h3.style.margin = '0 0 10px 0';
      h3.style.fontSize = '16px';
      h3.style.color = '#8B4513';
      h3.style.borderBottom = '1px solid #8B4513';
      h3.style.paddingBottom = '5px';
    });

    // 添加升级进度条样式
    const progressContainer = this.element.querySelector('.upgrade-progress-container') as HTMLElement;
    if (progressContainer) {
      progressContainer.style.margin = '15px 0';
      progressContainer.style.padding = '10px';
      progressContainer.style.backgroundColor = '#f0e6d2';
      progressContainer.style.borderRadius = '5px';
      progressContainer.style.border = '1px solid #d0c0a0';
    }

    const progressBar = this.element.querySelector('.upgrade-progress-bar') as HTMLElement;
    if (progressBar) {
      progressBar.style.height = '20px';
      progressBar.style.backgroundColor = '#e0e0e0';
      progressBar.style.borderRadius = '10px';
      progressBar.style.overflow = 'hidden';
      progressBar.style.margin = '5px 0';
      progressBar.style.border = '1px solid #ccc';
    }

    if (this.upgradeProgressElement) {
      this.upgradeProgressElement.style.height = '100%';
      this.upgradeProgressElement.style.width = '0%';
      this.upgradeProgressElement.style.backgroundColor = '#4CAF50';
      this.upgradeProgressElement.style.transition = 'width 0.3s';
    }

    if (this.upgradeProgressTextElement) {
      this.upgradeProgressTextElement.style.textAlign = 'center';
      this.upgradeProgressTextElement.style.fontWeight = 'bold';
    }

    // 添加升级按钮样式
    const buttonContainer = this.element.querySelector('.upgrade-button-container') as HTMLElement;
    if (buttonContainer) {
      buttonContainer.style.textAlign = 'center';
      buttonContainer.style.margin = '15px 0';
    }

    if (this.upgradeButton) {
      // 设置按钮基本样式
      this.upgradeButton.style.padding = '10px 20px';
      this.upgradeButton.style.backgroundColor = '#8B4513';
      this.upgradeButton.style.color = '#FFD700';
      this.upgradeButton.style.border = '2px solid #FFD700';
      this.upgradeButton.style.borderRadius = '5px';
      this.upgradeButton.style.fontSize = '16px';
      this.upgradeButton.style.fontWeight = 'bold';
      this.upgradeButton.style.cursor = 'pointer';
      this.upgradeButton.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
      this.upgradeButton.style.display = 'flex';
      this.upgradeButton.style.alignItems = 'center';
      this.upgradeButton.style.justifyContent = 'center';
      this.upgradeButton.style.margin = '0 auto';
      this.upgradeButton.style.width = 'auto';
      this.upgradeButton.style.minWidth = '200px';

      // 清空按钮内容，添加金币图标和文本
      this.upgradeButton.innerHTML = '';

      // 创建金币图标
      const coinIcon = document.createElement('span');
      coinIcon.textContent = '🪙';
      coinIcon.style.marginRight = '8px';
      coinIcon.style.fontSize = '20px';

      // 创建文本
      const buttonText = document.createElement('span');
      buttonText.textContent = '100';

      // 添加到按钮
      this.upgradeButton.appendChild(coinIcon);
      this.upgradeButton.appendChild(buttonText);

      // 添加升级按钮点击事件
      this.upgradeButton.addEventListener('click', this.handleUpgradeButtonClick.bind(this));
    }

    // 添加关闭按钮事件
    this.closeButton.addEventListener('click', () => {
      this.hide();
    });

    // 添加帮助按钮事件
    if (this.helpButton && this.helpPopup) {
      this.helpButton.addEventListener('click', (event) => {
        event.stopPropagation(); // 阻止事件冒泡
        this.showHelpPopup();
      });
    }

    // 添加帮助弹窗关闭按钮事件
    if (this.helpCloseButton && this.helpPopup) {
      this.helpCloseButton.addEventListener('click', () => {
        this.hideHelpPopup();
      });
    }

    // 监听农场等级变更事件
    document.addEventListener('farm:level_changed', ((event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail) {
        console.log('FarmLevelUI: 农场等级变更事件触发', customEvent.detail);

        // 更新UI
        this.updateLevelInfo(customEvent.detail.level);

        // 显示升级完成消息
        this.showUpgradeCompletedMessage(customEvent.detail.level);
      }
    }) as EventListener);

    // 初始隐藏
    this.hide();

    // 点击面板外部关闭
    // 使用一个变量来跟踪最后一次显示的时间，防止刚显示就被关闭
    let lastShowTime = 0;
    document.addEventListener('click', (event) => {
      // 如果面板可见，且点击的不是面板内的元素，且距离上次显示已经超过300毫秒，则关闭面板
      const now = Date.now();
      if (this.isVisible &&
          !this.element.contains(event.target as Node) &&
          event.target !== this.element &&
          now - lastShowTime > 300) {
        this.hide();
      }
    });

    // 监听自定义的显示事件，更新最后显示时间
    this.element.addEventListener('farmLevelUIShown', () => {
      lastShowTime = Date.now();
    });
  }

  /**
   * 实现UIComponent抽象类的render方法
   * @param data 渲染数据
   */
  render(data: FarmLevelData): void {
    // 更新UI显示
    this.updateLevelInfo(data.level);
  }

  /**
   * 显示农场等级详情
   */
  showFarmLevelDetails(): void {
    console.log('FarmLevelUI: 显示农场等级详情');

    try {
      // 获取当前农场等级
      const farmLevel = this.gameState.farmLevel;
      console.log('FarmLevelUI: 当前农场等级', farmLevel);

      // 更新UI显示
      this.updateLevelInfo(farmLevel);

      // 显示面板
      this.show();
      this.isVisible = true;
    } catch (error) {
      console.error('FarmLevelUI: 显示农场等级详情时出错:', error);
    }
  }

  /**
   * 更新等级信息显示
   * @param level 农场等级
   */
  private updateLevelInfo(level: number): void {
    // 从GameConfig中获取农场等级详情数据
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) {
      console.error('FarmLevelUI: 无法获取游戏配置');
      return;
    }

    const levelDetails = gameConfig.farmLevelDetails;

    // 获取当前等级的详情
    const currentLevelDetails = levelDetails[level - 1] || levelDetails[0];

    // 获取下一等级的详情（如果已经是最高等级，则使用当前等级）
    const nextLevelNum = Math.min(gameConfig.farmLevelDetails.length, level + 1);
    const nextLevelDetails = levelDetails[nextLevelNum - 1];

    // 更新当前等级信息
    this.levelElement.textContent = level.toString();
    this.cropQualityElement.textContent = currentLevelDetails.quality;
    this.cropColorElement.textContent = currentLevelDetails.color;
    this.fruitTypeElement.textContent = currentLevelDetails.fruit;
    this.upgradeOrdersElement.textContent = currentLevelDetails.orders.toString();
    this.upgradeCoinsElement.textContent = currentLevelDetails.coins.toString();
    this.upgradeTimeElement.textContent = currentLevelDetails.time;

    // 设置当前等级品质颜色样式
    this.cropColorElement.style.color = currentLevelDetails.colorHex;

    // 更新下一等级信息
    this.nextLevelElement.textContent = nextLevelNum.toString();
    this.nextCropQualityElement.textContent = nextLevelDetails.quality;
    this.nextCropColorElement.textContent = nextLevelDetails.color;
    this.nextFruitTypeElement.textContent = nextLevelDetails.fruit;

    // 设置下一等级品质颜色样式
    this.nextCropColorElement.style.color = nextLevelDetails.colorHex;

    // 不再需要更新金币显示

    // 更新已完成订单数
    if (this.currentOrdersElement) {
      this.currentOrdersElement.textContent = this.gameState.farmUpgradeOrders.toString();
    }

    // 更新权重分布可视化
    this.updateWeightDistribution(currentLevelDetails, nextLevelDetails);

    // 更新升级按钮状态
    this.updateUpgradeButtonState();

    // 更新升级进度
    this.updateUpgradeProgress();
  }

  /**
   * 更新权重分布可视化
   * @param currentLevelDetails 当前等级详情
   * @param nextLevelDetails 下一等级详情
   */
  private updateWeightDistribution(currentLevelDetails: FarmLevelDetail, nextLevelDetails: FarmLevelDetail): void {
    if (!this.currentWeightDistributionContainer || !this.nextWeightDistributionContainer) return;

    // 清空容器
    this.currentWeightDistributionContainer.innerHTML = '';
    this.nextWeightDistributionContainer.innerHTML = '';

    // 解析权重分布
    const currentWeights = currentLevelDetails.weights.split(',').map(w => parseFloat(w));
    const nextWeights = nextLevelDetails.weights.split(',').map(w => parseFloat(w));

    // 定义不同品质的颜色
    const colors = [
      '#F5F5DC', // 灰白色
      '#ADFF2F', // 绿色
      '#ADD8E6', // 蓝色
      '#DDA0DD', // 紫色
      '#FFD700', // 金色
      '#FFA07A', // 橙色
      '#FF7F50', // 红色
      '#AFEEEE'  // 蓝绿色
    ];

    // 创建当前等级权重分布
    for (let i = 0; i < currentWeights.length; i++) {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.marginBottom = '2px';
      row.style.height = '24px';
      row.style.borderRadius = '4px';
      row.style.overflow = 'hidden';

      // 权重条
      const weightBar = document.createElement('div');
      weightBar.style.width = `${currentWeights[i]}%`;
      weightBar.style.backgroundColor = i < colors.length ? colors[i] : '#EEEEEE';
      weightBar.style.height = '100%';
      weightBar.style.display = 'flex';
      weightBar.style.alignItems = 'center';
      weightBar.style.justifyContent = 'center';
      weightBar.style.color = '#5D4037';
      weightBar.style.fontWeight = 'bold';
      weightBar.style.fontSize = '12px';
      weightBar.textContent = `${currentWeights[i]}%`;

      row.appendChild(weightBar);
      this.currentWeightDistributionContainer.appendChild(row);
    }

    // 创建下一等级权重分布
    for (let i = 0; i < nextWeights.length; i++) {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.marginBottom = '2px';
      row.style.height = '24px';
      row.style.borderRadius = '4px';
      row.style.overflow = 'hidden';

      // 权重条
      const weightBar = document.createElement('div');
      weightBar.style.width = `${nextWeights[i]}%`;
      weightBar.style.backgroundColor = i < colors.length ? colors[i] : '#EEEEEE';
      weightBar.style.height = '100%';
      weightBar.style.display = 'flex';
      weightBar.style.alignItems = 'center';
      weightBar.style.justifyContent = 'center';
      weightBar.style.color = '#5D4037';
      weightBar.style.fontWeight = 'bold';
      weightBar.style.fontSize = '12px';
      weightBar.textContent = `${nextWeights[i]}%`;

      row.appendChild(weightBar);
      this.nextWeightDistributionContainer.appendChild(row);
    }
  }

  /**
   * 更新升级按钮状态
   */
  private updateUpgradeButtonState(): void {
    if (!this.upgradeButton) return;

    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    // 获取当前等级的详情
    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];

    // 清空按钮内容
    this.upgradeButton.innerHTML = '';

    // 检查是否已经是最高等级
    if (currentLevel >= gameConfig.farmLevelDetails.length) {
      const textSpan = document.createElement('span');
      textSpan.textContent = '已达到最高等级';
      this.upgradeButton.appendChild(textSpan);

      this.upgradeButton.disabled = true;
      this.upgradeButton.style.backgroundColor = '#888';
      this.upgradeButton.style.cursor = 'not-allowed';
      return;
    }

    // 检查是否正在升级中
    if (this.gameState.isUpgrading) {
      const textSpan = document.createElement('span');
      textSpan.textContent = '正在升级中';
      this.upgradeButton.appendChild(textSpan);

      this.upgradeButton.disabled = true;
      this.upgradeButton.style.backgroundColor = '#888';
      this.upgradeButton.style.cursor = 'not-allowed';
      return;
    }

    // 检查是否已完成所有订单
    if (this.gameState.farmUpgradeOrders >= levelDetails.orders) {
      const textSpan = document.createElement('span');
      textSpan.textContent = '升级';
      this.upgradeButton.appendChild(textSpan);

      this.upgradeButton.disabled = false;
      this.upgradeButton.style.backgroundColor = '#4CAF50'; // 绿色按钮
      this.upgradeButton.style.cursor = 'pointer';
      return;
    }

    // 检查金币是否足够
    if (this.gameState.coins < levelDetails.coins) {
      // 创建金币图标
      const coinIcon = document.createElement('span');
      coinIcon.textContent = '🪙';
      coinIcon.style.marginRight = '8px';
      coinIcon.style.fontSize = '20px';

      // 创建文本
      const buttonText = document.createElement('span');
      buttonText.textContent = `${levelDetails.coins} (金币不足)`;

      // 添加到按钮
      this.upgradeButton.appendChild(coinIcon);
      this.upgradeButton.appendChild(buttonText);

      this.upgradeButton.disabled = true;
      this.upgradeButton.style.backgroundColor = '#888';
      this.upgradeButton.style.cursor = 'not-allowed';
      return;
    }

    // 正常状态 - 显示金币图标和金币数量
    // 创建金币图标
    const coinIcon = document.createElement('span');
    coinIcon.textContent = '🪙';
    coinIcon.style.marginRight = '8px';
    coinIcon.style.fontSize = '20px';

    // 创建文本
    const buttonText = document.createElement('span');
    buttonText.textContent = `${levelDetails.coins}`;

    // 添加到按钮
    this.upgradeButton.appendChild(coinIcon);
    this.upgradeButton.appendChild(buttonText);

    this.upgradeButton.disabled = false;
    this.upgradeButton.style.backgroundColor = '#8B4513';
    this.upgradeButton.style.cursor = 'pointer';
  }

  /**
   * 更新升级进度
   */
  private updateUpgradeProgress(): void {
    const progressContainer = this.element.querySelector('.upgrade-progress-container') as HTMLElement;
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    // 获取当前等级的详情
    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];

    // 检查是否正在升级中
    if (this.gameState.isUpgrading) {
      // 显示进度条
      if (progressContainer) {
        progressContainer.style.display = 'block';
      }

      // 更新进度条
      const progress = this.gameState.upgradeProgress;
      if (this.upgradeProgressElement) {
        this.upgradeProgressElement.style.width = `${progress}%`;
      }

      // 更新进度文本
      if (this.upgradeProgressTextElement) {
        this.upgradeProgressTextElement.textContent = `${Math.floor(progress)}%`;
      }

      // 计算剩余时间
      const remainingMs = this.gameState.upgradeTimeRemaining;
      const remainingSeconds = Math.floor(remainingMs / 1000);
      const hours = Math.floor(remainingSeconds / 3600);
      const minutes = Math.floor((remainingSeconds % 3600) / 60);
      const seconds = remainingSeconds % 60;

      // 更新按钮文本
      if (this.upgradeButton) {
        this.upgradeButton.innerHTML = '';
        const textSpan = document.createElement('span');
        textSpan.textContent = `升级中 (${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')})`;
        this.upgradeButton.appendChild(textSpan);
      }
      return;
    }

    // 如果有订单进度但未开始升级，显示订单进度条
    if (this.gameState.farmUpgradeOrders > 0 && this.gameState.farmUpgradeOrders < levelDetails.orders) {
      // 显示进度条
      if (progressContainer) {
        progressContainer.style.display = 'block';
      }

      // 计算订单完成进度
      const orderProgress = (this.gameState.farmUpgradeOrders / levelDetails.orders) * 100;

      // 更新进度条
      if (this.upgradeProgressElement) {
        this.upgradeProgressElement.style.width = `${orderProgress}%`;
      }

      // 更新进度文本
      if (this.upgradeProgressTextElement) {
        this.upgradeProgressTextElement.textContent = `订单进度: ${this.gameState.farmUpgradeOrders}/${levelDetails.orders}`;
      }
    } else if (!this.gameState.isUpgrading) {
      // 如果没有订单进度且未开始升级，隐藏进度条
      if (progressContainer) {
        progressContainer.style.display = 'none';
      }
    }
  }

  /**
   * 处理升级按钮点击
   */
  private handleUpgradeButtonClick(): void {
    console.log('FarmLevelUI: 点击升级按钮');

    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    // 获取当前等级的详情
    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];

    // 检查是否已完成所有订单，如果是且未开始升级，则开始升级
    if (this.gameState.farmUpgradeOrders >= levelDetails.orders && !this.gameState.isUpgrading) {
      console.log('FarmLevelUI: 已完成所有订单，开始升级');

      // 开始升级
      this.gameState.startUpgrade();

      // 更新UI
      this.updateLevelInfo(this.gameState.farmLevel);

      // 立即更新进度条
      this.updateUpgradeProgress();
      return;
    } else if (this.gameState.isUpgrading) {
      console.log('FarmLevelUI: 正在升级中，无法再次开始升级');
      return;
    }

    // 尝试添加升级订单
    const success = this.gameState.addUpgradeOrder();

    if (success) {
      console.log('FarmLevelUI: 成功添加升级订单');

      // 播放金币扣除动画
      this.playCoinDeductionAnimation(levelDetails.coins);

      // 更新UI
      this.updateLevelInfo(this.gameState.farmLevel);

      // 立即更新进度条
      this.updateUpgradeProgress();

      // 立即更新按钮状态（不显示"订单已购买"）
      this.updateUpgradeButtonState();
    } else {
      console.log('FarmLevelUI: 添加升级订单失败');
    }
  }

  /**
   * 显示帮助弹窗
   */
  private showHelpPopup(): void {
    if (this.helpPopup) {
      this.helpPopup.style.display = 'block';
    }
  }

  /**
   * 隐藏帮助弹窗
   */
  private hideHelpPopup(): void {
    if (this.helpPopup) {
      this.helpPopup.style.display = 'none';
    }
  }

  /**
   * 显示升级完成消息
   * @param level 新的农场等级
   */
  private showUpgradeCompletedMessage(level: number): void {
    // 创建一个升级完成消息元素
    const messageElement = document.createElement('div');
    messageElement.className = 'upgrade-completed-message';
    messageElement.textContent = `恭喜！农场升级到 ${level} 级`;
    messageElement.style.position = 'absolute';
    messageElement.style.top = '50%';
    messageElement.style.left = '50%';
    messageElement.style.transform = 'translate(-50%, -50%)';
    messageElement.style.backgroundColor = '#4CAF50';
    messageElement.style.color = 'white';
    messageElement.style.padding = '20px';
    messageElement.style.borderRadius = '10px';
    messageElement.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
    messageElement.style.zIndex = '1000';
    messageElement.style.fontSize = '24px';
    messageElement.style.fontWeight = 'bold';
    messageElement.style.textAlign = 'center';
    messageElement.style.opacity = '0';
    messageElement.style.transition = 'opacity 0.5s ease-in-out';

    // 添加到面板
    this.element.appendChild(messageElement);

    // 显示消息
    setTimeout(() => {
      messageElement.style.opacity = '1';

      // 3秒后隐藏消息
      setTimeout(() => {
        messageElement.style.opacity = '0';

        // 动画结束后移除元素
        setTimeout(() => {
          if (messageElement.parentElement) {
            messageElement.parentElement.removeChild(messageElement);
          }
        }, 500);
      }, 3000);
    }, 10);
  }

  /**
   * 播放金币扣除动画
   * @param amount 扣除的金币数量
   */
  private playCoinDeductionAnimation(amount: number): void {
    // 创建一个飞行的金币元素
    const flyingCoin = document.createElement('div');
    flyingCoin.textContent = `-${amount} 🪙`;
    flyingCoin.style.position = 'absolute';
    flyingCoin.style.left = '50%';
    flyingCoin.style.top = '50%';
    flyingCoin.style.transform = 'translate(-50%, -50%)';
    flyingCoin.style.color = '#FFD700';
    flyingCoin.style.fontSize = '24px';
    flyingCoin.style.fontWeight = 'bold';
    flyingCoin.style.textShadow = '0 0 5px rgba(0,0,0,0.5)';
    flyingCoin.style.zIndex = '9999';
    flyingCoin.style.pointerEvents = 'none';
    flyingCoin.style.transition = 'all 1s ease-out';

    // 添加到面板
    this.element.appendChild(flyingCoin);

    // 延迟一帧，确保元素已经渲染
    requestAnimationFrame(() => {
      // 设置动画终点
      flyingCoin.style.top = '0';
      flyingCoin.style.opacity = '0';

      // 动画结束后移除元素
      setTimeout(() => {
        if (flyingCoin.parentElement) {
          flyingCoin.parentElement.removeChild(flyingCoin);
        }
      }, 1000);
    });
  }

  /**
   * 开始定时更新UI
   */
  private startUpdateTimer(): void {
    // 清除现有定时器
    this.stopUpdateTimer();

    // 创建新定时器，每秒更新一次
    this.updateTimer = window.setInterval(() => {
      if (this.isVisible) {
        this.updateUpgradeProgress();
      }
    }, 1000);
  }

  /**
   * 停止定时更新UI
   */
  private stopUpdateTimer(): void {
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  /**
   * 显示组件
   */
  show(): void {
    console.log('FarmLevelUI: 显示组件');
    // 确保元素存在
    if (!this.element) {
      console.error('FarmLevelUI: 元素不存在');
      return;
    }

    console.log('FarmLevelUI: 元素当前样式', this.element.style.display);
    console.log('FarmLevelUI: 元素当前类名', this.element.className);

    // 获取父容器并设置其显示样式
    const container = this.element.parentElement;
    if (container && container.classList.contains('farm-level-container')) {
      console.log('FarmLevelUI: 设置父容器显示样式');
      container.style.display = 'flex';
      container.classList.add('visible');
    }

    // 设置显示样式
    this.element.style.display = 'block';
    this.isVisible = true;

    // 更新UI
    this.updateLevelInfo(this.gameState.farmLevel);

    // 启动定时更新
    this.startUpdateTimer();

    // 添加动画效果
    setTimeout(() => {
      console.log('FarmLevelUI: 添加visible类');
      if (container && container.classList.contains('farm-level-container')) {
        // 确保容器可见
        container.classList.add('visible');
      }

      // 强制重绘
      this.element.offsetHeight;

      // 触发自定义事件，通知组件已显示
      this.element.dispatchEvent(new CustomEvent('farmLevelUIShown'));
    }, 10);
  }

  /**
   * 隐藏组件
   */
  hide(): void {
    // 获取父容器
    const container = this.element.parentElement;
    if (container && container.classList.contains('farm-level-container')) {
      container.classList.remove('visible');
    }

    // 等待动画完成后隐藏
    setTimeout(() => {
      if (container && container.classList.contains('farm-level-container')) {
        container.style.display = 'none';
      }
      this.element.style.display = 'none';
      this.isVisible = false;

      // 停止定时更新
      this.stopUpdateTimer();
    }, 300);
  }
}
