export const BattleSystem = {
    // 启动防御模式
    startDefending(index) {
        const tile = this.farm.tiles[index];
        
        // 检查是否可以启动防御模式
        if (tile.type !== 'crop' && tile.type !== 'fruit') {
            this.showMessage('只能守卫作物或果实！', 'warning');
            return;
        }
        
        // 记录作物原始状态
        const originalCrop = { ...tile };
        
        // 转换作物为防御状态
        tile.defending = true;
        tile.level = 1; // 初始等级为1
        tile.attackPower = tile.quality * 2; // 攻击力基于品质
        tile.attackRange = 1; // 初始攻击范围为1
        tile.attackInterval = 2000; // 攻击间隔2秒
        tile.lastAttackTime = 0; // 上次攻击时间
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 创建野兽
        const beastCount = Math.floor(Math.random() * 3) + 3; // 3-5只野兽
        this.farm.beasts = [];
        
        // 随机生成野兽类型
        const beastTypes = ['野狼', '毒蛇', '蜘蛛', '乌鸦', '猫头鹰'];
        const eliteChance = 0.2; // 20%几率生成精英野兽
        
        // 记录战斗开始的野兽数量，用于统计
        this.battleStats.startBeasts = beastCount;
        this.battleStats.beatsDefeated = 0;
        this.battleStats.tilesDestroyed = 0;
        this.battleStats.totalBeastDamage = 0;
        this.battleStats.totalPlayerDamage = 0;
        this.battleStats.tileDamageByType = {};
        this.battleStats.beastDamageByType = {};
        
        // 清空效果
        this.activeEffects = {
            shields: {},
            healOverTime: {},
            damageReduction: {},
            damageBuff: {},
            speedBuff: {},
            traps: {},
            slows: {},
            decoys: {},
            fears: {},
            poisons: {}
        };
        
        // 生成野兽
        for (let i = 0; i < beastCount; i++) {
            const isElite = Math.random() < eliteChance;
            let beastType;
            
            if (isElite) {
                // 精英野兽类型
                const eliteTypes = ['熊', '野猪', '狐狸'];
                beastType = eliteTypes[Math.floor(Math.random() * eliteTypes.length)];
            } else {
                // 普通野兽类型
                beastType = beastTypes[Math.floor(Math.random() * beastTypes.length)];
            }
            
            // 生成野兽基础属性
            let health, damage, speed;
            
            switch (beastType) {
                case '野狼':
                    health = 30;
                    damage = 5;
                    speed = 1.5;
                    break;
                case '熊':
                    health = 80;
                    damage = 12;
                    speed = 0.8;
                    break;
                case '毒蛇':
                    health = 20;
                    damage = 4;
                    speed = 2.0;
                    break;
                case '猫头鹰':
                    health = 15;
                    damage = 2;
                    speed = 2.5;
                    break;
                case '蜘蛛':
                    health = 12;
                    damage = 3;
                    speed = 1.2;
                    break;
                case '野猪':
                    health = 60;
                    damage = 8;
                    speed = 1.0;
                    break;
                case '狐狸':
                    health = 25;
                    damage = 6;
                    speed = 1.8;
                    break;
                case '乌鸦':
                    health = 10;
                    damage = 2;
                    speed = 3.0;
                    break;
                default:
                    health = 20;
                    damage = 4;
                    speed = 1.5;
            }
            
            // 随机生成野兽位置 (避免起始位置太靠近作物)
            let position;
            do {
                const row = Math.floor(Math.random() * 5);
                const col = Math.floor(Math.random() * 5);
                position = row * 5 + col;
                
                // 确保野兽不会生成在作物上或其周围
                const beastRow = Math.floor(position / 5);
                const beastCol = position % 5;
                const targetRow = Math.floor(index / 5);
                const targetCol = index % 5;
                
                const distance = Math.abs(beastRow - targetRow) + Math.abs(beastCol - targetCol);
            } while (position === index || this.farm.beasts.some(b => b.position === position) || 
                     Math.abs(Math.floor(position / 5) - Math.floor(index / 5)) + 
                     Math.abs((position % 5) - (index % 5)) < 2);
            
            // 创建野兽对象
            const beast = {
                id: `beast-${i}`,
                type: beastType,
                health,
                maxHealth: health,
                damage,
                speed,
                position,
                target: index,
                lastMoveTime: Date.now(),
                state: 'moving', // 移动中
                specialCooldown: 0,
                attackCooldown: 0
            };
            
            this.farm.beasts.push(beast);
        }
        
        // 设置农场为防御模式
        this.farm.guarding = true;
        this.farm.guardingTile = index;
        
        // 更新技能按钮状态
        this.updatePotionButton();
        
        // 启动战斗计时器
        this.battleStartTime = Date.now();
        this.battleTimerInterval = setInterval(() => this.updateBattleTimer(), 1000);
        
        // 启动野兽行动计时器
        this.beastActionInterval = setInterval(() => this.updateBeastActions(), 100);
        
        // 渲染野兽
        this.renderBeasts(this.farm.beasts);
        
        // 显示消息
        this.showMessage('守卫模式已启动！保护你的作物！', 'warning');
    },

    // 结束防御模式
    endDefending(success) {
        // 清除计时器
        this.clearBattleIntervals();
        
        // 恢复农场状态
        this.farm.guarding = false;
        
        const guardedTileIndex = this.farm.guardingTile;
        const guardedTile = this.farm.tiles[guardedTileIndex];
        
        // 移除野兽
        const beastsContainer = document.getElementById('beasts-container');
        if (beastsContainer) {
            beastsContainer.innerHTML = '';
        }
        
        // 移除目标指示器
        this.clearTargetIndicators();
        
        // 根据战斗结果处理
        if (success) {
            // 胜利：恢复地块，增加奖励
            guardedTile.defending = false;
            
            // 胜利奖励
            const goldReward = Math.floor(Math.random() * 50) + 20; // 20-69金币
            this.gold += goldReward;
            
            // 更新积分
            const scoreReward = Math.floor(Math.random() * 30) + 10; // 10-39积分
            this.score += scoreReward;
            
            // 显示胜利信息
            this.showMessage(`守卫成功！获得${goldReward}金币和${scoreReward}积分！`, 'success');
            
            // 更新UI
            this.updateUI();
            
            // 显示战斗统计
            this.showBattleStatsPanel(true);
        } else {
            // 失败：移除地块
            this.farm.tiles[guardedTileIndex] = { type: 'empty' };
            
            // 显示失败信息
            this.showMessage('守卫失败！作物被摧毁了...', 'error');
            
            // 显示战斗统计
            this.showBattleStatsPanel(false);
        }
        
        // 更新地块视觉效果
        this.updateTileVisual(guardedTileIndex);
        
        // 更新技能按钮状态
        this.updatePotionButton();
    },

    // 显示战斗统计面板
    showBattleStatsPanel(victory) {
        const statsPanel = document.getElementById('battle-stats-panel');
        if (!statsPanel) return;
        
        statsPanel.innerHTML = '';
        statsPanel.classList.add('active');
        
        // 标题
        const title = document.createElement('h3');
        title.textContent = victory ? '战斗胜利！' : '战斗失败';
        title.className = victory ? 'victory-title' : 'defeat-title';
        statsPanel.appendChild(title);
        
        // 战斗时间
        const battleDuration = Math.floor((Date.now() - this.battleStartTime) / 1000);
        const timeDisplay = document.createElement('div');
        timeDisplay.className = 'battle-time';
        timeDisplay.innerHTML = `<span>战斗时间:</span> ${Math.floor(battleDuration / 60)}分${battleDuration % 60}秒`;
        statsPanel.appendChild(timeDisplay);
        
        // 创建统计信息容器
        const statsContainer = document.createElement('div');
        statsContainer.className = 'battle-stats-container';
        
        // 击败野兽数量
        const defeatedBeasts = document.createElement('div');
        defeatedBeasts.className = 'stat-item';
        defeatedBeasts.innerHTML = `<span>击败野兽:</span> ${this.battleStats.beatsDefeated}/${this.battleStats.startBeasts}`;
        statsContainer.appendChild(defeatedBeasts);
        
        // 摧毁地块数量
        const destroyedTiles = document.createElement('div');
        destroyedTiles.className = 'stat-item';
        destroyedTiles.innerHTML = `<span>摧毁地块:</span> ${this.battleStats.tilesDestroyed}`;
        statsContainer.appendChild(destroyedTiles);
        
        // 造成伤害
        const playerDamage = document.createElement('div');
        playerDamage.className = 'stat-item';
        playerDamage.innerHTML = `<span>造成伤害:</span> ${Math.floor(this.battleStats.totalPlayerDamage)}`;
        statsContainer.appendChild(playerDamage);
        
        // 受到伤害
        const beastDamage = document.createElement('div');
        beastDamage.className = 'stat-item';
        beastDamage.innerHTML = `<span>受到伤害:</span> ${Math.floor(this.battleStats.totalBeastDamage)}`;
        statsContainer.appendChild(beastDamage);
        
        // 治疗量
        const healing = document.createElement('div');
        healing.className = 'stat-item';
        healing.innerHTML = `<span>治疗量:</span> ${Math.floor(this.battleStats.totalHealing)}`;
        statsContainer.appendChild(healing);
        
        statsPanel.appendChild(statsContainer);
        
        // 添加关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            statsPanel.classList.remove('active');
        });
        statsPanel.appendChild(closeBtn);
    },

    // 清除战斗计时器
    clearBattleIntervals() {
        if (this.battleTimerInterval) {
            clearInterval(this.battleTimerInterval);
            this.battleTimerInterval = null;
        }
        
        if (this.beastActionInterval) {
            clearInterval(this.beastActionInterval);
            this.beastActionInterval = null;
        }
    },

    // 更新战斗计时器
    updateBattleTimer() {
        const battleTime = Math.floor((Date.now() - this.battleStartTime) / 1000);
        const minutes = Math.floor(battleTime / 60);
        const seconds = battleTime % 60;
        
        // 更新显示
        const timerDisplay = document.getElementById('battle-timer');
        if (timerDisplay) {
            timerDisplay.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
        } else {
            // 如果计时器显示不存在，创建一个
            const statusBar = document.getElementById('status-bar');
            if (statusBar) {
                const timerElement = document.createElement('div');
                timerElement.id = 'battle-timer';
                timerElement.className = 'battle-timer';
                timerElement.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
                statusBar.appendChild(timerElement);
            }
        }
    }
}; 