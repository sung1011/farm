export const SkillSystem = {
    // 治疗单个地块
    healTile(index, amount) {
        const tile = this.farm.tiles[index];
        
        // 检查地块是否存在且有生命值属性
        if (!tile || tile.health === undefined) return;
        
        // 计算实际治疗量（不超过最大生命值）
        const oldHealth = tile.health;
        tile.health = Math.min(tile.maxHealth, tile.health + amount);
        const actualHeal = tile.health - oldHealth;
        
        // 更新战斗统计
        this.battleStats.totalHealing += actualHeal;
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 显示治疗动画
        this.showHealAnimation(index);
        
        // 如果治疗量大于0，显示治疗数字
        if (actualHeal > 0) {
            this.showDamageNumber(actualHeal, index, '#00cc44');
        }
        
        return actualHeal;
    },
    
    // 应用防御增益
    applyDefenseBoost() {
        // 设置整个农场的防御增益
        this.farm.defenseBoostActive = true;
        this.farm.defenseBoostValue = 0.25; // 减少25%伤害
        
        // 5秒后取消增益
        setTimeout(() => {
            this.farm.defenseBoostActive = false;
            this.farm.defenseBoostValue = 0;
        }, 5000);
        
        // 显示消息
        this.showMessage('防御增益已激活，所有地块减伤25%，持续5秒', 'success');
    },
    
    // 设置陷阱
    trapBeast(index) {
        // 检查该位置是否有野兽
        const beasts = Array.from(this.farm.beasts.values()).filter(beast => 
            beast.position === index);
        
        if (beasts.length > 0) {
            // 如果该位置有野兽，立即陷阱野兽
            beasts.forEach(beast => {
                beast.trapped = true;
                beast.trapDuration = 5000; // 陷阱持续5秒
                beast.lastTrapTime = Date.now();
                
                // 更新野兽UI
                this.updateBeastUI(beast.id);
            });
            
            // 显示消息
            this.showMessage(`陷阱已捕获${beasts.length}只野兽！`, 'success');
        } else {
            // 如果没有野兽，设置地块陷阱
            this.activeEffects.traps[index] = {
                duration: 10000, // 陷阱持续10秒
                startTime: Date.now()
            };
            
            // 显示陷阱动画
            this.showTrapAnimation(index);
            
            // 显示消息
            this.showMessage('陷阱已放置，将捕获经过的野兽', 'success');
        }
    },
    
    // 区域治疗
    healArea(index, amount) {
        // 获取中心地块及周围8个地块的索引
        const centralRow = Math.floor(index / 5);
        const centralCol = index % 5;
        
        // 治疗的地块索引数组
        const healedIndices = [];
        
        // 总治疗量
        let totalHealing = 0;
        
        // 遍历3x3区域
        for (let r = centralRow - 1; r <= centralRow + 1; r++) {
            for (let c = centralCol - 1; c <= centralCol + 1; c++) {
                // 检查是否在农场范围内
                if (r >= 0 && r < 5 && c >= 0 && c < 5) {
                    const tileIndex = r * 5 + c;
                    
                    // 计算与中心的距离，根据距离调整治疗量
                    const distance = Math.max(Math.abs(r - centralRow), Math.abs(c - centralCol));
                    let healAmount = amount;
                    
                    if (distance === 1) {
                        // 相邻地块治疗量为中心的75%
                        healAmount = amount * 0.75;
                    } else if (distance > 1) {
                        // 对角地块治疗量为中心的50%
                        healAmount = amount * 0.5;
                    }
                    
                    // 应用治疗
                    const actualHeal = this.healSingleTile(tileIndex, healAmount);
                    
                    if (actualHeal > 0) {
                        healedIndices.push(tileIndex);
                        totalHealing += actualHeal;
                    }
                }
            }
        }
        
        // 返回治疗的地块索引和总治疗量
        return {
            indices: healedIndices,
            healing: totalHealing
        };
    },
    
    // 治疗单个地块的帮助方法（不显示动画）
    healSingleTile(index, amount) {
        const tile = this.farm.tiles[index];
        
        // 检查地块是否存在且有生命值属性
        if (!tile || tile.health === undefined) return 0;
        
        // 计算实际治疗量（不超过最大生命值）
        const oldHealth = tile.health;
        tile.health = Math.min(tile.maxHealth, tile.health + amount);
        const actualHeal = tile.health - oldHealth;
        
        // 更新战斗统计
        this.battleStats.totalHealing += actualHeal;
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 如果治疗量大于0，显示治疗数字
        if (actualHeal > 0) {
            this.showDamageNumber(actualHeal, index, '#00cc44');
        }
        
        return actualHeal;
    },
    
    // 获取相邻地块索引
    getAdjacentTileIndices(index) {
        const row = Math.floor(index / 5);
        const col = index % 5;
        const indices = [];
        
        // 上、右、下、左四个方向
        const directions = [
            { r: -1, c: 0 }, // 上
            { r: 0, c: 1 },  // 右
            { r: 1, c: 0 },  // 下
            { r: 0, c: -1 }  // 左
        ];
        
        for (const dir of directions) {
            const newRow = row + dir.r;
            const newCol = col + dir.c;
            
            // 检查是否在农场范围内
            if (newRow >= 0 && newRow < 5 && newCol >= 0 && newCol < 5) {
                indices.push(newRow * 5 + newCol);
            }
        }
        
        return indices;
    },
    
    // 显示方向选择器（用于线性技能）
    showDirectionSelector(centerIndex, callback) {
        // 获取中心地块的行列
        const centerRow = Math.floor(centerIndex / 5);
        const centerCol = centerIndex % 5;
        
        // 创建方向选择器（上、右、下、左四个方向）
        const directions = [
            { name: '上', row: -1, col: 0, symbol: '↑' },
            { name: '右', row: 0, col: 1, symbol: '→' },
            { name: '下', row: 1, col: 0, symbol: '↓' },
            { name: '左', row: 0, col: -1, symbol: '←' }
        ];
        
        // TODO: 实现方向选择器UI
        // 在实际应用中，这里应该创建一个UI元素让玩家选择方向
    },
    
    // 治疗十字区域
    healCrossArea(centerIndex, amount) {
        // 获取中心地块的行列
        const centerRow = Math.floor(centerIndex / 5);
        const centerCol = centerIndex % 5;
        
        // 治疗的地块索引数组
        const healedIndices = [];
        
        // 总治疗量
        let totalHealing = 0;
        
        // 十字方向（中心、上、右、下、左）
        const directions = [
            { r: 0, c: 0 },  // 中心
            { r: -1, c: 0 }, // 上
            { r: 0, c: 1 },  // 右
            { r: 1, c: 0 },  // 下
            { r: 0, c: -1 }  // 左
        ];
        
        for (const dir of directions) {
            // 计算目标地块行列
            const targetRow = centerRow + dir.r;
            const targetCol = centerCol + dir.c;
            
            // 检查是否在农场范围内
            if (targetRow >= 0 && targetRow < 5 && targetCol >= 0 && targetCol < 5) {
                const tileIndex = targetRow * 5 + targetCol;
                
                // 中心点治疗量最大，周围地块减少25%
                const healAmount = (dir.r === 0 && dir.c === 0) ? amount : amount * 0.75;
                
                // 应用治疗
                const actualHeal = this.healSingleTile(tileIndex, healAmount);
                
                if (actualHeal > 0) {
                    healedIndices.push(tileIndex);
                    totalHealing += actualHeal;
                }
            }
        }
        
        // 返回治疗的地块索引和总治疗量
        return {
            indices: healedIndices,
            healing: totalHealing
        };
    },
    
    // 治疗受攻击的地块和生命值最低的地块
    healAttackedAndLowestTiles(attackedAmount, lowestAmount, numLowest) {
        // 找出所有被野兽攻击过的地块
        const attackedTiles = [];
        for (const beast of this.farm.beasts.values()) {
            if (beast.lastAttackedTile !== undefined) {
                attackedTiles.push(beast.lastAttackedTile);
            }
        }
        
        // 对受攻击地块进行治疗
        let totalHealing = 0;
        const healedIndices = [];
        
        // 对每个被攻击的地块应用治疗
        attackedTiles.forEach(index => {
            const actualHeal = this.healSingleTile(index, attackedAmount);
            if (actualHeal > 0) {
                healedIndices.push(index);
                totalHealing += actualHeal;
            }
        });
        
        // 如果没有受攻击地块或只治疗了少量地块，寻找生命值最低的地块
        if (healedIndices.length < numLowest) {
            // 获取所有有生命值属性的地块
            const tilesWithHealth = this.farm.tiles
                .map((tile, index) => ({ tile, index }))
                .filter(item => item.tile.health !== undefined && item.tile.health < item.tile.maxHealth);
            
            // 按生命值百分比排序（从低到高）
            tilesWithHealth.sort((a, b) => {
                const percentA = a.tile.health / a.tile.maxHealth;
                const percentB = b.tile.health / b.tile.maxHealth;
                return percentA - percentB;
            });
            
            // 选择指定数量的生命值最低地块进行治疗
            const numToHeal = Math.min(numLowest - healedIndices.length, tilesWithHealth.length);
            for (let i = 0; i < numToHeal; i++) {
                const index = tilesWithHealth[i].index;
                
                // 避免重复治疗
                if (!healedIndices.includes(index)) {
                    const actualHeal = this.healSingleTile(index, lowestAmount);
                    if (actualHeal > 0) {
                        healedIndices.push(index);
                        totalHealing += actualHeal;
                    }
                }
            }
        }
        
        // 返回治疗的地块索引和总治疗量
        return {
            indices: healedIndices,
            healing: totalHealing
        };
    },
    
    // 创建陷阱区域
    createTrapArea(centerIndex, duration) {
        // 获取中心地块的行列
        const centerRow = Math.floor(centerIndex / 5);
        const centerCol = centerIndex % 5;
        
        // 3x3区域内的地块索引
        const areaIndices = [];
        
        // 遍历3x3区域
        for (let r = centerRow - 1; r <= centerRow + 1; r++) {
            for (let c = centerCol - 1; c <= centerCol + 1; c++) {
                // 检查是否在农场范围内
                if (r >= 0 && r < 5 && c >= 0 && c < 5) {
                    const tileIndex = r * 5 + c;
                    areaIndices.push(tileIndex);
                    
                    // 在该位置创建陷阱
                    this.createTrapOnTile(tileIndex, duration);
                }
            }
        }
        
        return areaIndices;
    },
    
    // 在单个地块上创建陷阱
    createTrapOnTile(index, duration) {
        // 设置地块陷阱效果
        this.activeEffects.traps[index] = {
            duration: duration,
            startTime: Date.now()
        };
        
        // 显示陷阱动画
        this.showTrapAnimation(index);
        
        // 检查该位置是否有野兽
        const beasts = Array.from(this.farm.beasts.values()).filter(beast => 
            beast.position === index);
        
        // 如果有野兽，立即触发陷阱效果
        beasts.forEach(beast => {
            beast.trapped = true;
            beast.trapDuration = duration;
            beast.lastTrapTime = Date.now();
            
            // 更新野兽UI
            this.updateBeastUI(beast.id);
        });
        
        return beasts.length > 0;
    },
    
    // 应用恐惧效果
    applyFearEffect(targetIndex, duration) {
        // 检查该位置是否有野兽
        const beasts = Array.from(this.farm.beasts.values()).filter(beast => 
            beast.position === targetIndex);
        
        let beastsFeared = 0;
        
        beasts.forEach(beast => {
            beast.feared = true;
            beast.fearDuration = duration;
            beast.lastFearTime = Date.now();
            beast.fearDirection = this.calculateFearDirection(beast.id);
            
            // 更新野兽UI
            this.updateBeastUI(beast.id);
            
            beastsFeared++;
        });
        
        // 显示消息
        if (beastsFeared > 0) {
            this.showMessage(`恐惧效果已使${beastsFeared}只野兽逃跑！`, 'success');
        } else {
            this.showMessage('恐惧效果未命中任何野兽', 'info');
        }
        
        return beastsFeared;
    },
    
    // 计算恐惧方向（远离农场中心）
    calculateFearDirection(beastId) {
        const beast = Array.from(this.farm.beasts.values()).find(b => b.id === beastId);
        if (!beast) return { row: 0, col: 0 };
        
        const position = beast.position;
        const row = Math.floor(position / 5);
        const col = position % 5;
        
        // 农场中心
        const centerRow = 2;
        const centerCol = 2;
        
        // 计算与中心的向量，然后取反
        let dirRow = row - centerRow;
        let dirCol = col - centerCol;
        
        // 如果在中心，随机选择方向
        if (dirRow === 0 && dirCol === 0) {
            const dirs = [
                { row: -1, col: 0 },
                { row: 1, col: 0 },
                { row: 0, col: -1 },
                { row: 0, col: 1 }
            ];
            const randomDir = dirs[Math.floor(Math.random() * dirs.length)];
            dirRow = randomDir.row;
            dirCol = randomDir.col;
        }
        
        return { row: dirRow, col: dirCol };
    },
    
    // 创建减速光环
    createSlowAura(centerIndex, slowFactor, duration) {
        // 获取中心地块的行列
        const centerRow = Math.floor(centerIndex / 5);
        const centerCol = centerIndex % 5;
        
        // 创建减速区域 (3x3)
        const slowArea = {};
        
        // 遍历3x3区域
        for (let r = centerRow - 1; r <= centerRow + 1; r++) {
            for (let c = centerCol - 1; c <= centerCol + 1; c++) {
                // 检查是否在农场范围内
                if (r >= 0 && r < 5 && c >= 0 && c < 5) {
                    const tileIndex = r * 5 + c;
                    
                    // 设置该位置的减速效果
                    slowArea[tileIndex] = {
                        factor: slowFactor,
                        duration: duration,
                        startTime: Date.now()
                    };
                }
            }
        }
        
        // 添加减速区域到全局效果
        this.activeEffects.slows[centerIndex] = {
            area: slowArea,
            duration: duration,
            startTime: Date.now()
        };
        
        // 获取被减速的野兽数量
        const beastsInArea = Array.from(this.farm.beasts.values()).filter(beast => 
            slowArea[beast.position] !== undefined);
        
        // 显示消息
        if (beastsInArea.length > 0) {
            this.showMessage(`减速光环已影响${beastsInArea.length}只野兽！`, 'success');
        } else {
            this.showMessage('减速光环已创建，等待野兽进入', 'info');
        }
        
        return beastsInArea.length;
    },
    
    // 检查野兽是否在减速区域中
    isBeastInSlowArea(beastPosition) {
        // 遍历所有减速区域
        for (const centerIndex in this.activeEffects.slows) {
            const slowEffect = this.activeEffects.slows[centerIndex];
            
            // 检查效果是否有效
            if (slowEffect && slowEffect.area && slowEffect.area[beastPosition]) {
                // 检查持续时间
                const elapsedTime = Date.now() - slowEffect.startTime;
                if (elapsedTime < slowEffect.duration) {
                    return slowEffect.area[beastPosition].factor;
                }
            }
        }
        
        return 0; // 没有减速效果
    },
    
    // 获取诱饵对野兽的吸引力
    getDecoyAttractionForBeast(beastPosition) {
        // 找出所有有效的诱饵
        const activeDecoys = [];
        for (const index in this.activeEffects.decoys) {
            const decoy = this.activeEffects.decoys[index];
            
            // 检查诱饵是否有效
            const elapsedTime = Date.now() - decoy.startTime;
            if (elapsedTime < decoy.duration) {
                activeDecoys.push({
                    index: parseInt(index),
                    attraction: decoy.attraction
                });
            }
        }
        
        // 没有有效诱饵
        if (activeDecoys.length === 0) return null;
        
        // 计算每个诱饵的位置
        const beastRow = Math.floor(beastPosition / 5);
        const beastCol = beastPosition % 5;
        
        // 找出距离最近的诱饵
        let closestDecoy = null;
        let minDistance = Infinity;
        
        for (const decoy of activeDecoys) {
            const decoyRow = Math.floor(decoy.index / 5);
            const decoyCol = decoy.index % 5;
            
            // 计算曼哈顿距离
            const distance = Math.abs(decoyRow - beastRow) + Math.abs(decoyCol - beastCol);
            
            if (distance < minDistance) {
                minDistance = distance;
                closestDecoy = decoy;
            }
        }
        
        // 返回最近诱饵的索引
        return closestDecoy ? closestDecoy.index : null;
    },
    
    // 应用伤害减免效果
    applyDamageReduction(index, percentage, duration) {
        // 设置伤害减免效果
        this.activeEffects.damageReduction[index] = {
            percentage: percentage,
            duration: duration,
            startTime: Date.now()
        };
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 显示消息
        this.showMessage(`地块${index}获得${percentage}%伤害减免，持续${duration/1000}秒`, 'success');
        
        return true;
    },
    
    // 增加地块伤害
    increaseTileDamage(index, percentage, duration) {
        // 设置伤害增益效果
        this.activeEffects.damageBuff[index] = {
            percentage: percentage,
            duration: duration,
            startTime: Date.now()
        };
        
        // 更新地块视觉效果
        this.updateTileVisual(index);
        
        // 显示消息
        this.showMessage(`地块${index}攻击力提升${percentage}%，持续${duration/1000}秒`, 'success');
        
        return true;
    },
    
    // 增加所有地块攻击速度
    increaseAllTilesAttackSpeed(percentage, duration) {
        // 遍历所有地块
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            
            // 检查地块是否有攻击能力
            if (tile.attackPower && tile.attackPower > 0) {
                // 设置速度增益效果
                this.activeEffects.speedBuff[i] = {
                    percentage: percentage,
                    duration: duration,
                    startTime: Date.now()
                };
                
                // 更新地块视觉效果
                this.updateTileVisual(i);
            }
        }
        
        // 显示消息
        this.showMessage(`所有地块攻击速度提升${percentage}%，持续${duration/1000}秒`, 'success');
        
        return true;
    },
    
    // 创建诱饵陷阱
    createDecoyTrap() {
        // 已实现内容从game.js中移动过来
    }
}; 