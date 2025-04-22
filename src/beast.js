/**
 * 野兽模块
 * 负责野兽的创建、行为和攻击逻辑
 */

// 初始化野兽行为状态
export function initBeastBehaviorState(beastId, beast, behaviorStates) {
    // 初始化为探索阶段
    behaviorStates[beastId] = {
        state: 'exploring', // 探索、锁定、攻击三种状态
        targetTile: null,   // 当前目标地块
        lockTime: 0,        // 锁定目标的时间
        attackCount: 0,     // 已进行的攻击次数
        maxAttackCount: 0,  // 最大攻击次数
        lastStateChange: Date.now() // 上次状态变更时间
    };
    
    // 根据不同野兽类型设置最大攻击次数和目标偏好
    switch(beast.type) {
        case '田鼠':
            behaviorStates[beastId].maxAttackCount = 1; // 单次攻击
            behaviorStates[beastId].targetPreference = 'seed'; // 优先攻击种子
            break;
        case '野兔':
            behaviorStates[beastId].maxAttackCount = 2; // 两次攻击
            behaviorStates[beastId].targetPreference = 'growing_crop'; // 优先攻击生长中的作物
            behaviorStates[beastId].jumpCooldown = 0; // 跳跃冷却时间
            break;
        case '狐狸':
            behaviorStates[beastId].maxAttackCount = 2; // 两次攻击
            behaviorStates[beastId].targetPreference = 'mature_crop'; // 优先攻击果实
            break;
        case '野猪':
            behaviorStates[beastId].maxAttackCount = 3; // 三次攻击
            behaviorStates[beastId].chargeCooldown = 0; // 冲锋冷却
            break;
        case '狼':
            behaviorStates[beastId].maxAttackCount = 2; // 两次攻击
            behaviorStates[beastId].howlCooldown = 0; // 嚎叫冷却
            break;
        case '蛇':
            behaviorStates[beastId].maxAttackCount = 2; // 两次攻击
            behaviorStates[beastId].poisonCooldown = 0; // 毒液冷却
            break;
        case '熊':
            behaviorStates[beastId].maxAttackCount = 4; // 四次攻击
            behaviorStates[beastId].rageCooldown = 0; // 狂暴冷却
            break;
    }
    
    return behaviorStates[beastId];
}

// 更新野兽行为状态
export function updateBeastBehaviorState(beastId, beast, behaviorState, tiles, generateValueMapFn) {
    // 如果野兽被困住，不更新行为
    if (beast.trapped) {
        return behaviorState;
    }
    
    const now = Date.now();
    
    // 根据当前状态更新行为
    switch(behaviorState.state) {
        case 'exploring':
            // 探索状态下，每3秒尝试寻找一次新目标
            if (now - behaviorState.lastStateChange >= 3000) {
                const valueMap = generateValueMapFn ? generateValueMapFn() : null;
                
                if (valueMap) {
                    // 找到最高价值的目标
                    let highestValue = 0;
                    let bestTarget = null;
                    
                    for (let i = 0; i < valueMap.length; i++) {
                        const targetValue = valueMap[i];
                        
                        if (targetValue > highestValue) {
                            const targetRow = Math.floor(i / 10);
                            const targetCol = i % 10;
                            const distance = Math.abs(beast.position.row - targetRow) + 
                                           Math.abs(beast.position.col - targetCol);
                            
                            // 根据距离调整价值，距离越远价值越低
                            const adjustedValue = targetValue - (distance * 2);
                            
                            if (adjustedValue > highestValue) {
                                highestValue = adjustedValue;
                                bestTarget = i;
                            }
                        }
                    }
                    
                    if (bestTarget !== null && highestValue > 0) {
                        // 找到目标，切换到锁定状态
                        behaviorState.state = 'locked';
                        behaviorState.targetTile = bestTarget;
                        behaviorState.lockTime = now;
                        behaviorState.lastStateChange = now;
                    }
                }
                
                // 无论是否找到目标，都更新探索时间
                behaviorState.lastStateChange = now;
            }
            break;
            
        case 'locked':
            // 锁定状态下，检查目标是否仍然有效
            if (behaviorState.targetTile !== null) {
                const targetTile = tiles[behaviorState.targetTile];
                
                // 如果目标地块变为空地或杂草，或者被完全破坏，取消锁定
                if (targetTile.type === 'empty' || 
                    targetTile.health <= 0) {
                    behaviorState.state = 'exploring';
                    behaviorState.targetTile = null;
                    behaviorState.lastStateChange = now;
                    return behaviorState;
                }
                
                // 计算野兽和目标之间的距离
                const targetRow = Math.floor(behaviorState.targetTile / 10);
                const targetCol = behaviorState.targetTile % 10;
                const distance = Math.abs(beast.position.row - targetRow) + 
                                Math.abs(beast.position.col - targetCol);
                
                // 如果野兽已经到达目标附近（距离为1），进入攻击状态
                if (distance <= 1) {
                    behaviorState.state = 'attacking';
                    behaviorState.attackCount = 0;
                    behaviorState.lastStateChange = now;
                }
            } else {
                // 如果没有目标，回到探索状态
                behaviorState.state = 'exploring';
                behaviorState.lastStateChange = now;
            }
            break;
            
        case 'attacking':
            // 如果目标不再有效，回到探索状态
            if (behaviorState.targetTile === null || 
                tiles[behaviorState.targetTile].type === 'empty' || 
                tiles[behaviorState.targetTile].health <= 0) {
                behaviorState.state = 'exploring';
                behaviorState.targetTile = null;
                behaviorState.lastStateChange = now;
                return behaviorState;
            }
            
            // 检查是否完成了足够次数的攻击
            if (behaviorState.attackCount >= behaviorState.maxAttackCount) {
                // 攻击完成，回到探索状态
                behaviorState.state = 'exploring';
                behaviorState.targetTile = null;
                behaviorState.lastStateChange = now;
            }
            break;
    }
    
    return behaviorState;
}

