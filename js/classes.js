// 定义地块类型常量
export const TILE_TYPES = {
    EMPTY: 'empty',
    WEED: 'weed',
    ITEM: 'item',
    GROWING_CROP: 'growing_crop', // 作物
    MATURE_CROP: 'mature_crop', // 果实
};

// 定义物品图标常量
export const ITEM_ICONS = {
    EMPTY: '⬜',
    WEED: '🌿',
    GROWING_CROP: '🌱',
    MATURE_CROP: '🍎',
    SEED: '🌰',
    ANIMAL: '🐰',
    BOMB: '💣', // '🎆',
    WATER: '🚰',
    RELIC: '🏺',
    UNKNOWN: '❓'
};

export class Inventory {
    constructor() {
        this.items = {};
    }

    addItem(name, quantity = 1, quality = null, type = null) {
        if (!this.items[name]) {
            this.items[name] = {};
        }
        
        if (name === '种子' && quality !== null) {
            if (!this.items[name][quality]) {
                this.items[name][quality] = 0;
            }
            this.items[name][quality] += quantity;
        } else if ((name === '水壶' || name === '小动物') && type !== null) {
            if (!this.items[name].types) {
                this.items[name].types = {};
            }
            if (!this.items[name].types[type]) {
                this.items[name].types[type] = 0;
            }
            this.items[name].types[type] += quantity;
        } else {
            if (!this.items[name].quantity) {
                this.items[name].quantity = 0;
            }
            this.items[name].quantity += quantity;
        }
    }

    getTotalItems() {
        let total = 0;
        for (const itemName in this.items) {
            if (itemName === '种子') {
                for (const quality in this.items[itemName]) {
                    total += this.items[itemName][quality];
                }
            } else {
                total += this.items[itemName].quantity || 0;
            }
        }
        return total;
    }

    getItems() {
        const items = [];
        for (const itemName in this.items) {
            if (itemName === '种子') {
                // 按品质从高到低排序
                const qualities = Object.keys(this.items[itemName]).sort((a, b) => b - a);
                for (const quality of qualities) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName][quality],
                        quality: parseInt(quality)
                    });
                }
            } else if (itemName === '水壶' || itemName === '小动物') {
                // 按类型分组
                if (this.items[itemName].types) {
                    for (const type in this.items[itemName].types) {
                        items.push({
                            name: itemName,
                            quantity: this.items[itemName].types[type],
                            type: type
                        });
                    }
                } else if (this.items[itemName].quantity) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName].quantity,
                    });
                }
            }  else {
                items.push({
                    name: itemName,
                    quantity: this.items[itemName].quantity || 0
                });
            }
        }
        return items;
    }
}

export class Market {
    constructor() {
        this.items = [
            { name: '种子', price: 10 },
            { name: '肥料', price: 20 },
            { name: '工具', price: 30 }
        ];
    }

    buyItem(name, quantity = 1) {
        const item = this.items.find(i => i.name === name);
        if (item) {
            return {
                name: item.name,
                quantity,
                cost: item.price * quantity
            };
        }
        return null;
    }
    
    // 出售果实获得金币
    sellFruit(quality, quantity = 1) {
        // 果实的基础价格为品质的2倍
        const basePrice = quality * 2;
        return {
            success: true,
            gold: basePrice * quantity
        };
    }
    
