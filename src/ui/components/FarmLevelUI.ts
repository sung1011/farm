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
              <div class="detail-label">需要订单数:</div>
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

    // 添加动画效果
    setTimeout(() => {
      console.log('FarmLevelUI: 添加visible类');
      this.element.classList.add('visible');

      // 检查是否成功添加了类
      console.log('FarmLevelUI: 添加visible类后的类名', this.element.className);

      // 强制重绘
      this.element.offsetHeight;
    }, 10);

    // 添加一个测试元素，确认UI层级和显示问题
    const testElement = document.createElement('div');
    testElement.style.position = 'fixed';
    testElement.style.top = '50%';
    testElement.style.left = '50%';
    testElement.style.transform = 'translate(-50%, -50%)';
    testElement.style.padding = '20px';
    testElement.style.background = 'red';
    testElement.style.color = 'white';
    testElement.style.zIndex = '9999';
    testElement.textContent = '测试元素 - 如果您能看到这个，说明UI层级没问题';
    document.body.appendChild(testElement);

    // 5秒后移除测试元素
    setTimeout(() => {
      document.body.removeChild(testElement);
    }, 5000);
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
    }, 300);
  }
}
