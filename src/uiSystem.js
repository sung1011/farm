export const UISystem = {
    // 更新UI
    updateUI() {
        this.updateStatusBar();
        this.updateBackpackButton();
        this.updateProgressDisplay();
        this.updateSeedButton();
        this.updateWaterButton();
        this.updatePetButton();
        this.updatePotionButton();
    },
    
    // 数值变化动画
    animateValueChange(elementId, newValue, oldValue) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        // 如果没有旧值，直接更新
        if (oldValue === undefined) {
            element.textContent = newValue;
            return;
        }
        
        // 创建临时元素显示变化
        const changeElement = document.createElement('span');
        changeElement.className = 'value-change';
        const difference = newValue - oldValue;
        
        if (difference > 0) {
            changeElement.textContent = `+${difference}`;
            changeElement.className += ' positive-change';
        } else if (difference < 0) {
            changeElement.textContent = difference;
            changeElement.className += ' negative-change';
        } else {
            // 没有变化，不显示动画
            return;
        }
        
        element.appendChild(changeElement);
        
        // 设置新值
        element.childNodes[0].textContent = newValue;
        
        // 动画结束后移除
        setTimeout(() => {
            if (changeElement.parentNode === element) {
                element.removeChild(changeElement);
            }
        }, 2000);
    },
    
    // 更新状态栏
    updateStatusBar() {
        // 更新金币显示
        const goldDisplay = document.getElementById('gold-value');
        if (goldDisplay) {
            goldDisplay.textContent = this.gold;
        }
        
        // 更新积分显示
        const scoreDisplay = document.getElementById('score-value');
        if (scoreDisplay) {
            scoreDisplay.textContent = this.score;
        }
        
        // 更新工人状态
        const staminaValue = document.getElementById('stamina-value');
        if (staminaValue) {
            staminaValue.textContent = `${this.workers - this.busyWorkers}/${this.workers}`;
        }
        
        // 更新工人进度条
        const staminaBar = document.getElementById('stamina-bar');
        if (staminaBar) {
            const availableWorkerPercent = ((this.workers - this.busyWorkers) / this.workers) * 100;
            staminaBar.style.width = `${availableWorkerPercent}%`;
            
            // 根据可用工人比例设置颜色
            if (availableWorkerPercent > 70) {
                staminaBar.style.background = 'linear-gradient(90deg, #2196F3, #03A9F4)'; // 蓝色
            } else if (availableWorkerPercent > 30) {
                staminaBar.style.background = 'linear-gradient(90deg, #FFC107, #FF9800)'; // 橙色
            } else {
                staminaBar.style.background = 'linear-gradient(90deg, #F44336, #D32F2F)'; // 红色
            }
        }
        
        // 如果有宠物激活，显示宠物状态
        if (this.selectedPetType) {
            const petStatus = document.getElementById('pet-status');
            if (!petStatus) {
                // 创建宠物状态显示
                const statusBar = document.getElementById('status-bar');
                const petStatusDiv = document.createElement('div');
                petStatusDiv.id = 'pet-status';
                petStatusDiv.className = 'status-item';
                
                let petIcon = '🐾';
                if (this.selectedPetType === '看门狗') petIcon = '🐕';
                else if (this.selectedPetType === '兔子') petIcon = '🐇';
                else if (this.selectedPetType === '小鸡') petIcon = '🐤';
                
                petStatusDiv.innerHTML = `
                    <div class="pet-icon">${petIcon}</div>
                    <div class="pet-name">${this.selectedPetType}</div>
                    <div class="pet-level">Lv.${this.getActivePetLevel()}</div>
                `;
                
                statusBar.appendChild(petStatusDiv);
            } else {
                // 更新现有宠物状态
                let petIcon = '🐾';
                if (this.selectedPetType === '看门狗') petIcon = '🐕';
                else if (this.selectedPetType === '兔子') petIcon = '🐇';
                else if (this.selectedPetType === '小鸡') petIcon = '🐤';
                
                petStatus.innerHTML = `
                    <div class="pet-icon">${petIcon}</div>
                    <div class="pet-name">${this.selectedPetType}</div>
                    <div class="pet-level">Lv.${this.getActivePetLevel()}</div>
                `;
            }
        } else {
            // 移除宠物状态显示
            const petStatus = document.getElementById('pet-status');
            if (petStatus) {
                petStatus.remove();
            }
        }
    },
    
    // 显示消息
    showMessage(message, type = 'info') {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${type}`;
        messageElement.textContent = message;
        
        this.messageContainer.appendChild(messageElement);
        
        // 设置消息自动消失
        setTimeout(() => {
            messageElement.classList.add('fade-out');
            setTimeout(() => {
                if (messageElement.parentNode === this.messageContainer) {
                    this.messageContainer.removeChild(messageElement);
                }
            }, 500);
        }, 3000);
    },
    
    // 更新进度显示
    updateProgressDisplay() {
        // 统计农场进度
        const totalTiles = 25; // 农场总地块数
        const tiles = this.farm.tiles;
        
        // 计算不同类型地块数量
        const counts = {
            empty: 0,
            crop: 0,
            fruit: 0,
            weed: 0,
            relic: 0,
            explosive: 0
        };
        
        tiles.forEach(tile => {
            if (counts[tile.type] !== undefined) {
                counts[tile.type]++;
            }
        });
        
        // 更新农场统计数据
        const statsContainer = document.getElementById('farm-stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="stat-item">
                    <div class="stat-icon">🌱</div>
                    <div class="stat-value">${counts.crop}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-icon">🍎</div>
                    <div class="stat-value">${counts.fruit}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-icon">🌿</div>
                    <div class="stat-value">${counts.weed}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-icon">🧪</div>
                    <div class="stat-value">${counts.relic + counts.explosive}</div>
                </div>
            `;
        }
        
        // 更新作物/果实进度条（最多允许10个）
        const cropProgressBar = document.getElementById('crop-progress');
        if (cropProgressBar) {
            const cropCount = counts.crop + counts.fruit;
            const maxCrops = this.farm.maxCrops;
            const cropPercent = (cropCount / maxCrops) * 100;
            
            const cropProgressFill = cropProgressBar.querySelector('.progress-fill');
            if (cropProgressFill) {
                cropProgressFill.style.width = `${cropPercent}%`;
                cropProgressFill.style.backgroundColor = cropCount >= maxCrops ? '#ff6b6b' : '#4caf50';
            }
            
            const cropCountDisplay = cropProgressBar.querySelector('.progress-text');
            if (cropCountDisplay) {
                cropCountDisplay.textContent = `${cropCount}/${maxCrops}`;
            }
        }
        
        // 更新杂草进度条
        const weedProgressBar = document.getElementById('weed-progress');
        if (weedProgressBar) {
            const weedCount = counts.weed;
            const maxWeeds = this.farm.maxWeeds || 10; // 默认最多10个杂草
            const weedPercent = (weedCount / maxWeeds) * 100;
            
            const weedProgressFill = weedProgressBar.querySelector('.progress-fill');
            if (weedProgressFill) {
                weedProgressFill.style.width = `${weedPercent}%`;
                weedProgressFill.style.backgroundColor = weedCount >= maxWeeds / 2 ? '#ff9800' : '#8bc34a';
            }
            
            const weedCountDisplay = weedProgressBar.querySelector('.progress-text');
            if (weedCountDisplay) {
                weedCountDisplay.textContent = `${weedCount}/${maxWeeds}`;
            }
        }
        
        // 更新农场整体完成度
        const farmCompletionBar = document.getElementById('farm-completion');
        if (farmCompletionBar) {
            // 计算完成度（空地越少，完成度越高）
            const emptyPercent = (counts.empty / totalTiles) * 100;
            const completionPercent = 100 - emptyPercent;
            
            const completionFill = farmCompletionBar.querySelector('.progress-fill');
            if (completionFill) {
                completionFill.style.width = `${completionPercent}%`;
                
                // 根据完成度设置颜色
                if (completionPercent < 30) {
                    completionFill.style.backgroundColor = '#8bc34a'; // 绿色
                } else if (completionPercent < 60) {
                    completionFill.style.backgroundColor = '#4caf50'; // 深绿色
                } else if (completionPercent < 90) {
                    completionFill.style.backgroundColor = '#009688'; // 青色
                } else {
                    completionFill.style.backgroundColor = '#2196f3'; // 蓝色
                }
            }
            
            const completionText = farmCompletionBar.querySelector('.progress-text');
            if (completionText) {
                completionText.textContent = `${Math.round(completionPercent)}%`;
            }
        }
    },
    
    // 更新药水按钮
    updatePotionButton() {
        const potionBtn = document.getElementById('potion-btn');
        
        // 只在守卫模式下启用药水按钮
        if (this.farm.guarding) {
            potionBtn.classList.remove('disabled');
            potionBtn.innerHTML = `
                <div class="tool-icon">🧪</div>
                <div class="tool-label">技能</div>
            `;
        } else {
            potionBtn.classList.add('disabled');
            potionBtn.innerHTML = `
                <div class="tool-icon">🧪</div>
                <div class="tool-label">技能</div>
                <div class="disabled-note">守卫模式下可用</div>
            `;
        }
    },
    
    // 添加生命值条
    addHealthBar(tileElement, currentHealth, maxHealth) {
        // 如果已存在移除旧的生命值条
        const existingHealthBar = tileElement.querySelector('.health-bar');
        if (existingHealthBar) {
            tileElement.removeChild(existingHealthBar);
        }
        
        // 创建生命值条容器
        const healthBar = document.createElement('div');
        healthBar.className = 'health-bar';
        
        // 创建生命值填充
        const healthFill = document.createElement('div');
        healthFill.className = 'health-fill';
        
        // 计算生命值百分比
        const healthPercent = Math.max(0, (currentHealth / maxHealth) * 100);
        healthFill.style.width = `${healthPercent}%`;
        
        // 根据生命值设置颜色
        if (healthPercent > 60) {
            healthFill.style.backgroundColor = '#4caf50'; // 绿色
        } else if (healthPercent > 30) {
            healthFill.style.backgroundColor = '#ff9800'; // 橙色
        } else {
            healthFill.style.backgroundColor = '#f44336'; // 红色
        }
        
        // 创建生命值文本
        const healthText = document.createElement('div');
        healthText.className = 'health-text';
        healthText.textContent = `${Math.ceil(currentHealth)}/${maxHealth}`;
        
        // 组装生命值条
        healthBar.appendChild(healthFill);
        healthBar.appendChild(healthText);
        tileElement.appendChild(healthBar);
    },
    
    // 添加等级显示
    addLevelDisplay(tileElement, level) {
        const levelDisplay = document.createElement('div');
        levelDisplay.className = 'level-display';
        levelDisplay.textContent = `Lv.${level}`;
        tileElement.appendChild(levelDisplay);
    },
    
    // 添加攻击力显示
    addAttackDisplay(tileElement, attackPower) {
        const attackDisplay = document.createElement('div');
        attackDisplay.className = 'attack-display';
        attackDisplay.textContent = `⚔️${attackPower}`;
        tileElement.appendChild(attackDisplay);
    },
    
    // 创建技能插槽面板
    createSkillSlotsPanel() {
        const skillSlotsPanel = document.getElementById('skill-slots-panel');
        if (!skillSlotsPanel) return;
        
        skillSlotsPanel.innerHTML = '';
        
        // 创建标题
        const title = document.createElement('h3');
        title.textContent = '选择技能';
        skillSlotsPanel.appendChild(title);
        
        // 创建技能分类
        const categories = [
            { id: 'healing', name: '治疗', icon: '💚' },
            { id: 'defense', name: '防御', icon: '🛡️' },
            { id: 'offense', name: '攻击', icon: '⚔️' },
            { id: 'utility', name: '辅助', icon: '✨' }
        ];
        
        // 创建技能分类选择器
        const categorySelector = document.createElement('div');
        categorySelector.className = 'skill-categories';
        
        categories.forEach(category => {
            const categoryBtn = document.createElement('div');
            categoryBtn.className = 'skill-category';
            categoryBtn.innerHTML = `
                <div class="category-icon">${category.icon}</div>
                <div class="category-name">${category.name}</div>
            `;
            
            categoryBtn.addEventListener('click', () => {
                // 选择槽位
                document.querySelectorAll('.skill-category').forEach(btn => {
                    btn.classList.remove('selected');
                });
                categoryBtn.classList.add('selected');
                
                this.showSkillSelectionForSlot(0, category.id);
            });
            
            categorySelector.appendChild(categoryBtn);
        });
        
        skillSlotsPanel.appendChild(categorySelector);
        
        // 创建技能列表容器
        const skillListContainer = document.createElement('div');
        skillListContainer.className = 'skill-list-container';
        skillSlotsPanel.appendChild(skillListContainer);
        
        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            skillSlotsPanel.classList.remove('active');
        });
        skillSlotsPanel.appendChild(closeBtn);
    },
    
    // 获取分类名称
    getCategoryName(category) {
        const categories = {
            'healing': '治疗',
            'defense': '防御',
            'offense': '攻击',
            'utility': '辅助'
        };
        
        return categories[category] || '未知';
    }
}; 