    show() {
        const panel = document.getElementById('market-panel');
        const itemsContainer = document.getElementById('market-items');
        itemsContainer.innerHTML = '';
        
        this.items.forEach((item, index) => {
            const itemElement = document.createElement('div');
            itemElement.className = 'market-item';
            itemElement.innerHTML = `
                <span>${item.name}</span>
                <span>${item.price} 金币</span>
                <button onclick="window.game.buyFromMarket('${item.name}')">购买</button>
            `;
            itemsContainer.appendChild(itemElement);
        });
        
        // 添加卖出果实的选项
        const fruitElement = document.createElement('div');
        fruitElement.className = 'market-item sell-fruit';
        fruitElement.innerHTML = `
            <span>卖出果实</span>
            <span>按品质计价</span>
            <button onclick="window.game.showSellFruitPanel()">卖出</button>
        `;
        itemsContainer.appendChild(fruitElement);
        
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
}

export class Farm {
    constructor() {
        this.tiles = Array(100).fill().map(() => ({
            type: TILE_TYPES.EMPTY,
            growth: 0,
            item: null,
            crop: null, // 添加作物属性
            animal: null, // 添加小动物属性
            level: 1,
            exp: 0
        }));
        this.uncollectedItems = [];
        this.maxCrops = 10; // 最大同时种植作物数量
        this.activeCrops = 0; // 当前活跃作物数量
        this.activeAnimal = null; // 存储当前激活的小动物
        this.lastRelicCollection = 0; // 上次收集遗物的时间
        this.lastRabbitActionTime = 0; // 兔子上次行动时间
        this.lastChickenActionTime = 0; // 小鸡上次行动时间
        this.initWeeds();
    }

    initWeeds() {
        // 初始化时，将所有地块都设置为杂草
        this.tiles = this.tiles.map(() => ({
            type: TILE_TYPES.WEED,
            growth: 0,
            item: null
        }));
        
        // 先生成遗物
        this.generateRelic();
        
        // 然后生成其他物品
        this.generateHiddenItems();
    }
    
    generateRelic() {
        // 在随机位置生成一个遗物（必须是杂草地块）
        // 找出所有杂草地块
        const weedTiles = this.tiles
            .map((tile, index) => ({ tile, index }))
            .filter(item => item.tile.type === TILE_TYPES.WEED);
        
        if (weedTiles.length === 0) {
            // 如果没有杂草地块，就不生成遗物
            return;
        }
        
        // 随机选择一个杂草地块
        const randomWeedTile = weedTiles[Math.floor(Math.random() * weedTiles.length)];
        this.tiles[randomWeedTile.index].item = {
            name: '遗物',
            quantity: 1,
            size: Math.floor(Math.random() * 4) + 1 // 1-4格大小
        };
    }
    
    generateHiddenItems() {
        // 在除了遗物之外的杂草下，随机生成隐藏物品
        for (let i = 0; i < this.tiles.length; i++) {
            // 只在杂草地块生成物品，且该地块没有遗物
            if (this.tiles[i].type === TILE_TYPES.WEED && (!this.tiles[i].item || this.tiles[i].item.name !== '遗物')) {
                this.generateRandomItem(i);
            }
        }
    }
    
    generateRandomItem(index) {
        const random = Math.random();
        
        // 分别设置各个物品的概率，总和不超过1
        const seedProbability = 0.2;       // 20% 种子
        const animalProbability = 0.02;   // 2% 小动物
        const bombProbability = 0.1;       // 10% 炸弹
        const waterPotProbability = 0.1;   // 10% 水壶
        
        // 使用直观的概率区间判断
        if (random < seedProbability) { // 20% 概率获得种子
            this.tiles[index].item = {
                name: '种子',
                quantity: 1,
                quality: Math.floor(Math.random() * 10) + 1 // 1-10级品质
            };
        } else if (random < seedProbability + animalProbability) { // 2% 概率获得小动物
            const animalTypes = ['兔子', '看门狗', '小鸡']; // 添加小鸡
            this.tiles[index].item = {
                name: '小动物',
                quantity: 1,
                type: animalTypes[Math.floor(Math.random() * animalTypes.length)]
            };
        } else if (random < seedProbability + animalProbability + bombProbability) { // 10% 概率获得炸弹
            this.tiles[index].item = {
                name: '炸弹',
                quantity: 1
            };
        } else if (random < seedProbability + animalProbability + bombProbability + waterPotProbability) { // 10% 概率获得水壶
            this.tiles[index].item = {
                name: '水壶',
                quantity: 1,
                type: Math.random() < 0.5 ? '普通水壶' : (Math.random() < 0.7 ? '大水壶' : '超级水壶')
            };
        }
        // 如果没有匹配到任何物品，则该杂草下没有隐藏物品 (约58%的概率)
    }

