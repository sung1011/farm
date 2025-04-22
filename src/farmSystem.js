export const FarmSystem = {
    // 创建农场网格
    createFarmGrid() {
        const farmGrid = document.getElementById('farm-grid');
        if (!farmGrid) return;
        
        farmGrid.innerHTML = ''; // 清空网格
        
        // 创建5x5的农场网格
        for (let i = 0; i < 25; i++) {
            const tile = document.createElement('div');
            tile.className = 'farm-tile';
            tile.setAttribute('data-index', i);
            
            tile.addEventListener('click', () => this.handleTileClick(i));
            
            // 如果启用了战斗模式，添加攻击事件监听器
            if (this.farm.guarding) {
                tile.addEventListener('click', this.handleBattleClick.bind(this));
            }
            
            farmGrid.appendChild(tile);
            
            // 更新地块的可视状态
            this.updateTileVisual(i);
        }
    },
    
    // 清理杂草地块
    clearWeedTile(index, showMessage = true) {
        if (this.busyWorkers >= this.workers) {
            this.showMessage('所有工人都在忙碌中！请等待他们完成工作。', 'warning');
            return false;
        }
        
        if (this.farm.tiles[index].type !== 'weed') {
            this.showMessage('只能清理杂草！', 'warning');
            return false;
        }
        
        this.busyWorkers++;
        this.updateStatusBar();
        
        // 设置工人开始工作的时间戳
        const startTime = Date.now();
        
        // 计算清理时间（受工人擅长程度影响）
        let clearingTime = 10 * 1000; // 基础时间10秒
        
        // 显示进度条
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        const progressBar = document.createElement('div');
        progressBar.className = 'cleaning-progress';
        const progressFill = document.createElement('div');
        progressFill.className = 'cleaning-progress-fill';
        progressBar.appendChild(progressFill);
        tileElement.appendChild(progressBar);
        
        // 每100毫秒更新进度条
        const updateInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / clearingTime * 100, 100);
            progressFill.style.width = `${progress}%`;
            
            if (elapsed >= clearingTime) {
                clearInterval(updateInterval);
                
                // 清理杂草
                this.farm.tiles[index].type = 'empty';
                this.farm.tiles[index].growthStage = 0;
                this.farm.weedCount--; // 减少杂草计数
                
                // 移除进度条
                if (progressBar.parentNode === tileElement) {
                    tileElement.removeChild(progressBar);
                }
                
                // 随机奖励
                this.showClearingCompletionEffect(index);
                const reward = this.getWeedClearingReward();
                if (reward && showMessage) {
                    this.showMessage(`工人完成清理，发现了隐藏的 ${reward.name}！`, 'success');
                }
                
                // 更新地块状态
                this.updateTileVisual(index);
                
                // 减少忙碌工人数量
                this.busyWorkers--;
                this.updateStatusBar();
            }
        }, 100);
        
        return true;
    },
    
    // 处理地块点击事件
    handleTileClick(index) {
        // 首先检查是否在特殊模式下
        if (this.mode === 'skill') {
            // 在技能模式下，调用急救栏的技能目标选择方法
            if (this.firstAidBar && this.firstAidBar.selectedSkill) {
                this.firstAidBar.applySelectedSkillToTarget(index);
                return;
            }
        }
        
        const tile = this.farm.tiles[index];
        
        // 防御模式启动特殊处理
        if (tile.defending) {
            // 如果正在防御模式，只允许使用技能
            this.showMessage('此地块正在守卫模式中，无法进行农场操作', 'warning');
            return;
        }
        
        // 根据地块类型和当前模式处理点击事件
        if (tile.type === 'empty') {
            // 空地：种植种子
            this.plantSeed(index);
        } else if (tile.type === 'crop') {
            // 作物：浇水
            this.waterCrop(index);
        } else if (tile.type === 'weed') {
            // 杂草：清理杂草
            this.clearWeedTile(index);
        } else if (tile.type === 'fruit') {
            // 果实：收获
            this.collectAndUseItem(index);
        } else if (tile.type === 'relic') {
            // 遗物：收集
            this.collectAndUseItem(index);
        } else if (tile.type === 'explosive') {
            // 炸弹：使用
            this.useExplosive(index);
        }
    },
    
    // 种植种子
    plantSeed(index) {
        // 检查选择的种子质量
        const seedItems = this.inventory.getItems().filter(item => 
            item.name === '种子' && item.quality === this.selectedSeedQuality);
        
        if (seedItems.length === 0) {
            this.showMessage(`没有${this.selectedSeedQuality}级种子！`, 'error');
            return;
        }
        
        // 检查是否超过作物上限
        const cropCount = this.farm.tiles.filter(tile => 
            tile.type === 'crop' || tile.type === 'fruit').length;
        
        if (cropCount >= this.farm.maxCrops) {
            this.showMessage(`农场已经有${this.farm.maxCrops}个作物了，无法再种植！`, 'warning');
            return;
        }
        
        // 执行种植
        this.farm.tiles[index] = {
            type: 'crop',
            quality: this.selectedSeedQuality,
            growthStage: 0,
            maxGrowthStage: 5, // 生长阶段上限
            waterLevel: 0,
            health: this.selectedSeedQuality * 10, // 生命值根据品质确定
            maxHealth: this.selectedSeedQuality * 10
        };
        
        // 更新视觉效果
        this.updateTileVisual(index);
        
        // 消耗种子
        this.inventory.removeItem('种子', 1, this.selectedSeedQuality);
        this.updateSeedButton();
        
        // 显示成功消息
        this.showMessage(`成功种植了${this.selectedSeedQuality}级种子！`, 'success');
        
        // 触发教程事件
        if (this.tutorialManager) {
            this.tutorialManager.triggerAction('seed-planted');
        }
    },
    
    // 浇水
    waterCrop(index) {
        const tile = this.farm.tiles[index];
        
        // 检查是否是作物
        if (tile.type !== 'crop') {
            this.showMessage('只能给作物浇水！', 'warning');
            return;
        }
        
        // 检查是否已浇水
        if (tile.waterLevel >= 100) {
            this.showMessage('这个作物已经充分浇水了！', 'warning');
            return;
        }
        
        // 检查是否有水壶
        const waterItems = this.inventory.getItems().filter(item => 
            item.name === '水壶' && (!this.selectedWaterPotType || item.type === this.selectedWaterPotType));
        
        if (waterItems.length === 0) {
            this.showMessage('没有水壶！', 'error');
            return;
        }
        
        // 根据水壶类型确定浇水效果
        let waterAmount = 100; // 默认补满水分
        let growthBoost = 0;   // 默认无生长加速
        
        // 根据不同水壶调整参数
        if (this.selectedWaterPotType === '高效水壶') {
            growthBoost = 1;  // 高效水壶额外增加1点生长
        } else if (this.selectedWaterPotType === '魔法水壶') {
            growthBoost = 2;  // 魔法水壶额外增加2点生长
        }
        
        // 应用浇水效果
        tile.waterLevel = 100;
        
        // 提升生长阶段
        if (growthBoost > 0 && tile.growthStage < tile.maxGrowthStage) {
            tile.growthStage += growthBoost;
            // 确保不超过最大生长阶段
            if (tile.growthStage > tile.maxGrowthStage) {
                tile.growthStage = tile.maxGrowthStage;
            }
        }
        
        // 刷新地块显示
        this.updateTileVisual(index);
        
        // 显示浇水效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        const waterEffect = document.createElement('div');
        waterEffect.className = 'water-effect';
        tileElement.appendChild(waterEffect);
        
        // 水效果动画结束后移除元素
        setTimeout(() => {
            if (waterEffect.parentNode === tileElement) {
                tileElement.removeChild(waterEffect);
            }
        }, 1000);
        
        // 显示成功消息
        let message = '浇水成功！';
        if (growthBoost > 0) {
            message += `使用${this.selectedWaterPotType}加速了生长！`;
        }
        this.showMessage(message, 'success');
        
        // 触发教程事件
        if (this.tutorialManager) {
            this.tutorialManager.triggerAction('crop-watered');
        }
    },
    
    // 收集并使用物品
    collectAndUseItem(index) {
        const tile = this.farm.tiles[index];
        
        if (tile.type === 'fruit') {
            // 收获果实
            const quality = tile.quality || 1;
            
            // 根据品质增加积分
            const scoreGain = quality * 10;
            this.score += scoreGain;
            
            // 显示得分动画
            const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
            const scorePopup = document.createElement('div');
            scorePopup.className = 'score-popup';
            scorePopup.textContent = `+${scoreGain}`;
            tileElement.appendChild(scorePopup);
            
            // 动画完成后移除
            setTimeout(() => {
                if (scorePopup.parentNode === tileElement) {
                    tileElement.removeChild(scorePopup);
                }
            }, 1500);
            
            // 清空地块
            this.farm.tiles[index] = { type: 'empty' };
            this.updateTileVisual(index);
            
            // 更新积分显示
            this.updateUI();
            
            // 显示消息
            this.showMessage(`收获了${quality}级果实，获得了${scoreGain}积分！`, 'success');
            
            // 触发教程事件
            if (this.tutorialManager) {
                this.tutorialManager.triggerAction('fruit-harvested');
            }
        } else if (tile.type === 'relic') {
            // 收集遗物
            // 随机奖励金币
            const goldReward = Math.floor(Math.random() * 50) + 50; // 50-99金币
            this.gold += goldReward;
            
            // 提供一个随机物品奖励
            const itemRewards = [
                { name: '种子', quality: Math.floor(Math.random() * 3) + 1, count: Math.floor(Math.random() * 3) + 1 },
                { name: '水壶', type: '普通水壶', count: 1 },
                { name: '炸弹', count: 1 }
            ];
            
            const randomReward = itemRewards[Math.floor(Math.random() * itemRewards.length)];
            if (randomReward.quality) {
                this.inventory.addItem(randomReward.name, randomReward.count, randomReward.quality);
                this.showMessage(`获得了${randomReward.count}个${randomReward.quality}级${randomReward.name}！`, 'success');
            } else if (randomReward.type) {
                this.inventory.addItem(randomReward.name, randomReward.count, null, randomReward.type);
                this.showMessage(`获得了${randomReward.count}个${randomReward.type}！`, 'success');
            } else {
                this.inventory.addItem(randomReward.name, randomReward.count);
                this.showMessage(`获得了${randomReward.count}个${randomReward.name}！`, 'success');
            }
            
            // 显示金币奖励
            this.showMessage(`遗物中发现了${goldReward}金币！`, 'success');
            
            // 清空地块
            this.farm.tiles[index] = { type: 'empty' };
            this.updateTileVisual(index);
            
            // 更新UI
            this.updateUI();
        }
    },
    
    // 更新地块视觉效果
    updateTileVisual(index) {
        const tile = this.farm.tiles[index];
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        
        if (!tileElement) return;
        
        // 清除所有先前的类
        tileElement.className = 'farm-tile';
        tileElement.innerHTML = '';  // 清除内部内容
        
        if (tile.type === 'empty') {
            tileElement.classList.add('empty-tile');
        } else if (tile.type === 'crop') {
            tileElement.classList.add('crop-tile');
            tileElement.classList.add(`growth-stage-${tile.growthStage}`);
            
            // 添加品质标识
            const qualityDisplay = document.createElement('div');
            qualityDisplay.className = 'quality-display';
            qualityDisplay.textContent = `${tile.quality}★`;
            tileElement.appendChild(qualityDisplay);
            
            // 如果作物已成熟，改为果实类型
            if (tile.growthStage >= tile.maxGrowthStage) {
                tile.type = 'fruit';
                this.updateTileVisual(index); // 递归调用以更新为果实
                return;
            }
            
            // 添加水分指示器
            const waterIndicator = document.createElement('div');
            waterIndicator.className = 'water-indicator';
            const waterFill = document.createElement('div');
            waterFill.className = 'water-fill';
            waterFill.style.width = `${tile.waterLevel}%`;
            waterIndicator.appendChild(waterFill);
            tileElement.appendChild(waterIndicator);
            
            // 添加生命值指示器
            if (this.farm.guarding) {
                this.addHealthBar(tileElement, tile.health, tile.maxHealth);
            }
        } else if (tile.type === 'fruit') {
            tileElement.classList.add('fruit-tile');
            
            // 果实闪烁效果
            tileElement.classList.add('fruit-ready');
            
            // 添加品质标识
            const qualityDisplay = document.createElement('div');
            qualityDisplay.className = 'quality-display';
            qualityDisplay.textContent = `${tile.quality}★`;
            tileElement.appendChild(qualityDisplay);
            
            // 添加生命值指示器
            if (this.farm.guarding) {
                this.addHealthBar(tileElement, tile.health, tile.maxHealth);
            }
        } else if (tile.type === 'weed') {
            tileElement.classList.add('weed-tile');
            
            // 随机选择杂草类型 (视觉效果)
            const weedTypes = ['weed-1', 'weed-2', 'weed-3'];
            if (!tile.weedVariant) {
                tile.weedVariant = weedTypes[Math.floor(Math.random() * weedTypes.length)];
            }
            tileElement.classList.add(tile.weedVariant);
        } else if (tile.type === 'relic') {
            tileElement.classList.add('relic-tile');
            
            // 添加闪光效果
            const glowEffect = document.createElement('div');
            glowEffect.className = 'glow-effect';
            tileElement.appendChild(glowEffect);
        } else if (tile.type === 'explosive') {
            tileElement.classList.add('explosive-tile');
            
            // 添加倒计时显示
            if (tile.countdown) {
                const countdownDisplay = document.createElement('div');
                countdownDisplay.className = 'countdown-display';
                countdownDisplay.textContent = tile.countdown;
                tileElement.appendChild(countdownDisplay);
            }
        }
        
        // 守卫模式下的额外显示
        if (this.farm.guarding && tile.defending) {
            tileElement.classList.add('defending-tile');
            
            // 添加守卫标志
            const guardIcon = document.createElement('div');
            guardIcon.className = 'guard-icon';
            guardIcon.innerHTML = '🛡️';
            tileElement.appendChild(guardIcon);
            
            // 如果有等级，显示等级
            if (tile.level) {
                this.addLevelDisplay(tileElement, tile.level);
            }
            
            // 显示攻击力
            if (tile.attackPower) {
                this.addAttackDisplay(tileElement, tile.attackPower);
            }
            
            // 添加生命值指示器
            this.addHealthBar(tileElement, tile.health, tile.maxHealth);
            
            // 添加攻击范围指示器
            if (tile.attackRange) {
                tileElement.setAttribute('data-attack-range', tile.attackRange);
            }
        }
        
        // 如果有技能效果，显示效果图标
        if (tile.activeEffects && Object.keys(tile.activeEffects).length > 0) {
            const effectsContainer = document.createElement('div');
            effectsContainer.className = 'effects-container';
            
            // 遍历所有效果
            for (const effectType in tile.activeEffects) {
                const effectIcon = document.createElement('div');
                effectIcon.className = `effect-icon ${effectType}-effect`;
                
                // 根据效果类型设置图标
                switch (effectType) {
                    case 'shield':
                        effectIcon.textContent = '🛡️';
                        break;
                    case 'healing':
                        effectIcon.textContent = '💚';
                        break;
                    case 'damageReduction':
                        effectIcon.textContent = '⚔️';
                        break;
                    case 'speedBoost':
                        effectIcon.textContent = '⚡';
                        break;
                    case 'trap':
                        effectIcon.textContent = '⚓';
                        break;
                    default:
                        effectIcon.textContent = '✨';
                }
                
                effectsContainer.appendChild(effectIcon);
            }
            
            tileElement.appendChild(effectsContainer);
        }
    },
    
    // 使用炸弹
    useExplosive(index) {
        // 实现炸弹逻辑
        const tile = this.farm.tiles[index];
        
        if (tile.type !== 'explosive') {
            this.showMessage('此地块不是炸弹！', 'error');
            return;
        }
        
        // 开始炸弹倒计时
        if (!tile.countdown) {
            tile.countdown = 3; // 3秒倒计时
            this.updateTileVisual(index);
            
            // 启动倒计时
            const countdownInterval = setInterval(() => {
                tile.countdown--;
                this.updateTileVisual(index);
                
                if (tile.countdown <= 0) {
                    clearInterval(countdownInterval);
                    this.explodeTile(index);
                }
            }, 1000);
            
            this.showMessage('炸弹已激活，3秒后爆炸！', 'warning');
        }
    },
    
    // 炸弹爆炸
    explodeTile(targetIndex) {
        // 获取爆炸范围内的地块 (3x3 区域)
        const targetRow = Math.floor(targetIndex / 5);
        const targetCol = targetIndex % 5;
        
        // 爆炸的地块包括中心和周围8个地块
        for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
            for (let colOffset = -1; colOffset <= 1; colOffset++) {
                const row = targetRow + rowOffset;
                const col = targetCol + colOffset;
                
                // 检查是否在边界内
                if (row >= 0 && row < 5 && col >= 0 && col < 5) {
                    const affectedIndex = row * 5 + col;
                    
                    // 如果是杂草，清除杂草
                    if (this.farm.tiles[affectedIndex].type === 'weed') {
                        this.farm.tiles[affectedIndex] = { type: 'empty' };
                        this.farm.weedCount--; // 减少杂草计数
                    }
                    
                    // 更新地块显示
                    this.updateTileVisual(affectedIndex);
                    
                    // 显示爆炸效果
                    const tileElement = document.querySelector(`.farm-tile[data-index="${affectedIndex}"]`);
                    const explosionEffect = document.createElement('div');
                    explosionEffect.className = 'explosion-effect';
                    tileElement.appendChild(explosionEffect);
                    
                    // 爆炸效果动画结束后移除
                    setTimeout(() => {
                        if (explosionEffect.parentNode === tileElement) {
                            tileElement.removeChild(explosionEffect);
                        }
                    }, 1000);
                }
            }
        }
        
        // 中心地块改为空地
        this.farm.tiles[targetIndex] = { type: 'empty' };
        this.updateTileVisual(targetIndex);
        
        this.showMessage('炸弹爆炸，清除了周围的杂草！', 'success');
    },
    
    // 开始遗物倒计时
    startRelicCountdown(index) {
        const tile = this.farm.tiles[index];
        if (tile.type !== 'empty') {
            this.showMessage('只能在空地上放置遗物！', 'warning');
            return false;
        }
        
        // 转换地块为遗物
        this.farm.tiles[index] = {
            type: 'relic',
            countdown: 60 // 60秒后激活
        };
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 显示倒计时
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        const countdownDisplay = document.createElement('div');
        countdownDisplay.className = 'relic-countdown';
        tileElement.appendChild(countdownDisplay);
        
        // 启动倒计时
        this.relicCountdownInterval = setInterval(() => {
            tile.countdown--;
            countdownDisplay.textContent = tile.countdown;
            
            if (tile.countdown <= 0) {
                clearInterval(this.relicCountdownInterval);
                this.relicCountdownInterval = null;
                
                // 倒计时结束，遗物激活
                if (countdownDisplay.parentNode === tileElement) {
                    tileElement.removeChild(countdownDisplay);
                }
                
                this.showMessage('遗物已激活，点击收集奖励！', 'success');
            }
        }, 1000);
        
        return true;
    },
    
    // 开始作物生长
    startCropGrowth() {
        // 每15秒检查一次作物生长
        setInterval(() => {
            this.farm.tiles.forEach((tile, index) => {
                if (tile.type === 'crop' && tile.growthStage < tile.maxGrowthStage) {
                    // 只有水分足够时才生长
                    if (tile.waterLevel > 0) {
                        // 减少水分
                        tile.waterLevel -= 10;
                        
                        // 生长概率：水分越高越容易生长
                        const growthChance = tile.waterLevel / 100;
                        if (Math.random() < growthChance) {
                            tile.growthStage++;
                            this.updateTileVisual(index);
                            
                            // 显示生长效果
                            const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                            if (tileElement) {
                                const growthEffect = document.createElement('div');
                                growthEffect.className = 'growth-effect';
                                tileElement.appendChild(growthEffect);
                                
                                // 效果动画结束后移除
                                setTimeout(() => {
                                    if (growthEffect.parentNode === tileElement) {
                                        tileElement.removeChild(growthEffect);
                                    }
                                }, 1000);
                            }
                        }
                    }
                }
            });
        }, 15000);
    },
    
    // 加速作物生长 (用于宠物效果或道具)
    accelerateCropGrowth() {
        // 5%的几率对每个作物增加一点生长
        this.farm.tiles.forEach((tile, index) => {
            if (tile.type === 'crop' && tile.growthStage < tile.maxGrowthStage) {
                // 5%的几率生长
                if (Math.random() < 0.05) {
                    tile.growthStage++;
                    this.updateTileVisual(index);
                    
                    // 显示生长效果
                    const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                    if (tileElement) {
                        const growthEffect = document.createElement('div');
                        growthEffect.className = 'growth-effect special-growth';
                        tileElement.appendChild(growthEffect);
                        
                        // 效果动画结束后移除
                        setTimeout(() => {
                            if (growthEffect.parentNode === tileElement) {
                                tileElement.removeChild(growthEffect);
                            }
                        }, 1000);
                    }
                }
            }
        });
    }
}; 