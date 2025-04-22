export const WorkerSystem = {
    // 使用工人
    useWorker() {
        // 检查是否有可用工人
        if (this.busyWorkers >= this.workers) {
            this.showMessage('所有工人都在忙碌中！请等待他们完成工作。', 'warning');
            return false;
        }
        
        return true;
    },
    
    // 开始工人返回循环
    startWorkerReturn() {
        // 每10秒检查一次是否有新的杂草生长
        this.workerReturnInterval = setInterval(() => {
            // 随机生成杂草
            if (this.farm.weedCount < this.farm.maxWeeds) {
                // 找到所有空地块
                const emptyTiles = this.farm.tiles
                    .map((tile, index) => ({ tile, index }))
                    .filter(item => item.tile.type === 'empty');
                
                if (emptyTiles.length > 0) {
                    // 随机选择一个空地块生成杂草
                    const randomTile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
                    
                    this.farm.tiles[randomTile.index] = { type: 'weed' };
                    this.farm.weedCount++;
                    
                    // 更新地块视觉效果
                    this.updateTileVisual(randomTile.index);
                }
            }
            
            // 兔子宠物特殊能力：自动清理杂草
            if (this.selectedPetType === '兔子') {
                const rabbitLevel = this.getPetLevel('兔子');
                const clearChance = 0.1 * rabbitLevel; // 根据兔子等级确定清理几率
                
                if (Math.random() < clearChance) {
                    // 找到所有杂草地块
                    const weedTiles = this.farm.tiles
                        .map((tile, index) => ({ tile, index }))
                        .filter(item => item.tile.type === 'weed');
                    
                    if (weedTiles.length > 0) {
                        // 随机选择一个杂草地块清理
                        const randomWeedTile = weedTiles[Math.floor(Math.random() * weedTiles.length)];
                        
                        // 自动清理杂草，不显示消息以免打扰玩家
                        this.clearWeedTile(randomWeedTile.index, false);
                        
                        // 添加兔子清理动画效果
                        const tileElement = document.querySelector(`.farm-tile[data-index="${randomWeedTile.index}"]`);
                        if (tileElement) {
                            const rabbitEffect = document.createElement('div');
                            rabbitEffect.className = 'rabbit-effect';
                            rabbitEffect.textContent = '🐇';
                            tileElement.appendChild(rabbitEffect);
                            
                            // 动画结束后移除效果
                            setTimeout(() => {
                                if (rabbitEffect.parentNode === tileElement) {
                                    tileElement.removeChild(rabbitEffect);
                                }
                            }, 1000);
                        }
                    }
                }
            }
            
            // 小鸡宠物特殊能力：加速作物生长
            if (this.selectedPetType === '小鸡') {
                this.accelerateCropGrowth();
            }
        }, 10000);
    },
    
    // 清理所有杂草（开发者功能）
    clearAllWeeds() {
        let clearedCount = 0;
        
        for (let i = 0; i < this.farm.tiles.length; i++) {
            if (this.farm.tiles[i].type === 'weed') {
                this.farm.tiles[i] = { type: 'empty' };
                this.updateTileVisual(i);
                clearedCount++;
                
                // 显示清理效果
                const tileElement = document.querySelector(`.farm-tile[data-index="${i}"]`);
                if (tileElement) {
                    const clearEffect = document.createElement('div');
                    clearEffect.className = 'clear-effect';
                    tileElement.appendChild(clearEffect);
                    
                    // 效果动画结束后移除
                    setTimeout(() => {
                        if (clearEffect.parentNode === tileElement) {
                            tileElement.removeChild(clearEffect);
                        }
                    }, 500);
                }
            }
        }
        
        // 更新杂草计数
        this.farm.weedCount = 0;
        
        if (clearedCount > 0) {
            this.showMessage(`已清理${clearedCount}块杂草！`, 'success');
        } else {
            this.showMessage('农场中没有杂草需要清理。', 'info');
        }
    },
    
    // 清理完成效果
    showClearingCompletionEffect(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (!tileElement) return;
        
        // 创建完成效果容器
        const completionEffect = document.createElement('div');
        completionEffect.className = 'clearing-completion-effect';
        
        // 添加工人图标
        const workerIcon = document.createElement('div');
        workerIcon.className = 'worker-icon';
        workerIcon.textContent = '👨‍🌾';
        completionEffect.appendChild(workerIcon);
        
        // 添加完成标志
        const checkmark = document.createElement('div');
        checkmark.className = 'completion-checkmark';
        checkmark.textContent = '✓';
        completionEffect.appendChild(checkmark);
        
        tileElement.appendChild(completionEffect);
        
        // 随机奖励生成
        const reward = this.getWeedClearingReward();
        if (reward) {
            // 显示奖励图标
            const rewardIcon = document.createElement('div');
            rewardIcon.className = 'reward-icon';
            
            // 根据奖励类型设置图标
            if (reward.name === '种子') {
                rewardIcon.textContent = '🌱';
            } else if (reward.name === '水壶') {
                rewardIcon.textContent = '💧';
            } else if (reward.name === '宠物') {
                if (reward.type === '兔子') rewardIcon.textContent = '🐇';
                else if (reward.type === '看门狗') rewardIcon.textContent = '🐕';
                else if (reward.type === '小鸡') rewardIcon.textContent = '🐤';
                else rewardIcon.textContent = '🐾';
            } else if (reward.name === '金币') {
                rewardIcon.textContent = '💰';
            } else {
                rewardIcon.textContent = '🎁';
            }
            
            completionEffect.appendChild(rewardIcon);
            
            // 添加奖励到库存
            if (reward.name === '金币') {
                this.gold += reward.amount;
            } else if (reward.quality) {
                this.inventory.addItem(reward.name, 1, reward.quality);
            } else if (reward.type) {
                this.inventory.addItem(reward.name, 1, null, reward.type);
            } else {
                this.inventory.addItem(reward.name, 1);
            }
            
            // 更新UI
            this.updateUI();
        }
        
        // 效果动画结束后移除
        setTimeout(() => {
            if (completionEffect.parentNode === tileElement) {
                tileElement.removeChild(completionEffect);
            }
        }, 2000);
    },
    
    // 获取清理杂草的随机奖励
    getWeedClearingReward() {
        // 70%的概率获得奖励
        if (Math.random() > 0.7) return null;
        
        // 可能的奖励列表
        const rewards = [
            { name: '种子', quality: 1, weight: 40 },
            { name: '种子', quality: 2, weight: 20 },
            { name: '种子', quality: 3, weight: 10 },
            { name: '水壶', type: '普通水壶', weight: 15 },
            { name: '水壶', type: '高效水壶', weight: 5 },
            { name: '水壶', type: '魔法水壶', weight: 1 },
            { name: '宠物', type: '兔子', weight: 3 },
            { name: '宠物', type: '看门狗', weight: 3 },
            { name: '宠物', type: '小鸡', weight: 3 },
            { name: '炸弹', weight: 10 },
            { name: '金币', amount: 10, weight: 30 },
            { name: '金币', amount: 20, weight: 15 },
            { name: '金币', amount: 50, weight: 5 }
        ];
        
        // 计算总权重
        const totalWeight = rewards.reduce((sum, reward) => sum + reward.weight, 0);
        
        // 随机选择奖励
        let random = Math.random() * totalWeight;
        for (const reward of rewards) {
            random -= reward.weight;
            if (random <= 0) {
                return reward;
            }
        }
        
        // 默认返回最低级种子
        return { name: '种子', quality: 1 };
    }
}; 