    clearTile(index) {
        if (this.tiles[index].type === TILE_TYPES.WEED) {
            // 如果杂草下有隐藏物品
            if (this.tiles[index].item) {
                const item = this.tiles[index].item;
                this.tiles[index].type = TILE_TYPES.ITEM;
                // 保持物品不变
            } else {
                // 没有隐藏物品，变为空地
                this.tiles[index].type = TILE_TYPES.EMPTY;
            }
            
            return true;
        }
        return false;
    }

    collectItem(index) {
        if (this.tiles[index].type === TILE_TYPES.ITEM && this.tiles[index].item) {
            const item = this.tiles[index].item;
            
            // 如果是遗物，触发特殊效果
            if (item.name === '遗物') {
                this.handleRelicCollection();
                // 遗物被收集后变为空地
                this.tiles[index].type = TILE_TYPES.EMPTY;
                this.tiles[index].item = null;
                return item;
            }
            
            // 记录未收集的物品
            this.uncollectedItems.push(item);
            
            this.tiles[index].type = TILE_TYPES.EMPTY;
            this.tiles[index].item = null;
            return item;
        }
        return null;
    }
    
    handleRelicCollection() {
        // 1. 收集所有已清理杂草但未收集的物品（stored in uncollectedItems）
        
        // 2. 计算所有成熟作物的积分
        let totalScore = 0;
        let harvestedCrops = [];
        
        for (let i = 0; i < this.tiles.length; i++) {
            // 如果是成熟作物，收获并累计积分
            if (this.tiles[i].type === TILE_TYPES.MATURE_CROP && this.tiles[i].crop && this.tiles[i].crop.isMature) {
                const score = this.tiles[i].crop.getScore();
                totalScore += score;
                harvestedCrops.push({
                    index: i,
                    score: score,
                    quality: this.tiles[i].crop.quality
                });
            }
        }
        
        // 3. 重置非生长中作物地块为杂草（包括成熟作物和空地）
        for (let i = 0; i < this.tiles.length; i++) {
            // 保留生长中作物地块，重置其他地块（包括成熟作物）
            if (this.tiles[i].type !== TILE_TYPES.GROWING_CROP) {
                this.tiles[i].type = TILE_TYPES.WEED;
                this.tiles[i].item = null;
                this.tiles[i].crop = null; // 确保清除成熟作物的引用
            }
        }
        
        // 4. 生成新的遗物
        this.generateRelic();
        
        // 5. 生成其他隐藏物品
        this.generateHiddenItems();
        
        return {
            // 返回收集到的物品列表和随机奖励
            items: this.uncollectedItems,
            reward: this.generateRandomReward(),
            harvestedCrops: harvestedCrops,  // 新增：返回收获的作物信息
            totalScore: totalScore  // 新增：返回总积分
        };
    }
    
    generateRandomReward() {
        // 生成随机奖励
        const random = Math.random();
        
        if (random < 0.3) {
            // 30% 概率获得金币
            return {
                type: 'gold',
                quantity: Math.floor(Math.random() * 100) + 50 // 50-149金币
            };
        } else if (random < 0.6) {
            // 30% 概率获得高级种子
            return {
                type: 'seed',
                quality: Math.floor(Math.random() * 3) + 8, // 8-10级种子
                quantity: 1
            };
        } else {
            // 40% 概率获得稀有道具
            const items = ['超级水壶', '高级陷阱', '黄金炸弹'];
            return {
                type: 'item',
                name: items[Math.floor(Math.random() * items.length)],
                quantity: 1
            };
        }
    }
    
