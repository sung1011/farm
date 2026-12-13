import { UIComponent } from './UIComponent';
import { GameState } from '../../core/GameState';
import { FarmLevelDetail } from '../../core/GameConfig';
import { ILLUSTRATION_ASSETS, getFruitSvg } from '../ArtAssets';

interface FarmLevelData {
  level: number;
}

/**
 * 农场等级与仙果谱系弹窗组件
 * 修复标题重叠、横向滚动条与百分比文字裁切，集成农场主手绘立绘与双阶对比卡片
 */
export class FarmLevelUI extends UIComponent {
  private levelElement: HTMLElement;
  private nextLevelElement: HTMLElement;
  private fruitTypeElement: HTMLElement;
  private nextFruitTypeElement: HTMLElement;
  private currentFruitSvgBox: HTMLElement;
  private nextFruitSvgBox: HTMLElement;
  private upgradeOrdersElement: HTMLElement;
  private upgradeCoinsElement: HTMLElement;
  private upgradeTimeElement: HTMLElement;
  private currentWeightDistributionContainer: HTMLElement;
  private nextWeightDistributionContainer: HTMLElement;
  private closeButton: HTMLElement;
  private helpButton: HTMLElement;
  private helpPopup: HTMLElement;
  private helpCloseButton: HTMLElement;
  private upgradeButton: HTMLButtonElement;
  private upgradeProgressElement: HTMLElement;
  private upgradeProgressTextElement: HTMLElement;
  private currentOrdersElement: HTMLElement;
  private updateTimer: number | null = null;

  private gameState: GameState;
  private containerElement: HTMLElement;
  private isVisible: boolean = false;

