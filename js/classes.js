// 定义地块类型常量
export const TILE_TYPES = {
    EMPTY: 'empty',
    WEED: 'weed',
    ITEM: 'item',
    GROWING_CROP: 'growing_crop', // 作物
    MATURE_CROP: 'mature_crop', // 果实
    BEAST: 'beast', // 野兽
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
            level: 1, // 地块等级
            exp: 0, // 地块经验
            health: 0, // 当前血量
            maxHealth: 0, // 最大血量
            attackPower: 0 // 攻击力
        }));
        this.uncollectedItems = [];
        this.maxCrops = 10; // 最大同时种植作物数量
        this.activeCrops = 0; // 当前活跃作物数量
        this.activeAnimal = null; // 存储当前激活的小动物
        this.lastRelicCollection = 0; // 上次收集遗物的时间
        this.lastRabbitActionTime = 0; // 兔子上次行动时间
        this.lastChickenActionTime = 0; // 小鸡上次行动时间
        this.level = 1; // 当前遗物层级
        this.guarding = false; // 是否处于守卫状态
        this.beasts = []; // 野兽数组
        this.defenseBoostActive = false; // 是否激活防御增益
        this.defenseBoostValue = 0; // 防御增益值，如0.25表示减少25%伤害
        this.initWeeds();
    }

    initWeeds() {
        // 初始化时，将所有地块都设置为杂草
        this.tiles = this.tiles.map(() => ({
            type: TILE_TYPES.WEED,
            growth: 0,
            item: null,
            level: 1,
            exp: 0,
            health: 100, // 杂草初始血量从20大幅增加到100
            maxHealth: 100, // 杂草最大血量从20大幅增加到100
            attackPower: 1 // 杂草攻击力保持不变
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
            const quality = Math.floor(Math.random() * 10) + 1; // 1-10级品质
            this.tiles[index].item = {
                name: '种子',
                quantity: 1,
                quality: quality
            };
            // 种子地块初始化血量和攻击力
            this.tiles[index].level = 1;
            this.tiles[index].exp = 0;
            this.tiles[index].health = this.tiles[index].maxHealth = 200; // 血量从40大幅增加到200
            this.tiles[index].attackPower = 2; // 攻击力保持不变
        } else if (random < seedProbability + animalProbability) { // 2% 概率获得小动物
            const animalTypes = ['兔子', '看门狗', '小鸡']; // 添加小鸡
            const animalType = animalTypes[Math.floor(Math.random() * animalTypes.length)];
            this.tiles[index].item = {
                name: '小动物',
                quantity: 1,
                type: animalType
            };
            // 小动物地块初始化血量和攻击力
            this.tiles[index].level = 1;
            this.tiles[index].exp = 0;
            this.tiles[index].health = this.tiles[index].maxHealth = 250; // 血量从50大幅增加到250
            this.tiles[index].attackPower = 3; // 攻击力保持不变
        } else if (random < seedProbability + animalProbability + bombProbability) { // 10% 概率获得炸弹
            this.tiles[index].item = {
                name: '炸弹',
                quantity: 1
            };
            // 炸弹地块初始化血量和攻击力
            this.tiles[index].level = 1;
            this.tiles[index].exp = 0;
            this.tiles[index].health = this.tiles[index].maxHealth = 150; // 血量从30大幅增加到150
            this.tiles[index].attackPower = 5; // 攻击力保持不变
        } else if (random < seedProbability + animalProbability + bombProbability + waterPotProbability) { // 10% 概率获得水壶
            const waterType = Math.random() < 0.5 ? '普通水壶' : (Math.random() < 0.7 ? '大水壶' : '超级水壶');
            this.tiles[index].item = {
                name: '水壶',
                quantity: 1,
                type: waterType
            };
            // 水壶地块初始化血量和攻击力
            this.tiles[index].level = 1;
            this.tiles[index].exp = 0;
            this.tiles[index].health = this.tiles[index].maxHealth = 150; // 血量从30大幅增加到150
            this.tiles[index].attackPower = 2; // 攻击力保持不变
        } else {
            // 没有物品的杂草保持默认设置
        }
        // 如果没有匹配到任何物品，则该杂草下没有隐藏物品 (约58%的概率)
    }

    clearTile(index) {
        if (this.tiles[index].type === TILE_TYPES.WEED) {
            // 如果杂草下有隐藏物品
            if (this.tiles[index].item) {
                const item = this.tiles[index].item;
                this.tiles[index].type = TILE_TYPES.ITEM;
                // 保持物品不变，但更新血量等属性
                // 根据物品类型设置不同的初始血量和攻击力
                if (item.name === '遗物') {
                    // 遗物初始血量和攻击力
                    this.tiles[index].health = this.tiles[index].maxHealth = 100; // 血量从20大幅增加到100
                    this.tiles[index].attackPower = 1; // 攻击力保持不变
                }
            } else {
                // 没有隐藏物品，变为空地
                this.tiles[index].type = TILE_TYPES.EMPTY;
                this.tiles[index].health = 0;
                this.tiles[index].maxHealth = 0;
                this.tiles[index].attackPower = 0;
            }
            
            return true;
        }
        return false;
    }

    collectItem(index) {
        // 在守卫模式下不允许收集物品（遗物除外）
        if (this.guarding && (this.tiles[index].item && this.tiles[index].item.name !== '遗物')) {
            return null;
        }
        
        if (this.tiles[index].type === TILE_TYPES.ITEM && this.tiles[index].item) {
            const item = this.tiles[index].item;
            
            // 如果是遗物，触发特殊效果
            if (item.name === '遗物') {
                // 注意：不再立即清除遗物
                // 仅启动守卫战斗，遗物保留在原地
                // 只有当守卫成功时，handleRelicCollection 才会清除并重新生成新的遗物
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
        
        // 增加层级
        this.level += 1;
        
        // 4. 生成新的遗物
        this.generateRelic();
        
        // 5. 生成其他隐藏物品
        this.generateHiddenItems();
        
        return {
            // 返回收集到的物品列表和随机奖励
            items: this.uncollectedItems,
            reward: this.generateRandomReward(),
            harvestedCrops: harvestedCrops,  // 新增：返回收获的作物信息
            totalScore: totalScore,  // 新增：返回总积分
            level: this.level  // 新增：返回当前层级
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
        if (this.tiles[index].type !== TILE_TYPES.EMPTY) {
            return { success: false, message: '只能在空地上种植作物' };
        }
        
        // 检查是否达到最大作物数量限制
        let currentCrops = this.tiles.filter(tile => 
            tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP
        ).length;
        
        if (currentCrops >= this.maxCrops) {
            return { success: false, message: `农场最多同时拥有${this.maxCrops}个作物` };
        }
        
        this.tiles[index].type = TILE_TYPES.GROWING_CROP;
        this.tiles[index].crop = new Crop(seedQuality);
        
        // 设置作物地块的初始属性
        this.tiles[index].level = 1;
        this.tiles[index].exp = 0;
        this.tiles[index].health = this.tiles[index].maxHealth = seedQuality * 50; // 血量从seedQuality*10大幅增加到seedQuality*50
        this.tiles[index].attackPower = Math.max(1, Math.floor(seedQuality / 2)); // 攻击力保持不变
        
        // 记录当前活跃作物数量增加
        this.activeCrops++;
        
        return { success: true };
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
        if (this.tiles[index].type === TILE_TYPES.MATURE_CROP && this.tiles[index].crop && this.tiles[index].crop.isMature) {
            const score = this.tiles[index].crop.getScore();
            const quality = this.tiles[index].crop.quality;
            
            // 清空地块
            this.tiles[index].type = TILE_TYPES.EMPTY;
            this.tiles[index].crop = null;
            this.tiles[index].health = 0;
            this.tiles[index].maxHealth = 0;
            this.tiles[index].attackPower = 0;
            
            // 记录当前活跃作物数量减少
            this.activeCrops--;
            
            return {
                success: true,
                score: score,
                quality: quality
            };
        }
        
        return { success: false, message: '只能收获成熟的作物' };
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
            const cleanInterval = 60 * 1000;
            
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
        // 找出所有杂草地块，但排除正在被清理的地块
        const weedTiles = this.tiles
            .map((tile, index) => ({ tile, index }))
            .filter(item => {
                if (item.tile.type !== TILE_TYPES.WEED) return false;
                
                // 检查地块是否正在被工人清理
                const tileElement = document.querySelector(`.farm-tile[data-index="${item.index}"]`);
                if (tileElement && tileElement.classList.contains('cleaning')) {
                    return false; // 排除正在被清理的地块
                }
                
                return true;
            });
            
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

    // 开始守卫农场
    startGuarding() {
        if (this.guarding) {
            return { success: false, message: '已经在守卫模式' };
        }
        
        this.guarding = true;
        
        // 创建野兽
        this.createBeasts();
        
        return { 
            success: true, 
            beasts: this.beasts,
            level: this.level
        };
    }
    
    // 结束守卫，参数表示是否成功
    endGuarding(success) {
        this.guarding = false;
        
        if (success) {
            // 守卫成功，处理遗物收集
            const collectionResult = this.handleRelicCollection();
            
            // 清空野兽数组
            this.beasts = [];
            
            return collectionResult;
        } else {
            // 守卫失败，根据层级决定作物和果实损失的血量比例
            const damageRatio = Math.min(0.5, this.level * 0.1); // L1: 10%, L2: 20%, L3: 30%, L4: 40%, L5+: 50%
            
            for (let i = 0; i < this.tiles.length; i++) {
                const tile = this.tiles[i];
                
                if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                    // 作物和果实损失总血量的10%~50%
                    if (tile.crop) {
                        const damageTaken = Math.ceil(tile.crop.totalHealth * damageRatio);
                        tile.crop.takeDamage(damageTaken);
                        tile.health = tile.crop.currentHealth;
                    }
                } else if (tile.type !== TILE_TYPES.EMPTY) {
                    // 非作物地块重置
                    // 如果是杂草地块，重置血量
                    if (tile.type === TILE_TYPES.WEED) {
                        tile.health = tile.maxHealth = 100; // 将杂草血量从20调整为100，与initWeeds保持一致
                    }
                    // 如果是物品地块，根据物品类型重置血量和攻击力
                    else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                        const itemName = tile.item.name;
                        if (itemName === '种子' || itemName === '小动物' || 
                            itemName === '炸弹' || itemName === '水壶' || 
                            itemName === '遗物') {
                            tile.health = tile.maxHealth;
                        }
                    }
                }
            }
            
            // 清空野兽数组
            this.beasts = [];
            
            return { 
                success: false, 
                message: `守卫失败，农场恢复正常。作物损失${Math.round(damageRatio * 100)}%血量` 
            };
        }
    }
    
    // 根据当前层级创建野兽
    createBeasts() {
        this.beasts = [];
        
        // 根据层级创建不同数量和类型的野兽
        switch(this.level) {
            case 1:
                // L1: 1只野猪
                this.beasts.push({
                    type: '野猪',
                    health: 5000, 
                    maxHealth: 5000,
                    attackPower: 15, 
                    moveSpeed: 1.5,
                    position: this.getRandomEdgePosition(),
                    target: null,
                    specialAbility: 'charge' // 冲撞特殊能力
                });
                break;
            case 2:
                // L2: 2只熊
                for (let i = 0; i < 2; i++) {
                    this.beasts.push({
                        type: '熊',
                        health: 7500, 
                        maxHealth: 7500,
                        attackPower: 25, 
                        moveSpeed: 0.8,
                        position: this.getRandomEdgePosition(),
                        target: null,
                        specialAbility: 'ignore' // 无视部分看门狗伤害
                    });
                }
                break;
            case 3:
                // L3: 3只小狐狸
                for (let i = 0; i < 3; i++) {
                    this.beasts.push({
                        type: '小狐狸',
                        health: 3000, 
                        maxHealth: 3000,
                        attackPower: 12, 
                        moveSpeed: 2.5,
                        position: this.getRandomEdgePosition(),
                        target: null
                    });
                }
                break;
            case 4:
                // L4: 4只狼
                for (let i = 0; i < 4; i++) {
                    this.beasts.push({
                        type: '狼',
                        health: 4000, 
                        maxHealth: 4000,
                        attackPower: 18, 
                        moveSpeed: 2,
                        position: this.getRandomEdgePosition(),
                        target: null,
                        specialAbility: 'howl' // 嚎叫特殊能力
                    });
                }
                break;
            default:
                // L5及以上: 随机组合野兽，随关卡提升难度
                const totalBeasts = Math.min(6, this.level + 1); // 随关卡提升，最多6只
                const levelMultiplier = Math.min(3, 1 + (this.level - 5) * 0.2); // 5级以后每级提升20%的属性，最高3倍
                
                for (let i = 0; i < totalBeasts; i++) {
                    const beastType = Math.random();
                    if (beastType < 0.25) {
                        this.beasts.push({
                            type: '小狐狸',
                            health: Math.floor(3000 * levelMultiplier), 
                            maxHealth: Math.floor(3000 * levelMultiplier),
                            attackPower: Math.floor(12 * levelMultiplier), 
                            moveSpeed: 2.5,
                            position: this.getRandomEdgePosition(),
                            target: null
                        });
                    } else if (beastType < 0.5) {
                        this.beasts.push({
                            type: '野猪',
                            health: Math.floor(5000 * levelMultiplier), 
                            maxHealth: Math.floor(5000 * levelMultiplier),
                            attackPower: Math.floor(15 * levelMultiplier), 
                            moveSpeed: 1.5,
                            position: this.getRandomEdgePosition(),
                            target: null,
                            specialAbility: 'charge'
                        });
                    } else if (beastType < 0.75) {
                        this.beasts.push({
                            type: '狼',
                            health: Math.floor(4000 * levelMultiplier), 
                            maxHealth: Math.floor(4000 * levelMultiplier),
                            attackPower: Math.floor(18 * levelMultiplier), 
                            moveSpeed: 2,
                            position: this.getRandomEdgePosition(),
                            target: null,
                            specialAbility: 'howl'
                        });
                    } else {
                        this.beasts.push({
                            type: '熊',
                            health: Math.floor(7500 * levelMultiplier), 
                            maxHealth: Math.floor(7500 * levelMultiplier),
                            attackPower: Math.floor(25 * levelMultiplier), 
                            moveSpeed: 0.8,
                            position: this.getRandomEdgePosition(),
                            target: null,
                            specialAbility: 'ignore'
                        });
                    }
                }
                break;
        }
        
        return this.beasts;
    }
    
    // 获取随机边缘位置（用于野兽出现的位置）
    getRandomEdgePosition() {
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
    
    // 攻击野兽
    attackBeast(beastIndex, damage) {
        if (beastIndex >= 0 && beastIndex < this.beasts.length) {
            this.beasts[beastIndex].health -= damage;
            
            // 检查是否击败
            if (this.beasts[beastIndex].health <= 0) {
                // 获取经验值（基于野兽攻击力和最大血量，未来可以用于地块经验增加）
                const expValue = Math.floor(this.beasts[beastIndex].attackPower + this.beasts[beastIndex].maxHealth / 10);
                
                // 先保存野兽信息用于返回
                const defeatedBeast = {
                    type: this.beasts[beastIndex].type,
                    exp: expValue
                };
                
                // 然后从数组中移除野兽
                this.beasts.splice(beastIndex, 1);
                
                return { 
                    defeated: true,
                    beast: defeatedBeast
                };
            }
            
            return { 
                defeated: false, 
                remainingHealth: this.beasts[beastIndex].health,
                maxHealth: this.beasts[beastIndex].maxHealth
            };
        }
        
        return { error: '野兽不存在' };
    }
    
    // 野兽攻击地块
    beastAttackTile(beastIndex, tileIndex) {
        if (beastIndex >= 0 && beastIndex < this.beasts.length && tileIndex >= 0 && tileIndex < this.tiles.length) {
            const beast = this.beasts[beastIndex];
            const tile = this.tiles[tileIndex];
            
            // 如果野兽被困住，不能攻击
            if (beast.trapped) {
                return {
                    damage: 0,
                    criticalHit: false,
                    killed: false
                };
            }
            
            // 随机产生10%的闪避概率
            if (Math.random() < 0.1) {
                return {
                    damage: 0,
                    criticalHit: false,
                    killed: false,
                    dodged: true
                };
            }
            
            let damage = beast.attackPower;
            
            // 随机产生暴击伤害（20%概率）
            const criticalHit = Math.random() < 0.2;
            if (criticalHit) {
                damage *= 1.5;
            }
            
            // 应用防御增益
            if (this.defenseBoostActive) {
                damage = Math.max(1, Math.floor(damage * (1 - this.defenseBoostValue)));
            }
            
            // 如果有看门狗激活，减少伤害
            if (this.activeAnimal === '看门狗') {
                damage = Math.max(1, Math.floor(damage * 0.7)); // 减少30%伤害
            }
            
            // 检查是否是遗物地块，遗物地块与空地一样，不能被攻击
            if (tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name === '遗物') {
                return { 
                    success: false, 
                    message: '遗物不能被攻击',
                    damage: 0,
                    destroyed: false 
                };
            }
            
            // 根据不同地块类型处理攻击
            switch (tile.type) {
                case TILE_TYPES.WEED:
                    // 杂草受到伤害
                    tile.health -= damage;
                    
                    // 如果杂草血量降为0，则销毁，如果有隐藏物品则显示
                    if (tile.health <= 0) {
                        // 在清除之前保存状态用于返回结果
                        const result = { 
                            success: true, 
                            message: '杂草被摧毁', 
                            damage: damage,
                            destroyed: true 
                        };
                        
                        // 清除杂草
                        this.clearTile(tileIndex);
                        
                        // 返回结果
                        return result;
                    }
                    
                    return { 
                        success: true, 
                        message: '杂草受到伤害', 
                        remainingHealth: tile.health,
                        maxHealth: tile.maxHealth,
                        damage: damage,
                        destroyed: false
                    };
                    
                case TILE_TYPES.GROWING_CROP:
                case TILE_TYPES.MATURE_CROP:
                    // 作物受到伤害
                    if (tile.crop) {
                        tile.crop.takeDamage(damage);
                        tile.health = tile.crop.currentHealth;
                        
                        // 如果作物死亡，变为空地
                        if (tile.crop.currentHealth <= 0) {
                            tile.type = TILE_TYPES.EMPTY;
                            tile.crop = null;
                            tile.health = 0;
                            tile.maxHealth = 0;
                            tile.attackPower = 0;
                            return { 
                                success: true, 
                                message: '作物被摧毁', 
                                damage: damage,
                                destroyed: true 
                            };
                        }
                        
                        return { 
                            success: true, 
                            message: '作物受到伤害', 
                            remainingHealth: tile.crop.currentHealth,
                            maxHealth: tile.crop.totalHealth,
                            damage: damage,
                            destroyed: false
                        };
                    }
                    break;
                    
                case TILE_TYPES.ITEM:
                    // 其他物品受到伤害
                    tile.health -= damage;
                    
                    // 如果物品血量降为0，则销毁
                    if (tile.health <= 0) {
                        tile.type = TILE_TYPES.EMPTY;
                        tile.item = null;
                        tile.health = 0;
                        tile.maxHealth = 0;
                        tile.attackPower = 0;
                        return { 
                            success: true, 
                            message: '物品被摧毁', 
                            damage: damage,
                            destroyed: true 
                        };
                    }
                    
                    return { 
                        success: true, 
                        message: '物品受到伤害', 
                        remainingHealth: tile.health,
                        maxHealth: tile.maxHealth,
                        damage: damage,
                        destroyed: false
                    };
                    
                default:
                    return { 
                        success: false, 
                        message: '无法攻击空地',
                        damage: 0,
                        destroyed: false 
                    };
            }
        }
        
        return { 
            success: false, 
            message: '无效的攻击',
            damage: 0,
            destroyed: false 
        };
    }
    
    // 获取地块的攻击力（基于地块类型和等级）
    getTileAttackPower(tileIndex) {
        if (tileIndex >= 0 && tileIndex < this.tiles.length) {
            const tile = this.tiles[tileIndex];
            
            // 空地和杂草没有攻击力
            if (tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) {
                return 0;
            }
            
            // 根据地块类型和等级计算攻击力
            if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                // 作物和果实：初始1级, 血量5, 攻击力1。每次升级, 血量+5, 攻击力+1
                return tile.level;
            } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                // 物品地块
                if (tile.item.name === '水壶' || tile.item.name === '小动物' || 
                    tile.item.name === '炸弹' || tile.item.name === '遗物' || 
                    tile.item.name === '种子') {
                    // 水壶, 小动物, 炸弹, 遗物, 种子：初始1级, 血量5, 攻击力1。每次升级, 血量+1, 攻击力+1
                    return tile.level;
                }
            }
            
            // 默认攻击力
            return tile.attackPower;
        }
        
        return 0;
    }
    
    // 增加地块经验并检查升级
    addTileExp(tileIndex, expAmount) {
        if (tileIndex >= 0 && tileIndex < this.tiles.length) {
            const tile = this.tiles[tileIndex];
            
            // 增加经验
            tile.exp += expAmount;
            
            // 检查是否可以升级（假设每10点经验可以升一级）
            const requiredExp = tile.level * 15; // 提高升级门槛，从10点提高到15点
            if (tile.exp >= requiredExp) {
                tile.level++;
                tile.exp -= requiredExp;
                
                // 根据地块类型更新血量和攻击力
                if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                    // 作物和果实：每次升级血量提升更多，但攻击力提升减少
                    tile.maxHealth += 50; 
                    tile.health = Math.min(tile.health + 50, tile.maxHealth);
                    tile.attackPower += 1; // 从2降低到1，减缓攻击力提升速度
                } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                    // 根据物品类型不同设置不同的提升
                    if (tile.item.name === '炸弹') {
                        // 炸弹：血量提升不变，攻击力提升降低
                        tile.maxHealth += 15;
                        tile.health = Math.min(tile.health + 15, tile.maxHealth);
                        tile.attackPower += 2; // 从3降低到2
                    } else if (tile.item.name === '小动物') {
                        // 小动物：血量提升不变，攻击力提升降低
                        tile.maxHealth += 25;
                        tile.health = Math.min(tile.health + 25, tile.maxHealth);
                        tile.attackPower += 1; // 从2降低到1
                    } else {
                        // 水壶, 遗物, 种子：血量提升不变，攻击力提升降低
                        tile.maxHealth += 10;
                        tile.health = Math.min(tile.health + 10, tile.maxHealth);
                        tile.attackPower += 0.5; // 从1降低到0.5，减慢攻击力提升
                    }
                }
                
                return { levelUp: true, newLevel: tile.level };
            }
            
            return { levelUp: false };
        }
        
        return { error: '无效的地块索引' };
    }
    
    // 获取守卫状态
    getGuardingStatus() {
        return {
            guarding: this.guarding,
            level: this.level,
            beasts: this.beasts.length
        };
    }

    // 处理野兽被陷阱困住
    trapBeast(index) {
        for (let i = 0; i < this.beasts.length; i++) {
            // 检查野兽位置是否与指定位置匹配
            if (this.beasts[i].position === index) {
                this.beasts[i].trapped = true;
                this.beasts[i].trappedTime = 15; // 15秒不能移动
                // 更新地块中的野兽状态
                if (this.tiles[index].type === TILE_TYPES.BEAST && this.tiles[index].beast) {
                    this.tiles[index].beast.trapped = true;
                    this.tiles[index].beast.trappedTime = 15;
                }
                return true;
            }
        }
        return false;
    }

    // 处理野兽被困状态
    updateTrappedBeasts() {
        for (let i = 0; i < this.beasts.length; i++) {
            if (this.beasts[i].trapped && this.beasts[i].trappedTime > 0) {
                this.beasts[i].trappedTime -= 1;
                
                // 如果困住时间结束，解除困住状态
                if (this.beasts[i].trappedTime <= 0) {
                    this.beasts[i].trapped = false;
                    this.beasts[i].trappedTime = 0;
                    
                    // 更新地块中的野兽状态
                    const beastPosition = this.beasts[i].position;
                    if (this.tiles[beastPosition].type === TILE_TYPES.BEAST && 
                        this.tiles[beastPosition].beast) {
                        this.tiles[beastPosition].beast.trapped = false;
                        this.tiles[beastPosition].beast.trappedTime = 0;
                    }
                }
            }
        }
    }

    // 应用防御增益时调用此方法
    applyDefenseBoost() {
        this.defenseBoostActive = true;
        this.defenseBoostValue = 0.25; // 减少25%伤害
        
        // 30秒后自动解除防御增益
        setTimeout(() => {
            this.defenseBoostActive = false;
            this.defenseBoostValue = 0;
        }, 30000);
    }
}

export class Crop {
    constructor(quality) {
        this.quality = quality; // 种子品质 1-10
        this.totalHealth = quality * 50; // 总血量大幅度增加，从quality*10调整为quality*50
        this.currentHealth = 0; // 当前血量
        this.isMature = false; // 是否成熟
        this.plantTime = Date.now(); // 种植时间
        this.growthRate = 1.0; // 每秒生长点数，调整为1.0，这样3级种子需要150秒成熟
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

    takeDamage(damage) {
        this.currentHealth -= damage;
        if (this.currentHealth <= 0) {
            this.isMature = false;
            this.currentHealth = 0;
        }
    }
} 