    plantCrop(index, seedQuality) {
        // 检查是否达到最大种植数量
        if (this.activeCrops >= this.maxCrops) {
            return { success: false, message: '已达到最大种植数量限制' + this.maxCrops };
        }

        // 只能在空地上种植
        if (this.tiles[index].type === TILE_TYPES.EMPTY) {
            this.tiles[index].type = TILE_TYPES.GROWING_CROP;
            this.tiles[index].crop = new Crop(seedQuality);
            this.activeCrops++;
            return { success: true };
        }
        return { success: false, message: '无法在此地块种植' };
    }

    // 更新所有作物生长状态
    updateCrops() {
        this.activeCrops = 0;
        this.tiles.forEach(tile => {
            if ((tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) && tile.crop) {
                tile.crop.update();
                // 检查作物是否成熟，如果成熟则将类型改为成熟作物
                if (tile.crop.isMature && tile.type !== TILE_TYPES.MATURE_CROP) {
                    tile.type = TILE_TYPES.MATURE_CROP;
                }
                
                // 计数包括所有作物，无论是生长中还是已成熟的
                this.activeCrops++;
            }
        });
    }

    // 收获作物
    harvestCrop(index) {
        if (this.tiles[index].type === TILE_TYPES.MATURE_CROP && this.tiles[index].crop) {
            const crop = this.tiles[index].crop;
            if (crop.isMature) {
                const score = crop.getScore();
                const quality = crop.quality;
                this.tiles[index].type = TILE_TYPES.EMPTY;
                this.tiles[index].crop = null;
                return { success: true, score, quality };
            }
            return { success: false, message: '作物尚未成熟' };
        }
        return { success: false, message: '无法收获' };
    }

    // 浇水
    waterCrop(index, waterType) {
        if (this.tiles[index].type === TILE_TYPES.GROWING_CROP && this.tiles[index].crop) {
            this.tiles[index].crop.water(waterType);
            // 检查是否浇水后作物成熟了
            if (this.tiles[index].crop.isMature) {
                this.tiles[index].type = TILE_TYPES.MATURE_CROP;
            }
            return true;
        }
        return false;
    }

    // 获取所有作物的生长进度
    getCropProgresses() {
        return this.tiles
            .filter(tile => (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) && tile.crop)
            .map(tile => ({
                index: this.tiles.indexOf(tile),
                progress: tile.crop.getGrowthProgress(),
                isMature: tile.crop.isMature
            }));
    }

    // 在空地上放置小动物
    placeAnimal(index, animalType) {
        if (this.tiles[index].type === TILE_TYPES.EMPTY) {
            this.tiles[index].type = TILE_TYPES.ITEM;
            this.tiles[index].item = {
                name: '小动物',
                type: animalType,
                quantity: 1,
                health: 100, // 小动物健康值
                placedTime: Date.now() // 放置时间
            };
            return true;
        }
        return false;
    }

    updateTileWithAnimals() {
        // 基于激活的小动物应用效果
        // 兔子 - 自动清理杂草
        if (this.activeAnimal === '兔子') {
            const now = Date.now();
            const cleanInterval = 5 * 1000; // 增加清理间隔到5秒
            
            if (!this.lastRabbitActionTime || now - this.lastRabbitActionTime >= cleanInterval) {
                this.lastRabbitActionTime = now;
                
                // 调用清除随机杂草的方法
                const cleanResult = this.clearRandomWeed();
                
                // 返回清理结果
                return cleanResult;
            }
        }
        
        // 小鸡 - 提高所有作物生长速度
        if (this.activeAnimal === '小鸡') {
            // 只在需要时更新，避免频繁重置
            const now = Date.now();
            const chickenInterval = 3 * 1000; // 每3秒应用一次小鸡效果
            
            if (!this.lastChickenActionTime || now - this.lastChickenActionTime >= chickenInterval) {
                this.lastChickenActionTime = now;
                this.boostAllCropsGrowth();
            }
        }
        
        // 看门狗 - 战斗相关效果在保卫农场系统中实现
        // 看门狗的效果会自动应用，无需在这里特别处理
        
        return null;
    }
    
