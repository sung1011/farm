import { Farm, Inventory, Market, TILE_TYPES, ITEM_ICONS } from './classes.js';

export class Game {
    constructor() {
        this.farm = new Farm();
        this.inventory = new Inventory();
        this.market = new Market();
        this.messageContainer = document.getElementById('message-container');
        this.stamina = 100000;
        this.maxStamina = 100000;
        this.gold = 0;
        this.mode = 'water';
        this.score = 0;
        
        // 初始化10个3级种子
        this.inventory.addItem('种子', 10, 3);
        
        // 初始化10个普通水壶
        this.inventory.addItem('水壶', 10, null, '普通水壶');
        
        // 初始化小动物(看门狗和兔子各1个)
        this.inventory.addItem('小动物', 1, null, '看门狗');
        this.inventory.addItem('小动物', 1, null, '兔子');
        this.inventory.addItem('小动物', 1, null, '小鸡');
        
        // 默认选择3级种子和看门狗
        this.selectedSeedQuality = 3;
        this.selectedAnimalType = '兔子';
        
        // 物品图鉴及用途说明
        this.itemGuide = {
            '种子': {
                icon: ITEM_ICONS.SEED,
                description: '用于种植作物，品质不同积分不同。品质越高，作物总血量越大，获得的积分越多。'
            },
            '水壶': {
                icon: ITEM_ICONS.WATER,
                description: '用于浇水促进作物生长。不同类型的水壶效果不同，可减少作物成熟时间。'
            },
            '小动物': {
                icon: ITEM_ICONS.ANIMAL,
                description: '放置在农场提供辅助能力。兔子可自动吃杂草，看门狗可减少野兽伤害，小鸡可增加作物生长速度。'
            },
            '炸弹': {
                icon: ITEM_ICONS.BOMB,
                description: '点击后可清除中心点周围的杂草。'
            },
            '遗物': {
                icon: ITEM_ICONS.RELIC,
                description: '获得随机奖励和所有已清理杂草但未领取的物品，并重置农场内所有杂草。'
            },
            '作物': {
                icon: ITEM_ICONS.GROWING_CROP,
                description: '种植在地块上的植物，会随时间生长。可以浇水促进生长，成熟后变成果实。农场最多同时拥有10个作物和果实。'
            },
            '果实': {
                icon: ITEM_ICONS.MATURE_CROP,
                description: '作物成熟后的产物，闪烁的果实表示已经成熟。点击收获可获得积分，也可以在黑市出售获得金币。品质越高，售价越高。计入10个作物限制中。'
            },
            '杂草': {
                icon: ITEM_ICONS.WEED,
                description: '阻碍农场种植的植物，需要点击清理。清理后可能发现隐藏物品。'
            }
        };
        
        this.init();
    }

    init() {
        this.initEventListeners();
        this.createFarmGrid();
        this.updateUI();
        this.startStaminaRegeneration();
        this.startCropGrowth();
        
        // 检查背包中是否有看门狗，如果有则自动激活它
        const animals = this.inventory.getItems().filter(item => item.name === '小动物');
        const watchdog = animals.find(animal => animal.type === '看门狗');
        if (watchdog) {
            this.farm.activateAnimal('兔子');
            this.updateAnimalButton();
        }
    }

    initEventListeners() {
        document.getElementById('water-btn').addEventListener('click', () => {
            // 检查是否有水壶
            const waterPots = this.inventory.getItems().filter(item => item.name === '水壶');
            if (waterPots.length === 0) {
                this.showMessage('背包中没有水壶！', 'error');
                return;
            }
            
            this.setMode('water');
            this.showMessage('已切换到浇水模式，点击作物进行浇水');
        });

        document.getElementById('seed-btn').addEventListener('click', () => {
            this.showSeedSelection();
        });
        
        document.getElementById('animal-btn').addEventListener('click', () => {
            this.showAnimalSelection();
        });

        document.getElementById('backpack-btn').addEventListener('click', () => {
            this.showBackpack();
        });
        
        // 添加黑市按钮到背包面板
        const backpackPanel = document.getElementById('backpack-panel');
        const marketBtn = document.createElement('button');
        marketBtn.textContent = '进入黑市';
        marketBtn.className = 'market-btn';
        marketBtn.addEventListener('click', () => {
            document.getElementById('backpack-panel').classList.remove('active');
            this.market.show();
        });
        backpackPanel.appendChild(marketBtn);
        
        // 添加帮助图标点击事件
        document.getElementById('help-icon').addEventListener('click', () => {
            this.showHelpPanel();
        });
    }

    setMode(mode) {
        this.mode = mode;
    }

    createFarmGrid() {
        const grid = document.getElementById('farm-grid');
        grid.innerHTML = '';
        
        for (let i = 0; i < 100; i++) {
            const tile = document.createElement('div');
            tile.className = 'farm-tile';
            tile.dataset.index = i;
            tile.addEventListener('click', () => this.handleTileClick(i));
            grid.appendChild(tile);
            this.updateTileVisual(i);
        }
    }

