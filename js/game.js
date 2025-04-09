import { Farm, Inventory, Market } from './classes.js';

export class Game {
    constructor() {
        this.farm = new Farm();
        this.inventory = new Inventory();
        this.market = new Market();
        this.messageContainer = document.getElementById('message-container');
        this.stamina = 100000;
        this.maxStamina = 100000;
        this.gold = 0;
        this.mode = null;
        
        this.init();
    }

    init() {
        this.initEventListeners();
        this.createFarmGrid();
        this.updateUI();
        this.startStaminaRegeneration();
    }

    initEventListeners() {
        document.getElementById('plant-btn').addEventListener('click', () => {
            this.setMode('plant');
            this.showMessage('已切换到种植模式');
        });

        document.getElementById('water-btn').addEventListener('click', () => {
            this.setMode('water');
            this.showMessage('已切换到浇水模式');
        });

        document.getElementById('market-btn').addEventListener('click', () => {
            this.market.show();
        });

        document.getElementById('backpack-btn').addEventListener('click', () => {
            this.showBackpack();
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
        
        if (tile.type === 'weed' && this.useStamina(10)) {
            if (this.farm.clearTile(index)) {
                const itemTile = this.farm.tiles[index];
                if (itemTile.type === 'item' && itemTile.item) {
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
            }
        } else if (tile.type === 'item') {
            this.collectAndUseItem(index);
        } else if (this.mode === 'plant') {
            if (this.farm.plantCrop(index)) {
                this.showMessage('种植成功！', 'success');
                this.updateTileVisual(index);
            }
        } else if (this.mode === 'water') {
            if (this.farm.waterCrop(index)) {
                this.showMessage('浇水成功！', 'success');
                this.updateTileVisual(index);
            }
        }
    }

    collectAndUseItem(index) {
        const tile = this.farm.tiles[index];
        if (tile.type !== 'item' || !tile.item) return;
        
        const item = tile.item;
        
        switch(item.name) {
            case '炸弹':
                // 直接使用炸弹，不进入背包
                this.useExplosive(index);
                // 清空该地块
                this.farm.tiles[index].type = 'empty';
                this.farm.tiles[index].item = null;
                this.updateTileVisual(index);
                break;
            case '遗物':
                this.collectRelic(index);
                break;
            case '种子':
            case '小动物':
            case '陷阱':
            case '水壶':
            default:
                // 收集物品到背包
                this.inventory.addItem(item.name, item.quantity);
                this.showMessage(`获得${item.name} x${item.quantity}`);
                this.farm.tiles[index].type = 'empty';
                this.farm.tiles[index].item = null;
                this.updateTileVisual(index);
                this.updateBackpackButton();
                break;
        }
    }

    collectRelic(index) {
        // 显示动画效果
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        tileElement.classList.add('relic-collection');
        
        this.showMessage('发现遗物！正在收集...', 'warning');
        
        // 先收集场上所有可收集的物品
        for (let i = 0; i < this.farm.tiles.length; i++) {
            const tile = this.farm.tiles[i];
            if (tile.type === 'item' && tile.item && tile.item.name !== '遗物') {
                // 将物品添加到未收集列表中
                this.farm.uncollectedItems.push({
                    name: tile.item.name,
                    quantity: tile.item.quantity,
                    quality: tile.item.quality,
                    type: tile.item.type
                });
                // 清空该地块
                tile.type = 'empty';
                tile.item = null;
                this.updateTileVisual(i);
            }
        }
        
        // 延迟处理，展示动画效果
        setTimeout(() => {
            // 处理遗物收集
            const result = this.farm.handleRelicCollection();
            
            // 处理随机奖励
            if (result.reward) {
                if (result.reward.type === 'gold') {
                    this.gold += result.reward.quantity;
                    this.showMessage(`获得${result.reward.quantity}金币！`, 'success');
                } else if (result.reward.type === 'seed') {
                    this.inventory.addItem('种子', result.reward.quantity);
                    this.showMessage(`获得${result.reward.quality}级种子 x${result.reward.quantity}！`, 'success');
                } else if (result.reward.type === 'item') {
                    this.inventory.addItem(result.reward.name, result.reward.quantity);
                    this.showMessage(`获得${result.reward.name} x${result.reward.quantity}！`, 'success');
                }
            }
            
            // 处理之前未收集的物品
            if (result.items && result.items.length > 0) {
                // 合并相同类型的物品
                const mergedItems = {};
                
                result.items.forEach(item => {
                    // 为物品创建唯一标识符，包括名称和品质/类型
                    const key = item.name + 
                               (item.quality ? `-quality-${item.quality}` : '') + 
                               (item.type ? `-type-${item.type}` : '');
                    
                    // 如果该类型物品已存在，增加其数量，否则创建新条目
                    if (mergedItems[key]) {
                        mergedItems[key].quantity += item.quantity;
                    } else {
                        mergedItems[key] = { ...item };
                    }
                    
                    // 添加到玩家背包
                    this.inventory.addItem(item.name, item.quantity);
                });
                
                // 构建显示消息
                let message = '同时获得：';
                Object.values(mergedItems).forEach(item => {
                    message += `${item.name}${item.quality ? `(${item.quality}级)` : ''}${item.type ? `(${item.type})` : ''} x${item.quantity}，`;
                });
                
                this.showMessage(message.slice(0, -1), 'success');
                
                // 清空未收集物品列表
                this.farm.uncollectedItems = [];
            }
            
            // 刷新农场显示
            this.refreshFarmDisplay();
            this.updateUI();
            
            this.showMessage('农场已重置，新的遗物已生成！', 'info');
        }, 1000);
    }
    
    refreshFarmDisplay() {
        // 更新所有地块的视觉显示
        for (let i = 0; i < this.farm.tiles.length; i++) {
            this.updateTileVisual(i);
        }
    }

    useExplosive(index) {
        // 炸弹会清理整行和整列的杂草
        const gridSize = 10; // 假设农场是10x10的网格
        const row = Math.floor(index / gridSize);
        const col = index % gridSize;
        
        // 爆炸动画
        const tileElement = document.querySelector(`.farm-tile[data-index="${index}"]`);
        tileElement.classList.add('explosion');
        this.showMessage('炸弹爆炸了！', 'warning');
        
        // 延迟清理，先展示爆炸动画
        setTimeout(() => {
            // 清理中心点
            this.farm.tiles[index].type = 'empty';
            this.farm.tiles[index].item = null;
            this.updateTileVisual(index);
            
            // 清理整行
            for (let i = 0; i < gridSize; i++) {
                const targetIndex = row * gridSize + i;
                if (targetIndex !== index && this.farm.tiles[targetIndex].type === 'weed') {
                    // 正确地清理杂草，保留可能的物品
                    this.farm.clearTile(targetIndex);
                    this.updateTileVisual(targetIndex);
                }
            }
            
            // 清理整列
            for (let i = 0; i < gridSize; i++) {
                const targetIndex = i * gridSize + col;
                if (targetIndex !== index && this.farm.tiles[targetIndex].type === 'weed') {
                    // 正确地清理杂草，保留可能的物品
                    this.farm.clearTile(targetIndex);
                    this.updateTileVisual(targetIndex);
                }
            }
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
        if (tile.type === 'weed') {
            tileElement.classList.add('weed');
            tileElement.innerHTML = ''; // 杂草图标
        } else if (tile.type === 'crop') {
            tileElement.classList.add('crop');
            tileElement.innerHTML = '🌱'; // 作物图标
        } else if (tile.type === 'item') {
            tileElement.classList.add('item');
            if (tile.item) {
                const preview = document.createElement('div');
                preview.className = 'item-preview';
                preview.dataset.itemName = tile.item.name;
                // 根据物品类型显示不同的图标
                switch(tile.item.name) {
                    case '种子':
                        preview.innerHTML = '🌰';
                        break;
                    case '小动物':
                        preview.innerHTML = '🐰';
                        break;
                    case '炸弹':
                        preview.innerHTML = '🎆';
                        break;
                    case '陷阱':
                        preview.innerHTML = '🪤';
                        break;
                    case '水壶':
                        preview.innerHTML = '🚰';
                        break;
                    case '遗物':
                        preview.innerHTML = '🏺';
                        break;
                    default:
                        preview.innerHTML = '❓';
                }
                preview.innerHTML += ` x${tile.item.quantity}`;
                tileElement.appendChild(preview);
            }
        } else if (tile.type === 'empty') {
            tileElement.classList.add('empty');
            tileElement.innerHTML = '🟫'; // 空白地块图标
        }
    }

    updateUI() {
        document.getElementById('stamina-bar').style.width = `${(this.stamina / this.maxStamina) * 100}%`;
        document.getElementById('stamina-value').textContent = `${this.stamina}/${this.maxStamina}`;
        document.getElementById('gold-value').textContent = this.gold;
        this.updateBackpackButton();
    }

    showMessage(message, type = 'info') {
        const messageElement = document.createElement('div');
        messageElement.className = `message message-${type}`;
        messageElement.textContent = message;
        this.messageContainer.appendChild(messageElement);
        
        // 自动滚动到最新消息
        this.messageContainer.scrollTop = this.messageContainer.scrollHeight;
        
        // 30秒后消失
        setTimeout(() => {
            messageElement.remove();
        }, 30000);
    }

    updateBackpackButton() {
        const backpackBtn = document.getElementById('backpack-btn');
        const totalItems = this.inventory.getTotalItems();
        backpackBtn.textContent = `背包 (${totalItems})`;
    }

    showBackpack() {
        const panel = document.getElementById('backpack-panel');
        const itemsContainer = document.getElementById('backpack-items');
        itemsContainer.innerHTML = '';
        
        const items = this.inventory.getItems();
        items.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'backpack-item';
            itemElement.innerHTML = `
                <span>${item.name}</span>
                <span>数量: ${item.quantity}</span>
                <button onclick="window.game.useItem('${item.name}')">使用</button>
            `;
            itemsContainer.appendChild(itemElement);
        });
        
        panel.classList.add('active');
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭';
        closeButton.className = 'close-btn';
        closeButton.addEventListener('click', () => {
            panel.classList.remove('active');
        });
        panel.appendChild(closeButton);
    }

    useItem(name) {
        // 实现物品使用逻辑
        this.showMessage(`使用了 ${name}`);
    }

    startStaminaRegeneration() {
        setInterval(() => {
            if (this.stamina < this.maxStamina) {
                this.stamina = Math.min(this.stamina + 1, this.maxStamina);
                this.updateUI();
            }
        }, 60000); // 每分钟恢复1点体力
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
}

// 初始化游戏
window.game = new Game(); 