    // 随机清理一个杂草（兔子效果）
    clearRandomWeed() {
        const weedTiles = this.tiles
            .map((tile, index) => ({ tile, index }))
            .filter(item => item.tile.type === TILE_TYPES.WEED);
            
        if (weedTiles.length > 0) {
            const randomWeedTile = weedTiles[Math.floor(Math.random() * weedTiles.length)];
            const result = this.clearTile(randomWeedTile.index);
            return { success: true, index: randomWeedTile.index };
        } else {
            return { success: false, reason: '没有杂草可清理' };
        }
    }
    
    // 提高所有作物生长速度（小鸡效果）
    boostAllCropsGrowth() {
        for (let i = 0; i < this.tiles.length; i++) {
            const tile = this.tiles[i];
            if (tile.type === TILE_TYPES.GROWING_CROP && tile.crop) {
                // 增加生长速度（不累加，每次都设置固定的提升值）
                tile.crop.growthRate = 1.2; // 提高20%的生长速度
            }
        }
    }

    // 激活小动物的辅助能力
    activateAnimal(animalType) {
        // 设置当前激活的小动物
        this.activeAnimal = animalType;
        // 如果是兔子，重置最后行动时间，使它能立即行动
        if (animalType === '兔子') {
            this.lastRabbitActionTime = 0;
        }
        // 如果是小鸡，重置最后行动时间
        if (animalType === '小鸡') {
            this.lastChickenActionTime = 0;
        }
    }
    
    // 获取当前激活的小动物
    getActiveAnimal() {
        return this.activeAnimal;
    }
}

export class Crop {
    constructor(quality) {
        this.quality = quality; // 种子品质 1-10
        this.totalHealth = quality * 10; // 总血量 = 品质 * 10
        this.currentHealth = 0; // 当前血量
        this.isMature = false; // 是否成熟
        this.plantTime = Date.now(); // 种植时间
        this.growthRate = 1.0; // 每秒生长点数，调整为1.0，这样3级种子需要30秒成熟
        this.lastUpdateTime = Date.now(); // 添加上次更新时间
    }

    update() {
        if (this.isMature) return;

        const now = Date.now();
        const elapsedSeconds = (now - this.lastUpdateTime) / 1000;
        const healthIncrease = elapsedSeconds * this.growthRate;
        const newHealth = Math.min(this.totalHealth, this.currentHealth + healthIncrease);
        
        this.currentHealth = newHealth;
        this.lastUpdateTime = now;

        // 检查是否成熟
        if (this.currentHealth >= this.totalHealth) {
            this.isMature = true;
            this.currentHealth = this.totalHealth; // 确保不会超过总血量
        }
    }

    getGrowthProgress() {
        if (this.totalHealth === 0) return 0;
        return (this.currentHealth / this.totalHealth) * 100;
    }

    getScore() {
        return this.quality;
    }

    water(waterType) {
        let timeReduction = 0;
        switch (waterType) {
            case '普通水壶':
                timeReduction = 0.05; // 减少5%成熟时间
                break;
            case '大水壶':
                timeReduction = 0.10; // 减少10%成熟时间
                break;
            case '超级水壶':
                timeReduction = 0.15; // 减少15%成熟时间
                break;
        }
        
        // 直接增加当前健康值，而不是调整种植时间
        const remainingHealth = this.totalHealth - this.currentHealth;
        const addedHealth = remainingHealth * timeReduction;
        this.currentHealth = Math.min(this.totalHealth, this.currentHealth + addedHealth);
        
        // 检查是否成熟
        if (this.currentHealth >= this.totalHealth) {
            this.isMature = true;
            this.currentHealth = this.totalHealth;
        }
    }
} 