// 获取野兽下一步应该移动的方向
export function getBeastNextMove(beastId, beast, behaviorState, tiles) {
    // 如果野兽被困住，不能移动
    if (beast.trapped) {
        return { action: 'trapped' };
    }
    
    // 根据当前状态决定行动
    switch(behaviorState.state) {
        case 'exploring':
            // 探索状态，随机移动
            return getRandomMove(beast.position);
            
        case 'locked':
            // 锁定状态，向目标移动
            if (behaviorState.targetTile !== null) {
                const targetRow = Math.floor(behaviorState.targetTile / 10);
                const targetCol = behaviorState.targetTile % 10;
                
                // 计算距离
                const distance = Math.abs(beast.position.row - targetRow) + 
                                Math.abs(beast.position.col - targetCol);
                
                // 如果距离大于1，移动向目标
                if (distance > 1) {
                    // 计算移动方向
                    let moveRow = beast.position.row;
                    let moveCol = beast.position.col;
                    
                    // 优先移动行
                    if (beast.position.row < targetRow) {
                        moveRow += 1;
                    } else if (beast.position.row > targetRow) {
                        moveRow -= 1;
                    }
                    // 如果行已经对齐，移动列
                    else if (beast.position.col < targetCol) {
                        moveCol += 1;
                    } else if (beast.position.col > targetCol) {
                        moveCol -= 1;
                    }
                    
                    // 检查目标位置是否有其他野兽
                    const targetIndex = moveRow * 10 + moveCol;
                    let targetHasBeast = false;
                    
                    // 这里假设beasts是通过参数传递的Map对象
                    // 由于函数不能直接访问Farm实例的beasts，这部分逻辑需要在调用方处理
                    
                    // 如果目标位置没有其他野兽，移动
                    if (!targetHasBeast) {
                        return {
                            action: 'move',
                            position: { row: moveRow, col: moveCol },
                            index: moveRow * 10 + moveCol
                        };
                    } else {
                        // 如果有其他野兽，进行随机移动
                        return getRandomMove(beast.position);
                    }
                } else {
                    // 已经到达目标附近，切换到攻击状态
                    behaviorState.state = 'attacking';
                    behaviorState.attackCount = 0;
                    behaviorState.lastStateChange = Date.now();
                    
                    // 返回攻击行动
                    return {
                        action: 'attack',
                        targetIndex: behaviorState.targetTile
                    };
                }
            } else {
                // 没有目标，随机移动
                return getRandomMove(beast.position);
            }
            
        case 'attacking':
            // 攻击状态，攻击目标
            if (behaviorState.targetTile !== null && 
                tiles[behaviorState.targetTile].type !== 'empty' && 
                tiles[behaviorState.targetTile].health > 0) {
                
                // 增加攻击计数
                behaviorState.attackCount++;
                
                // 返回攻击行动
                return {
                    action: 'attack',
                    targetIndex: behaviorState.targetTile
                };
            } else {
                // 目标无效，回到探索状态
                behaviorState.state = 'exploring';
                behaviorState.targetTile = null;
                behaviorState.lastStateChange = Date.now();
                
                // 随机移动
                return getRandomMove(beast.position);
            }
    }
    
    // 默认随机移动
    return getRandomMove(beast.position);
}

// 获取随机移动方向
export function getRandomMove(position) {
    const randomDirection = Math.floor(Math.random() * 4); // 0-3分别代表上、右、下、左
    const { row, col } = position;
    
    let newRow = row;
    let newCol = col;
    
    switch(randomDirection) {
        case 0: // 上
            newRow = Math.max(0, row - 1);
            break;
        case 1: // 右
            newCol = Math.min(9, col + 1);
            break;
        case 2: // 下
            newRow = Math.min(9, row + 1);
            break;
        case 3: // 左
            newCol = Math.max(0, col - 1);
            break;
    }
    
    return { 
        action: 'move', 
        position: { row: newRow, col: newCol },
        index: newRow * 10 + newCol
    };
}

// 获取随机边缘位置（用于野兽出现的位置）
export function getRandomEdgePosition() {
    const edge = Math.floor(Math.random() * 4); // 0-3分别代表上、右、下、左四条边
    const gridSize = 10; // 10x10网格
    
    let row, col;
    
    switch(edge) {
        case 0: // 上边
            row = 0;
            col = Math.floor(Math.random() * gridSize);
            break;
        case 1: // 右边
            row = Math.floor(Math.random() * gridSize);
            col = gridSize - 1;
            break;
        case 2: // 下边
            row = gridSize - 1;
            col = Math.floor(Math.random() * gridSize);
            break;
        case 3: // 左边
            row = Math.floor(Math.random() * gridSize);
            col = 0;
            break;
    }
    
    return { row, col };
} 