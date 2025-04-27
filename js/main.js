// 主要游戏逻辑
document.addEventListener('DOMContentLoaded', function() {
    // 游戏状态
    const gameState = {
        mana: 3,
        maxMana: 10,
        farmers: 2,
        maxFarmers: 5,
        water: 10,
        coins: 100,
        activePage: 'farm', // 当前激活的页面
        busyFarmers: 0,     // 正在工作的农民数量
    };

    // DOM 元素
    const elements = {
        plots: document.querySelectorAll('.plot'),
        navButtons: document.querySelectorAll('.nav-btn'),
        manaFill: document.querySelector('.mana-fill'),
        farmerCount: document.querySelector('.resource:nth-child(1) span'),
        waterCount: document.querySelector('.resource:nth-child(2) span'),
        coinCount: document.querySelector('.resource:nth-child(3) span'),
    };

    // 初始化时更新UI数据
    updateUI();

    // 设置定时器，每秒回复1点魔力
    setInterval(() => {
        if (gameState.mana < gameState.maxMana) {
            gameState.mana += 1;
            updateUI();
        }
    }, 1000);

    // 地块点击事件
    elements.plots.forEach(plot => {
        plot.addEventListener('click', handlePlotClick);
        
        // 触摸反馈效果
        plot.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.95)';
        });
        
        plot.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        });
    });

    // 导航按钮点击事件
    elements.navButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const page = btn.querySelector('span').textContent;
            changePage(page);
        });
    });

    // 地块点击处理函数
    function handlePlotClick() {
        // 获取地块类型
        const isWeed = this.classList.contains('plot-weed');
        const isEmpty = this.classList.contains('plot-empty');
        const isCrop = this.classList.contains('plot-crop');
        const isFruit = this.classList.contains('plot-fruit');
        const isSpring = this.classList.contains('plot-spring');
        const isBomb = this.classList.contains('plot-bomb');
        const isRelic = this.classList.contains('plot-relic');
        
        // 根据地块类型执行相应操作
        if (isWeed) {
            clearWeed(this);
        } else if (isEmpty) {
            plantCrop(this);
        } else if (isCrop) {
            waterCrop(this);
        } else if (isFruit) {
            harvestFruit(this);
        } else if (isSpring) {
            collectSpring(this);
        } else if (isBomb) {
            // 炸弹地块已经在倒计时，无法点击操作
            showTooltip(this, '炸弹正在倒计时...');
        } else if (isRelic) {
            interactWithRelic(this);
        }
    }

    // 清理杂草
    function clearWeed(plotElement) {
        // 检查是否有空闲农民
        if (gameState.farmers - gameState.busyFarmers <= 0) {
            showTooltip(plotElement, '没有空闲农民');
            return;
        }
        
        // 分配农民清理杂草
        gameState.busyFarmers += 1;
        updateUI();
        
        // 添加正在清理的视觉效果
        plotElement.innerHTML = '<div class="farmer">👨‍🌾</div>';
        plotElement.style.opacity = '0.7';
        
        // 清理时间 2 秒
        setTimeout(() => {
            // 清理完成
            gameState.busyFarmers -= 1;
            
            // 随机决定清理后的地块类型
            const rand = Math.random();
            
            if (rand < 0.02) {
                // 2% 几率变为泉水
                plotElement.className = 'plot plot-spring';
            } else if (rand < 0.12) {
                // 10% 几率变为炸弹
                plotElement.className = 'plot plot-bomb';
                // 炸弹倒计时
                startBombCountdown(plotElement);
            } else if (rand < 0.14) {
                // 2% 几率变为遗物
                plotElement.className = 'plot plot-relic';
            } else {
                // 86% 几率变为空地
                plotElement.className = 'plot plot-empty';
            }
            
            plotElement.innerHTML = '';
            plotElement.style.opacity = '1';
            
            // 随机几率获得种子
            if (Math.random() < 0.3) {
                gameState.coins += 5;
                showTooltip(plotElement, '获得了5金币!');
            }
            
            updateUI();
        }, 2000);
    }

    // 种植作物
    function plantCrop(plotElement) {
        // 检查魔力是否足够
        if (gameState.mana < 3) {
            showTooltip(plotElement, '魔力不足');
            return;
        }
        
        // 消耗魔力
        gameState.mana -= 3;
        
        // 地块变为作物
        plotElement.className = 'plot plot-crop';
        
        // 添加血条
        const healthBar = document.createElement('div');
        healthBar.className = 'health-bar';
        
        const healthBarFill = document.createElement('div');
        healthBarFill.className = 'health-bar-fill';
        healthBarFill.style.width = '20%';
        
        healthBar.appendChild(healthBarFill);
        plotElement.appendChild(healthBar);
        
        // 作物生长
        const growthInterval = setInterval(() => {
            const fill = plotElement.querySelector('.health-bar-fill');
            const currentWidth = parseFloat(fill.style.width);
            
            if (currentWidth >= 100) {
                // 作物成熟
                clearInterval(growthInterval);
                plotElement.className = 'plot plot-fruit';
                return;
            }
            
            // 生长速度
            fill.style.width = (currentWidth + 5) + '%';
        }, 3000);
        
        updateUI();
    }

    // 浇水促进作物生长
    function waterCrop(plotElement) {
        // 检查是否有水
        if (gameState.water <= 0) {
            showTooltip(plotElement, '没有水了');
            return;
        }
        
        // 检查是否是作物地块
        const healthBar = plotElement.querySelector('.health-bar-fill');
        if (!healthBar) return;
        
        // 消耗水
        gameState.water -= 1;
        
        // 作物生长加速
        const currentWidth = parseFloat(healthBar.style.width);
        const newWidth = Math.min(currentWidth + 5, 100);
        healthBar.style.width = newWidth + '%';
        
        // 特效
        const waterEffect = document.createElement('div');
        waterEffect.className = 'water-effect';
        waterEffect.textContent = '💧';
        waterEffect.style.position = 'absolute';
        waterEffect.style.animation = 'fadeOut 1s forwards';
        plotElement.appendChild(waterEffect);
        
        setTimeout(() => {
            plotElement.removeChild(waterEffect);
        }, 1000);
        
        // 如果生长完成，变为果实
        if (newWidth >= 100) {
            plotElement.className = 'plot plot-fruit';
        }
        
        updateUI();
    }

    // 收获果实
    function harvestFruit(plotElement) {
        // 获得金币
        gameState.coins += 20;
        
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
            plotElement.removeChild(harvestEffect);
        }, 1500);
        
        // 地块变为空地
        plotElement.className = 'plot plot-empty';
        plotElement.innerHTML = '';
        
        updateUI();
    }

    // 收集泉水
    function collectSpring(plotElement) {
        // 获得水
        gameState.water += 10;
        
        // 显示收集特效
        const springEffect = document.createElement('div');
        springEffect.className = 'spring-effect';
        springEffect.textContent = '+10 💧';
        springEffect.style.position = 'absolute';
        springEffect.style.animation = 'floatUp 1.5s forwards';
        springEffect.style.color = '#3b82f6';
        springEffect.style.fontWeight = 'bold';
        plotElement.appendChild(springEffect);
        
        setTimeout(() => {
            plotElement.removeChild(springEffect);
        }, 1500);
        
        // 地块变为空地
        plotElement.className = 'plot plot-empty';
        
        updateUI();
    }

    // 与遗物互动
    function interactWithRelic(plotElement) {
        // 显示正在探索的提示
        showTooltip(plotElement, '正在探索遗物...');
        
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
            document.querySelector('.main-content').appendChild(boss);
            
            // 地块变为空地
            plotElement.className = 'plot plot-empty';
            
            // 显示Boss出现的提示
            showMessage('Boss出现了！准备战斗！');
        }, 3000);
    }

    // 炸弹倒计时
    function startBombCountdown(bombElement) {
        let countdown = 3; // 3秒倒计时
        
        // 显示倒计时
        const countdownElement = document.createElement('div');
        countdownElement.className = 'countdown';
        countdownElement.textContent = countdown;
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
                bombElement.className = 'plot plot-empty';
                bombElement.innerHTML = '';
                
                // 爆炸特效
                const explosionEffect = document.createElement('div');
                explosionEffect.className = 'explosion-effect';
                explosionEffect.textContent = '💥';
                explosionEffect.style.position = 'absolute';
                explosionEffect.style.fontSize = '30px';
                explosionEffect.style.animation = 'explosion 1s forwards';
                bombElement.appendChild(explosionEffect);
                
                setTimeout(() => {
                    bombElement.removeChild(explosionEffect);
                    
                    // 清理周围的杂草
                    clearNearbyWeeds(bombElement);
                }, 1000);
            } else {
                // 更新倒计时显示
                countdownElement.textContent = countdown;
            }
        }, 1000);
    }

    // 清理周围杂草
    function clearNearbyWeeds(centerElement) {
        // 获取所有地块
        const plots = document.querySelectorAll('.plot');
        const centerIndex = Array.from(plots).indexOf(centerElement);
        
        // 计算地块在网格中的位置
        const row = Math.floor(centerIndex / 6);
        const col = centerIndex % 6;
        
        // 十字形爆炸范围 (中心加上下左右)
        const impactIndices = [
            centerIndex,                 // 中心
            centerIndex - 6,             // 上方
            centerIndex + 6,             // 下方
            centerIndex - 1,             // 左侧
            centerIndex + 1              // 右侧
        ];
        
        // 确保索引有效 (不超出边界)
        const validIndices = impactIndices.filter(index => {
            if (index < 0 || index >= plots.length) return false;
            
            // 检查左右方向是否越过行边界
            const indexRow = Math.floor(index / 6);
            if ((index === centerIndex - 1 && indexRow !== row) || 
                (index === centerIndex + 1 && indexRow !== row)) {
                return false;
            }
            
            return true;
        });
        
        // 清理爆炸范围内的杂草
        validIndices.forEach(index => {
            const plot = plots[index];
            if (plot.classList.contains('plot-weed')) {
                plot.className = 'plot plot-empty';
                plot.innerHTML = '';
                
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

    // 切换页面
    function changePage(page) {
        // 更新导航按钮状态
        elements.navButtons.forEach(btn => {
            const btnPage = btn.querySelector('span').textContent;
            if (btnPage === page) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        // 设置当前页面
        gameState.activePage = page.toLowerCase();
        
        // 实际项目中这里会显示不同的内容面板
        console.log('切换到页面:', page);
    }

    // 显示工具提示
    function showTooltip(element, message) {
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

    // 显示全局消息
    function showMessage(message) {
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

    // 更新UI
    function updateUI() {
        // 更新魔力条
        elements.manaFill.style.width = (gameState.mana / gameState.maxMana * 100) + '%';
        
        // 更新资源显示
        elements.farmerCount.textContent = `${gameState.farmers - gameState.busyFarmers}/${gameState.farmers}`;
        elements.waterCount.textContent = gameState.water;
        elements.coinCount.textContent = gameState.coins;
    }

    // 添加CSS动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; transform: translateY(0); }
            to { opacity: 0; transform: translateY(-20px); }
        }
        
        @keyframes floatUp {
            from { opacity: 1; transform: translateY(0); }
            to { opacity: 0; transform: translateY(-30px); }
        }
        
        @keyframes explosion {
            0% { transform: scale(0.5); opacity: 0; }
            20% { transform: scale(1.5); opacity: 1; }
            100% { transform: scale(2); opacity: 0; }
        }
        
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
            10% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
        }
    `;
    document.head.appendChild(style);
}); 