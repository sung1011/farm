// 简化的自动测试脚本
console.log('🔧 启动简化版漂字特效测试...');

// 等待页面加载完成
function waitForPageLoad() {
    return new Promise((resolve) => {
        if (document.readyState === 'complete') {
            resolve();
        } else {
            window.addEventListener('load', resolve);
        }
    });
}

// 模拟显示治疗漂字特效
function showHealthRegenerationEffect(element, healAmount) {
    if (healAmount <= 0) return;

    const healEffect = document.createElement('div');
    healEffect.className = 'health-regen-effect';
    healEffect.textContent = `+${Math.round(healAmount)}`;
    healEffect.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #22c55e;
      font-weight: bold;
      font-size: 16px;
      z-index: 15000;
      pointer-events: none;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
      animation: healthRegenFloat 1.5s ease-out forwards;
    `;

    element.appendChild(healEffect);
    console.log('✅ 漂字特效已添加到元素:', element);

    // 1.5秒后移除效果
    setTimeout(() => {
      if (element.contains(healEffect)) {
        element.removeChild(healEffect);
        console.log('🗑️ 漂字特效已移除');
      }
    }, 1500);
}

// 添加CSS动画
function addHealthRegenAnimations() {
    if (document.getElementById('health-regen-animations')) {
        return;
    }

    const style = document.createElement('style');
    style.id = 'health-regen-animations';
    style.textContent = `
      @keyframes healthRegenFloat {
        0% { 
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
        30% { 
          opacity: 1;
          transform: translate(-50%, -60%) scale(1.1);
        }
        100% { 
          opacity: 0;
          transform: translate(-50%, -80%) scale(0.8);
        }
      }
    `;
    document.head.appendChild(style);
    console.log('✅ CSS动画已添加');
}

// 主测试函数
async function runTest() {
    try {
        await waitForPageLoad();
        console.log('📄 页面已加载完成');

        // 添加CSS动画
        addHealthRegenAnimations();

        // 等待游戏加载
        let attempts = 0;
        const maxAttempts = 50;
        
        while (attempts < maxAttempts) {
            attempts++;
            
            // 检查是否有地块元素
            const tiles = document.querySelectorAll('[data-index]');
            console.log(`⏳ 尝试 ${attempts}/${maxAttempts}, 找到 ${tiles.length} 个地块`);
            
            if (tiles.length > 0) {
                console.log('✅ 找到地块，开始测试漂字特效');
                
                // 测试第一个地块
                const firstTile = tiles[0];
                console.log('🎯 使用地块:', firstTile);
                console.log('地块位置:', firstTile.getBoundingClientRect());
                
                // 显示漂字特效
                showHealthRegenerationEffect(firstTile, 25);
                
                // 每秒钟测试一次
                let testCount = 0;
                const testInterval = setInterval(() => {
                    testCount++;
                    const testValue = 10 + testCount * 5;
                    console.log(`🔄 测试 ${testCount}: 显示 +${testValue}`);
                    showHealthRegenerationEffect(firstTile, testValue);
                    
                    if (testCount >= 5) {
                        clearInterval(testInterval);
                        console.log('✅ 测试完成！');
                    }
                }, 2000);
                
                return;
            }
            
            // 等待100ms后重试
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.error('❌ 超时：未找到地块元素');
        
    } catch (error) {
        console.error('❌ 测试失败:', error);
    }
}

// 立即运行测试
runTest();