  constructor(parent: HTMLElement, gameState: GameState) {
    super(parent);
    this.containerElement = parent;
    this.gameState = gameState;
    this.injectStylesOnce();

    this.element.innerHTML = `
      <div class="farm-level-panel">
        <div class="farm-level-header">
          <div style="display:flex;align-items:center;gap:8px;">
            <button class="fl-help-btn" type="button" title="玩法说明">?</button>
            <h2>农场等级与仙果图鉴</h2>
          </div>
          <button class="fl-close-btn" type="button" aria-label="关闭">×</button>
        </div>

        <div class="farm-level-content">
          <!-- 农场主手绘立绘角色横幅 -->
          <div class="fl-farmer-hero">
            <img class="fl-farmer-portrait" src="${ILLUSTRATION_ASSETS.farmerPortrait}" alt="农场主立绘" />
            <div class="fl-farmer-meta">
              <div class="fl-level-badges">
                <span class="fl-badge-current">当前 Lv.<strong class="level-value">1</strong></span>
                <span class="fl-badge-arrow">→</span>
                <span class="fl-badge-next">下一阶 Lv.<strong class="next-level-value">2</strong></span>
              </div>
              <p class="fl-farmer-quote">完成果园商队订单即可晋升农场品阶，解锁珍稀仙果并提升极品果实产出概率。</p>
            </div>
          </div>

          <!-- 当前等级 vs 下一等级双卡对比 -->
          <div class="fl-comparison-grid">
            <div class="fl-tier-card current">
              <div class="fl-tier-card-head">
                <div class="fl-fruit-art current-fruit-art"></div>
                <div>
                  <div class="fl-tier-label">当季培育仙果</div>
                  <div class="fl-fruit-title fruit-type">萝卜</div>
                </div>
              </div>
              <div class="fl-weight-caption">各品质产出权重</div>
              <div class="current-weight-distribution fl-weights-list"></div>
            </div>

            <div class="fl-tier-card next">
              <div class="fl-tier-card-head">
                <div class="fl-fruit-art next-fruit-art"></div>
                <div>
                  <div class="fl-tier-label">晋升解锁仙果</div>
                  <div class="fl-fruit-title next-fruit-type">西瓜</div>
                </div>
              </div>
              <div class="fl-weight-caption">晋升后品质权重</div>
              <div class="next-weight-distribution fl-weights-list"></div>
            </div>
          </div>

          <!-- 升级商队订单与操作区 -->
          <div class="fl-upgrade-box">
            <div class="fl-upgrade-stats">
              <div class="fl-stat-pill">
                <span>商队订单进度</span>
                <strong><span class="current-orders">0</span> / <span class="upgrade-orders">1</span></strong>
              </div>
              <div class="fl-stat-pill">
                <span>单笔订单耗金</span>
                <strong><span class="upgrade-coins">100</span> 金币</strong>
              </div>
              <div class="fl-stat-pill">
                <span>扩建耗时</span>
                <strong class="upgrade-time">1分钟</strong>
              </div>
            </div>

            <div class="upgrade-progress-container" style="display: none;">
              <div class="fl-progress-track">
                <div class="upgrade-progress-fill"></div>
              </div>
              <div class="upgrade-progress-text">0%</div>
            </div>

            <button class="upgrade-button fl-action-btn" type="button">交付升级订单</button>
          </div>

          <!-- 内嵌规则说明遮罩 -->
          <div class="help-popup fl-help-overlay" style="display: none;">
            <div class="fl-help-card">
              <h3>🌱 农场品阶指南</h3>
              <p>1. 农场等级决定田垄培育的当季仙果种类，等级越高，果实基础价值越丰厚。</p>
              <p>2. 每次播种会根据当前品阶的「品质权重」随机孕育不同星级品质的作物。</p>
              <p>3. 交付指定笔数的金币订单并完成扩建倒计时后，果园即刻晋升至下一品阶。</p>
              <button class="help-close-button ghibli-btn" type="button">明白啦</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.levelElement = this.element.querySelector('.level-value') as HTMLElement;
    this.nextLevelElement = this.element.querySelector('.next-level-value') as HTMLElement;
    this.fruitTypeElement = this.element.querySelector('.fruit-type') as HTMLElement;
    this.nextFruitTypeElement = this.element.querySelector('.next-fruit-type') as HTMLElement;
    this.currentFruitSvgBox = this.element.querySelector('.current-fruit-art') as HTMLElement;
    this.nextFruitSvgBox = this.element.querySelector('.next-fruit-art') as HTMLElement;
    this.upgradeOrdersElement = this.element.querySelector('.upgrade-orders') as HTMLElement;
    this.upgradeCoinsElement = this.element.querySelector('.upgrade-coins') as HTMLElement;
    this.upgradeTimeElement = this.element.querySelector('.upgrade-time') as HTMLElement;
    this.currentWeightDistributionContainer = this.element.querySelector('.current-weight-distribution') as HTMLElement;
    this.nextWeightDistributionContainer = this.element.querySelector('.next-weight-distribution') as HTMLElement;
    this.closeButton = this.element.querySelector('.fl-close-btn') as HTMLElement;
    this.helpButton = this.element.querySelector('.fl-help-btn') as HTMLElement;
    this.helpPopup = this.element.querySelector('.help-popup') as HTMLElement;
    this.helpCloseButton = this.element.querySelector('.help-close-button') as HTMLElement;
    this.upgradeButton = this.element.querySelector('.upgrade-button') as HTMLButtonElement;
    this.upgradeProgressElement = this.element.querySelector('.upgrade-progress-fill') as HTMLElement;
    this.upgradeProgressTextElement = this.element.querySelector('.upgrade-progress-text') as HTMLElement;
    this.currentOrdersElement = this.element.querySelector('.current-orders') as HTMLElement;

    this.upgradeButton.addEventListener('click', this.handleUpgradeButtonClick.bind(this));
    this.closeButton.addEventListener('click', () => this.hide());
    this.helpButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.helpPopup.style.display = 'flex';
    });
    this.helpCloseButton.addEventListener('click', () => {
      this.helpPopup.style.display = 'none';
    });

    parent.addEventListener('click', (e) => {
      if (e.target === parent) {
        this.hide();
      }
    });

    document.addEventListener('farm:level_changed', ((event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail) {
        this.updateLevelInfo(customEvent.detail.level);
      }
    }) as EventListener);

    this.hide();
  }

  private injectStylesOnce(): void {
    if (document.getElementById('ghibli-farm-level-styles')) return;
    const style = document.createElement('style');
    style.id = 'ghibli-farm-level-styles';
    style.textContent = `
      .fl-help-btn,
      .fl-close-btn {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        border: 1.5px solid #D4A36A;
        background: #4E2E17;
        color: #FFF6E4;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.18s ease;
      }

      .fl-help-btn:hover,
      .fl-close-btn:hover {
        background: #DDA03B;
        border-color: #FFF0B5;
        color: #3D210D;
      }

      .fl-farmer-hero {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 14px;
        border-radius: 15px;
        background: linear-gradient(135deg, #FCF9F0 0%, #EDE3CC 100%);
        border: 1.5px solid var(--border-warm);
      }

      .fl-farmer-portrait {
        width: 72px;
        height: 72px;
        border-radius: 14px;
        object-fit: cover;
        object-position: center 18%;
        border: 2px solid #FFFDF8;
        box-shadow: 0 4px 10px rgba(74, 60, 51, 0.18);
        flex-shrink: 0;
      }

      .fl-farmer-meta {
        flex: 1;
        min-width: 0;
      }

      .fl-level-badges {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 5px;
        flex-wrap: wrap;
      }

      .fl-badge-current {
        background: #5E8C6A;
        color: #FFFDF8;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 12px;
      }

      .fl-badge-next {
        background: #E5B869;
        color: #4A3620;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 12px;
      }

      .fl-badge-arrow {
        color: #7D6C5E;
        font-weight: 700;
      }

      .fl-farmer-quote {
        font-size: 12px;
        color: var(--text-muted);
        line-height: 1.45;
        margin: 0;
      }

      .fl-comparison-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }

      @media (max-width: 460px) {
        .fl-comparison-grid {
          grid-template-columns: 1fr;
        }
      }

      .fl-tier-card {
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 14px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .fl-tier-card.next {
        background: linear-gradient(180deg, #FFFDF7 0%, #F7EFE0 100%);
        border-color: #D8B16A;
      }

      .fl-tier-card-head {
        display: flex;
        align-items: center;
        gap: 10px;
        padding-bottom: 8px;
        border-bottom: 1px dashed var(--border-warm);
      }

      .fl-fruit-art {
        width: 48px;
        height: 48px;
        flex-shrink: 0;
        background: radial-gradient(circle at 38% 32%, #AD7F59 0%, #835939 100%);
        border: 1.5px solid #5D3B21;
        border-bottom-width: 3px;
        border-radius: 10px;
        padding: 2px;
      }

      .fl-fruit-art svg,
      .fl-fruit-art .clay-crop-stage {
        width: 100%;
        height: 100%;
      }

      .fl-tier-label {
        font-size: 11px;
        color: var(--text-muted);
      }

      .fl-fruit-title {
        font-family: var(--serif-font);
        font-size: 15px;
        font-weight: 700;
        color: var(--text-color);
      }

      .fl-weight-caption {
        font-size: 11px;
        font-weight: 700;
        color: var(--text-muted);
      }

      .fl-weights-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .fl-weight-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11px;
      }

      .fl-weight-tier-tag {
        width: 38px;
        font-weight: 700;
        color: var(--text-color);
        flex-shrink: 0;
      }

      .fl-weight-track {
        flex: 1;
        height: 10px;
        background: #EAE2D1;
        border-radius: 999px;
        overflow: hidden;
      }

      .fl-weight-fill {
        height: 100%;
        border-radius: 999px;
      }

      .fl-weight-pct {
        width: 34px;
        text-align: right;
        font-weight: 700;
        color: var(--text-muted);
        flex-shrink: 0;
      }

      .fl-upgrade-box {
        background: var(--surface-card);
        border: 1.5px solid var(--border-warm);
        border-radius: 15px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .fl-upgrade-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }

      .fl-stat-pill {
        background: #F5EFE2;
        border: 1px solid #DFD3BE;
        border-radius: 10px;
        padding: 7px 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 2px;
      }

      .fl-stat-pill span {
        font-size: 10px;
        color: var(--text-muted);
      }

      .fl-stat-pill strong {
        font-size: 12px;
        color: var(--text-color);
      }

      .fl-progress-track {
        height: 12px;
        background: #E8E0CE;
        border-radius: 999px;
        overflow: hidden;
        border: 1px solid #CFC0A8;
      }

      .upgrade-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #5E8C6A, #87BF7A);
        transition: width 0.3s ease;
      }

      .upgrade-progress-text {
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        color: var(--primary-deep);
        margin-top: 4px;
      }

      .fl-action-btn {
        width: 100%;
        padding: 11px 18px;
        border-radius: 12px;
        border: 1.5px solid #B58332;
        background: linear-gradient(180deg, #F6D590 0%, #E2AF57 100%);
        color: #4A3620;
        font-family: var(--sans-font);
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 3px 10px rgba(181, 131, 50, 0.22);
        transition: all 0.2s ease;
      }

      .fl-action-btn:hover:not(:disabled) {
        transform: translateY(-1.5px);
        filter: brightness(1.03);
      }

      .fl-action-btn.ready-upgrade {
        background: linear-gradient(180deg, #74AB80 0%, #52845E 100%);
        border-color: #3F6B4A;
        color: #FFFDF8;
      }

      .fl-action-btn:disabled {
        background: #DDD5C7;
        border-color: #BFB5A4;
        color: #8A7E70;
        cursor: not-allowed;
        box-shadow: none;
      }

      .fl-help-overlay {
        position: absolute;
        inset: 0;
        background: rgba(42, 34, 27, 0.62);
        backdrop-filter: blur(2px);
        z-index: 20;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }

      .fl-help-card {
        background: #FCF9F2;
        border: 2px solid var(--border-warm);
        border-radius: 16px;
        padding: 18px;
        max-width: 380px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .fl-help-card h3 {
        font-family: var(--serif-font);
        font-size: 16px;
        color: var(--text-color);
        margin: 0;
      }

      .fl-help-card p {
        font-size: 12px;
        line-height: 1.55;
        color: var(--text-muted);
        margin: 0;
      }
    `;
    document.head.appendChild(style);
  }

  render(data: FarmLevelData): void {
    this.updateLevelInfo(data.level);
  }

  showFarmLevelDetails(): void {
    const farmLevel = this.gameState.farmLevel;
    this.updateLevelInfo(farmLevel);
    this.element.style.display = 'flex';
    this.element.style.width = '100%';
    this.element.style.justifyContent = 'center';
    if (this.containerElement) {
      this.containerElement.style.display = 'flex';
      requestAnimationFrame(() => {
        this.containerElement.classList.add('visible');
      });
    }
    this.isVisible = true;
    this.startUpdateTimer();
  }

  override hide(): void {
    if (this.containerElement) {
      this.containerElement.classList.remove('visible');
      this.containerElement.style.display = 'none';
    }
    this.element.style.display = 'none';
    this.isVisible = false;
    this.stopUpdateTimer();
  }

  private startUpdateTimer(): void {
    this.stopUpdateTimer();
    this.updateTimer = window.setInterval(() => {
      if (this.isVisible) {
        this.updateUpgradeProgress();
        this.updateUpgradeButtonState();
      }
    }, 1000);
  }

  private stopUpdateTimer(): void {
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  private updateLevelInfo(level: number): void {
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    const levelDetails = gameConfig.farmLevelDetails;
    const currentLevelDetails = levelDetails[level - 1] || levelDetails[0];
    const nextLevelNum = Math.min(levelDetails.length, level + 1);
    const nextLevelDetails = levelDetails[nextLevelNum - 1];

    this.levelElement.textContent = level.toString();
    this.nextLevelElement.textContent = nextLevelNum.toString();

    this.fruitTypeElement.textContent = `${currentLevelDetails.fruit} · ${currentLevelDetails.quality}`;
    this.nextFruitTypeElement.textContent = `${nextLevelDetails.fruit} · ${nextLevelDetails.quality}`;

    this.currentFruitSvgBox.innerHTML = getFruitSvg(currentLevelDetails.fruit);
    this.nextFruitSvgBox.innerHTML = getFruitSvg(nextLevelDetails.fruit);

    this.upgradeOrdersElement.textContent = currentLevelDetails.orders.toString();
    this.upgradeCoinsElement.textContent = currentLevelDetails.coins.toString();
    this.upgradeTimeElement.textContent = currentLevelDetails.time;

    if (this.currentOrdersElement) {
      this.currentOrdersElement.textContent = this.gameState.farmUpgradeOrders.toString();
    }

    this.updateWeightDistribution(currentLevelDetails, nextLevelDetails);
    this.updateUpgradeButtonState();
    this.updateUpgradeProgress();
  }

  private updateWeightDistribution(currentLevelDetails: FarmLevelDetail, nextLevelDetails: FarmLevelDetail): void {
    if (!this.currentWeightDistributionContainer || !this.nextWeightDistributionContainer) return;

    const colors = ['#95A397', '#67A86E', '#5B95B8', '#A575B8', '#E2A93B', '#DF7D4E', '#D1574A', '#4BA89C'];
    const tierLabels = ['凡品', '良品', '优品', '珍品', '灵品', '仙品', '圣品', '神品', '天品', '传说'];

    const renderList = (weightsStr: string): string => {
      const weights = weightsStr.split(',').map(w => parseFloat(w));
      return weights
        .map((w, i) => {
          if (w <= 0) return '';
          const color = colors[i % colors.length];
          const label = tierLabels[i] || `品${i + 1}`;
          return `
            <div class="fl-weight-item">
              <span class="fl-weight-tier-tag">${label}</span>
              <div class="fl-weight-track">
                <div class="fl-weight-fill" style="width:${Math.max(4, w)}%;background:${color};"></div>
              </div>
              <span class="fl-weight-pct">${w}%</span>
            </div>
          `;
        })
        .join('');
    };

    this.currentWeightDistributionContainer.innerHTML = renderList(currentLevelDetails.weights);
    this.nextWeightDistributionContainer.innerHTML = renderList(nextLevelDetails.weights);
  }

  private updateUpgradeButtonState(): void {
    if (!this.upgradeButton) return;
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];
    this.upgradeButton.classList.remove('ready-upgrade');

    if (currentLevel >= gameConfig.farmLevelDetails.length) {
      this.upgradeButton.textContent = '已臻至最高田园品阶';
      this.upgradeButton.disabled = true;
      return;
    }

    if (this.gameState.isUpgrading) {
      const remainingMs = this.gameState.upgradeTimeRemaining;
      const remainingSeconds = Math.ceil(remainingMs / 1000);
      const mins = Math.floor(remainingSeconds / 60);
      const secs = remainingSeconds % 60;
      this.upgradeButton.textContent = `果园扩建升级中 (${mins}:${secs.toString().padStart(2, '0')})`;
      this.upgradeButton.disabled = true;
      return;
    }

    if (this.gameState.farmUpgradeOrders >= levelDetails.orders) {
      this.upgradeButton.textContent = `✦ 订单已满，立即晋升 Lv.${currentLevel + 1}`;
      this.upgradeButton.classList.add('ready-upgrade');
      this.upgradeButton.disabled = false;
      return;
    }

    if (this.gameState.coins < levelDetails.coins) {
      this.upgradeButton.textContent = `交付商队订单（需 ${levelDetails.coins} 金币 · 金币不足）`;
      this.upgradeButton.disabled = true;
      return;
    }

    this.upgradeButton.textContent = `交付商队订单（消耗 ${levelDetails.coins} 金币）`;
    this.upgradeButton.disabled = false;
  }

  private updateUpgradeProgress(): void {
    const progressContainer = this.element.querySelector('.upgrade-progress-container') as HTMLElement;
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig || !progressContainer) return;

    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];

    if (this.gameState.isUpgrading) {
      progressContainer.style.display = 'block';
      const progress = this.gameState.upgradeProgress;
      this.upgradeProgressElement.style.width = `${progress}%`;
      this.upgradeProgressTextElement.textContent = `果园扩建进度 ${Math.floor(progress)}%`;
      return;
    }

    if (this.gameState.farmUpgradeOrders > 0 && this.gameState.farmUpgradeOrders < levelDetails.orders) {
      progressContainer.style.display = 'block';
      const orderProgress = (this.gameState.farmUpgradeOrders / levelDetails.orders) * 100;
      this.upgradeProgressElement.style.width = `${orderProgress}%`;
      this.upgradeProgressTextElement.textContent = `商队订单进度 ${this.gameState.farmUpgradeOrders} / ${levelDetails.orders}`;
    } else {
      progressContainer.style.display = 'none';
    }
  }

  private handleUpgradeButtonClick(): void {
    const gameConfig = this.gameState.getGameConfig();
    if (!gameConfig) return;

    const currentLevel = this.gameState.farmLevel;
    const levelDetails = gameConfig.farmLevelDetails[currentLevel - 1];

    if (this.gameState.farmUpgradeOrders >= levelDetails.orders && !this.gameState.isUpgrading) {
      this.gameState.startUpgrade();
    } else {
      this.gameState.addUpgradeOrder();
    }

    this.updateLevelInfo(this.gameState.farmLevel);
  }
}
