export const BeastSystem = {
    // 渲染野兽
    renderBeasts(beasts) {
        // 获取或创建野兽容器
        let beastsContainer = document.getElementById('beasts-container');
        if (!beastsContainer) {
            beastsContainer = document.createElement('div');
            beastsContainer.id = 'beasts-container';
            document.getElementById('farm-grid').appendChild(beastsContainer);
        }
        
        // 清空容器
        beastsContainer.innerHTML = '';
        
        // 为每个野兽创建元素
        beasts.forEach(beast => {
            const beastElement = document.createElement('div');
            beastElement.className = 'beast';
            beastElement.id = beast.id;
            beastElement.setAttribute('data-type', beast.type);
            
            // 设置野兽图标
            let beastIcon;
            switch (beast.type) {
                case '野狼': beastIcon = '🐺'; break;
                case '熊': beastIcon = '🐻'; break;
                case '毒蛇': beastIcon = '🐍'; break;
                case '猫头鹰': beastIcon = '🦉'; break;
                case '蜘蛛': beastIcon = '🕷️'; break;
                case '野猪': beastIcon = '🐗'; break;
                case '狐狸': beastIcon = '🦊'; break;
                case '乌鸦': beastIcon = '🐦'; break;
                default: beastIcon = '👾';
            }
            
            // 创建图标元素
            const iconElement = document.createElement('div');
            iconElement.className = 'beast-icon';
            iconElement.textContent = beastIcon;
            beastElement.appendChild(iconElement);
            
            // 添加生命值条
            const healthBar = document.createElement('div');
            healthBar.className = 'beast-health-bar';
            
            const healthPercent = (beast.health / beast.maxHealth) * 100;
            
            const healthFill = document.createElement('div');
            healthFill.className = 'beast-health-fill';
            healthFill.style.width = `${healthPercent}%`;
            
            // 根据生命值设置颜色
            if (healthPercent > 60) {
                healthFill.style.backgroundColor = '#4caf50'; // 绿色
            } else if (healthPercent > 30) {
                healthFill.style.backgroundColor = '#ff9800'; // 橙色
            } else {
                healthFill.style.backgroundColor = '#f44336'; // 红色
            }
            
            healthBar.appendChild(healthFill);
            beastElement.appendChild(healthBar);
            
            // 设置位置
            const position = beast.position;
            const row = Math.floor(position / 5);
            const col = position % 5;
            
            // 转换为像素坐标
            const tileSize = 80; // 假设每个地块是80x80像素
            const x = col * tileSize;
            const y = row * tileSize;
            
            beastElement.style.left = `${x}px`;
            beastElement.style.top = `${y}px`;
            
            // 将野兽元素添加到容器
            beastsContainer.appendChild(beastElement);
        });
    },
    
    // 更新野兽行动
    updateBeastActions() {
        if (!this.farm.guarding || !this.farm.beasts) return;
        
        const now = Date.now();
        const beasts = this.farm.beasts;
        
        // 检查是否所有野兽都已被消灭
        if (beasts.length === 0) {
            this.endDefending(true); // 胜利结束战斗
            return;
        }
        
        // 检查守卫的地块是否还存在
        const guardedTileIndex = this.farm.guardingTile;
        const guardedTile = this.farm.tiles[guardedTileIndex];
        
        if (!guardedTile || !guardedTile.defending) {
            this.endDefending(false); // 失败结束战斗
            return;
        }
        
        // 更新野兽行动
        beasts.forEach((beast, index) => {
            // 检查野兽是否被消灭
            if (beast.health <= 0) {
                // 移除野兽
                beasts.splice(index, 1);
                const beastElement = document.getElementById(beast.id);
                if (beastElement) {
                    beastElement.remove();
                }
                
                // 更新击败野兽计数
                this.battleStats.beatsDefeated++;
                
                return;
            }
            
            // 更新野兽特殊能力冷却
            if (beast.specialCooldown > 0) {
                beast.specialCooldown -= 100; // 每次更新减少100毫秒
            }
            
            // 更新野兽攻击冷却
            if (beast.attackCooldown > 0) {
                beast.attackCooldown -= 100;
            }
            
            // 检查是否在恐惧状态
            if (this.activeEffects.fears[beast.id]) {
                // 恐惧状态下，野兽远离目标
                this.moveRandomly(beast.id, beast);
                return;
            }
            
            // 检查是否在陷阱中
            if (this.activeEffects.traps[beast.position]) {
                // 陷阱中的野兽无法移动
                return;
            }
            
            // 更新野兽特殊能力
            this.updateBeastSpecialAbilities(beast.id, beast);
            
            // 根据状态执行不同行动
            switch (beast.state) {
                case 'moving':
                    // 移动至目标
                    this.moveTowardsTarget(beast);
                    break;
                    
                case 'attacking':
                    // 攻击目标
                    this.attackTarget(beast);
                    break;
            }
            
            // 更新野兽UI
            this.updateBeastUI(beast.id);
        });
        
        // 更新地块攻击
        this.updateTileAttacks();
    },
    
    // 野兽移动到目标
    moveTowardsTarget(beast) {
        if (!beast) return;
        
        const now = Date.now();
        const moveInterval = 1000 / beast.speed; // 根据速度决定移动间隔
        
        // 检查是否可以移动
        if (now - beast.lastMoveTime < moveInterval) {
            return;
        }
        
        // 获取当前位置和目标位置
        const currentPosition = beast.position;
        const targetPosition = beast.target;
        
        // 计算当前行列和目标行列
        const currentRow = Math.floor(currentPosition / 5);
        const currentCol = currentPosition % 5;
        const targetRow = Math.floor(targetPosition / 5);
        const targetCol = targetPosition % 5;
        
        // 计算到目标的曼哈顿距离
        const distance = Math.abs(currentRow - targetRow) + Math.abs(currentCol - targetCol);
        
        // 如果距离为1，切换到攻击状态
        if (distance === 1) {
            beast.state = 'attacking';
            return;
        }
        
        // 否则，向目标移动
        let newPosition = currentPosition;
        
        // 确定移动方向（优先水平还是垂直）
        if (Math.random() < 0.5) {
            // 先尝试水平移动
            if (currentCol < targetCol && currentCol < 4) {
                newPosition = currentRow * 5 + (currentCol + 1);
            } else if (currentCol > targetCol && currentCol > 0) {
                newPosition = currentRow * 5 + (currentCol - 1);
            } else if (currentRow < targetRow && currentRow < 4) {
                newPosition = (currentRow + 1) * 5 + currentCol;
            } else if (currentRow > targetRow && currentRow > 0) {
                newPosition = (currentRow - 1) * 5 + currentCol;
            }
        } else {
            // 先尝试垂直移动
            if (currentRow < targetRow && currentRow < 4) {
                newPosition = (currentRow + 1) * 5 + currentCol;
            } else if (currentRow > targetRow && currentRow > 0) {
                newPosition = (currentRow - 1) * 5 + currentCol;
            } else if (currentCol < targetCol && currentCol < 4) {
                newPosition = currentRow * 5 + (currentCol + 1);
            } else if (currentCol > targetCol && currentCol > 0) {
                newPosition = currentRow * 5 + (currentCol - 1);
            }
        }
        
        // 检查新位置是否有其他野兽
        if (this.farm.beasts.some(b => b.id !== beast.id && b.position === newPosition)) {
            // 位置被占用，尝试随机移动
            this.moveRandomly(beast.id, beast);
            return;
        }
        
        // 检查新位置是否可以移动
        if (this.canBeastMoveTo(newPosition)) {
            // 更新位置
            this.moveBeast(beast.id, beast.position, newPosition);
            beast.lastMoveTime = now;
        } else {
            // 无法移动，尝试随机移动
            this.moveRandomly(beast.id, beast);
        }
    },
    
    // 随机移动
    moveRandomly(beastId, beast) {
        if (!beast) return;
        
        const now = Date.now();
        const moveInterval = 1500 / beast.speed; // 随机移动稍慢
        
        // 检查是否可以移动
        if (now - beast.lastMoveTime < moveInterval) {
            return;
        }
        
        // 获取当前位置
        const currentPosition = beast.position;
        const currentRow = Math.floor(currentPosition / 5);
        const currentCol = currentPosition % 5;
        
        // 可能的移动方向
        const directions = [];
        
        // 检查四个方向
        if (currentRow > 0) directions.push(-5); // 上
        if (currentRow < 4) directions.push(5);  // 下
        if (currentCol > 0) directions.push(-1); // 左
        if (currentCol < 4) directions.push(1);  // 右
        
        // 随机选择一个方向
        if (directions.length > 0) {
            const randomDirection = directions[Math.floor(Math.random() * directions.length)];
            const newPosition = currentPosition + randomDirection;
            
            // 检查新位置是否有其他野兽
            if (this.farm.beasts.some(b => b.id !== beast.id && b.position === newPosition)) {
                return;
            }
            
            // 检查新位置是否可以移动
            if (this.canBeastMoveTo(newPosition)) {
                // 更新位置
                this.moveBeast(beastId, beast.position, newPosition);
                beast.lastMoveTime = now;
            }
        }
    },
    
    // 检查野兽是否可以移动到指定位置
    canBeastMoveTo(index) {
        if (index < 0 || index >= 25) return false;
        
        // 野兽不能移动到守卫地块
        const tile = this.farm.tiles[index];
        if (tile.defending) return false;
        
        return true;
    },
    
    // 移动野兽
    moveBeast(beastId, fromIndex, toIndex) {
        // 获取野兽对象
        const beast = this.farm.beasts.find(b => b.id === beastId);
        if (!beast) return;
        
        // 更新位置
        beast.position = toIndex;
        
        // 更新视觉元素
        const beastElement = document.getElementById(beastId);
        if (beastElement) {
            const toRow = Math.floor(toIndex / 5);
            const toCol = toIndex % 5;
            
            const tileSize = 80; // 假设每个地块是80x80像素
            const newX = toCol * tileSize;
            const newY = toRow * tileSize;
            
            // 使用CSS动画平滑移动
            beastElement.style.transition = 'left 0.3s, top 0.3s';
            beastElement.style.left = `${newX}px`;
            beastElement.style.top = `${newY}px`;
            
            // 显示移动轨迹
            this.updateBeastMovementTrail(beastId);
        }
        
        // 检查新位置是否是目标周围
        const targetPosition = beast.target;
        const targetRow = Math.floor(targetPosition / 5);
        const targetCol = targetPosition % 5;
        const beastRow = Math.floor(toIndex / 5);
        const beastCol = toIndex % 5;
        
        const distance = Math.abs(beastRow - targetRow) + Math.abs(beastCol - targetCol);
        
        if (distance === 1) {
            beast.state = 'attacking';
        }
    },
    
    // 野兽攻击目标
    attackTarget(beast) {
        if (!beast) return;
        
        const now = Date.now();
        const attackInterval = 2000; // 攻击间隔2秒
        
        // 检查是否可以攻击
        if (beast.attackCooldown > 0) {
            return;
        }
        
        // 获取当前位置和目标位置
        const currentPosition = beast.position;
        const targetPosition = beast.target;
        
        // 计算当前行列和目标行列
        const currentRow = Math.floor(currentPosition / 5);
        const currentCol = currentPosition % 5;
        const targetRow = Math.floor(targetPosition / 5);
        const targetCol = targetPosition % 5;
        
        // 计算到目标的曼哈顿距离
        const distance = Math.abs(currentRow - targetRow) + Math.abs(currentCol - targetCol);
        
        // 如果距离不为1，切换回移动状态
        if (distance !== 1) {
            beast.state = 'moving';
            return;
        }
        
        // 执行攻击
        this.showBeastAttackAnimation(beast.id, targetPosition);
        
        // 对目标造成伤害
        this.applyBeastDamageToTile(beast.id, targetPosition, beast.damage);
        
        // 设置攻击冷却
        beast.attackCooldown = attackInterval;
    },
    
    // 野兽对地块造成伤害
    applyBeastDamageToTile(beastId, targetIndex, baseDamage) {
        // 获取目标地块
        const tile = this.farm.tiles[targetIndex];
        if (!tile || !tile.health) return;
        
        // 获取野兽
        const beast = this.farm.beasts.find(b => b.id === beastId);
        if (!beast) return;
        
        // 计算实际伤害
        let damage = baseDamage;
        
        // 检查是否有护盾
        if (this.activeEffects.shields[targetIndex]) {
            // 护盾吸收伤害
            const shield = this.activeEffects.shields[targetIndex];
            if (shield.amount >= damage) {
                shield.amount -= damage;
                damage = 0;
                
                // 显示护盾吸收效果
                this.showDamageNumber(damage, targetIndex, '#4fc3f7');
                return;
            } else {
                damage -= shield.amount;
                shield.amount = 0;
            }
        }
        
        // 检查是否有伤害减免
        if (this.activeEffects.damageReduction[targetIndex]) {
            const reduction = this.activeEffects.damageReduction[targetIndex].percentage;
            damage = damage * (1 - reduction);
        }
        
        // 看门狗宠物减伤效果
        if (this.selectedPetType === '看门狗') {
            const petLevel = this.getActivePetLevel();
            const damageReduction = 0.05 * petLevel; // 每级减少5%伤害
            damage = damage * (1 - damageReduction);
        }
        
        // 应用伤害
        tile.health -= damage;
        
        // 累计野兽造成的伤害（用于统计）
        this.battleStats.totalBeastDamage += damage;
        
        // 按野兽类型累计伤害
        if (!this.battleStats.beastDamageByType[beast.type]) {
            this.battleStats.beastDamageByType[beast.type] = 0;
        }
        this.battleStats.beastDamageByType[beast.type] += damage;
        
        // 显示伤害数字
        this.showDamageNumber(damage, targetIndex);
        
        // 检查地块是否被摧毁
        if (tile.health <= 0) {
            if (targetIndex === this.farm.guardingTile) {
                // 守卫的地块被摧毁，战斗失败
                this.endDefending(false);
            } else {
                // 普通地块被摧毁
                this.destroyTile(targetIndex);
                this.battleStats.tilesDestroyed++;
                
                // 野兽找新目标
                beast.target = this.farm.guardingTile;
                beast.state = 'moving';
            }
        }
        
        // 刷新地块显示
        this.updateTileVisual(targetIndex);
    },
    
    // 更新野兽特殊能力
    updateBeastSpecialAbilities(beastId, beast) {
        if (!beast || beast.specialCooldown > 0) return;
        
        const specialProb = 0.02; // 2%几率触发特殊能力
        
        if (Math.random() > specialProb) return;
        
        // 根据野兽类型执行不同特殊能力
        switch (beast.type) {
            case '野狼':
                // 嚎叫：吸引周围野兽一起攻击，增加友军攻击力
                this.triggerWolfHowl(beastId);
                break;
                
            case '毒蛇':
                // 毒液：使目标中毒
                if (beast.state === 'attacking') {
                    const targetTile = beast.target;
                    this.applyPoisonEffect(beastId, targetTile, 5000); // 5秒毒效果
                }
                break;
                
            case '猫头鹰':
                // 侦查：标记最低生命值的地块
                const weakestTile = this.findWeakestTile();
                if (weakestTile !== -1) {
                    // 更新所有野兽的目标
                    this.farm.beasts.forEach(b => {
                        if (Math.random() < 0.3) { // 30%几率改变目标
                            b.target = weakestTile;
                            b.state = 'moving';
                        }
                    });
                }
                break;
        }
        
        // 设置特殊能力冷却时间
        beast.specialCooldown = 10000; // 10秒冷却
    },
    
    // 触发野狼嚎叫
    triggerWolfHowl(beastId) {
        const wolf = this.farm.beasts.find(b => b.id === beastId);
        if (!wolf) return;
        
        // 找到附近的野兽
        const wolfRow = Math.floor(wolf.position / 5);
        const wolfCol = wolf.position % 5;
        const nearbyBeasts = this.findNearbyBeasts(wolfRow, wolfCol, 2);
        
        // 增加附近野兽的攻击力
        nearbyBeasts.forEach(nearbyBeast => {
            if (nearbyBeast.id !== beastId) {
                nearbyBeast.damage *= 1.2; // 增加20%攻击力
                
                // 同步目标
                nearbyBeast.target = wolf.target;
                nearbyBeast.state = 'moving';
            }
        });
        
        // 显示嚎叫效果
        this.showWolfHowlEffect(beastId);
    },
    
    // 更新野兽UI
    updateBeastUI(beastId) {
        const beast = this.farm.beasts.find(b => b.id === beastId);
        if (!beast) return;
        
        const beastElement = document.getElementById(beastId);
        if (!beastElement) return;
        
        // 更新生命值条
        const healthBar = beastElement.querySelector('.beast-health-fill');
        if (healthBar) {
            const healthPercent = (beast.health / beast.maxHealth) * 100;
            healthBar.style.width = `${healthPercent}%`;
            
            // 根据生命值设置颜色
            if (healthPercent > 60) {
                healthBar.style.backgroundColor = '#4caf50'; // 绿色
            } else if (healthPercent > 30) {
                healthBar.style.backgroundColor = '#ff9800'; // 橙色
            } else {
                healthBar.style.backgroundColor = '#f44336'; // 红色
            }
        }
    },
    
    // 显示野兽攻击动画
    showBeastAttackAnimation(beastId, targetIndex) {
        const beast = this.farm.beasts.find(b => b.id === beastId);
        if (!beast) return;
        
        const beastElement = document.getElementById(beastId);
        const targetElement = document.querySelector(`.farm-tile[data-index="${targetIndex}"]`);
        
        if (!beastElement || !targetElement) return;
        
        // 获取野兽和目标的位置
        const beastRect = beastElement.getBoundingClientRect();
        const targetRect = targetElement.getBoundingClientRect();
        
        // 计算中心点
        const beastX = beastRect.left + beastRect.width / 2;
        const beastY = beastRect.top + beastRect.height / 2;
        const targetX = targetRect.left + targetRect.width / 2;
        const targetY = targetRect.top + targetRect.height / 2;
        
        // 创建攻击效果
        const attackEffect = document.createElement('div');
        attackEffect.className = 'beast-attack-effect';
        
        // 设置攻击效果的样式
        document.body.appendChild(attackEffect);
        
        // 根据野兽类型设置不同攻击效果
        switch (beast.type) {
            case '野狼':
                attackEffect.textContent = '🐾';
                attackEffect.className += ' wolf-attack';
                break;
                
            case '熊':
                attackEffect.textContent = '💥';
                attackEffect.className += ' bear-attack';
                break;
                
            case '毒蛇':
                attackEffect.textContent = '🧪';
                attackEffect.className += ' snake-attack';
                break;
                
            case '蜘蛛':
                attackEffect.textContent = '🕸️';
                attackEffect.className += ' spider-attack';
                break;
                
            default:
                attackEffect.textContent = '⚔️';
        }
        
        // 设置攻击效果的起始位置
        attackEffect.style.left = `${beastX}px`;
        attackEffect.style.top = `${beastY}px`;
        
        // 添加动画
        attackEffect.animate([
            { left: `${beastX}px`, top: `${beastY}px` },
            { left: `${targetX}px`, top: `${targetY}px` }
        ], {
            duration: 300,
            easing: 'ease-out'
        }).onfinish = () => {
            // 动画结束后移除效果
            if (attackEffect.parentNode) {
                attackEffect.parentNode.removeChild(attackEffect);
            }
        };
    }
}; 