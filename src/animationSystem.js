export const AnimationSystem = {
    // 显示攻击动画
    showAttackAnimation(tileIndex, targetPosition) {
        const gridSize = 10;
        const tileRow = Math.floor(tileIndex / gridSize);
        const tileCol = tileIndex % gridSize;
        
        const attackElement = document.createElement('div');
        attackElement.className = 'attack-animation';
        
        // 设置攻击动画的起始位置（地块中心）
        const tileSize = 50; // 假设每个地块是50px
        const startLeft = tileCol * tileSize + tileSize / 2;
        const startTop = tileRow * tileSize + tileSize / 2;
        
        // 设置目标位置（野兽位置）
        const targetLeft = targetPosition.col * tileSize + tileSize / 2;
        const targetTop = targetPosition.row * tileSize + tileSize / 2;
        
        // 计算角度
        const angle = Math.atan2(targetTop - startTop, targetLeft - startLeft) * 180 / Math.PI;
        
        // 设置动画元素样式
        attackElement.style.left = `${startLeft}px`;
        attackElement.style.top = `${startTop}px`;
        attackElement.style.transform = `rotate(${angle}deg)`;
        
        // 添加到农场网格
        document.getElementById('farm-grid').appendChild(attackElement);
        
        // 动画结束后移除元素
        setTimeout(() => {
            if (attackElement.parentNode) {
                attackElement.parentNode.removeChild(attackElement);
            }
        }, 500);
    },
    
    // 显示野兽冲锋动画
    showChargeAnimation(startPosition, endPosition, beastId) {
        if (!this.farm.beasts.has(beastId)) return;
        
        // 获取起始和结束位置的坐标
        const startRow = Math.floor(startPosition / 5);
        const startCol = startPosition % 5;
        const endRow = Math.floor(endPosition / 5);
        const endCol = endPosition % 5;
        
        // 计算地块大小和位置
        const tileSize = 80; // 假设每个地块是80px
        const startLeft = startCol * tileSize;
        const startTop = startRow * tileSize;
        const endLeft = endCol * tileSize;
        const endTop = endRow * tileSize;
        
        // 创建冲锋效果
        const chargeEffect = document.createElement('div');
        chargeEffect.className = 'charge-effect';
        
        // 根据野兽类型设置冲锋效果样式
        const beast = Array.from(this.farm.beasts.values()).find(b => b.id === beastId);
        if (beast) {
            if (beast.type === '野猪') {
                chargeEffect.textContent = '🐗';
                chargeEffect.style.fontSize = '40px';
                chargeEffect.style.color = '#8B4513';
            } else if (beast.type === '熊') {
                chargeEffect.textContent = '🐻';
                chargeEffect.style.fontSize = '40px';
                chargeEffect.style.color = '#8B4513';
            } else {
                chargeEffect.textContent = '💨';
                chargeEffect.style.fontSize = '30px';
            }
        } else {
            chargeEffect.textContent = '💨';
        }
        
        // 设置冲锋效果的起始位置
        chargeEffect.style.position = 'absolute';
        chargeEffect.style.left = `${startLeft}px`;
        chargeEffect.style.top = `${startTop}px`;
        
        // 添加到农场网格
        document.getElementById('farm-grid').appendChild(chargeEffect);
        
        // 创建动画
        const animation = chargeEffect.animate([
            { transform: `translate(0, 0)` },
            { transform: `translate(${endLeft - startLeft}px, ${endTop - startTop}px)` }
        ], {
            duration: 500,
            easing: 'ease-in-out',
            fill: 'forwards'
        });
        
        // 动画结束后移除元素
        animation.onfinish = () => {
            setTimeout(() => {
                if (chargeEffect.parentNode) {
                    chargeEffect.parentNode.removeChild(chargeEffect);
                }
            }, 300);
        };
    },
    
    // 显示伤害数字
    showDamageNumber(amount, tileIndex, color = '#ff4444') {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;
        
        // 创建伤害数字元素
        const damageElement = document.createElement('div');
        damageElement.className = 'damage-number';
        damageElement.style.color = color;
        damageElement.textContent = Math.ceil(amount);
        
        // 随机偏移位置，避免多个伤害数字重叠
        const createDamageNumber = (offsetX = 0, offsetY = 0, delay = 0, scale = 1) => {
            const element = damageElement.cloneNode(true);
            
            // 设置偏移和缩放
            element.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
            element.style.animationDelay = `${delay}s`;
            
            // 添加到地块
            tileElement.appendChild(element);
            
            // 动画结束后移除
            setTimeout(() => {
                if (element.parentNode === tileElement) {
                    tileElement.removeChild(element);
                }
            }, 2000);
        };
        
        // 创建主伤害数字
        createDamageNumber(0, 0, 0, 1.2);
        
        // 如果伤害较大（超过10），添加额外的小伤害数字
        if (amount > 10) {
            // 添加2-4个小伤害数字，偏移不同位置
            const extraCount = Math.min(Math.floor(amount / 10), 4);
            for (let i = 0; i < extraCount; i++) {
                const offsetX = Math.random() * 40 - 20;
                const offsetY = Math.random() * 40 - 20;
                const delay = Math.random() * 0.3;
                const scale = 0.8 - i * 0.1;
                createDamageNumber(offsetX, offsetY, delay, scale);
            }
        }
    },
    
    // 显示野兽移动痕迹
    showBeastMovementTrail(startPosition, endPosition, beastId) {
        // 获取农场网格
        const farmGrid = document.getElementById('farm-grid');
        if (!farmGrid) return;
        
        // 计算起始和结束位置
        const startRow = Math.floor(startPosition / 5);
        const startCol = startPosition % 5;
        const endRow = Math.floor(endPosition / 5);
        const endCol = endPosition % 5;
        
        // 获取野兽元素
        const beastElement = document.getElementById(beastId);
        if (!beastElement) return;
        
        // 计算地块大小
        const tileSize = 80; // 假设每个地块是80px
        
        // 创建轨迹元素
        const trailElement = document.createElement('div');
        trailElement.className = 'movement-trail';
        
        // 根据野兽类型设置不同的轨迹样式
        const beast = Array.from(this.farm.beasts.values()).find(b => b.id === beastId);
        if (beast) {
            switch (beast.type) {
                case '野狼':
                    trailElement.className += ' wolf-trail';
                    trailElement.textContent = '🐾';
                    break;
                case '熊':
                    trailElement.className += ' bear-trail';
                    trailElement.textContent = '🐾';
                    break;
                case '蜘蛛':
                    trailElement.className += ' spider-trail';
                    trailElement.textContent = '🕸️';
                    break;
                case '毒蛇':
                    trailElement.className += ' snake-trail';
                    trailElement.textContent = '〰️';
                    break;
                default:
                    trailElement.textContent = '👣';
            }
        } else {
            trailElement.textContent = '👣';
        }
        
        // 设置起始位置
        trailElement.style.left = `${startCol * tileSize + tileSize / 2}px`;
        trailElement.style.top = `${startRow * tileSize + tileSize / 2}px`;
        
        // 添加到农场网格
        farmGrid.appendChild(trailElement);
        
        // 设置淡出动画，然后移除
        setTimeout(() => {
            trailElement.style.opacity = '0';
            setTimeout(() => {
                if (trailElement.parentNode === farmGrid) {
                    farmGrid.removeChild(trailElement);
                }
            }, 1000);
        }, 500);
    },
    
    // 更新野兽移动轨迹 - 用于beastSystem的moveBeast方法中
    updateBeastMovementTrail(beastId) {
        const beast = this.farm.beasts.find(b => b.id === beastId);
        if (!beast || !beast.lastPosition) return;
        
        this.showBeastMovementTrail(beast.lastPosition, beast.position, beastId);
    },
    
    // 显示治疗动画
    showHealAnimation(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (!tileElement) return;
        
        // 创建治疗效果
        const healEffect = document.createElement('div');
        healEffect.className = 'heal-effect';
        healEffect.textContent = '💚';
        
        // 添加到地块
        tileElement.appendChild(healEffect);
        
        // 动画结束后移除
        setTimeout(() => {
            if (healEffect.parentNode === tileElement) {
                tileElement.removeChild(healEffect);
            }
        }, 2000);
    },
    
    // 显示陷阱动画
    showTrapAnimation(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (!tileElement) return;
        
        // 创建陷阱效果
        const trapEffect = document.createElement('div');
        trapEffect.className = 'trap-effect';
        trapEffect.textContent = '⚙️';
        
        // 添加到地块
        tileElement.appendChild(trapEffect);
    },
    
    // 显示治疗线动画 (用于线性治疗技能)
    showHealingLine(fromIndex, toIndex, container) {
        // 获取起始和结束位置的行列
        const fromRow = Math.floor(fromIndex / 5);
        const fromCol = fromIndex % 5;
        const toRow = Math.floor(toIndex / 5);
        const toCol = toIndex % 5;
        
        // 计算地块大小
        const tileSize = 80; // 假设每个地块是80px
        
        // 创建治疗线元素
        const healLine = document.createElement('div');
        healLine.className = 'heal-line';
        
        // 设置起点
        healLine.style.left = `${fromCol * tileSize + tileSize / 2}px`;
        healLine.style.top = `${fromRow * tileSize + tileSize / 2}px`;
        
        // 计算长度和角度
        const dx = toCol - fromCol;
        const dy = toRow - fromRow;
        const distance = Math.sqrt(dx * dx + dy * dy) * tileSize;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        
        // 设置线的长度和角度
        healLine.style.width = `${distance}px`;
        healLine.style.transform = `rotate(${angle}deg)`;
        
        // 添加到容器
        container.appendChild(healLine);
        
        // 动画结束后移除
        setTimeout(() => {
            if (healLine.parentNode === container) {
                container.removeChild(healLine);
            }
        }, 1000);
    },
    
    // 显示毒素效果
    showPoisonEffect(tileIndex) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;
        
        // 检查是否已经有毒素效果
        if (tileElement.querySelector('.poison-effect')) return;
        
        // 创建毒素效果
        const poisonEffect = document.createElement('div');
        poisonEffect.className = 'poison-effect';
        poisonEffect.textContent = '☠️';
        
        // 添加到地块
        tileElement.appendChild(poisonEffect);
    },
    
    // 清除毒素效果
    clearPoisonEffect(tileIndex) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${tileIndex}"]`);
        if (!tileElement) return;
        
        // 移除毒素效果
        const poisonEffect = tileElement.querySelector('.poison-effect');
        if (poisonEffect) {
            tileElement.removeChild(poisonEffect);
        }
    },
    
    // 显示闪避文本
    showDodgeText(tileIndex) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (!tileElement) return;
        
        // 创建闪避文本
        const dodgeText = document.createElement('div');
        dodgeText.className = 'dodge-text';
        dodgeText.textContent = '闪避!';
        
        // 添加到地块
        tileElement.appendChild(dodgeText);
        
        // 动画结束后移除
        setTimeout(() => {
            if (dodgeText.parentNode === tileElement) {
                tileElement.removeChild(dodgeText);
            }
        }, 1500);
    },
    
    // 创建二次攻击效果 (用于技能特效)
    createSecondaryAttackEffect(x, y, targetElement, color) {
        // 创建攻击效果元素
        const attackEffect = document.createElement('div');
        attackEffect.className = 'secondary-attack-effect';
        attackEffect.style.backgroundColor = color || '#ff6b6b';
        
        // 设置位置
        attackEffect.style.left = `${x}px`;
        attackEffect.style.top = `${y}px`;
        
        // 添加到目标元素
        targetElement.appendChild(attackEffect);
        
        // 动画结束后移除
        setTimeout(() => {
            if (attackEffect.parentNode === targetElement) {
                targetElement.removeChild(attackEffect);
            }
        }, 1000);
    },
    
    // 创建毒素攻击效果
    createPoisonEffect(x, y, targetElement) {
        // 创建毒素效果元素
        const poisonEffect = document.createElement('div');
        poisonEffect.className = 'poison-attack-effect';
        
        // 设置位置
        poisonEffect.style.left = `${x}px`;
        poisonEffect.style.top = `${y}px`;
        
        // 创建毒素图标
        const poisonIcon = document.createElement('span');
        poisonIcon.textContent = '🧪';
        poisonIcon.className = 'poison-icon';
        poisonEffect.appendChild(poisonIcon);
        
        // 添加到目标元素
        targetElement.appendChild(poisonEffect);
        
        // 动画
        setTimeout(() => {
            poisonEffect.style.transform = 'scale(1.5)';
            poisonEffect.style.opacity = '0';
            
            // 动画结束后移除
            setTimeout(() => {
                if (poisonEffect.parentNode === targetElement) {
                    targetElement.removeChild(poisonEffect);
                }
            }, 800);
        }, 200);
    },
    
    // 创建快速攻击效果 (用于多段攻击)
    createFastAttackEffect(x, y, targetElement, color) {
        // 创建攻击效果容器
        const container = document.createElement('div');
        container.className = 'fast-attack-container';
        container.style.left = `${x}px`;
        container.style.top = `${y}px`;
        
        // 创建多个攻击效果
        for (let i = 0; i < 5; i++) {
            const attackEffect = document.createElement('div');
            attackEffect.className = 'fast-attack-effect';
            attackEffect.style.backgroundColor = color || '#ffdd57';
            
            // 随机偏移位置
            const offsetX = (Math.random() - 0.5) * 40;
            const offsetY = (Math.random() - 0.5) * 40;
            attackEffect.style.left = `${offsetX}px`;
            attackEffect.style.top = `${offsetY}px`;
            
            // 随机延迟
            const delay = Math.random() * 0.5;
            attackEffect.style.animationDelay = `${delay}s`;
            
            container.appendChild(attackEffect);
        }
        
        // 添加到目标元素
        targetElement.appendChild(container);
        
        // 动画结束后移除
        setTimeout(() => {
            if (container.parentNode === targetElement) {
                targetElement.removeChild(container);
            }
        }, 1500);
    }
}; 