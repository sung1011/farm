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
        
        if (tile.type !== TILE_TYPES.ITEM) {
            return;
        }
        
        const item = tile.item;
        if (!item) {
            return;
        }
        
        // 处理不同类型的物品
        if (item.name === '种子') {
            this.inventory.addItem('种子', 1, item.quality);
            this.showMessage(`获得${item.quality}级种子！`, 'success');
        } else if (item.name === '水壶') {
            this.inventory.addItem('水壶', 1, null, item.type);
            this.showMessage(`获得${item.type}！`, 'success');
        } else if (item.name === '小动物') {
            this.inventory.addItem('小动物', 1, null, item.type);
            this.showMessage(`获得${item.type}！`, 'success');
        } else if (item.name === '炸弹') {
            this.useExplosive(index);
            this.updateStatusBar();
            return; // 直接返回，不清除物品
        } else if (item.name === '遗物') {
            this.collectRelic(index);
            this.updateStatusBar();
            return; // 直接返回，不清除物品
        } else if (item.name === '果实') {
            this.score += item.quality; // 获得积分
            this.showMessage(`收获果实！获得${item.quality}积分`, 'success');
            
            // 收获后更新UI
            this.updateUI();
        }
        
        this.farm.tiles[index] = {
            type: TILE_TYPES.EMPTY,
            growth: 0,
            item: null,
            crop: null,
            level: tile.level || 1,
            exp: tile.exp || 0
        };
        
        this.updateTileVisual(index);
        this.updateBackpackButton();
        this.updateStatusBar();
    }

    collectRelic(index) {
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        tileElement.classList.add('relic-collection');
        
        this.showMessage('发现遗物！正在收集...', 'warning');
        
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            if (tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name !== '遗物') {
                this.farm.uncollectedItems.push({
                    name: tile.item.name,
                    quantity: tile.item.quantity,
                    quality: tile.item.quality,
                    type: tile.item.type
                });
                tile.type = TILE_TYPES.EMPTY;
                tile.item = null;
                this.updateTileVisual(i);
            }
        }
        
        setTimeout(() => {
            const result = this.farm.handleRelicCollection();
            
            if (result.reward) {
                if (result.reward.type === 'gold') {
                    this.gold += result.reward.quantity;
                    this.showMessage(`获得${result.reward.quantity}金币！`, 'success');
                } else if (result.reward.type === 'seed') {
                    this.inventory.addItem('种子', result.reward.quantity, result.reward.quality);
                    this.showMessage(`获得${result.reward.quality}级种子 x${result.reward.quantity}！`, 'success');
                } else if (result.reward.type === 'item') {
                    this.inventory.addItem(result.reward.name, result.reward.quantity);
                    this.showMessage(`获得${result.reward.name} x${result.reward.quantity}！`, 'success');
                }
            }
            
            // 处理收获的作物积分
            if (result.totalScore > 0) {
                this.score += result.totalScore;
                
                let harvestMessage = '';
                if (result.harvestedCrops.length === 1) {
                    harvestMessage = `收获了1个${result.harvestedCrops[0].quality}级作物，获得${result.totalScore}积分！`;
                } else {
                    const cropsByQuality = {};
                    result.harvestedCrops.forEach(crop => {
                        if (!cropsByQuality[crop.quality]) {
                            cropsByQuality[crop.quality] = 0;
                        }
                        cropsByQuality[crop.quality]++;
                    });
                    
                    harvestMessage = '收获了';
                    for (const [quality, count] of Object.entries(cropsByQuality)) {
                        harvestMessage += `${count}个${quality}级作物、`;
                    }
                    harvestMessage = harvestMessage.slice(0, -1); // 去掉最后的顿号
                    harvestMessage += `，共获得${result.totalScore}积分！`;
                }
                
                this.showMessage(harvestMessage, 'success');
            }
            
            if (result.items && result.items.length > 0) {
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
                
                let message = '同时获得：';
                Object.values(mergedItems).forEach(item => {
                    message += `${item.name}${item.quality ? `(${item.quality}级)` : ''}${item.type ? `(${item.type})` : ''} x${item.quantity}，`;
                });
                
                this.showMessage(message.slice(0, -1), 'success');
                
                this.farm.uncollectedItems = [];
            }
            
            this.refreshFarmDisplay();
            this.updateUI();
            
            this.showMessage('非生长中作物地块已重置，新的遗物已生成！', 'info');
            this.updateStatusBar();
        }, 1000);
    }
    
    refreshFarmDisplay() {
        for (let i = 0; i < this.farm.tiles.length; i++) {
            this.updateTileVisual(i);
        }
    }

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
        // 计算各类地块数量
        let growingCropCount = 0;
        let matureCropCount = 0;
        let itemCount = 0;
        
        this.farm.tiles.forEach(tile => {
            if (tile.type === TILE_TYPES.GROWING_CROP) {
                growingCropCount++;
            } else if (tile.type === TILE_TYPES.MATURE_CROP) {
                matureCropCount++;
            } else if (tile.type === TILE_TYPES.ITEM) {
                itemCount++;
            }
        });
        
        // 更新地块统计信息
        document.getElementById('growing-crop-count').textContent = `作物:${growingCropCount}`;
        document.getElementById('mature-crop-count').textContent = `果实:${matureCropCount}`;
        document.getElementById('item-count').textContent = `物品:${itemCount}`;
        
        // 目前仅显示"种植中"状态，将来可拓展为其他状态
        // 如：战斗中、守卫中等
        document.getElementById('current-status').textContent = '种植中';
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
}

window.game = new Game(); 