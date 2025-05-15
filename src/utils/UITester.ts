import { GameState } from '../core/GameState';
import { FarmLevelUI } from '../ui/components/FarmLevelUI';
import { GameConfig, FarmLevelDetail } from '../core/GameConfig';

/**
 * UI测试工具类
 * 用于直接测试UI组件
 */
export class UITester {
  /**
   * 测试农场等级UI
   * @param gameState 游戏状态
   */
  static testFarmLevelUI(gameState: GameState): void {
    console.log('UITester: 开始测试农场等级UI');

    // 创建一个容器
    const container = document.createElement('div');
    container.className = 'farm-level-container';
    document.body.appendChild(container);

    // 创建UI组件
    try {
      const farmLevelUI = new FarmLevelUI(container, gameState);
      console.log('UITester: 农场等级UI组件创建成功');

      // 显示UI
      setTimeout(() => {
        console.log('UITester: 显示农场等级UI');
        farmLevelUI.showFarmLevelDetails();
      }, 1000);
    } catch (error) {
      console.error('UITester: 创建农场等级UI组件时出错:', error);
    }
  }

  /**
   * 创建一个简单的测试UI
   */
  static createTestUI(): void {
    console.log('UITester: 创建测试UI');

    // 创建一个简单的测试UI
    const testUI = document.createElement('div');
    testUI.style.position = 'fixed';
    testUI.style.top = '50%';
    testUI.style.left = '50%';
    testUI.style.transform = 'translate(-50%, -50%)';
    testUI.style.width = '300px';
    testUI.style.padding = '20px';
    testUI.style.background = 'white';
    testUI.style.border = '2px solid black';
    testUI.style.borderRadius = '10px';
    testUI.style.boxShadow = '0 0 10px rgba(0, 0, 0, 0.5)';
    testUI.style.zIndex = '9999';

    // 添加内容
    testUI.innerHTML = `
      <h2 style="margin-top: 0;">测试UI</h2>
      <p>这是一个测试UI，用于确认UI显示功能正常。</p>
      <button id="closeTestUI" style="padding: 5px 10px;">关闭</button>
      <button id="showFarmLevelUI" style="padding: 5px 10px; margin-left: 10px;">显示农场等级UI</button>
    `;

    // 添加到body
    document.body.appendChild(testUI);

    // 添加关闭按钮事件
    const closeButton = document.getElementById('closeTestUI');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        document.body.removeChild(testUI);
      });
    }

    // 添加显示农场等级UI按钮事件
    const showButton = document.getElementById('showFarmLevelUI');
    if (showButton) {
      showButton.addEventListener('click', () => {
        UITester.createSimpleFarmLevelUI();
      });
    }
  }

  /**
   * 创建一个简单的农场等级UI，不依赖于任何组件
   * 风格类似于宝箱界面
   */
  static createSimpleFarmLevelUI(): void {
    console.log('UITester: 创建简单农场等级UI');

    // 创建一个简单的农场等级UI
    const farmLevelUI = document.createElement('div');
    farmLevelUI.style.position = 'fixed';
    farmLevelUI.style.top = '0';
    farmLevelUI.style.left = '0';
    farmLevelUI.style.width = '100%';
    farmLevelUI.style.height = '100%';
    farmLevelUI.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    farmLevelUI.style.display = 'flex';
    farmLevelUI.style.alignItems = 'center';
    farmLevelUI.style.justifyContent = 'center';
    farmLevelUI.style.zIndex = '9999';

    // 创建面板
    const panel = document.createElement('div');
    panel.style.width = '90%';
    panel.style.maxWidth = '500px';
    panel.style.backgroundColor = '#8B4513'; // 红褐色边框
    panel.style.borderRadius = '10px';
    panel.style.boxShadow = '0 0 20px rgba(0, 0, 0, 0.7)';
    panel.style.overflow = 'hidden';
    panel.style.border = '8px solid #8B4513';
    panel.style.position = 'relative';

    // 添加面板头部
    const header = document.createElement('div');
    header.style.backgroundColor = '#8B4513'; // 红褐色标题栏
    header.style.padding = '10px 15px';
    header.style.position = 'relative';
    header.style.textAlign = 'center';
    header.style.borderTopLeftRadius = '10px';
    header.style.borderTopRightRadius = '10px';
    header.style.borderBottom = '2px solid #6B3100';
    header.style.marginBottom = '0';

    // 添加标题装饰
    const titleDecorLeft = document.createElement('div');
    titleDecorLeft.style.position = 'absolute';
    titleDecorLeft.style.left = '10px';
    titleDecorLeft.style.top = '50%';
    titleDecorLeft.style.transform = 'translateY(-50%)';
    titleDecorLeft.style.width = '15px';
    titleDecorLeft.style.height = '15px';
    titleDecorLeft.style.borderRadius = '50%';
    titleDecorLeft.style.backgroundColor = '#FFD700';
    titleDecorLeft.style.border = '2px solid #6B3100';

    const titleDecorRight = document.createElement('div');
    titleDecorRight.style.position = 'absolute';
    titleDecorRight.style.right = '10px';
    titleDecorRight.style.top = '50%';
    titleDecorRight.style.transform = 'translateY(-50%)';
    titleDecorRight.style.width = '15px';
    titleDecorRight.style.height = '15px';
    titleDecorRight.style.borderRadius = '50%';
    titleDecorRight.style.backgroundColor = '#FFD700';
    titleDecorRight.style.border = '2px solid #6B3100';

    const title = document.createElement('h2');
    title.style.margin = '0';
    title.style.color = '#FFD700'; // 金色标题
    title.style.fontSize = '24px';
    title.style.fontWeight = 'bold';
    title.style.textShadow = '1px 1px 2px #000';
    title.textContent = '农场等级';

    // 添加信息按钮
    const infoBtn = document.createElement('div');
    infoBtn.style.position = 'absolute';
    infoBtn.style.left = '10px';
    infoBtn.style.top = '10px';
    infoBtn.style.width = '25px';
    infoBtn.style.height = '25px';
    infoBtn.style.borderRadius = '50%';
    infoBtn.style.backgroundColor = '#8B4513';
    infoBtn.style.border = '2px solid #FFD700';
    infoBtn.style.color = '#FFD700';
    infoBtn.style.display = 'flex';
    infoBtn.style.alignItems = 'center';
    infoBtn.style.justifyContent = 'center';
    infoBtn.style.fontWeight = 'bold';
    infoBtn.style.fontSize = '16px';
    infoBtn.style.cursor = 'pointer';
    infoBtn.textContent = 'i';

    // 添加关闭按钮
    const closeBtn = document.createElement('div');
    closeBtn.style.position = 'absolute';
    closeBtn.style.right = '10px';
    closeBtn.style.top = '10px';
    closeBtn.style.width = '30px';
    closeBtn.style.height = '30px';
    closeBtn.style.backgroundColor = '#D32F2F';
    closeBtn.style.borderRadius = '5px';
    closeBtn.style.display = 'flex';
    closeBtn.style.alignItems = 'center';
    closeBtn.style.justifyContent = 'center';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
    closeBtn.style.border = '2px solid #FFF';
    closeBtn.innerHTML = '<span style="color: white; font-weight: bold; font-size: 20px;">×</span>';
    closeBtn.onclick = () => {
      document.body.removeChild(farmLevelUI);
    };

    header.appendChild(titleDecorLeft);
    header.appendChild(title);
    header.appendChild(titleDecorRight);

    // 添加面板内容
    const content = document.createElement('div');
    content.style.padding = '15px';
    content.style.backgroundColor = '#FFEBC1'; // 米黄色背景

    // 添加资源信息栏 - 只显示金币
    const resourceBar = document.createElement('div');
    resourceBar.style.display = 'flex';
    resourceBar.style.justifyContent = 'center';
    resourceBar.style.padding = '8px 10px';
    resourceBar.style.backgroundColor = '#FFDFA0';
    resourceBar.style.borderRadius = '5px';
    resourceBar.style.marginBottom = '15px';
    resourceBar.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';

    // 金币
    const goldContainer = document.createElement('div');
    goldContainer.style.display = 'flex';
    goldContainer.style.alignItems = 'center';
    goldContainer.style.backgroundColor = '#FFB300';
    goldContainer.style.borderRadius = '15px';
    goldContainer.style.padding = '3px 15px';
    goldContainer.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';

    const goldIcon = document.createElement('span');
    goldIcon.textContent = '🪙';
    goldIcon.style.marginRight = '8px';
    goldIcon.style.fontSize = '18px';

    const goldAmount = document.createElement('span');
    goldAmount.textContent = '1000';
    goldAmount.style.fontWeight = 'bold';
    goldAmount.style.color = '#5D4037';
    goldAmount.style.fontSize = '16px';

    goldContainer.appendChild(goldIcon);
    goldContainer.appendChild(goldAmount);

    resourceBar.appendChild(goldContainer);

    // 等级信息
    const levelBar = document.createElement('div');
    levelBar.style.display = 'flex';
    levelBar.style.marginBottom = '15px';
    levelBar.style.borderRadius = '5px';
    levelBar.style.overflow = 'hidden';

    const currentLevel = document.createElement('div');
    currentLevel.style.flex = '1';
    currentLevel.style.backgroundColor = '#CD853F';
    currentLevel.style.padding = '8px 10px';
    currentLevel.style.textAlign = 'center';
    currentLevel.style.fontWeight = 'bold';
    currentLevel.style.color = '#FFF';
    currentLevel.textContent = '当前等级: 1';

    const nextLevel = document.createElement('div');
    nextLevel.style.flex = '1';
    nextLevel.style.backgroundColor = '#DEB887';
    nextLevel.style.padding = '8px 10px';
    nextLevel.style.textAlign = 'center';
    nextLevel.style.fontWeight = 'bold';
    nextLevel.style.color = '#FFF';
    nextLevel.textContent = '下一等级: 2';

    levelBar.appendChild(currentLevel);
    levelBar.appendChild(nextLevel);

    // 品质分布表格
    const distributionTable = document.createElement('div');
    distributionTable.style.marginBottom = '15px';

    // 创建不同颜色的分布行
    const createDistributionRow = (color, leftPercent, rightPercent) => {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.marginBottom = '2px';

      const leftCell = document.createElement('div');
      leftCell.style.flex = '1';
      leftCell.style.backgroundColor = color;
      leftCell.style.padding = '8px 10px';
      leftCell.style.textAlign = 'center';
      leftCell.style.fontWeight = 'bold';
      leftCell.style.color = '#5D4037';
      leftCell.textContent = leftPercent;

      const rightCell = document.createElement('div');
      rightCell.style.flex = '1';
      rightCell.style.backgroundColor = color;
      rightCell.style.padding = '8px 10px';
      rightCell.style.textAlign = 'center';
      rightCell.style.fontWeight = 'bold';
      rightCell.style.color = '#5D4037';
      rightCell.textContent = rightPercent;

      row.appendChild(leftCell);
      row.appendChild(rightCell);
      return row;
    };

    // 从GameConfig获取农场等级详情
    const gameConfig = new GameConfig();
    const currentLevelNum = 1; // 默认显示1级
    const nextLevelNum = Math.min(10, currentLevelNum + 1);

    // 获取当前等级和下一等级的详情
    const currentLevelDetails = gameConfig.farmLevelDetails[currentLevelNum - 1];
    const nextLevelDetails = gameConfig.farmLevelDetails[nextLevelNum - 1];

    // 更新等级信息
    currentLevel.textContent = `当前等级: ${currentLevelDetails.level}`;
    nextLevel.textContent = `下一等级: ${nextLevelDetails.level}`;

    // 解析权重分布
    const currentWeights = currentLevelDetails.weights.split(',').map(w => parseFloat(w));
    const nextWeights = nextLevelDetails.weights.split(',').map(w => parseFloat(w));

    // 添加不同颜色的分布行，使用配置中的颜色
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

    // 添加8行不同颜色的分布
    for (let i = 0; i < 8; i++) {
      const leftPercent = currentWeights[i] ? `${currentWeights[i]}%` : '0%';
      const rightPercent = nextWeights[i] ? `${nextWeights[i]}%` : '0%';
      distributionTable.appendChild(createDistributionRow(colors[i], leftPercent, rightPercent));
    }

    // 升级信息
    const upgradeInfo = document.createElement('div');
    upgradeInfo.style.display = 'flex';
    upgradeInfo.style.justifyContent = 'space-between';
    upgradeInfo.style.alignItems = 'center';
    upgradeInfo.style.marginBottom = '15px';

    const upgradeLabel = document.createElement('div');
    upgradeLabel.style.backgroundColor = '#FFDFA0';
    upgradeLabel.style.padding = '8px 15px';
    upgradeLabel.style.borderRadius = '5px';
    upgradeLabel.style.fontWeight = 'bold';
    upgradeLabel.style.color = '#8B4513';
    upgradeLabel.textContent = '升级农场';

    const upgradeTime = document.createElement('div');
    upgradeTime.style.backgroundColor = '#FFDFA0';
    upgradeTime.style.padding = '8px 15px';
    upgradeTime.style.borderRadius = '5px';
    upgradeTime.style.fontWeight = 'bold';
    upgradeTime.style.color = '#8B4513';
    upgradeTime.textContent = `时间: ${currentLevelDetails.time}`;

    upgradeInfo.appendChild(upgradeLabel);
    upgradeInfo.appendChild(upgradeTime);

    // 升级材料
    const upgradeMaterials = document.createElement('div');
    upgradeMaterials.style.display = 'flex';
    upgradeMaterials.style.justifyContent = 'space-between';
    upgradeMaterials.style.alignItems = 'center';
    upgradeMaterials.style.marginBottom = '20px';

    // 订单图标
    const orderIcon = document.createElement('div');
    orderIcon.style.width = '60px';
    orderIcon.style.height = '60px';
    orderIcon.style.backgroundColor = '#FFDFA0';
    orderIcon.style.borderRadius = '5px';
    orderIcon.style.display = 'flex';
    orderIcon.style.alignItems = 'center';
    orderIcon.style.justifyContent = 'center';
    orderIcon.style.border = '2px solid #CD853F';
    orderIcon.innerHTML = '<span style="font-size: 30px;">📜</span>';

    // 进度条
    const progressBar = document.createElement('div');
    progressBar.style.flex = '1';
    progressBar.style.height = '20px';
    progressBar.style.backgroundColor = '#8B4513';
    progressBar.style.margin = '0 15px';
    progressBar.style.borderRadius = '10px';
    progressBar.style.overflow = 'hidden';

    const progress = document.createElement('div');
    progress.style.width = '30%';
    progress.style.height = '100%';
    progress.style.backgroundColor = '#4CAF50';

    progressBar.appendChild(progress);

    // 购买按钮
    const buyButton = document.createElement('div');
    buyButton.style.backgroundColor = '#FFA500';
    buyButton.style.padding = '8px 15px';
    buyButton.style.borderRadius = '5px';
    buyButton.style.fontWeight = 'bold';
    buyButton.style.color = '#FFF';
    buyButton.style.cursor = 'pointer';
    buyButton.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
    buyButton.style.border = '2px solid #8B4513';
    buyButton.style.display = 'flex';
    buyButton.style.alignItems = 'center';

    const buyIcon = document.createElement('span');
    buyIcon.textContent = '🪙';
    buyIcon.style.marginRight = '5px';

    const buyText = document.createElement('span');
    buyText.textContent = `${currentLevelDetails.coins}`;

    buyButton.appendChild(buyIcon);
    buyButton.appendChild(buyText);

    upgradeMaterials.appendChild(orderIcon);
    upgradeMaterials.appendChild(progressBar);
    upgradeMaterials.appendChild(buyButton);

    // 升级按钮
    const upgradeButton = document.createElement('button');
    upgradeButton.style.backgroundColor = '#8B4513';
    upgradeButton.style.color = '#FFD700';
    upgradeButton.style.padding = '12px 20px';
    upgradeButton.style.borderRadius = '5px';
    upgradeButton.style.fontWeight = 'bold';
    upgradeButton.style.fontSize = '20px';
    upgradeButton.style.cursor = 'pointer';
    upgradeButton.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
    upgradeButton.style.border = '2px solid #FFD700';
    upgradeButton.style.margin = '0 auto';
    upgradeButton.style.textShadow = '1px 1px 2px #000';
    upgradeButton.style.display = 'flex';
    upgradeButton.style.alignItems = 'center';
    upgradeButton.style.justifyContent = 'center';
    upgradeButton.style.minWidth = '200px';

    // 创建金币图标
    const coinIcon = document.createElement('span');
    coinIcon.textContent = '🪙';
    coinIcon.style.marginRight = '8px';
    coinIcon.style.fontSize = '24px';

    // 创建文本
    const buttonText = document.createElement('span');
    buttonText.textContent = `${currentLevelDetails.coins}`;

    // 添加到按钮
    upgradeButton.appendChild(coinIcon);
    upgradeButton.appendChild(buttonText);

    // 添加升级按钮点击事件
    upgradeButton.addEventListener('click', () => {
      // 创建一个临时的GameState来模拟升级逻辑
      const tempGameState = new GameState();
      tempGameState.setFarmLevel(currentLevelNum);

      // 设置足够的金币
      const coins = tempGameState.coins;
      tempGameState.updateCoins(currentLevelDetails.coins - coins + 100);

      // 尝试添加升级订单
      const success = tempGameState.addUpgradeOrder();

      if (success) {
        // 更新进度条
        const progressContainer = document.querySelector('.upgrade-progress-container') as HTMLElement;
        if (progressContainer) {
          progressContainer.style.display = 'block';

          // 计算订单完成进度
          const orderProgress = (tempGameState.farmUpgradeOrders / currentLevelDetails.orders) * 100;

          // 更新进度条
          const progressFill = progressContainer.querySelector('.upgrade-progress-fill') as HTMLElement;
          if (progressFill) {
            progressFill.style.width = `${orderProgress}%`;
          }

          // 更新进度文本
          const progressText = progressContainer.querySelector('.upgrade-progress-text') as HTMLElement;
          if (progressText) {
            progressText.textContent = `订单进度: ${tempGameState.farmUpgradeOrders}/${currentLevelDetails.orders}`;
          }
        }

        // 播放金币扣除动画
        const flyingCoin = document.createElement('div');
        flyingCoin.textContent = `-${currentLevelDetails.coins} 🪙`;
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

        panel.appendChild(flyingCoin);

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

        // 如果开始升级，显示进度条
        if (tempGameState.isUpgrading) {
          const progressContainer = document.querySelector('.upgrade-progress-container') as HTMLElement;
          if (progressContainer) {
            progressContainer.style.display = 'block';
          }
        }

        // 立即更新按钮状态
        if (tempGameState.farmUpgradeOrders >= currentLevelDetails.orders && !tempGameState.isUpgrading) {
          // 如果订单已满但未开始升级，显示"升级"按钮
          upgradeButton.innerHTML = '';
          const upgradeText = document.createElement('span');
          upgradeText.textContent = '升级';
          upgradeButton.appendChild(upgradeText);

          upgradeButton.disabled = false;
          upgradeButton.style.backgroundColor = '#4CAF50'; // 绿色按钮
          upgradeButton.style.cursor = 'pointer';
        } else {
          // 否则，更新按钮显示新的金币数量
          setTimeout(() => {
            // 更新按钮内容
            upgradeButton.innerHTML = '';

            // 创建金币图标
            const newCoinIcon = document.createElement('span');
            newCoinIcon.textContent = '🪙';
            newCoinIcon.style.marginRight = '8px';
            newCoinIcon.style.fontSize = '24px';

            // 创建文本
            const newButtonText = document.createElement('span');
            newButtonText.textContent = `${currentLevelDetails.coins}`;

            // 添加到按钮
            upgradeButton.appendChild(newCoinIcon);
            upgradeButton.appendChild(newButtonText);

            // 恢复按钮样式
            upgradeButton.disabled = false;
            upgradeButton.style.backgroundColor = '#8B4513';
            upgradeButton.style.cursor = 'pointer';
          }, 1000); // 等待1秒，让用户看到金币扣除动画
        }
      } else {
        // 更新按钮文本
        upgradeButton.innerHTML = '';
        const failText = document.createElement('span');
        failText.textContent = '购买失败';
        upgradeButton.appendChild(failText);

        // 2秒后恢复原样
        setTimeout(() => {
          upgradeButton.innerHTML = '';
          upgradeButton.appendChild(coinIcon.cloneNode(true));

          const newButtonText = document.createElement('span');
          newButtonText.textContent = `${currentLevelDetails.coins}`;
          upgradeButton.appendChild(newButtonText);
        }, 2000);
      }
    });

    // 创建进度条容器
    const progressContainer = document.createElement('div');
    progressContainer.className = 'upgrade-progress-container';
    progressContainer.style.margin = '15px 0';
    progressContainer.style.padding = '10px';
    progressContainer.style.backgroundColor = '#f0e6d2';
    progressContainer.style.borderRadius = '5px';
    progressContainer.style.border = '1px solid #d0c0a0';
    progressContainer.style.display = 'none'; // 默认隐藏

    // 创建进度条标签
    const progressLabel = document.createElement('div');
    progressLabel.className = 'upgrade-progress-label';
    progressLabel.textContent = '升级进度:';
    progressLabel.style.marginBottom = '5px';

    // 创建进度条
    const progressBarContainer = document.createElement('div');
    progressBarContainer.className = 'upgrade-progress-bar';
    progressBarContainer.style.height = '20px';
    progressBarContainer.style.backgroundColor = '#e0e0e0';
    progressBarContainer.style.borderRadius = '10px';
    progressBarContainer.style.overflow = 'hidden';
    progressBarContainer.style.margin = '5px 0';
    progressBarContainer.style.border = '1px solid #ccc';

    // 创建进度条填充
    const progressFill = document.createElement('div');
    progressFill.className = 'upgrade-progress-fill';
    progressFill.style.height = '100%';
    progressFill.style.width = '0%';
    progressFill.style.backgroundColor = '#4CAF50';
    progressFill.style.transition = 'width 0.3s';

    // 创建进度文本
    const progressText = document.createElement('div');
    progressText.className = 'upgrade-progress-text';
    progressText.textContent = '0%';
    progressText.style.textAlign = 'center';
    progressText.style.fontWeight = 'bold';

    // 组装进度条
    progressBarContainer.appendChild(progressFill);
    progressContainer.appendChild(progressLabel);
    progressContainer.appendChild(progressBarContainer);
    progressContainer.appendChild(progressText);

    // 添加所有元素到内容区域
    content.appendChild(resourceBar);
    content.appendChild(levelBar);
    content.appendChild(distributionTable);
    content.appendChild(upgradeInfo);
    content.appendChild(upgradeMaterials);
    content.appendChild(progressContainer);
    content.appendChild(upgradeButton);

    // 组装面板
    panel.appendChild(header);
    panel.appendChild(content);
    panel.appendChild(infoBtn);
    panel.appendChild(closeBtn);

    // 添加面板到UI
    farmLevelUI.appendChild(panel);

    // 添加到body
    document.body.appendChild(farmLevelUI);

    // 添加点击外部关闭功能
    farmLevelUI.addEventListener('click', (event) => {
      if (event.target === farmLevelUI) {
        document.body.removeChild(farmLevelUI);
      }
    });
  }
}
