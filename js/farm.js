import { TILE_TYPES, ITEM_ICONS } from "./constants.js";
import { Crop } from "./crop.js"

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
            this.tiles[index].attackPower = 0; // 非作物地块不具备攻击力
            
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
            this.tiles[index].attackPower = 0; // 非作物地块不具备攻击力
            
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
            this.tiles[index].attackPower = 0; // 非作物地块不具备攻击力
            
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
            this.tiles[index].attackPower = 0; // 非作物地块不具备攻击力
            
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
                if (item.name === '炸弹' || item.name === '宠物' || 
                    item.name === '种子' || item.name === '水壶' || 
                    item.name === '遗物') {
                    // 非作物地块不具备攻击力
                    this.tiles[index].attackPower = 0;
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
    }
    
    // 根据当前层级创建野兽
    createBeasts() {
    }
    
    // 获取随机边缘位置（用于野兽出现的位置）
    getRandomEdgePosition() {
    }
    
    // 攻击野兽
    attackBeast(beastId, damage) {
    }
    
    // 野兽攻击地块
    beastAttackTile(beastId, tileIndex) {
    }
    
    // 获取地块的攻击力（基于地块类型和槽位等级）
    getTileAttackPower(tileIndex) {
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
                    tile.health = Math.min(tile.health + 15, tile.maxHealth);
                    // 非作物地块不增加攻击力
                    tile.attackPower = 0;
                } else if (tile.type === TILE_TYPES.WEED) {
                    // 杂草：更新血量
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.health = Math.min(tile.health + 10, tile.maxHealth);
                    // 非作物地块不增加攻击力
                    tile.attackPower = 0;
                } else if (tile.type === TILE_TYPES.EMPTY) {
                    // 空地：更新血量
                    tile.maxHealth = this.calculateTileHealth(tileIndex);
                    tile.health = Math.min(tile.health + 5, tile.maxHealth);
                    // 非作物地块不增加攻击力
                    tile.attackPower = 0;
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
    }
    
    // 获取野兽下一步应该移动的方向（基于当前行为状态）
    getBeastNextMove(beastId) {
    }
    
    // 获取随机移动方向
    getRandomMove(position) {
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
