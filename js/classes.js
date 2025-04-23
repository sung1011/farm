// 定义地块类型常量
export const TILE_TYPES = {
    EMPTY: 'empty',
    WEED: 'weed', // 杂草
    ITEM: 'item', // 物品
    GROWING_CROP: 'growing_crop', // 作物
    MATURE_CROP: 'mature_crop', // 果实
    BEAST: 'beast', // 野兽
};

// 定义物品图标常量
export const ITEM_ICONS = {
    EMPTY: '⬜',
    WEED: '',
    GROWING_CROP: '🌱',
    MATURE_CROP: '🍎',
    SEED: '🌰',
    ANIMAL: '🐰',
    BOMB: '💣', // '🎆',
    WATER: '🚰',
    RELIC: '🏺',
    POTION: '🧪',
    UNKNOWN: '❓'
};

export class Inventory {
    constructor() {
        this.items = {};
        this.onItemsUpdated = null; // 添加回调函数
    }

    addItem(name, quantity = 1, quality = null, type = null) {
        // 检查是否是首次获得该类型物品
        const isFirstTimeGetting = !this.items[name] || 
            (name === '种子' && Object.keys(this.items[name]).length === 0) ||
            (name === '水壶' && (!this.items[name].types || Object.keys(this.items[name].types).length === 0)) ||
            (name === '宠物' && (!this.items[name].types || Object.keys(this.items[name].types).length === 0));
        
        if (!this.items[name]) {
            this.items[name] = {};
        }
        
        // 记录当前类型物品的首次获得状态
        const isFirstSpecificItem = (name === '种子' && quality !== null && !this.items[name][quality]) ||
                                    (name === '水壶' && type !== null && (!this.items[name].types || !this.items[name].types[type])) ||
                                    (name === '宠物' && type !== null && (!this.items[name].types || !this.items[name].types[type]));
        
        if (name === '种子' && quality !== null) {
            if (!this.items[name][quality]) {
                this.items[name][quality] = 0;
            }
            this.items[name][quality] += quantity;
        } else if (name === '水壶' && type !== null) {
            if (!this.items[name].types) {
                this.items[name].types = {};
            }
            if (!this.items[name].types[type]) {
                this.items[name].types[type] = 0;
            }
            this.items[name].types[type] += quantity;
        } else if (name === '宠物' && type !== null) {
            if (!this.items[name].types) {
                this.items[name].types = {};
            }
            if (!this.items[name].types[type]) {
                // 第一次获得宠物时，设置为1级
                this.items[name].types[type] = {
                    level: 1,
                    quantity: 1
                };
            } else {
                // 之后再获得相同宠物时，等级+1
                this.items[name].types[type].level += 1;
                this.items[name].types[type].quantity += 1;
            }
        } else {
            if (!this.items[name].quantity) {
                this.items[name].quantity = 0;
            }
            this.items[name].quantity += quantity;
        }
        
        // 如果是首次获得特定物品且数量为正（真正添加物品，不是消耗），记录自动激活信息
        const shouldAutoActivate = (isFirstTimeGetting || isFirstSpecificItem) && quantity > 0;
        const autoActivateInfo = shouldAutoActivate ? {
            name: name,
            quality: quality,
            type: type
        } : null;
        
        // 如果有回调函数，则调用它
        if (this.onItemsUpdated && typeof this.onItemsUpdated === 'function') {
            this.onItemsUpdated(name, autoActivateInfo);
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
            } else if (itemName === '水壶') {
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
            } else if (itemName === '宠物') {
                // 宠物按类型分组，但返回等级而不是数量
                if (this.items[itemName].types) {
                    for (const type in this.items[itemName].types) {
                        items.push({
                            name: itemName,
                            level: this.items[itemName].types[type].level,
                            quantity: 1, // 为了兼容旧代码，保留quantity字段但值恒为1
                            type: type
                        });
                    }
                } else if (this.items[itemName].quantity) {
                    items.push({
                        name: itemName,
                        quantity: this.items[itemName].quantity,
                    });
                }
            } else {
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
            pet: null, // 添加宠物属性
            health: 0, // 当前血量
            maxHealth: 0, // 最大血量
            attackPower: 0, // 攻击力
            lastAttackTime: 0 // 上次攻击时间
        }));
        // 添加槽位数组，存储每个位置的槽位等级和经验值
        this.slots = Array(100).fill().map(() => ({
            level: 1, // 槽位等级
            exp: 0, // 槽位经验
        }));
        this.uncollectedItems = [];
        this.maxCrops = 10; // 最大同时种植作物数量
        this.activeCrops = 0; // 当前活跃作物数量
        this.activePet = null; // 存储当前激活的宠物，初始为null
        this.lastRelicCollection = 0; // 上次收集遗物的时间
        this.lastRabbitActionTime = 0; // 兔子上次行动时间
        this.lastChickenActionTime = 0; // 小鸡上次行动时间
        this.level = 1; // 当前遗物层级
        this.guarding = false; // 是否处于守卫状态
        this.beasts = new Map(); // 重置为空Map
        this.defenseBoostActive = false; // 是否激活防御增益
        this.defenseBoostValue = 0; // 防御增益值，如0.25表示减少25%伤害
        this.beastBehaviorStates = {}; // 存储野兽当前行为状态
        this.beastActionCounts = {};   // 存储野兽攻击计数
        this.valueTileMap = null;      // 价值地图缓存
        this.lastValueMapUpdate = 0;   // 上次更新价值地图的时间
        this.initWeeds();
        this.nextBeastId = 1; // 初始化野兽ID
    }

    initWeeds() {
        // 初始化时，将所有非作物地块和非果实地块重置为杂草
        this.tiles = this.tiles.map((tile, index) => {
            // 保留作物和果实地块
            if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                return tile;
            }
            
            // 将其他类型的地块重置为杂草
            const newTile = {
                type: TILE_TYPES.WEED,
                growth: 0,
                item: null,
                attackPower: 1, // 杂草攻击力保持不变
                lastAttackTime: 0, // 初始化攻击时间
                crop: null // 确保没有作物引用
            };
            
            // 使用calculateTileHealth计算血量
            newTile.maxHealth = 100; // 初始值，后面会被calculateTileHealth覆盖
            newTile.health = 100;
            
            return newTile;
        });
        
        // 先生成遗物
        this.generateRelic();
        
        // 然后生成其他隐藏物品
        this.generateHiddenItems();
        
        // 更新所有杂草地块的血量，确保基于槽位等级计算
        for (let i = 0; i < this.tiles.length; i++) {
            if (this.tiles[i].type === TILE_TYPES.WEED) {
                this.tiles[i].maxHealth = this.calculateTileHealth(i);
                this.tiles[i].health = this.tiles[i].maxHealth;
            }
        }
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
        
        // 初始化攻击力
        this.tiles[randomWeedTile.index].attackPower = 1;
        
        // 注意：此时遗物仍然是杂草类型，在清除杂草时才会变为ITEM类型
        // 但为了调试，我们可以计算如果它是ITEM类型时的血量
        const tempIndex = randomWeedTile.index;
        const tempType = this.tiles[tempIndex].type;
        this.tiles[tempIndex].type = TILE_TYPES.ITEM;
        const potentialHealth = this.calculateTileHealth(tempIndex);
        this.tiles[tempIndex].type = tempType; // 恢复原始类型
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
        // 随机生成物品的概率
        const random = Math.random();
        
        // 各类物品的概率
        const seedProbability = 0.35; // 35%概率掉落种子
        const petProbability = 0.05;  // 5%概率掉落宠物（调整概率，使宠物更稀有）
        const bombProbability = 0.10; // 15%概率掉落炸弹
        const waterPotProbability = 0.1; // 10% 概率获得水壶
        
        if (random < seedProbability) {
            // 根据当前遗物层级生成随机品质的种子
            const level = this.level || 1;
            let maxQuality = Math.min(5, Math.floor(level / 2) + 1);
            let minQuality = Math.max(1, maxQuality - 2);
            
            // 随机生成品质在minQuality和maxQuality之间的种子
            const quality = Math.floor(Math.random() * (maxQuality - minQuality + 1)) + minQuality;
            
            this.tiles[index].item = {
                name: '种子',
                quantity: 1,
                quality: quality
            };
            
            // 种子地块初始化攻击力和血量
            this.tiles[index].attackPower = 3; // 种子地块攻击力
            
            // 使用calculateTileHealth计算血量
            this.tiles[index].maxHealth = this.calculateTileHealth(index);
            this.tiles[index].health = this.tiles[index].maxHealth;
            
            // 初始化攻击时间
            this.tiles[index].lastAttackTime = 0;
            
        } else if (random < seedProbability + petProbability) { // 5% 概率获得宠物
            // 随机选择宠物类型
            const petTypes = ['兔子', '看门狗', '小鸡'];
            const petType = petTypes[Math.floor(Math.random() * petTypes.length)];
            
            this.tiles[index].item = {
                name: '宠物',
                quantity: 1,
                type: petType
            };
            
            // 宠物地块初始化攻击力
            this.tiles[index].attackPower = 5; // 宠物地块攻击力
            
            // 使用calculateTileHealth计算血量
            this.tiles[index].maxHealth = this.calculateTileHealth(index);
            this.tiles[index].health = this.tiles[index].maxHealth;
            
            // 初始化攻击时间
            this.tiles[index].lastAttackTime = 0;
        } else if (random < seedProbability + petProbability + bombProbability) { // 5% 概率获得炸弹
            this.tiles[index].item = {
                name: '炸弹',
                quantity: 1
            };
            // 炸弹地块初始化攻击力
            this.tiles[index].attackPower = 4; // 炸弹地块攻击力
            
            // 使用calculateTileHealth计算血量
            this.tiles[index].maxHealth = this.calculateTileHealth(index);
            this.tiles[index].health = this.tiles[index].maxHealth;
            
            // 初始化攻击时间
            this.tiles[index].lastAttackTime = 0;
            
        } else if (random < seedProbability + petProbability + bombProbability + waterPotProbability) { // 10% 概率获得水壶
            const waterType = Math.random() < 0.5 ? '普通水壶' : (Math.random() < 0.7 ? '大水壶' : '超级水壶');
            this.tiles[index].item = {
                name: '水壶',
                quantity: 1,
                type: waterType
            };
            // 水壶地块初始化攻击力
            this.tiles[index].attackPower = 2; // 攻击力保持不变
            
            // 使用calculateTileHealth计算血量
            this.tiles[index].maxHealth = this.calculateTileHealth(index);
            this.tiles[index].health = this.tiles[index].maxHealth;
            
            // 初始化攻击时间
            this.tiles[index].lastAttackTime = 0;
        }
    }

    clearTile(index) {
        if (this.tiles[index].type === TILE_TYPES.WEED) {
            // 如果杂草下有隐藏物品
            if (this.tiles[index].item) {
                const item = this.tiles[index].item;
                this.tiles[index].type = TILE_TYPES.ITEM;
                
                // 使用calculateTileHealth计算血量
                this.tiles[index].maxHealth = this.calculateTileHealth(index);
                this.tiles[index].health = this.tiles[index].maxHealth;
                
                // 设置攻击力
                if (item.name === '炸弹') {
                    this.tiles[index].attackPower = 5;
                } else if (item.name === '宠物') {
                    this.tiles[index].attackPower = 3;
                } else if (item.name === '种子') {
                    this.tiles[index].attackPower = 2;
                } else if (item.name === '水壶') {
                    this.tiles[index].attackPower = 2;
                } else if (item.name === '遗物') {
                    this.tiles[index].attackPower = 1;
                }
                
                // 初始化攻击时间
                this.tiles[index].lastAttackTime = 0;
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
        
        // 获取槽位等级
        const slotLevel = this.slots[index].level || 1;
        
        this.tiles[index].type = TILE_TYPES.GROWING_CROP;
        this.tiles[index].crop = new Crop(seedQuality, slotLevel); // 传入槽位等级
        
        // 设置作物地块的初始攻击力
        this.tiles[index].attackPower = Math.max(1, Math.floor(seedQuality / 2)); // 设置初始攻击力
        
        // 使用calculateTileHealth计算血量
        this.tiles[index].maxHealth = this.calculateTileHealth(index);
        this.tiles[index].health = this.tiles[index].maxHealth;
        
        // 初始化攻击时间
        this.tiles[index].lastAttackTime = 0;
        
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
            
            // 保存地块原有攻击力，用于返回
            const prevAttackPower = this.tiles[index].attackPower || 1;
            
            // 获取槽位当前等级，用于返回
            const prevLevel = this.slots[index].level || 1;
            
            // 获得基于果实质量的经验值 (品质 × 10)
            const expGained = quality * 10;
            
            // 清空地块
            this.tiles[index].type = TILE_TYPES.EMPTY;
            this.tiles[index].crop = null;
            
            // 设置地块的血量和攻击力为0
            this.tiles[index].health = 0;
            this.tiles[index].maxHealth = 0;
            this.tiles[index].attackPower = 0;
            
            // 记录当前活跃作物数量减少
            this.activeCrops--;
            
            // 给槽位添加经验值并检查升级
            const levelUpResult = this.addTileExp(index, expGained);
            
            return {
                success: true,
                score: score,
                quality: quality,
                expGained: expGained,
                prevLevel: prevLevel,
                prevAttackPower: prevAttackPower,
                newLevel: this.slots[index].level,
                newAttackPower: this.tiles[index].attackPower,
                levelUp: levelUpResult && levelUpResult.levelUp
            };
        }
        
        return { success: false, message: '只能收获成熟的作物' };
    }

    // 浇水
    waterCrop(index, waterType = '普通水壶') {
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

    // 在空地上放置宠物
    placePet(index, petType) {
        if (this.tiles[index].type === TILE_TYPES.EMPTY) {
            this.tiles[index].type = TILE_TYPES.ITEM;
            this.tiles[index].item = {
                name: '宠物',
                type: petType,
                quantity: 1,
                health: 100, // 宠物健康值
                placedTime: Date.now() // 放置时间
            };
            return true;
        }
        return false;
    }

    updateTileWithPets() {
        // 基于激活的宠物应用效果
        // 兔子 - 自动清理杂草
        if (this.activePet === '兔子') {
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
        if (this.activePet === '小鸡') {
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
    
    // 激活宠物的辅助能力
    activatePet(petType) {
        // 设置当前激活的宠物
        this.activePet = petType;
        // 如果是兔子，重置最后行动时间，使它能立即行动
        if (petType === '兔子') {
            this.lastRabbitActionTime = 0;
        }
        // 如果是小鸡，重置最后行动时间
        if (petType === '小鸡') {
            this.lastChickenActionTime = 0;
        }
    }
    
    // 获取当前激活的宠物
    getActivePet() {
        return this.activePet;
    }

    // 获取激活宠物的等级（从库存中获取）
    getActivePetLevel() {
        // 需要访问inventory，但Farm类没有直接访问inventory的方式
        // 因此我们返回一个默认值，让Game类在调用该方法时替换为正确的值
        return 1; // 默认等级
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
            beasts: [...this.beasts.values()],
            level: this.level
        };
    }
    
    // // 结束守卫，参数表示是否成功
    // endGuarding(success) {
    //     this.guarding = false;
        
    //     const collectedItems = [];
    //     // 不论胜负，将所有非作物、非果实的地块重置为杂草
    //     for (let i = 0; i < this.tiles.length; i++) {
    //         const tile = this.tiles[i];

    //         // 胜利或失败都会处理非作物、非果实地块
    //         if (tile.type !== TILE_TYPES.GROWING_CROP && tile.type !== TILE_TYPES.MATURE_CROP) {
    //             // 领取可领取物品
    //             const collectResult = this.collectItem(i);
    //             if (collectResult) {
    //                 collectedItems.push(collectResult);
    //             }

    //             // 将地块设置为杂草
    //             tile.type = TILE_TYPES.WEED;
                
    //             // 计算并设置杂草血量
    //             tile.maxHealth = this.calculateTileHealth(i);
    //             tile.health = tile.maxHealth;
                
    //             // 设置攻击力为1（杂草默认攻击力）
    //             tile.attackPower = 1;
                
    //             // 清除物品，然后为杂草生成随机物品
    //             tile.item = null;
                
    //             // 为杂草生成随机物品（与初始化时相同的逻辑）
    //             this.generateRandomItem(i);
    //         }
            
    //         // 重置攻击时间
    //         tile.lastAttackTime = 0;
    //     }
        
    //     if (success) {
    //         // 增加遗物层级
    //         this.level++;
            
    //         // 确保至少有一个遗物
    //         this.generateRelic();
            
    //         return { 
    //             success: true, 
    //             message: '守卫成功！遗物层级升至' + this.level,
    //             nextLevel: this.level,
    //             items: collectedItems // 添加收集到的物品
    //         };
    //     } else {
    //         // 失败时，作物受到伤害，失去一些血量
            
    //         // 计算伤害比例，基于当前层级，最低10%，最高50%
    //         const baseRatio = 0.1; // 10%
    //         const levelRatio = 0.4 * (this.level / 10); // 最高40%
    //         const damageRatio = Math.min(0.5, baseRatio + levelRatio); // 总计最高50%
            
    //         for (let i = 0; i < this.tiles.length; i++) {
    //             const tile = this.tiles[i];
                
    //             if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
    //                 // 作物和果实损失总血量的10%~50%
    //                 if (tile.crop) {
    //                     const damageTaken = Math.ceil(tile.crop.totalHealth * damageRatio);
    //                     tile.crop.takeDamage(damageTaken);
    //                     tile.health = tile.crop.currentHealth;
    //                 }
    //             }
    //         }
            
    //         // 确保至少有一个遗物
    //         this.generateRelic();
            
    //         // 清空野兽数组
    //         this.beasts.clear();
            
    //         return { 
    //             success: false, 
    //             message: `守卫失败，农场恢复正常。作物损失${Math.round(damageRatio * 100)}%血量`,
    //             items: collectedItems // 添加收集到的物品
    //         };
    //     }
    // }
    
    // 根据当前层级创建野兽
    createBeasts() {
        this.beasts = new Map(); // 重置为空Map
        this.beastBehaviorStates = {}; // 重置行为状态
        
        switch(this.level) {
            case 1:
                // 第1层：1只田鼠
                const mousePosition = this.getRandomEdgePosition();
                const mouseId = this.nextBeastId++;
                this.beasts.set(mouseId, {
                    id: mouseId,
                    type: '田鼠',
                    health: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 5) + 15, // 15-19 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: mousePosition,
                    currentTileIndex: mousePosition.row * 10 + mousePosition.col,
                    target: null
                });
                break;
                
            case 2:
                // 第2层：2只田鼠
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const mouseId = this.nextBeastId++;
                    this.beasts.set(mouseId, {
                        id: mouseId,
                        type: '田鼠',
                        health: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 5) + 15, // 15-19 (大幅提高攻击力)
                        moveSpeed: 1.5, // 中等
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null
                    });
                }
                break;
                
            case 3:
                // 第3层：1只田鼠，1只野兔，1只狐狸
                // 添加1只田鼠
                const mousePosition3 = this.getRandomEdgePosition();
                const mouseId3 = this.nextBeastId++;
                this.beasts.set(mouseId3, {
                    id: mouseId3,
                    type: '田鼠',
                    health: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 40) + 60, // 60-99 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 5) + 15, // 15-19 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: mousePosition3,
                    currentTileIndex: mousePosition3.row * 10 + mousePosition3.col,
                    target: null
                });
                
                // 添加1只野兔
                const rabbitPosition = this.getRandomEdgePosition();
                const rabbitId = this.nextBeastId++;
                this.beasts.set(rabbitId, {
                    id: rabbitId,
                    type: '野兔',
                    health: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 10) + 40, // 40-49 (大幅提高攻击力)
                    moveSpeed: 2.5, // 非常快
                    position: rabbitPosition,
                    currentTileIndex: rabbitPosition.row * 10 + rabbitPosition.col,
                    target: null,
                    specialAbility: 'jump' // 可以跳跃2格移动
                });
                
                // 添加1只狐狸
                const foxPosition = this.getRandomEdgePosition();
                const foxId = this.nextBeastId++;
                this.beasts.set(foxId, {
                    id: foxId,
                    type: '狐狸',
                    health: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 12) + 50, // 50-61 (大幅提高攻击力)
                    moveSpeed: 2.0, // 快
                    position: foxPosition,
                    currentTileIndex: foxPosition.row * 10 + foxPosition.col,
                    target: null,
                    specialAbility: 'evade', // 能够闪避第一次攻击
                    firstAttackEvaded: false // 跟踪是否已经闪避过第一次攻击
                });
                break;
                
            case 4:
                // 第4层：3只野兔，2只狐狸
                // 添加3只野兔
                for (let i = 0; i < 3; i++) {
                    const position = this.getRandomEdgePosition();
                    const rabbitId = this.nextBeastId++;
                    this.beasts.set(rabbitId, {
                        id: rabbitId,
                        type: '野兔',
                        health: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 10) + 40, // 40-49 (大幅提高攻击力)
                        moveSpeed: 2.5, // 非常快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'jump' // 可以跳跃2格移动
                    });
                }
                
                // 添加2只狐狸
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const foxId = this.nextBeastId++;
                    this.beasts.set(foxId, {
                        id: foxId,
                        type: '狐狸',
                        health: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 12) + 50, // 50-61 (大幅提高攻击力)
                        moveSpeed: 2.0, // 快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'evade', // 能够闪避第一次攻击
                        firstAttackEvaded: false // 跟踪是否已经闪避过第一次攻击
                    });
                }
                break;
                
            case 5:
                // 第5层：2只野兔，3只狐狸
                // 添加2只野兔
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const rabbitId = this.nextBeastId++;
                    this.beasts.set(rabbitId, {
                        id: rabbitId,
                        type: '野兔',
                        health: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 80) + 140, // 140-219 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 10) + 40, // 40-49 (大幅提高攻击力)
                        moveSpeed: 2.5, // 非常快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'jump' // 可以跳跃2格移动
                    });
                }
                
                // 添加3只狐狸
                for (let i = 0; i < 3; i++) {
                    const position = this.getRandomEdgePosition();
                    const foxId = this.nextBeastId++;
                    this.beasts.set(foxId, {
                        id: foxId,
                        type: '狐狸',
                        health: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 12) + 50, // 50-61 (大幅提高攻击力)
                        moveSpeed: 2.0, // 快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'jump' // 可以跳跃2格移动
                    });
                }
                break;
                
            case 6:
                // 第6层：2只狐狸，1只野猪
                // 添加2只狐狸
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const foxId = this.nextBeastId++;
                    this.beasts.set(foxId, {
                        id: foxId,
                        type: '狐狸',
                        health: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 12) + 50, // 50-61 (大幅提高攻击力)
                        moveSpeed: 2.0, // 快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'evade', // 能够闪避第一次攻击
                        firstAttackEvaded: false // 跟踪是否已经闪避过第一次攻击
                    });
                }
                
                // 添加1只野猪
                const boarPosition = this.getRandomEdgePosition();
                const boarId = this.nextBeastId++;
                this.beasts.set(boarId, {
                    id: boarId,
                    type: '野猪',
                    health: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 15) + 70, // 70-84 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: boarPosition,
                    currentTileIndex: boarPosition.row * 10 + boarPosition.col,
                    target: null,
                    specialAbility: 'charge', // 冲锋攻击
                    chargeReady: true, // 冲锋是否就绪
                    chargeCooldown: 0 // 冲锋冷却时间
                });
                break;
                
            case 7:
                // 第7层：1只狐狸，1只野猪，1只狼
                // 添加1只狐狸
                const foxPosition7 = this.getRandomEdgePosition();
                const foxId7 = this.nextBeastId++;
                this.beasts.set(foxId7, {
                    id: foxId7,
                    type: '狐狸',
                    health: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 100) + 200, // 200-299 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 12) + 50, // 50-61 (大幅提高攻击力)
                    moveSpeed: 2.0, // 快
                    position: foxPosition7,
                    currentTileIndex: foxPosition7.row * 10 + foxPosition7.col,
                    target: null,
                    specialAbility: 'evade', // 能够闪避第一次攻击
                    firstAttackEvaded: false // 跟踪是否已经闪避过第一次攻击
                });
                
                // 添加1只野猪
                const boarPosition7 = this.getRandomEdgePosition();
                const boarId7 = this.nextBeastId++;
                this.beasts.set(boarId7, {
                    id: boarId7,
                    type: '野猪',
                    health: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 15) + 70, // 70-84 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: boarPosition7,
                    currentTileIndex: boarPosition7.row * 10 + boarPosition7.col,
                    target: null,
                    specialAbility: 'charge', // 冲锋攻击
                    chargeReady: true, // 冲锋是否就绪
                    chargeCooldown: 0 // 冲锋冷却时间
                });
                
                // 添加1只狼
                const wolfPosition = this.getRandomEdgePosition();
                const wolfId = this.nextBeastId++;
                this.beasts.set(wolfId, {
                    id: wolfId,
                    type: '狼',
                    health: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 20) + 80, // 80-99 (大幅提高攻击力)
                    moveSpeed: 2.0, // 快
                    position: wolfPosition,
                    currentTileIndex: wolfPosition.row * 10 + wolfPosition.col,
                    target: null,
                    specialAbility: 'howl', // 嚎叫
                    howlCooldown: 0, // 嚎叫冷却时间
                    howlActive: false, // 嚎叫是否激活
                    howlDuration: 0 // 嚎叫持续时间
                });
                break;
                
            case 8:
                // 第8层：2只野猪，1只狼，1只蛇
                // 添加2只野猪
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const boarId = this.nextBeastId++;
                    this.beasts.set(boarId, {
                        id: boarId,
                        type: '野猪',
                        health: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 15) + 70, // 70-84 (大幅提高攻击力)
                        moveSpeed: 1.5, // 中等
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'poison', // 毒液
                        poisonDuration: 8 // 毒液持续时间从5秒延长到8秒
                    });
                }
                
                // 添加1只狼
                const wolfPosition8 = this.getRandomEdgePosition();
                const wolfId8 = this.nextBeastId++;
                this.beasts.set(wolfId8, {
                    id: wolfId8,
                    type: '狼',
                    health: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 20) + 80, // 80-99 (大幅提高攻击力)
                    moveSpeed: 2.0, // 快
                    position: wolfPosition8,
                    currentTileIndex: wolfPosition8.row * 10 + wolfPosition8.col,
                    target: null,
                    specialAbility: 'howl', // 嚎叫
                    howlCooldown: 0, // 嚎叫冷却时间
                    howlActive: false, // 嚎叫是否激活
                    howlDuration: 0 // 嚎叫持续时间
                });
                
                // 添加1只蛇
                const snakePosition = this.getRandomEdgePosition();
                const snakeId = this.nextBeastId++;
                this.beasts.set(snakeId, {
                    id: snakeId,
                    type: '蛇',
                    health: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 20) + 100, // 100-119 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: snakePosition,
                    currentTileIndex: snakePosition.row * 10 + snakePosition.col,
                    target: null,
                    specialAbility: 'poison', // 毒液
                    poisonDuration: 8 // 毒液持续时间从5秒延长到8秒
                });
                break;
                
            case 9:
                // 第9层：1只野猪，2只狼，1只蛇
                // 添加1只野猪
                const boarPosition9 = this.getRandomEdgePosition();
                const boarId9 = this.nextBeastId++;
                this.beasts.set(boarId9, {
                    id: boarId9,
                    type: '野猪',
                    health: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 150) + 300, // 300-449 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 15) + 70, // 70-84 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: boarPosition9,
                    currentTileIndex: boarPosition9.row * 10 + boarPosition9.col,
                    target: null,
                    specialAbility: 'charge', // 冲锋攻击
                    chargeReady: true, // 冲锋是否就绪
                    chargeCooldown: 0 // 冲锋冷却时间
                });
                
                // 添加2只狼
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const wolfId = this.nextBeastId++;
                    this.beasts.set(wolfId, {
                        id: wolfId,
                        type: '狼',
                        health: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 20) + 80, // 80-99 (大幅提高攻击力)
                        moveSpeed: 2.0, // 快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'howl', // 嚎叫
                        howlCooldown: 0, // 嚎叫冷却时间
                        howlActive: false, // 嚎叫是否激活
                        howlDuration: 0 // 嚎叫持续时间
                    });
                }
                
                // 添加1只蛇
                const snakePosition9 = this.getRandomEdgePosition();
                const snakeId9 = this.nextBeastId++;
                this.beasts.set(snakeId9, {
                    id: snakeId9,
                    type: '蛇',
                    health: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                    maxHealth: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                    attackPower: Math.floor(Math.random() * 20) + 100, // 100-119 (大幅提高攻击力)
                    moveSpeed: 1.5, // 中等
                    position: snakePosition9,
                    currentTileIndex: snakePosition9.row * 10 + snakePosition9.col,
                    target: null,
                    specialAbility: 'poison', // 毒液
                    poisonDuration: 8 // 毒液持续时间从5秒延长到8秒
                });
                break;
                
            case 10:
                // 第10层：2只狼，2只蛇
                // 添加2只狼
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const wolfId = this.nextBeastId++;
                    this.beasts.set(wolfId, {
                        id: wolfId,
                        type: '狼',
                        health: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 160) + 380, // 380-539 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 20) + 80, // 80-99 (大幅提高攻击力)
                        moveSpeed: 2.0, // 快
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'howl', // 嚎叫
                        howlCooldown: 0, // 嚎叫冷却时间
                        howlActive: false, // 嚎叫是否激活
                        howlDuration: 0 // 嚎叫持续时间
                    });
                }
                
                // 添加2只蛇
                for (let i = 0; i < 2; i++) {
                    const position = this.getRandomEdgePosition();
                    const snakeId = this.nextBeastId++;
                    this.beasts.set(snakeId, {
                        id: snakeId,
                        type: '蛇',
                        health: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                        maxHealth: Math.floor(Math.random() * 120) + 280, // 280-399 (大幅提高血量)
                        attackPower: Math.floor(Math.random() * 20) + 100, // 100-119 (大幅提高攻击力)
                        moveSpeed: 1.5, // 中等
                        position: position,
                        currentTileIndex: position.row * 10 + position.col,
                        target: null,
                        specialAbility: 'poison', // 毒液
                        poisonDuration: 8 // 毒液持续时间从5秒延长到8秒
                    });
                }
                break;
                
            default:
                // 超过10层：随机组合野兽，随关卡提升难度
                const totalBeasts = Math.min(6, Math.floor(this.level * 0.3) + 2); // 更合理的野兽数量增长
                
                // 优化等级乘数，使难度梯度更加平滑
                // 使用分段函数根据不同层级范围计算不同的增长系数
                let levelMultiplier;
                if (this.level <= 15) {
                    // 10-15层：比较平缓的增长
                    levelMultiplier = 1.5 + (this.level - 10) * 0.2; // 进一步提高基础系数和增长率
                } else if (this.level <= 20) {
                    // 16-20层：稍快的增长
                    levelMultiplier = 2.5 + (this.level - 15) * 0.25; // 进一步提高基础系数和增长率
                } else if (this.level <= 25) {
                    // 21-25层：更快的增长
                    levelMultiplier = 3.75 + (this.level - 20) * 0.3; // 进一步提高基础系数和增长率
                } else {
                    // 26层以上：最高难度增长
                    levelMultiplier = 5.25 + (this.level - 25) * 0.35; // 进一步提高基础系数和增长率
                }
                
                // 确保乘数有上限，防止数值过大
                levelMultiplier = Math.min(10, levelMultiplier); // 进一步提高上限，从7提高到10
                
                for (let i = 0; i < totalBeasts; i++) {
                    const position = this.getRandomEdgePosition();
                    const beastType = Math.random();
                    if (beastType < 0.25) {
                        const foxId = this.nextBeastId++;
                        this.beasts.set(foxId, {
                            id: foxId,
                            type: '狐狸',
                            health: Math.floor(240 * levelMultiplier), // 提高了基础值，从120提高到240
                            maxHealth: Math.floor(240 * levelMultiplier), // 提高了基础值，从120提高到240
                            attackPower: Math.floor(20 * levelMultiplier), // 大幅提高了攻击力，从10提高到20
                            moveSpeed: 2.0,
                            position: position,
                            currentTileIndex: position.row * 10 + position.col,
                            target: null,
                            specialAbility: 'evade',
                            firstAttackEvaded: false
                        });
                    } else if (beastType < 0.5) {
                        const boarId = this.nextBeastId++;
                        this.beasts.set(boarId, {
                            id: boarId,
                            type: '野猪',
                            health: Math.floor(440 * levelMultiplier), // 提高了基础值，从220提高到440
                            maxHealth: Math.floor(440 * levelMultiplier), // 提高了基础值，从220提高到440
                            attackPower: Math.floor(28 * levelMultiplier), // 大幅提高了攻击力，从14提高到28
                            moveSpeed: 1.5,
                            position: position,
                            currentTileIndex: position.row * 10 + position.col,
                            target: null,
                            specialAbility: 'charge',
                            chargeReady: true,
                            chargeCooldown: 0
                        });
                    } else if (beastType < 0.75) {
                        const wolfId = this.nextBeastId++;
                        this.beasts.set(wolfId, {
                            id: wolfId,
                            type: '狼',
                            health: Math.floor(500 * levelMultiplier), // 提高了基础值，从250提高到500
                            maxHealth: Math.floor(500 * levelMultiplier), // 提高了基础值，从250提高到500
                            attackPower: Math.floor(36 * levelMultiplier), // 大幅提高了攻击力，从18提高到36
                            moveSpeed: 2.0,
                            position: position,
                            currentTileIndex: position.row * 10 + position.col,
                            target: null,
                            specialAbility: 'howl',
                            howlCooldown: 0,
                            howlActive: false,
                            howlDuration: 0
                        });
                    } else {
                        const snakeId = this.nextBeastId++;
                        this.beasts.set(snakeId, {
                            id: snakeId,
                            type: '蛇',
                            health: Math.floor(380 * levelMultiplier), // 提高了基础值，从190提高到380
                            maxHealth: Math.floor(380 * levelMultiplier), // 提高了基础值，从190提高到380
                            attackPower: Math.floor(44 * levelMultiplier), // 大幅提高了攻击力，从22提高到44
                            moveSpeed: 1.5,
                            position: position,
                            currentTileIndex: position.row * 10 + position.col,
                            target: null,
                            specialAbility: 'poison',
                            poisonDuration: 8 // 毒液持续时间从5秒延长到8秒
                        });
                    }
                }
        }
        
        // 初始化所有野兽的行为状态
        let healthBuff = Number(200)
        for (const [beastId, beast] of this.beasts) {
            beast.health += healthBuff
            beast.maxHealth += healthBuff
            this.initBeastBehaviorState(beastId);
        }
        
        return [...this.beasts.values()]; // 返回所有野兽对象的数组，便于现有代码兼容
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
    attackBeast(beastId, damage) {
        if (!this.beasts.has(beastId)) {
            return { success: false, message: '野兽不存在' };
        }
        
        const beast = this.beasts.get(beastId);
        
        // 如果野兽具有闪避能力且尚未闪避过第一次攻击
        if (beast.specialAbility === 'evade' && !beast.firstAttackEvaded) {
            beast.firstAttackEvaded = true; // 标记为已闪避
            console.log(`野兽 ${beastId}(${beast.type}) 闪避了攻击！`);
            return { 
                success: true, 
                damage: 0, 
                evaded: true,
                killed: false,
                beast: beast
            };
        }
        
        // 减少野兽血量
        beast.health -= damage;
        console.log(`攻击了野兽 ${beastId}(${beast.type})，造成 ${damage} 点伤害，剩余生命：${beast.health}/${beast.maxHealth}`);
        
        // 检查野兽是否死亡
        if (beast.health <= 0) {
            // 移除野兽
            this.beasts.delete(beastId);
            console.log(`野兽 ${beastId}(${beast.type}) 被击败了！`);
            
            // 如果野兽数量为0，守卫模式结束
            if (this.beasts.size === 0) {
                this.guarding = false;
                console.log(`所有野兽都被击败了，守卫模式即将结束`);
            }
            
            return { 
                success: true, 
                damage: damage, 
                killed: true,
                beast: beast
            };
        }
        
        return { 
            success: true, 
            damage: damage, 
            killed: false,
            beast: beast
        };
    }
    
    // 野兽攻击地块
    beastAttackTile(beastId, tileIndex) {
        if (!this.beasts.has(beastId) || tileIndex < 0 || tileIndex >= this.tiles.length) {
            return {
                damage: 0,
                criticalHit: false,
                killed: false
            };
        }
        
        const beast = this.beasts.get(beastId);
        const tile = this.tiles[tileIndex];
        
        // 如果野兽被困住，不能攻击
        if (beast.trapped) {
            console.log(`野兽 ${beastId}(${beast.type}) 被困住了，无法攻击`);
            return {
                damage: 0,
                criticalHit: false,
                killed: false
            };
        }
        
        // 随机产生8%的闪避概率（降低闪避率，从10%降到8%）
        if (Math.random() < 0.08) {
            console.log(`地块 ${tileIndex} 闪避了野兽 ${beastId}(${beast.type}) 的攻击！`);
            return {
                damage: 0,
                criticalHit: false,
                killed: false,
                dodged: true
            };
        }
        
        let damage = beast.attackPower;
        
        // 随机产生暴击伤害（提高暴击概率和伤害，从20%概率提高到25%，从1.5倍提高到1.8倍）
        const criticalHit = Math.random() < 0.25;
        if (criticalHit) {
            damage = Math.ceil(damage * 1.8); // 向上取整暴击伤害
        }
        
        // 应用防御增益
        if (this.defenseBoostActive) {
            damage = Math.max(1, Math.ceil(damage * (1 - this.defenseBoostValue))); // 向上取整
        }
        
        // 如果有看门狗激活，减少伤害
        if (this.activePet === '看门狗') {
            // 使用基于等级的看门狗防御效果
            damage = this.applyDogDefenseEffect(damage);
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
        
        // 检查是否是空地，空地不能被攻击
        if (tile.type === TILE_TYPES.EMPTY) {
            return { 
                success: false, 
                message: '空地不能被攻击',
                damage: 0,
                destroyed: false 
            };
        }
        
        // 减少地块健康值
        tile.health -= damage;
        
        // 检查地块是否被摧毁
        if (tile.health <= 0) {
            // 根据不同类型的地块，执行不同的摧毁逻辑
            
            // 当野兽破坏地块时，需要处理不同的情况
            switch(tile.type) {
                case TILE_TYPES.WEED:
                    // 如果是杂草，检查是否有隐藏物品
                    if (tile.item) {
                        // 将地块变为物品类型
                        tile.type = TILE_TYPES.ITEM;
                        return { 
                            success: true, 
                            damage: damage,
                            criticalHit: criticalHit,
                            destroyedType: 'weed',
                            revealedItem: tile.item,
                            destroyed: true 
                        };
                    } else {
                        // 没有隐藏物品，变为空地
                        tile.type = TILE_TYPES.EMPTY;
                        tile.health = 0;
                        tile.maxHealth = 0;
                        tile.item = null;
                        return { 
                            success: true, 
                            damage: damage,
                            criticalHit: criticalHit,
                            destroyedType: 'weed',
                            destroyed: true 
                        };
                    }
                    
                case TILE_TYPES.CROP:
                    // 如果是作物，破坏作物
                    if (tile.crop) {
                        const cropQuality = tile.crop.quality;
                        tile.type = TILE_TYPES.EMPTY;
                        tile.health = 0;
                        tile.maxHealth = 0;
                        tile.crop = null;
                        this.activeCrops--;
                        return { 
                            success: true, 
                            damage: damage,
                            criticalHit: criticalHit,
                            destroyedType: 'crop',
                            cropQuality: cropQuality,
                            destroyed: true 
                        };
                    }
                    break;
                    
                case TILE_TYPES.ITEM:
                    // 如果是物品，移除物品
                    const itemName = tile.item ? tile.item.name : 'unknown';
                    tile.type = TILE_TYPES.EMPTY;
                    tile.health = 0;
                    tile.maxHealth = 0;
                    tile.item = null;
                    return { 
                        success: true, 
                        damage: damage,
                        criticalHit: criticalHit,
                        destroyedType: 'item',
                        itemName: itemName,
                        destroyed: true 
                    };
                    
                case TILE_TYPES.PET:
                    // 如果是宠物，移除宠物
                    const petType = tile.pet ? tile.pet.type : 'unknown';
                    tile.type = TILE_TYPES.EMPTY;
                    tile.health = 0;
                    tile.maxHealth = 0;
                    tile.pet = null;
                    return { 
                        success: true, 
                        damage: damage,
                        criticalHit: criticalHit,
                        destroyedType: 'pet',
                        petType: petType,
                        destroyed: true 
                    };
            }
        }
        
        return { 
            success: true, 
            damage: damage,
            criticalHit: criticalHit,
            destroyed: false 
        };
    }
    
    // 获取地块的攻击力（基于地块类型和槽位等级）
    getTileAttackPower(tileIndex) {
        if (tileIndex >= 0 && tileIndex < this.tiles.length) {
            const tile = this.tiles[tileIndex];
            
            // 空地和杂草没有攻击力
            if (tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) {
                return 0;
            }
            
            // 获取槽位等级
            const slotLevel = this.slots[tileIndex].level || 1;
            
            // 根据地块类型和槽位等级计算攻击力
            if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                // 作物和果实：初始1级攻击力1。降低增长率，每次升级攻击力+0.5
                return Math.floor(1 + (slotLevel - 1) * 0.5);
            } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                // 物品地块
                if (tile.item.name === '水壶' || tile.item.name === '宠物' || 
                    tile.item.name === '遗物' || tile.item.name === '种子') {
                    // 水壶, 宠物, 遗物, 种子：初始1级攻击力1。降低增长率，每次升级攻击力+0.5
                    return Math.floor(1 + (slotLevel - 1) * 0.5);
                } else if (tile.item.name === '炸弹') {
                    // 炸弹攻击力略高一些，但也降低增长率
                    return Math.floor(2 + (slotLevel - 1) * 0.7);
                }
            }
            
            // 默认攻击力
            return tile.attackPower;
        }
        
        return 0;
    }
    
    // 增加地块经验并检查升级
    addTileExp(tileIndex, expAmount) {
        if (tileIndex >= 0 && tileIndex < this.slots.length) {
            // 如果是遗物地块，不增加经验
            if (this.tiles[tileIndex].type === TILE_TYPES.ITEM && 
                this.tiles[tileIndex].item && 
                this.tiles[tileIndex].item.name === '遗物') {
                return { levelUp: false };
            }
            
            // 获取槽位对象
            const slot = this.slots[tileIndex];
            
            // 增加经验
            slot.exp = slot.exp || 0;
            slot.exp += expAmount;
            
            // 检查是否可以升级
            const requiredExp = slot.level * 15; // 每级需要15点经验
            if (slot.exp >= requiredExp) {
                // 确保level属性存在
                slot.level = slot.level || 1;
                slot.level++;
                slot.exp -= requiredExp;
                
                // 获取当前地块
                const tile = this.tiles[tileIndex];
                
                // 根据地块类型更新血量和攻击力
                if (tile.type === TILE_TYPES.GROWING_CROP || tile.type === TILE_TYPES.MATURE_CROP) {
                    // 作物和果实：每次升级血量提升更多，但攻击力提升减少
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.health = Math.min(tile.health + 50, tile.maxHealth);
                    tile.attackPower = tile.attackPower || 1;
                    // 降低攻击力增长，每次升级只增加0.5点
                    if (slot.level % 2 === 0) {
                        tile.attackPower += 0.5;
                    }
                } else if (tile.type === TILE_TYPES.ITEM && tile.item) {
                    // 根据物品类型不同设置不同的提升
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.attackPower = tile.attackPower || 1;
                    
                    if (tile.item.name === '炸弹') {
                        tile.health = Math.min(tile.health + 15, tile.maxHealth);
                        // 炸弹攻击力略高，每次增加0.7
                        tile.attackPower += 0.7;
                    } else if (tile.item.name === '宠物') {
                        tile.health = Math.min(tile.health + 25, tile.maxHealth);
                        // 宠物每2级增加0.5攻击力
                        if (slot.level % 2 === 0) {
                            tile.attackPower += 0.5;
                        }
                    } else if (tile.item.name === '种子' || tile.item.name === '水壶') {
                        tile.health = Math.min(tile.health + 10, tile.maxHealth);
                        // 种子和水壶每2级增加0.5攻击力
                        if (slot.level % 2 === 0) {
                            tile.attackPower += 0.5;
                        }
                    }
                } else if (tile.type === TILE_TYPES.WEED) {
                    // 杂草：更新血量
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.health = Math.min(tile.health + 10, tile.maxHealth);
                } else if (tile.type === TILE_TYPES.EMPTY) {
                    // 空地：更新血量
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.health = Math.min(tile.health + 5, tile.maxHealth);
                }
                
                return { levelUp: true, newLevel: slot.level };
            }
            
            return { levelUp: false };
        }
        
        return { error: '无效的地块索引' };
    }
    
    // 计算地块基于等级的健康值（用于初始化和重置）
    calculateTileHealth(tileIndex) {
        if (tileIndex < 0 || tileIndex >= this.tiles.length) {
            return 0;
        }
        
        const tile = this.tiles[tileIndex];
        // 基础血量
        let baseHealth = 0;
        
        // 获取槽位等级
        const slotLevel = this.slots[tileIndex].level || 1;
        
        // 根据等级计算额外血量（每级增加50点）
        const levelBonus = (slotLevel - 1) * 50;
        
        switch (tile.type) {
            case TILE_TYPES.WEED:
                baseHealth = 100; // 杂草基础血量
                return baseHealth + levelBonus; // 每级增加50点
                
            case TILE_TYPES.EMPTY:
                return 0; // 空地没有血量
                
            case TILE_TYPES.GROWING_CROP:
            case TILE_TYPES.MATURE_CROP:
                if (tile.crop) {
                    // 使用作物品质计算基础血量
                    baseHealth = tile.crop.quality * 50;
                    return baseHealth + levelBonus; // 每级增加50点
                }
                return 0;
                
            case TILE_TYPES.ITEM:
                if (tile.item) {
                    switch (tile.item.name) {
                        case '种子':
                            baseHealth = 150;
                            return baseHealth + levelBonus;
                            
                        case '宠物':
                            baseHealth = 200;
                            return baseHealth + levelBonus;
                            
                        case '炸弹':
                            baseHealth = 150;
                            return baseHealth + levelBonus;
                            
                        case '水壶':
                            baseHealth = 150;
                            return baseHealth + levelBonus;
                            
                        case '遗物':
                            baseHealth = 100;
                            return baseHealth + levelBonus;
                            
                        default:
                            return 50 + levelBonus;
                    }
                }
                return 0;
                
            default:
                return 0;
        }
    }
    
    // 获取守卫状态
    getGuardingStatus() {
        return {
            guarding: this.guarding,
            level: this.level,
            beasts: this.beasts.size
        };
    }

    // 处理野兽被陷阱困住
    trapBeast(beastId) {
        if (!this.beasts.has(beastId)) {
            return { success: false, message: '野兽不存在' };
        }
        
        const beast = this.beasts.get(beastId);
        
        // 设置野兽为被困住状态
        beast.trapped = true;
        beast.trapDuration = 5; // 困住5秒
        
        return { 
            success: true, 
            message: `${beast.type}被困住了！`,
            beast: beast
        };
    }

    // 处理野兽被困状态
    updateTrappedBeasts() {
        for (const [beastId, beast] of this.beasts) {
            if (beast.trapped && beast.trapDuration) {
                beast.trapDuration--;
                
                // 如果陷阱持续时间结束，解除困住状态
                if (beast.trapDuration <= 0) {
                    beast.trapped = false;
                    beast.trapDuration = 0;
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

    // 生成基于价值的地图，帮助野兽识别高价值目标
    generateValueMap() {
        // 只有在守卫模式下才需要生成价值地图
        if (!this.guarding) return null;
        
        // 每秒最多更新一次价值地图，优化性能
        const now = Date.now();
        if (this.valueTileMap && now - this.lastValueMapUpdate < 1000) {
            return this.valueTileMap;
        }
        
        this.lastValueMapUpdate = now;
        this.valueTileMap = Array(100).fill(0);
        
        // 遍历农场所有地块计算价值
        for (let i = 0; i < this.tiles.length; i++) {
            const tile = this.tiles[i];
            let value = 0;
            
            // 跳过空地和杂草
            if (tile.type === TILE_TYPES.EMPTY || tile.type === TILE_TYPES.WEED) {
                continue;
            }
            
            // 跳过遗物
            if (tile.type === TILE_TYPES.ITEM && tile.item && tile.item.name === '遗物') {
                continue;
            }
            
            // 获取槽位等级
            const slotLevel = this.slots[i].level || 1;
            
            // 根据地块类型和内容设置价值
            switch(tile.type) {
                case TILE_TYPES.CROP:
                    if (tile.crop) {
                        // 生长中的作物价值与生长进度成正比
                        const growthProgress = tile.crop.getGrowthProgress();
                        // 成熟的作物价值较高
                        if (growthProgress >= 100) {
                            value = (50 + tile.crop.quality * 10) * slotLevel; // 成熟作物，基础值为50+质量*10
                        } else {
                            value = (20 + growthProgress * 0.3) * slotLevel; // 生长中作物，基础值为20+进度*0.3
                        }
                    }
                    break;
                    
                case TILE_TYPES.ITEM:
                    if (tile.item) {
                        if (tile.item.name === '种子') {
                            value = (15 + (tile.item.quality || 1) * 5) * slotLevel; // 种子，基础值为15+质量*5
                        } else if (tile.item.name === '水壶') {
                            value = 25 * slotLevel; // 水壶，基础值为25
                        } else if (tile.item.name === '炸弹') {
                            value = 20 * slotLevel; // 炸弹，基础值为20
                        } else if (tile.item.name === '宠物') {
                            value = 40 * slotLevel; // 宠物，基础值为40
                        }
                    }
                    break;
                    
                case TILE_TYPES.PET:
                    if (tile.pet) {
                        value = 35 * slotLevel; // 宠物，基础值为35
                    }
                    break;
            }
            
            // 设置价值到地图
            this.valueTileMap[i] = value;
        }
        
        return this.valueTileMap;
    }
    
    // 初始化野兽的行为状态（在创建野兽时调用）
    initBeastBehaviorState(beastId) {
        // 初始化为探索阶段
        this.beastBehaviorStates[beastId] = {
            state: 'exploring', // 探索、锁定、攻击三种状态
            targetTile: null,   // 当前目标地块
            lockTime: 0,        // 锁定目标的时间
            attackCount: 0,     // 已进行的攻击次数
            maxAttackCount: 0,  // 最大攻击次数
            lastStateChange: Date.now() // 上次状态变更时间
        };
        
        // 根据不同野兽类型设置最大攻击次数和目标偏好
        const beast = this.beasts.get(beastId);
        switch(beast.type) {
            case '田鼠':
                this.beastBehaviorStates[beastId].maxAttackCount = 1; // 单次攻击
                this.beastBehaviorStates[beastId].targetPreference = 'seed'; // 优先攻击种子
                break;
            case '野兔':
                this.beastBehaviorStates[beastId].maxAttackCount = 2; // 两次攻击
                this.beastBehaviorStates[beastId].targetPreference = 'growing_crop'; // 优先攻击生长中的作物
                this.beastBehaviorStates[beastId].jumpCooldown = 0; // 跳跃冷却时间
                break;
            case '狐狸':
                this.beastBehaviorStates[beastId].maxAttackCount = 2; // 两次攻击
                this.beastBehaviorStates[beastId].targetPreference = 'mature_crop'; // 优先攻击果实
                break;
            case '野猪':
                this.beastBehaviorStates[beastId].maxAttackCount = 3; // 三次攻击
                this.beastBehaviorStates[beastId].chargeCooldown = 0; // 冲锋冷却
                break;
            case '狼':
                this.beastBehaviorStates[beastId].maxAttackCount = 2; // 两次攻击
                this.beastBehaviorStates[beastId].howlCooldown = 0; // 嚎叫冷却
                break;
            case '蛇':
                this.beastBehaviorStates[beastId].maxAttackCount = 2; // 两次攻击
                this.beastBehaviorStates[beastId].poisonCooldown = 0; // 毒液冷却
                break;
            case '熊':
                this.beastBehaviorStates[beastId].maxAttackCount = 4; // 四次攻击
                this.beastBehaviorStates[beastId].rageCooldown = 0; // 狂暴冷却
                break;
        }
    }
    
    // 更新野兽行为状态
    updateBeastBehaviorState(beastId) {
        if (!this.beasts.has(beastId) || !this.beastBehaviorStates[beastId]) {
            return;
        }
        
        const beast = this.beasts.get(beastId);
        const behaviorState = this.beastBehaviorStates[beastId];
        
        // 如果野兽被困住，不更新行为
        if (beast.trapped) {
            return;
        }
        
        const now = Date.now();
        
        // 根据当前状态更新行为
        switch(behaviorState.state) {
            case 'exploring':
                // 探索状态下，每3秒尝试寻找一次新目标
                if (now - behaviorState.lastStateChange >= 3000) {
                    const valueMap = this.generateValueMap();
                    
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
                    const targetTile = this.tiles[behaviorState.targetTile];
                    
                    // 如果目标地块变为空地或杂草，或者被完全破坏，取消锁定
                    if (targetTile.type === TILE_TYPES.EMPTY || 
                        targetTile.health <= 0) {
                        behaviorState.state = 'exploring';
                        behaviorState.targetTile = null;
                        behaviorState.lastStateChange = now;
                        return;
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
                    this.tiles[behaviorState.targetTile].type === TILE_TYPES.EMPTY || 
                    this.tiles[behaviorState.targetTile].health <= 0) {
                    behaviorState.state = 'exploring';
                    behaviorState.targetTile = null;
                    behaviorState.lastStateChange = now;
                    return;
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
    }
    
    // 获取野兽下一步应该移动的方向（基于当前行为状态）
    getBeastNextMove(beastId) {
        if (!this.beasts.has(beastId) || !this.beastBehaviorStates[beastId]) {
            return null;
        }
        
        const beast = this.beasts.get(beastId);
        const behaviorState = this.beastBehaviorStates[beastId];
        
        // 如果野兽被困住，不能移动
        if (beast.trapped) {
            return { action: 'trapped' };
        }
        
        // 更新野兽行为状态
        this.updateBeastBehaviorState(beastId);
        
        // 根据当前状态决定行动
        switch(behaviorState.state) {
            case 'exploring':
                // 探索状态，随机移动
                return this.getRandomMove(beast.position);
                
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
                        
                        for (const [id, otherBeast] of this.beasts) {
                            if (id !== beastId && otherBeast.currentTileIndex === targetIndex) {
                                targetHasBeast = true;
                                break;
                            }
                        }
                        
                        // 如果目标位置没有其他野兽，移动
                        if (!targetHasBeast) {
                            return {
                                action: 'move',
                                position: { row: moveRow, col: moveCol },
                                index: moveRow * 10 + moveCol
                            };
                        } else {
                            // 如果有其他野兽，进行随机移动
                            return this.getRandomMove(beast.position);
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
                    return this.getRandomMove(beast.position);
                }
                
            case 'attacking':
                // 攻击状态，攻击目标
                if (behaviorState.targetTile !== null && 
                    this.tiles[behaviorState.targetTile].type !== TILE_TYPES.EMPTY && 
                    this.tiles[behaviorState.targetTile].health > 0) {
                    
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
                    return this.getRandomMove(beast.position);
                }
        }
        
        // 默认随机移动
        return this.getRandomMove(beast.position);
    }
    
    // 获取随机移动方向
    getRandomMove(position) {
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
        
        return { row: newRow, col: newCol };
    }

    // 随机清理一个杂草（兔子效果）
    clearRandomWeed() {
        // 获取兔子级别的增强系数 
        // 这个函数调用将在Game类中被替换为正确的值
        const rabbitLevel = this.getActivePetLevel(); 
        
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
            
            // 根据等级，有几率清理额外的杂草
            const extraChance = Math.min(0.5, (rabbitLevel - 1) * 0.1); // 每级增加10%几率，最高50%
            if (rabbitLevel > 1 && Math.random() < extraChance && weedTiles.length > 1) {
                // 找到另一个随机杂草进行清理
                const remainingWeedTiles = weedTiles.filter(item => item.index !== randomWeedTile.index);
                if (remainingWeedTiles.length > 0) {
                    const extraWeedTile = remainingWeedTiles[Math.floor(Math.random() * remainingWeedTiles.length)];
                    this.clearTile(extraWeedTile.index);
                }
            }
            
            return { success: true, index: randomWeedTile.index };
        } else {
            return { success: false, reason: '没有杂草可清理' };
        }
    }
    
    // 提高所有作物生长速度（小鸡效果）
    boostAllCropsGrowth() {
        // 获取小鸡级别的增强系数
        // 这个函数调用将在Game类中被替换为正确的值
        const chickenLevel = this.getActivePetLevel(); 
        
        // 基础增长速度提升20%，每级额外增加4%，最高可达60%提升（10级）
        const growthRateBoost = 1.2 + Math.min(0.4, (chickenLevel - 1) * 0.04);
        
        for (let i = 0; i < this.tiles.length; i++) {
            const tile = this.tiles[i];
            if (tile.type === TILE_TYPES.GROWING_CROP && tile.crop) {
                // 增加生长速度
                tile.crop.growthRate = growthRateBoost;
            }
        }
    }

    // 击退野兽时判断是否应用看门狗减伤效果
    applyDogDefenseEffect(damage) {
        // 宠物等级越高，防御效果越好
        const dogLevel = this.getActivePetLevel();
        const defenseRatio = 0.7 - ((dogLevel - 1) * 0.05); // 每级提升5%防御效果
        
        // 确保防御比例不会低于30%（即减少最多70%的伤害）
        const finalDefenseRatio = Math.max(0.3, defenseRatio);
        
        // 向上取整，确保没有小数伤害
        return Math.ceil(Math.max(1, damage * finalDefenseRatio));
    }
}

export class Crop {
    constructor(quality, slotLevel = 1) {
        this.quality = quality; // 种子品质 1-10
        this.slotLevel = slotLevel; // 槽位等级
        // 基础血量为品质 × 50，每级额外增加50点
        this.totalHealth = (quality * 50) + ((slotLevel - 1) * 50);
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
        // 正在生长中的作物最低血量为1，确保不会被完全摧毁
        if (!this.isMature) {
            this.currentHealth = Math.max(0, this.currentHealth - damage);
        } else {
            // 成熟作物可以被完全摧毁
            this.currentHealth = Math.max(0, this.currentHealth - damage);
            
            // 如果血量为0，则作物不再成熟
            if (this.currentHealth <= 0) {
                this.isMature = false;
            }
        }
    }
} 