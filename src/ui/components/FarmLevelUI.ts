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
  private descriptionElement: HTMLElement;
  private cropQualityElement: HTMLElement;
  private cropColorElement: HTMLElement;
  private fruitTypeElement: HTMLElement;
  private upgradeOrdersElement: HTMLElement;
  private upgradeCoinsElement: HTMLElement;
  private upgradeTimeElement: HTMLElement;
  private weightDistributionElement: HTMLElement;
  private closeButton: HTMLElement;
  private coinsElement: HTMLElement; // 金币显示元素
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
          <h2>农场等级系统</h2>
          <button class="close-button">×</button>
        </div>
        <div class="farm-level-content">
          <!-- 金币显示区域 -->
          <div class="farm-level-coins">
            <div class="coins-container">
              <span class="coins-icon">🪙</span>
              <span class="coins-value">0</span>
            </div>
          </div>
          <div class="farm-level-info">
            <div class="farm-level-current">
              <div class="level-label">当前等级:</div>
              <div class="level-value">1</div>
            </div>
            <div class="farm-level-details">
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
            </div>
          </div>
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

          <div class="farm-level-distribution">
            <h3>品质权重分布</h3>
            <div class="detail-value weight-distribution">79,15,5,1</div>
          </div>
          <div class="farm-level-description">
            <p>农场等级影响种植作物的品质。升级需要完成升级订单，消耗金币完成升级订单。农场等级越高，越容易随机出高品质的作物。</p>
          </div>
        </div>
      </div>
    `;

    // 获取UI元素引用
    this.levelElement = this.element.querySelector('.level-value') as HTMLElement;
    this.cropQualityElement = this.element.querySelector('.crop-quality') as HTMLElement;
    this.cropColorElement = this.element.querySelector('.crop-color') as HTMLElement;
    this.fruitTypeElement = this.element.querySelector('.fruit-type') as HTMLElement;
    this.upgradeOrdersElement = this.element.querySelector('.upgrade-orders') as HTMLElement;
    this.upgradeCoinsElement = this.element.querySelector('.upgrade-coins') as HTMLElement;
    this.upgradeTimeElement = this.element.querySelector('.upgrade-time') as HTMLElement;
    this.weightDistributionElement = this.element.querySelector('.weight-distribution') as HTMLElement;
    this.descriptionElement = this.element.querySelector('.farm-level-description p') as HTMLElement;
    this.closeButton = this.element.querySelector('.close-button') as HTMLElement;
    this.coinsElement = this.element.querySelector('.coins-value') as HTMLElement;
    this.upgradeButton = this.element.querySelector('.upgrade-button') as HTMLButtonElement;
    this.upgradeProgressElement = this.element.querySelector('.upgrade-progress-fill') as HTMLElement;
    this.upgradeProgressTextElement = this.element.querySelector('.upgrade-progress-text') as HTMLElement;
    this.currentOrdersElement = this.element.querySelector('.current-orders') as HTMLElement;

    // 添加金币显示区域的样式
    const coinsContainer = this.element.querySelector('.coins-container') as HTMLElement;
    if (coinsContainer) {
      coinsContainer.style.display = 'flex';
      coinsContainer.style.alignItems = 'center';
      coinsContainer.style.justifyContent = 'center';
      coinsContainer.style.backgroundColor = '#FFB300';
      coinsContainer.style.borderRadius = '15px';
      coinsContainer.style.padding = '5px 15px';
      coinsContainer.style.margin = '0 auto 15px auto';
      coinsContainer.style.width = 'fit-content';
      coinsContainer.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
    }

    const coinsIcon = this.element.querySelector('.coins-icon') as HTMLElement;
    if (coinsIcon) {
      coinsIcon.style.marginRight = '8px';
      coinsIcon.style.fontSize = '18px';
    }

    if (this.coinsElement) {
      this.coinsElement.style.fontWeight = 'bold';
      this.coinsElement.style.color = '#5D4037';
      this.coinsElement.style.fontSize = '16px';
    }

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

    // 初始隐藏
    this.hide();

    // 点击面板外部关闭
    document.addEventListener('click', (event) => {
      if (this.isVisible && !this.element.contains(event.target as Node) && event.target !== this.element) {
        this.hide();
      }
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

    // 更新UI元素
    this.levelElement.textContent = level.toString();
    this.cropQualityElement.textContent = currentLevelDetails.quality;
    this.cropColorElement.textContent = currentLevelDetails.color;
    this.fruitTypeElement.textContent = currentLevelDetails.fruit;
    this.upgradeOrdersElement.textContent = currentLevelDetails.orders.toString();
    this.upgradeCoinsElement.textContent = currentLevelDetails.coins.toString();
    this.upgradeTimeElement.textContent = currentLevelDetails.time;
    this.weightDistributionElement.textContent = currentLevelDetails.weights;

    // 设置品质颜色样式
    this.cropColorElement.style.color = currentLevelDetails.colorHex;

    // 更新金币显示
    if (this.coinsElement) {
      this.coinsElement.textContent = this.gameState.coins.toString();
    }

    // 更新已完成订单数
    if (this.currentOrdersElement) {
      this.currentOrdersElement.textContent = this.gameState.farmUpgradeOrders.toString();
    }

    // 更新升级按钮状态
    this.updateUpgradeButtonState();

    // 更新升级进度
    this.updateUpgradeProgress();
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

    // 检查是否已完成所有订单，如果是，则开始升级
    if (this.gameState.farmUpgradeOrders >= levelDetails.orders) {
      console.log('FarmLevelUI: 已完成所有订单，开始升级');

      // 开始升级
      this.gameState.startUpgrade();

      // 更新UI
      this.updateLevelInfo(this.gameState.farmLevel);

      // 立即更新进度条
      this.updateUpgradeProgress();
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

    // 直接添加到body以确保显示
    if (this.element.parentElement !== document.body) {
      console.log('FarmLevelUI: 将元素添加到body');
      document.body.appendChild(this.element);
    }

    // 设置显示样式
    this.element.style.display = 'flex';
    this.isVisible = true;

    // 更新UI
    this.updateLevelInfo(this.gameState.farmLevel);

    // 启动定时更新
    this.startUpdateTimer();

    // 添加动画效果
    setTimeout(() => {
      console.log('FarmLevelUI: 添加visible类');
      this.element.classList.add('visible');

      // 检查是否成功添加了类
      console.log('FarmLevelUI: 添加visible类后的类名', this.element.className);

      // 强制重绘
      this.element.offsetHeight;
    }, 10);
  }

  /**
   * 隐藏组件
   */
  hide(): void {
    this.element.classList.remove('visible');
    // 等待动画完成后隐藏
    setTimeout(() => {
      this.element.style.display = 'none';
      this.isVisible = false;

      // 停止定时更新
      this.stopUpdateTimer();
    }, 300);
  }
}