    handleTileClick(index) {
        const tile = this.farm.tiles[index];
        
        if (tile.type === TILE_TYPES.WEED && this.useStamina(10)) {
            if (this.farm.clearTile(index)) {
                const itemTile = this.farm.tiles[index];
                if (itemTile.type === TILE_TYPES.ITEM && itemTile.item) {
                    const itemName = itemTile.item.name;
                    let quality = '';
                    if (itemName === '种子' && itemTile.item.quality) {
                        quality = `(${itemTile.item.quality}级)`;
                    } else if (itemName === '小动物' && itemTile.item.type) {
                        quality = `(${itemTile.item.type})`;
                    } else if (itemName === '水壶' && itemTile.item.type) {
                        quality = `(${itemTile.item.type})`;
                    }
                    this.showMessage(`发现${itemName}${quality}！`, 'success');
                }
                this.updateTileVisual(index);
                this.updateStatusBar();
            }
        } else if (tile.type === TILE_TYPES.ITEM) {
            this.collectAndUseItem(index);
            this.updateStatusBar();
        } else if (tile.type === TILE_TYPES.EMPTY) {
            if (!this.selectedSeedQuality) {
                this.showSeedSelection();
                return;
            }
            
            const seeds = this.inventory.getItems().filter(item => 
                item.name === '种子' && item.quality === this.selectedSeedQuality
            );
            
            if (seeds.length === 0 || seeds[0].quantity <= 0) {
                this.showMessage(`没有${this.selectedSeedQuality}级种子了！`, 'error');
                return;
            }
            
            const result = this.farm.plantCrop(index, this.selectedSeedQuality);
            if (result.success) {
                this.inventory.addItem('种子', -1, this.selectedSeedQuality);
                this.showMessage(`种植成功！使用了${this.selectedSeedQuality}级种子`, 'success');
                this.updateTileVisual(index);
                this.updateBackpackButton();
                this.updateStatusBar();
            } else {
                this.showMessage(result.message, 'error');
            }
        } else if (this.mode === 'water' && tile.type === TILE_TYPES.GROWING_CROP && tile.crop && !tile.crop.isMature) {
            const waterPots = this.inventory.getItems().filter(item => item.name === '水壶');
            if (waterPots.length === 0) {
                this.showMessage('背包中没有水壶！', 'error');
                return;
            }
            
            // 选择第一个水壶使用
            const waterPot = waterPots[0];
            if (this.farm.waterCrop(index, waterPot.type)) {
                // 减少对应类型的水壶数量
                this.inventory.addItem('水壶', -1, null, waterPot.type);
                this.showMessage(`使用${waterPot.type}浇水成功！`, 'success');
                this.updateTileVisual(index);
                this.updateBackpackButton();
            }
        } else if (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature) {
            // 收获成熟作物
            const result = this.farm.harvestCrop(index);
            if (result.success) {
                this.score += result.score;
                
                // 将果实添加到背包
                this.inventory.addItem('果实', 1, result.quality);
                
                // 显示收获动画和提示
                const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                if (tileElement) {
                    // 创建一个浮动的分数提示
                    const scoreFloater = document.createElement('div');
                    scoreFloater.className = 'score-floater';
                    scoreFloater.textContent = `+${result.score}`;
                    tileElement.appendChild(scoreFloater);
                    
                    // 添加一个收获的动画效果
                    tileElement.classList.add('harvested');
                    
                    // 动画结束后移除元素
                    setTimeout(() => {
                        if (scoreFloater.parentNode === tileElement) {
                            tileElement.removeChild(scoreFloater);
                        }
                        tileElement.classList.remove('harvested');
                    }, 1000);
                }
                
                this.showMessage(`收获了${result.quality}级果实，获得${result.score}积分！`, 'success');
                this.updateTileVisual(index);
                this.updateUI();
                this.updateBackpackButton();
                this.updateStatusBar();
            } else {
                this.showMessage(result.message, 'error');
            }
        }
    }

    collectAndUseItem(index) {
        const tile = this.farm.tiles[index];
        if (tile.type === TILE_TYPES.ITEM) {
            if (tile.item.name === '炸弹') {
                this.useExplosive(index);
            } else if (tile.item.name === '遗物') {
                // 只启动守卫，不清除遗物
                this.startDefending(index);
                // 不需要调用updateTileVisual(index)，因为遗物仍然存在
            } else {
                const collectResult = this.farm.collectItem(index);
                if (collectResult) {
                    this.inventory.addItem(
                        collectResult.name,
                        collectResult.quantity,
                        collectResult.quality,
                        collectResult.type
                    );
                    
                    let message = `收集了${collectResult.name}`;
                    if (collectResult.quality) {
                        message += `(${collectResult.quality}级)`;
                    } else if (collectResult.type) {
                        message += `(${collectResult.type})`;
                    }
                    message += ` x${collectResult.quantity}`;
                    
                    this.showMessage(message, 'success');
                    this.updateTileVisual(index);
                    this.updateBackpackButton();
                }
            }
        }
    }
    
    // 开始守卫农场
    startDefending(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        
        // 显示防御状态但不移除遗物显示
        tileElement.classList.add('guarding');
        document.getElementById('farm-grid').classList.add('guarding-mode');
        
        // 更新状态栏
        const currentStatusElement = document.getElementById('current-status');
        currentStatusElement.textContent = `守卫中 L${this.farm.level}`;
        currentStatusElement.className = 'status-value guarding';
        
        this.showMessage(`正在守卫农场！L${this.farm.level}`, 'warning');
        
        // 开始守卫
        const guardResult = this.farm.startGuarding();
        
        if (guardResult.success) {
            // 创建一个战斗控制面板
            this.createBattlePanel();
            
            // 创建野兽显示
            this.renderBeasts(guardResult.beasts);
            
            // 设置一分钟倒计时
            this.battleTimer = setTimeout(() => {
                this.endDefending(false);
                this.showMessage('守卫失败！时间已用尽！', 'error');
            }, 60 * 1000);
            
            // 设置野兽移动和攻击的间隔
            this.beastActionInterval = setInterval(() => {
                this.updateBeastActions();
            }, 1000);
            
            // 监听点击农场地块攻击野兽的事件
            document.getElementById('farm-grid').addEventListener('click', this.handleBattleClick.bind(this));
        }
    }
    
    // 创建战斗控制面板
    createBattlePanel() {
        // 检查是否已经存在战斗面板
        if (document.getElementById('battle-panel')) {
            return;
        }
        
        const battlePanel = document.createElement('div');
        battlePanel.id = 'battle-panel';
        battlePanel.className = 'panel active';
        
        // 添加标题
        const title = document.createElement('h3');
        title.textContent = `守卫农场 - 层级 ${this.farm.level}`;
        battlePanel.appendChild(title);
        
        // 添加计时器
        const timer = document.createElement('div');
        timer.id = 'battle-timer';
        timer.textContent = '剩余时间: 60秒';
        battlePanel.appendChild(timer);
        
        // 添加野兽状态区域
        const beastsContainer = document.createElement('div');
        beastsContainer.id = 'beasts-container';
        battlePanel.appendChild(beastsContainer);
        
        // 添加说明文本
        const infoText = document.createElement('p');
        infoText.className = 'battle-info';
        infoText.textContent = '点击地块攻击野兽，保护你的农场！';
        battlePanel.appendChild(infoText);
        
        // 添加到页面
        document.body.appendChild(battlePanel);
        
        // 开始更新计时器
        this.updateBattleTimer();
    }
    
    // 更新战斗计时器
    updateBattleTimer() {
        const battleTimerElement = document.getElementById('battle-timer');
        if (!battleTimerElement) return;
        
        const startTime = Date.now();
        const duration = 60 * 1000; // 60秒
        
        this.battleTimerInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, duration - elapsed);
            const seconds = Math.ceil(remaining / 1000);
            
            battleTimerElement.textContent = `剩余时间: ${seconds}秒`;
            
            if (remaining <= 0) {
                clearInterval(this.battleTimerInterval);
            }
        }, 1000);
    }
    
    // 渲染野兽
    renderBeasts(beasts) {
        const farmGrid = document.getElementById('farm-grid');
        
        // 清除现有的野兽
        const existingBeasts = document.querySelectorAll('.beast');
        existingBeasts.forEach(beast => beast.remove());
        
        // 创建新的野兽
        beasts.forEach((beast, index) => {
            const beastElement = document.createElement('div');
            beastElement.className = `beast ${beast.type.toLowerCase()}-beast`;
            beastElement.dataset.index = index;
            
            // 设置野兽图标
            let beastIcon = '🦊'; // 默认为狐狸
            switch(beast.type) {
                case '野猪':
                    beastIcon = '🐗';
                    break;
                case '狼':
                    beastIcon = '🐺';
                    break;
                case '熊':
                    beastIcon = '🐻';
                    break;
            }
            
            // 创建野兽内容
            beastElement.innerHTML = `
                <div class="beast-icon">${beastIcon}</div>
                <div class="beast-health-bar">
                    <div class="beast-health" style="width: 100%"></div>
                </div>
            `;
            
            // 设置位置
            const gridSize = 10;
            const tileSize = 50; // 假设每个地块是50px
            const left = beast.position.col * tileSize;
            const top = beast.position.row * tileSize;
            
            beastElement.style.left = `${left}px`;
            beastElement.style.top = `${top}px`;
            
            // 添加到农场网格
            farmGrid.appendChild(beastElement);
            
            // 更新野兽状态面板
            this.updateBeastStatusPanel(beasts);
        });
    }
    
    // 更新野兽状态面板
    updateBeastStatusPanel(beasts) {
        const beastsContainer = document.getElementById('beasts-container');
        if (!beastsContainer) return;
        
        beastsContainer.innerHTML = '';
        
        beasts.forEach((beast, index) => {
            const beastStatus = document.createElement('div');
            beastStatus.className = 'beast-status';
            beastStatus.dataset.index = index;
            
            let beastIcon = '🦊';
            switch(beast.type) {
                case '野猪':
                    beastIcon = '🐗';
                    break;
                case '狼':
                    beastIcon = '🐺';
                    break;
                case '熊':
                    beastIcon = '🐻';
                    break;
            }
            
            const healthPercent = (beast.health / beast.maxHealth) * 100;
            
            beastStatus.innerHTML = `
                <div class="beast-icon">${beastIcon}</div>
                <div class="beast-info">
                    <div class="beast-name">${beast.type}</div>
                    <div class="beast-health-bar">
                        <div class="beast-health" style="width: ${healthPercent}%"></div>
                    </div>
                    <div class="beast-health-text">${beast.health}/${beast.maxHealth}</div>
                </div>
            `;
            
            beastsContainer.appendChild(beastStatus);
        });
    }
    
    // 处理战斗中点击地块
    handleBattleClick(event) {
        if (!this.farm.guarding) return;
        
        const tileElement = event.target.closest('.farm-tile');
        if (!tileElement) return;
        
        const tileIndex = parseInt(tileElement.dataset.index);
        const tile = this.farm.tiles[tileIndex];
        
        // 获取地块的攻击力
        const attackPower = this.farm.getTileAttackPower(tileIndex);
        
        // 如果地块没有攻击力，显示提示
        if (attackPower <= 0) {
            this.showMessage('此地块无法攻击野兽！', 'error');
            return;
        }
        
        // 寻找最近的野兽
        const closestBeast = this.findClosestBeast(tileIndex);
        
        if (closestBeast) {
            const attackResult = this.farm.attackBeast(closestBeast.index, attackPower);
            
            if (attackResult.defeated) {
                // 移除野兽元素
                const beastElement = document.querySelector(`.beast[data-index="${closestBeast.index}"]`);
                if (beastElement) {
                    beastElement.classList.add('defeated');
                    setTimeout(() => {
                        if (beastElement.parentNode) {
                            beastElement.parentNode.removeChild(beastElement);
                        }
                    }, 500);
                }
                
                this.showMessage(`成功击败了${this.farm.beasts[closestBeast.index]?.type || '野兽'}！`, 'success');
                
                // 移除野兽后更新数组
                this.farm.beasts.splice(closestBeast.index, 1);
                
                // 更新野兽状态面板
                this.updateBeastStatusPanel(this.farm.beasts);
                
                // 检查是否所有野兽都被击败
                if (this.farm.beasts.length === 0) {
                    this.endDefending(true);
                }
            } else if (attackResult.remainingHealth !== undefined) {
                // 更新野兽血量显示
                const beastElement = document.querySelector(`.beast[data-index="${closestBeast.index}"]`);
                if (beastElement) {
                    const healthBar = beastElement.querySelector('.beast-health');
                    if (healthBar) {
                        const healthPercent = (attackResult.remainingHealth / attackResult.maxHealth) * 100;
                        healthBar.style.width = `${healthPercent}%`;
                    }
                }
                
                // 显示攻击动画
                this.showAttackAnimation(tileIndex, closestBeast.position);
                
                // 更新野兽状态面板
                this.updateBeastStatusPanel(this.farm.beasts);
                
                this.showMessage(`对野兽造成了${attackPower}点伤害！`, 'info');
            } else {
                this.showMessage(attackResult.error || '攻击失败！', 'error');
            }
        } else {
            this.showMessage('没有可攻击的野兽！', 'error');
        }
    }
    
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
    }
    
    // 寻找最近的野兽
    findClosestBeast(tileIndex) {
        if (this.farm.beasts.length === 0) return null;
        
        const gridSize = 10;
        const tileRow = Math.floor(tileIndex / gridSize);
        const tileCol = tileIndex % gridSize;
        
        let closestBeast = null;
        let minDistance = Infinity;
        
        this.farm.beasts.forEach((beast, index) => {
            const distance = Math.sqrt(
                Math.pow(beast.position.row - tileRow, 2) +
                Math.pow(beast.position.col - tileCol, 2)
            );
            
            if (distance < minDistance) {
                minDistance = distance;
                closestBeast = {
                    index,
                    position: beast.position,
                    distance
                };
            }
        });
        
        return closestBeast;
    }
    
    // 更新野兽行动
    updateBeastActions() {
        if (!this.farm.guarding || this.farm.beasts.length === 0) return;
        
        // 为每个野兽选择目标和移动
        this.farm.beasts.forEach((beast, beastIndex) => {
            // 选择目标（优先选择作物）
            if (!beast.target) {
                beast.target = this.selectBeastTarget();
            }
            
            // 如果有目标，向目标移动
            if (beast.target) {
                const { row, col } = beast.position;
                const targetRow = Math.floor(beast.target / 10);
                const targetCol = beast.target % 10;
                
                // 计算方向
                const rowDiff = targetRow - row;
                const colDiff = targetCol - col;
                
                // 移动（简化版，每次只移动一格）
                let newRow = row;
                let newCol = col;
                
                // 优先移动差距较大的方向
                if (Math.abs(rowDiff) > Math.abs(colDiff)) {
                    newRow += rowDiff > 0 ? Math.min(1, rowDiff) : Math.max(-1, rowDiff);
                } else {
                    newCol += colDiff > 0 ? Math.min(1, colDiff) : Math.max(-1, colDiff);
                }
                
                // 确保不超出边界
                newRow = Math.max(0, Math.min(9, newRow));
                newCol = Math.max(0, Math.min(9, newCol));
                
                // 更新位置
                beast.position.row = newRow;
                beast.position.col = newCol;
                
                // 更新野兽元素位置
                const beastElement = document.querySelector(`.beast[data-index="${beastIndex}"]`);
                if (beastElement) {
                    const tileSize = 50; // 假设每个地块是50px
                    beastElement.style.left = `${newCol * tileSize}px`;
                    beastElement.style.top = `${newRow * tileSize}px`;
                }
                
                // 检查是否到达目标
                if (newRow === targetRow && newCol === targetCol) {
                    // 攻击目标地块
                    const attackResult = this.farm.beastAttackTile(beastIndex, beast.target);
                    
                    if (attackResult.success) {
                        // 显示攻击动画
                        this.showBeastAttackAnimation(beastIndex, beast.target);
                        
                        // 更新视觉效果
                        this.updateTileVisual(beast.target);
                        
                        // 重置目标
                        beast.target = null;
                    }
                }
            } else {
                // 如果没有目标，随机移动
                const randomDirection = Math.floor(Math.random() * 4); // 0-3分别代表上、右、下、左
                const { row, col } = beast.position;
                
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
                
                beast.position.row = newRow;
                beast.position.col = newCol;
                
                // 更新野兽元素位置
                const beastElement = document.querySelector(`.beast[data-index="${beastIndex}"]`);
                if (beastElement) {
                    const tileSize = 50; // 假设每个地块是50px
                    beastElement.style.left = `${newCol * tileSize}px`;
                    beastElement.style.top = `${newRow * tileSize}px`;
                }
            }
        });
    }
    
    // 选择野兽攻击目标
    selectBeastTarget() {
        // 收集所有可能的目标（作物和物品）
        const targets = [];
        
        this.farm.tiles.forEach((tile, index) => {
            if (tile.type === TILE_TYPES.GROWING_CROP || 
                tile.type === TILE_TYPES.MATURE_CROP || 
                tile.type === TILE_TYPES.ITEM) {
                targets.push(index);
            }
        });
        
        // 如果没有目标，返回null
        if (targets.length === 0) return null;
        
        // 随机选择一个目标
        return targets[Math.floor(Math.random() * targets.length)];
    }
    
    // 显示野兽攻击动画
    showBeastAttackAnimation(beastIndex, targetIndex) {
        const beastElement = document.querySelector(`.beast[data-index="${beastIndex}"]`);
        const targetElement = document.querySelector(`.farm-tile[data-index="${targetIndex}"]`);
        
        if (beastElement && targetElement) {
            beastElement.classList.add('attacking');
            targetElement.classList.add('under-attack');
            
            setTimeout(() => {
                beastElement.classList.remove('attacking');
                targetElement.classList.remove('under-attack');
            }, 500);
        }
    }
    
    // 结束守卫农场
    endDefending(success) {
        // 清除计时器
        clearTimeout(this.battleTimer);
        clearInterval(this.beastActionInterval);
        clearInterval(this.battleTimerInterval);
        
        // 移除战斗相关元素
        const battlePanel = document.getElementById('battle-panel');
        if (battlePanel) {
            document.body.removeChild(battlePanel);
        }
        
        // 移除野兽元素
        const beasts = document.querySelectorAll('.beast');
        beasts.forEach(beast => {
            if (beast.parentNode) {
                beast.parentNode.removeChild(beast);
            }
        });
        
        // 移除事件监听
        document.getElementById('farm-grid').removeEventListener('click', this.handleBattleClick);
        
        // 恢复正常状态
        document.getElementById('farm-grid').classList.remove('guarding-mode');
        
        // 更新状态栏
        const currentStatusElement = document.getElementById('current-status');
        currentStatusElement.textContent = '种植中';
        currentStatusElement.className = 'status-value';
        
        if (success) {
            // 守卫成功，处理奖励
            const result = this.farm.endGuarding(true);
            
            if (result.reward) {
                if (result.reward.type === 'gold') {
                    this.gold += result.reward.quantity;
                    this.showMessage(`守卫成功！获得${result.reward.quantity}金币！`, 'success');
                } else if (result.reward.type === 'seed') {
                    this.inventory.addItem('种子', result.reward.quantity, result.reward.quality);
                    this.showMessage(`守卫成功！获得${result.reward.quality}级种子 x${result.reward.quantity}！`, 'success');
                } else if (result.reward.type === 'item') {
                    this.inventory.addItem(result.reward.name, result.reward.quantity);
                    this.showMessage(`守卫成功！获得${result.reward.name} x${result.reward.quantity}！`, 'success');
                }
            }
            
            // 处理收获的作物积分
            if (result.totalScore > 0) {
                this.score += result.totalScore;
                this.showMessage(`同时收获了果实，获得${result.totalScore}积分！`, 'success');
            }
            
            // 处理收集的物品
            if (result.items && result.items.length > 0) {
                let message = '同时获得：';
                const mergedItems = {};
                
                result.items.forEach(item => {
                    const key = item.name + 
                               (item.quality ? `-quality-${item.quality}` : '') + 
                               (item.type ? `-type-${item.type}` : '');
                    
                    if (mergedItems[key]) {
                        mergedItems[key].quantity += item.quantity;
                    } else {
                        mergedItems[key] = { ...item };
                    }
                    
                    if (item.name === '种子' && item.quality) {
                        this.inventory.addItem(item.name, item.quantity, item.quality);
                    } else {
                        this.inventory.addItem(item.name, item.quantity);
                    }
                });
                
                Object.values(mergedItems).forEach(item => {
                    message += `${item.name}${item.quality ? `(${item.quality}级)` : ''}${item.type ? `(${item.type})` : ''} x${item.quantity}，`;
                });
                
                this.showMessage(message.slice(0, -1), 'success');
            }
            
            this.showMessage(`进入L${result.level}层！`, 'info');
        } else {
            // 守卫失败
            const result = this.farm.endGuarding(false);
            this.showMessage('守卫失败！野兽逃走了...你可以再次尝试守卫遗物。', 'error');
            
            // 确保更新正确的层级显示
            const relicLevelElement = document.getElementById('relic-level');
            if (relicLevelElement) {
                relicLevelElement.innerHTML = `<span class="status-label">遗物层级:</span><span class="status-value">L${result.level}</span>`;
            }
        }
        
        // 刷新农场显示
        this.refreshFarmDisplay();
        this.updateUI();
        this.updateStatusBar();
    }

    useStamina(amount) {
        if (this.stamina >= amount) {
            this.stamina -= amount;
            this.updateUI();
            return true;
        }
        this.showMessage('体力不足！', 'error');
        return false;
    }

    updateTileVisual(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        const tile = this.farm.tiles[index];
        
        tileElement.className = 'farm-tile';
        if (tile.type === TILE_TYPES.WEED) {
            tileElement.classList.add('weed');
            tileElement.innerHTML = '';
        } else if (tile.type === TILE_TYPES.GROWING_CROP) {
            tileElement.classList.add('growing-crop');
            if (tile.crop) {
                tileElement.innerHTML = ITEM_ICONS.GROWING_CROP; // 生长中作物
            }
        } else if (tile.type === TILE_TYPES.MATURE_CROP) {
            tileElement.classList.add('mature-crop');
            if (tile.crop) {
                tileElement.innerHTML = ITEM_ICONS.MATURE_CROP; // 成熟作物
            }
        } else if (tile.type === TILE_TYPES.ITEM) {
            tileElement.classList.add('item');
            if (tile.item) {
                const preview = document.createElement('div');
                preview.className = 'item-preview';
                preview.dataset.itemName = tile.item.name;
                switch(tile.item.name) {
                    case '种子':
                        preview.innerHTML = ITEM_ICONS.SEED;
                        break;
                    case '小动物':
                        preview.innerHTML = ITEM_ICONS.ANIMAL;
                        break;
                    case '炸弹':
                        preview.innerHTML = ITEM_ICONS.BOMB;
                        break;
                    case '水壶':
                        preview.innerHTML = ITEM_ICONS.WATER;
                        break;
                    case '遗物':
                        preview.innerHTML = ITEM_ICONS.RELIC;
                        break;
                    default:
                        preview.innerHTML = ITEM_ICONS.UNKNOWN;
                }
                preview.innerHTML += ` x${tile.item.quantity}`;
                tileElement.appendChild(preview);
            }
        } else if (tile.type === TILE_TYPES.EMPTY) {
            tileElement.classList.add('empty');
            tileElement.innerHTML = ITEM_ICONS.EMPTY; // 使用白色方块表示空白地块
        }
    }

    updateUI() {
        // 记录旧值，用于检测变化
        const oldStamina = parseInt(document.getElementById('stamina-value').textContent.split('/')[0]) || this.stamina;
        const oldGold = parseInt(document.getElementById('gold-value').textContent) || this.gold;
        const oldScore = parseInt(document.getElementById('score-value').textContent) || this.score;
        const oldCropCount = parseInt(document.getElementById('crop-count').textContent.split('/')[0]) || this.farm.activeCrops;
        
        // 更新值
        document.getElementById('stamina-value').textContent = `${this.stamina}/${this.maxStamina}`;
        document.getElementById('stamina-bar').style.width = `${(this.stamina / this.maxStamina) * 100}%`;
        document.getElementById('gold-value').textContent = this.gold;
        document.getElementById('score-value').textContent = this.score;
        document.getElementById('crop-count').textContent = `${this.farm.activeCrops}/${this.farm.maxCrops}`;
        
        // 检测并添加值变化动画
        this.animateValueChange('stamina-value', this.stamina, oldStamina);
        this.animateValueChange('gold-value', this.gold, oldGold);
        this.animateValueChange('score-value', this.score, oldScore);
        this.animateValueChange('crop-count', this.farm.activeCrops, oldCropCount);
        
        this.updateBackpackButton();
        this.updateSeedButton();
        this.updateWaterButton();
        this.updateAnimalButton();
        this.updateStatusBar();
    }
    
    // 添加值变化的动画效果
    animateValueChange(elementId, newValue, oldValue) {
        if (newValue === oldValue) return;
        
        const element = document.getElementById(elementId);
        
        // 清除旧的类
        element.classList.remove('value-increase', 'value-decrease', 'value-changed');
        
        // 添加新的类和动画
        setTimeout(() => {
            if (newValue > oldValue) {
                element.classList.add('value-increase', 'value-changed');
            } else if (newValue < oldValue) {
                element.classList.add('value-decrease', 'value-changed');
            }
            
            // 动画结束后移除类
            setTimeout(() => {
                element.classList.remove('value-increase', 'value-decrease', 'value-changed');
            }, 1000);
        }, 10);
    }
    
    // 更新状态栏信息
    updateStatusBar() {
        // 更新场景状态
        const currentStatusElement = document.getElementById('current-status');
        if (this.farm.guarding) {
            currentStatusElement.textContent = `守卫中 L${this.farm.level}`;
            currentStatusElement.className = 'status-value guarding';
        } else {
            currentStatusElement.textContent = '种植中';
            currentStatusElement.className = 'status-value';
        }
        
        // 统计地块类型数量
        let growingCropCount = 0;
        let matureCropCount = 0;
        let itemCount = 0;
        
        this.farm.tiles.forEach(tile => {
            if (tile.type === TILE_TYPES.GROWING_CROP) {
                growingCropCount++;
            } else if (tile.type === TILE_TYPES.MATURE_CROP) {
                matureCropCount++;
            } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                itemCount++;
            }
        });
        
        // 更新地块统计
        document.getElementById('growing-crop-count').textContent = `作物:${growingCropCount}`;
        document.getElementById('mature-crop-count').textContent = `果实:${matureCropCount}`;
        document.getElementById('item-count').textContent = `物品:${itemCount}`;
        
        // 添加层级显示
        const statusBar = document.getElementById('status-bar');
        
        // 检查是否已存在层级元素
        let relicLevelElement = document.getElementById('relic-level');
        if (!relicLevelElement) {
            relicLevelElement = document.createElement('div');
            relicLevelElement.id = 'relic-level';
            relicLevelElement.className = 'status-item';
            statusBar.appendChild(relicLevelElement);
        }
        
        relicLevelElement.innerHTML = `<span class="status-label">遗物层级:</span><span class="status-value">L${this.farm.level}</span>`;
    }

    showMessage(message, type = 'info') {
        const messageElement = document.createElement('div');
        messageElement.className = `message message-${type}`;
        messageElement.textContent = message;
        this.messageContainer.appendChild(messageElement);
        
        this.messageContainer.scrollTop = this.messageContainer.scrollHeight;
        
        setTimeout(() => {
            messageElement.remove();
        }, 30000);
    }

    updateBackpackButton() {
        const backpackBtn = document.getElementById('backpack-btn');
        const totalItems = this.inventory.getTotalItems();
        backpackBtn.innerHTML = `
            <span>背包</span>
            <small>(${totalItems})</small>
        `;
    }

    showBackpack() {
        const panel = document.getElementById('backpack-panel');
        const itemsContainer = document.getElementById('backpack-items');
        itemsContainer.innerHTML = '';
        
        const items = this.inventory.getItems();
        items.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'backpack-item';
            let itemName = item.name;
            
            if (item.quality) {
                itemName += ` (${item.quality}级)`;
            } else if (item.type && (item.name === '水壶' || item.name === '小动物')) {
                itemName += ` (${item.type})`;
            }
            
            let useButtonHtml = '';
            if (item.name === '种子') {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}', ${item.quality || null})">使用</button>`;
            } else if (item.name === '水壶') {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}', null, '${item.type}')">使用</button>`;
            } else {
                useButtonHtml = `<button onclick="window.game.useItem('${item.name}')">使用</button>`;
            }
            
            itemElement.innerHTML = `
                <span>${itemName}</span>
                <span>数量: ${item.quantity}</span>
                ${useButtonHtml}
            `;
            itemsContainer.appendChild(itemElement);
        });
        
        panel.classList.add('active');
        
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
    }

    useItem(name, quality = null, type = null) {
        if (name === '种子') {
            this.showSeedSelection(quality);
        } else if (name === '水壶') {
            this.setMode('water');
            this.selectedWaterType = type;
            this.showMessage(`已切换到浇水模式，使用${type}`);
            document.getElementById('backpack-panel').classList.remove('active');
        } else if (name === '小动物') {
            // 直接启用小动物的辅助能力
            this.selectedAnimalType = type;
            this.farm.activateAnimal(type);
            this.showMessage(`已启用${type}的辅助能力`);
            document.getElementById('backpack-panel').classList.remove('active');
            this.updateAnimalButton();
        } else {
            this.showMessage(`使用了${name}`);
            document.getElementById('backpack-panel').classList.remove('active');
        }
    }

    showSeedSelection(quality) {
        const seeds = this.inventory.getItems().filter(item => item.name === '种子');
        if (seeds.length === 0) {
            this.showMessage('背包中没有种子！', 'error');
            return;
        }

        // 使用面板而不是创建新元素
        const seedPanel = document.getElementById('seed-panel');
        const seedItems = document.getElementById('seed-items');
        seedItems.innerHTML = '';
        
        seeds.forEach(seed => {
            const seedElement = document.createElement('div');
            seedElement.className = 'seed-item';
            if (seed.quality === this.selectedSeedQuality) {
                seedElement.classList.add('selected');
            }
            seedElement.innerHTML = `
                <span>${seed.quality}级种子 (${seed.quantity}个)</span>
                <button onclick="window.game.selectSeed(${seed.quality})">选择</button>
            `;
            seedItems.appendChild(seedElement);
        });
        
        seedPanel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            seedPanel.classList.remove('active');
        });
        seedPanel.appendChild(closeButton);
    }

    selectSeed(quality) {
        this.selectedSeedQuality = quality;
        this.showMessage(`已选择${quality}级种子，请点击空地种植`);
        document.getElementById('seed-panel').classList.remove('active');
        this.updateSeedButton();
    }

    startStaminaRegeneration() {
        setInterval(() => {
            if (this.stamina < this.maxStamina) {
                this.stamina = Math.min(this.stamina + 1, this.maxStamina);
                this.updateUI();
            }
        }, 60000);
    }

    buyFromMarket(itemName) {
        const result = this.market.buyItem(itemName);
        if (result) {
            if (this.gold >= result.cost) {
                this.gold -= result.cost;
                this.inventory.addItem(result.name, result.quantity);
                this.showMessage(`购买了 ${result.name} x${result.quantity}`);
                this.updateUI();
            } else {
                this.showMessage('金币不足！');
            }
        }
    }

    showSellFruitPanel() {
        const fruits = this.inventory.getItems().filter(item => item.name === '果实');
        if (fruits.length === 0) {
            this.showMessage('背包中没有果实可以卖出！', 'error');
            return;
        }

        // 创建一个临时的果实销售面板
        const marketPanel = document.getElementById('market-panel');
        marketPanel.classList.remove('active');

        const sellPanel = document.createElement('div');
        sellPanel.id = 'sell-fruit-panel';
        sellPanel.className = 'panel';
        
        const panelTitle = document.createElement('h2');
        panelTitle.textContent = '卖出果实';
        sellPanel.appendChild(panelTitle);
        
        const fruitItems = document.createElement('div');
        fruitItems.className = 'sell-fruit-items';
        
        fruits.forEach(fruit => {
            const fruitElement = document.createElement('div');
            fruitElement.className = 'sell-fruit-item';
            
            const basePrice = fruit.quality * 2;
            fruitElement.innerHTML = `
                <span>${fruit.quality}级果实 (${fruit.quantity}个)</span>
                <span>单价: ${basePrice}金币</span>
                <button onclick="window.game.sellFruit(${fruit.quality})">卖出1个</button>
                ${fruit.quantity > 1 ? `<button onclick="window.game.sellFruit(${fruit.quality}, ${fruit.quantity})">全部卖出</button>` : ''}
            `;
            fruitItems.appendChild(fruitElement);
        });
        
        sellPanel.appendChild(fruitItems);
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '返回';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            document.body.removeChild(sellPanel);
            this.market.show();
        });
        sellPanel.appendChild(closeButton);
        
        document.body.appendChild(sellPanel);
        sellPanel.classList.add('active');
    }
    
    sellFruit(quality, quantity = 1) {
        const result = this.market.sellFruit(quality, quantity);
        if (result.success) {
            // 从背包中移除果实
            this.inventory.addItem('果实', -quantity, quality);
            
            // 添加金币
            this.gold += result.gold;
            
            // 显示消息
            this.showMessage(`卖出${quantity}个${quality}级果实，获得${result.gold}金币！`, 'success');
            
            // 更新UI
            this.updateUI();
            
            // 检查是否已经卖完所有果实
            const remainingFruits = this.inventory.getItems().filter(item => item.name === '果实');
            if (remainingFruits.length === 0) {
                // 如果已经没有果实了，关闭销售面板
                const sellPanel = document.getElementById('sell-fruit-panel');
                if (sellPanel) {
                    document.body.removeChild(sellPanel);
                    this.market.show();
                }
            } else {
                // 否则刷新销售面板
                this.showSellFruitPanel();
            }
        }
    }

    startCropGrowth() {
        setInterval(() => {
            try {
                // 降低更新频率，减少性能压力
                // 记录更新前的成熟状态
                const beforeUpdate = this.farm.tiles.map(tile => 
                    (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature)
                );
                
                // 更新作物生长状态
                this.farm.updateCrops();
                
                // 更新后检查新成熟的作物
                this.farm.tiles.forEach((tile, index) => {
                    // 如果一个作物刚刚成熟（之前不是成熟状态，现在是成熟状态）
                    if (tile.type === TILE_TYPES.MATURE_CROP && tile.crop && tile.crop.isMature && !beforeUpdate[index]) {
                        this.showMessage(`一个${tile.crop.quality}级作物已成熟，可以收获了！`, 'success');
                        // 添加一个视觉提示
                        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
                        if (tileElement) {
                            tileElement.classList.add('new-fruit');
                            setTimeout(() => {
                                tileElement.classList.remove('new-fruit');
                            }, 3000);
                        }
                    }
                });
                
                // 使用requestAnimationFrame来优化动画性能
                requestAnimationFrame(() => {
                    // 更新小动物效果并获取兔子清理结果
                    const rabbitResult = this.farm.updateTileWithAnimals();
                    
                    // 如果兔子清理了杂草，显示动画效果
                    if (rabbitResult && this.farm.getActiveAnimal() === '兔子' && rabbitResult.success) {
                        this.showRabbitCleanAnimation(rabbitResult.index);
                    }
                    
                    // 更新进度条显示
                    this.updateCropProgressDisplay();
                    
                    // 更新所有作物的图标显示
                    this.refreshCropTiles();
                    
                    // 更新其他UI
                    this.updateUI();
                    
                    // 确保状态栏与最新状态一致
                    this.updateStatusBar();
                });
            } catch (error) {
                console.error('周期性任务出错:', error);
            }
        }, 1000); // 增加更新间隔到1秒，减少性能压力
    }

    // 显示兔子清理地块的动画效果
    showRabbitCleanAnimation(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        if (tileElement) {
            // 添加一个兔子图标到地块
            const rabbit = document.createElement('div');
            rabbit.className = 'rabbit-animation';
            rabbit.innerHTML = '🐰';
            rabbit.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; font-size: 24px; animation: hopping 0.5s ease-in-out;';
            tileElement.appendChild(rabbit);
            
            // 添加CSS动画
            const style = document.createElement('style');
            style.textContent = `
                @keyframes hopping {
                    0% { transform: translateY(20px); opacity: 0; }
                    50% { transform: translateY(-10px); opacity: 1; }
                    100% { transform: translateY(0); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
            
            // 播放清理声音
            this.playRabbitSound();
            
            // 添加动画效果到地块
            tileElement.classList.add('rabbit-cleaned');
            setTimeout(() => {
                tileElement.classList.remove('rabbit-cleaned');
            }, 1000);
            
            // 动画结束后移除兔子图标并更新地块显示
            setTimeout(() => {
                if (rabbit.parentNode === tileElement) {
                    tileElement.removeChild(rabbit);
                }
                this.updateTileVisual(index);
            }, 500);
        }
    }
    
    // 播放兔子清理声音
    playRabbitSound() {
        try {
            // 创建一个简单的音频来表示兔子清理的声音
            const audio = new Audio();
            audio.volume = 0.3; // 降低音量以免太吵
            
            // 在样式表中添加一个清理效果类
            const styleSheet = document.createElement('style');
            styleSheet.textContent = `
                .rabbit-cleaned {
                    position: relative;
                    z-index: 10;
                    animation: cleaned-effect 1s ease-out;
                }
                
                @keyframes cleaned-effect {
                    0% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.7); }
                    70% { box-shadow: 0 0 0 10px rgba(76, 175, 80, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(76, 175, 80, 0); }
                }
            `;
            document.head.appendChild(styleSheet);
        } catch (e) {
            console.error('播放声音失败:', e);
        }
    }

    updateCropProgressDisplay() {
        const progresses = this.farm.getCropProgresses();
        const progressContainer = document.getElementById('crop-progress-container');
        if (!progressContainer) return;

        progressContainer.innerHTML = '';
        progresses.forEach(({ index, progress, isMature }) => {
            const progressBar = document.createElement('div');
            progressBar.className = 'crop-progress';
            
            // 获取当前作物的详细信息
            const crop = this.farm.tiles[index].crop;
            const currentHealth = crop ? crop.currentHealth : 0;
            const totalHealth = crop ? crop.totalHealth : 0;
            
            progressBar.innerHTML = `
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.round(progress)}%"></div>
                </div>
                <span class="progress-text">
                    ${isMature ? '已成熟' : `${Math.round(progress)}%`}<br>
                    ${!isMature ? `(${Math.round(currentHealth)}/${totalHealth})` : ''}
                </span>
            `;
            progressContainer.appendChild(progressBar);
        });
    }

    // 刷新所有作物的图标显示
    refreshCropTiles() {
        this.farm.tiles.forEach((tile, index) => {
            if ((tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) && tile.crop) {
                this.updateTileVisual(index);
            }
        });
    }

    updateSeedButton() {
        const seedBtn = document.getElementById('seed-btn');
        if (this.selectedSeedQuality) {
            // 计算当前等级种子的数量
            const seeds = this.inventory.getItems().filter(item => 
                item.name === '种子' && item.quality === this.selectedSeedQuality
            );
            const quantity = seeds.length > 0 ? seeds[0].quantity : 0;
            seedBtn.innerHTML = `
                <span>种子</span>
                <small>(${this.selectedSeedQuality}级*${quantity})</small>
            `;
        } else {
            seedBtn.innerHTML = `<span>种子</span>`;
        }
    }

    updateWaterButton() {
        const waterBtn = document.getElementById('water-btn');
        const waterPots = this.inventory.getItems().filter(item => item.name === '水壶');
        
        if (waterPots.length > 0) {
            // 假设每种水壶都有不同的type属性，如'普通水壶'、'大水壶'等
            const waterPotsByType = {};
            
            waterPots.forEach(pot => {
                if (!waterPotsByType[pot.type]) {
                    waterPotsByType[pot.type] = 0;
                }
                waterPotsByType[pot.type] += pot.quantity;
            });
            
            // 获取数量最多的水壶类型
            let maxType = '';
            let maxQuantity = 0;
            
            for (const [type, quantity] of Object.entries(waterPotsByType)) {
                if (quantity > maxQuantity) {
                    maxType = type;
                    maxQuantity = quantity;
                }
            }
            
            if (maxType) {
                // 简化水壶类型名，只保留前面的形容词
                const simplifiedType = maxType.replace('水壶', '');
                waterBtn.innerHTML = `
                    <span>水壶</span>
                    <small>(${simplifiedType}*${maxQuantity})</small>
                `;
            } else {
                waterBtn.innerHTML = `<span>浇水</span>`;
            }
        } else {
            waterBtn.innerHTML = `<span>浇水</span>`;
        }
    }

    showHelpPanel() {
        const panel = document.getElementById('help-panel');
        const itemsContainer = document.getElementById('help-items');
        
        // 清空容器
        itemsContainer.innerHTML = '';
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '×';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
        
        // 添加所有物品信息
        for (const [itemName, info] of Object.entries(this.itemGuide)) {
            const itemElement = document.createElement('div');
            itemElement.className = 'help-item';
            
            itemElement.innerHTML = `
                <div class="help-item-icon">${info.icon}</div>
                <div class="help-item-info">
                    <div class="help-item-name">${itemName}</div>
                    <div class="help-item-desc">${info.description}</div>
                </div>
            `;
            
            itemsContainer.appendChild(itemElement);
        }
        
        // 显示面板
        panel.classList.add('active');
    }

    showAnimalSelection() {
        // 防止频繁点击导致的重复执行
        if (this.isShowingAnimalPanel) {
            return;
        }
        
        this.isShowingAnimalPanel = true;
        
        const animals = this.inventory.getItems().filter(item => item.name === '小动物');
        if (animals.length === 0) {
            this.showMessage('背包中没有小动物！', 'error');
            this.isShowingAnimalPanel = false;
            return;
        }

        // 使用小动物选择面板
        const animalPanel = document.getElementById('animal-panel');
        const animalItems = document.getElementById('animal-items');
        animalItems.innerHTML = '';
        
        // 获取当前激活的小动物
        const activeAnimal = this.farm.getActiveAnimal();

        animals.forEach(animal => {
            const animalElement = document.createElement('div');
            animalElement.className = 'animal-item';
            
            // 检查该动物是否已激活
            if (activeAnimal === animal.type) {
                animalElement.classList.add('selected');
            }
            
            let buttonText = '启用';
            let buttonAction = `onclick="window.game.selectAnimal('${animal.type}')"`;
            
            // 如果已经激活，显示"已启用"
            if (activeAnimal === animal.type) {
                buttonText = '已启用';
                buttonAction = '';
            }
            
            animalElement.innerHTML = `
                <span>${animal.type} (${animal.quantity}个)</span>
                <div class="animal-info">
                    ${this.getAnimalDescription(animal.type)}
                </div>
                <button ${buttonAction}>${buttonText}</button>
            `;
            animalItems.appendChild(animalElement);
        });
        
        animalPanel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            animalPanel.classList.remove('active');
            this.isShowingAnimalPanel = false;
        });
        animalPanel.appendChild(closeButton);
        
        // 设置一个延时，确保panel关闭后才能再次打开
        setTimeout(() => {
            this.isShowingAnimalPanel = false;
        }, 300);
    }
    
    // 获取小动物的描述
    getAnimalDescription(type) {
        switch(type) {
            case '兔子':
                return '每x秒自动清理一块杂草';
            case '看门狗':
                return '防御野兽攻击，减少30%的伤害';
            case '小鸡':
                return '增加作物生长速度20%';
            default:
                return '';
        }
    }

    selectAnimal(type) {
        this.selectedAnimalType = type;
        this.farm.activateAnimal(type);
        this.showMessage(`已启用${type}的辅助能力`);
        
        document.getElementById('animal-panel').classList.remove('active');
        this.updateAnimalButton();
        this.isShowingAnimalPanel = false;
    }

    updateAnimalButton() {
        const animalBtn = document.getElementById('animal-btn');
        
        // 获取当前激活的小动物
        const activeAnimal = this.farm.getActiveAnimal();
        if (activeAnimal) {
            animalBtn.innerHTML = `
                <span>小动物</span>
                <small>(${activeAnimal}已启用)</small>
            `;
        } else {
            animalBtn.innerHTML = `<span>小动物</span>`;
        }
    }

    // 刷新整个农场的显示
    refreshFarmDisplay() {
        for (let i = 0; i < this.farm.tiles.length; i++) {
            this.updateTileVisual(i);
        }
    }
    
    // 炸弹使用逻辑
    useExplosive(index) {
        const gridSize = 10;
        const row = Math.floor(index / gridSize);
        const col = index % gridSize;
        
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        tileElement.classList.add('explosion');
        this.showMessage('炸弹爆炸了！', 'warning');
        
        setTimeout(() => {
            this.farm.tiles[index].type = TILE_TYPES.EMPTY;
            this.farm.tiles[index].item = null;
            this.updateTileVisual(index);
            
            // 3x3区域爆炸范围（中心点周围的9格，包括中心点）
            for (let r = Math.max(0, row - 1); r <= Math.min(gridSize - 1, row + 1); r++) {
                for (let c = Math.max(0, col - 1); c <= Math.min(gridSize - 1, col + 1); c++) {
                    const targetIndex = r * gridSize + c;
                    if (this.farm.tiles[targetIndex].type === TILE_TYPES.WEED) {
                        this.farm.clearTile(targetIndex);
                        this.updateTileVisual(targetIndex);
                    }
                }
            }
            
            // 爆炸效果结束后更新状态栏
            this.updateStatusBar();
        }, 500);
    }
}

window.game = new Game(); 