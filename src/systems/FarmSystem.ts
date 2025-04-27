import { EventSystem } from './EventSystem';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { TileType, GameConfig, ItemIcon } from '../constants/GameConstants';
import { Stats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';

// 定义隐藏物品类型
export enum HiddenItemType {
    SPRING = 'spring', // 泉水
    BOMB = 'bomb',     // 炸弹
    RELIC = 'relic',   // 遗物
    EMPTY = 'empty'    // 空白
}

// 定义炸弹等级
export interface BombLevel {
    level: number;
    countdown: number;
    range: number;
    weight: number;
}

// 定义农民接口
export interface Farmer {
    id: string;
    status: 'idle' | 'working';
    targetTileIndex: number | null;
    workStartTime: number | null;
    workDuration: number | null;
}

/**
 * 农场系统类
 * 处理农场相关的所有逻辑，包括地块管理、种植、收获等
 */
export class FarmSystem {
    private eventSystem: EventSystem;
    private tiles: Tile[] = [];
    private farmers: Farmer[] = [];
    private farmLevel: number = 1;
    private seedCount: number = 20; // 初始种子数量
    private waterAmount: number = 100; // 初始水量
    private relicLevel: number = 1; // 遗物层级
    private bombLevels: BombLevel[] = [
        { level: 1, countdown: 1, range: 1, weight: 5 },
        { level: 2, countdown: 2, range: 2, weight: 4 },
        { level: 3, countdown: 3, range: 3, weight: 3 },
        { level: 4, countdown: 4, range: 4, weight: 2 },
        { level: 5, countdown: 5, range: 5, weight: 1 }
    ];

    constructor(eventSystem: EventSystem) {
        this.eventSystem = eventSystem;
        this.initFarmers();

        // 订阅事件
        this.eventSystem.on('update', this.update.bind(this));
    }

    /**
     * 初始化农场系统
     * @param gridSize 农场网格大小
     */
    public initialize(gridSize: number = 54): void { // 6x9的网格，共54个地块
        this.tiles = [];

        // 创建地块
        for (let i = 0; i < gridSize; i++) {
            const tile = new Tile(i);
            // 前9个地块解锁，设置为空白地块
            if (i < 9) {
                tile.isLocked = false;
                tile.type = TileType.EMPTY;
            }
            this.tiles.push(tile);
        }

        // 初始必然在某个杂草下生成一个遗物
        this.generateInitialRelic();

        this.eventSystem.emit('farm:initialized', this.tiles);
    }

    /**
     * 初始化农民
     */
    private initFarmers(): void {
        this.farmers = [];

        // 创建5个初始农民
        for (let i = 0; i < 5; i++) {
            this.farmers.push({
                id: uuidv4(),
                status: 'idle',
                targetTileIndex: null,
                workStartTime: null,
                workDuration: null
            });
        }
    }

    /**
     * 更新函数，每帧调用
     * @param deltaTime 时间增量（秒）
     */
    private update(deltaTime: number): void {
        // 更新所有地块
        this.tiles.forEach(tile => {
            tile.update(deltaTime);
        });

        // 更新农民状态
        this.updateFarmers();

        // 随机生成杂草
        this.randomGenerateWeed(deltaTime);

        // 更新炸弹倒计时
        this.updateBombs(deltaTime);
    }

    /**
     * 更新农民状态
     */
    private updateFarmers(): void {
        const currentTime = Date.now();

        this.farmers.forEach(farmer => {
            if (farmer.status === 'working' &&
                farmer.workStartTime !== null &&
                farmer.workDuration !== null &&
                farmer.targetTileIndex !== null) {

                // 检查是否工作完成
                if (currentTime - farmer.workStartTime >= farmer.workDuration) {
                    // 完成清理杂草
                    this.completeWeedClearing(farmer.targetTileIndex);

                    // 重置农民状态
                    farmer.status = 'idle';
                    farmer.targetTileIndex = null;
                    farmer.workStartTime = null;
                    farmer.workDuration = null;
                }
            }
        });
    }

    /**
     * 完成杂草清理
     * @param tileIndex 地块索引
     */
    private completeWeedClearing(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (tile && tile.type === TileType.WEED) {
            // 随机掉落种子
            const seedDropChance = 0.1 + (this.farmLevel - 1) * 0.01; // 基础10%几率，每级增加1%
            if (Math.random() < seedDropChance) {
                this.seedCount++;
                this.eventSystem.emit('farm:seed_obtained', { seeds: 1 });
            }

            // 随机生成特殊地块或变为空白
            this.generateRandomHiddenItem(tileIndex);
        }
    }

    /**
     * 生成随机隐藏物品
     * @param tileIndex 地块索引
     */
    private generateRandomHiddenItem(tileIndex: number): void {
        // 概率分配：泉水2%，炸弹10%，遗物2%，空白86%
        const rand = Math.random();

        if (rand < 0.02) {
            // 生成泉水
            this.generateSpring(tileIndex);
        } else if (rand < 0.12) {
            // 生成炸弹
            this.generateBomb(tileIndex);
        } else if (rand < 0.14) {
            // 生成遗物
            this.generateRelic(tileIndex);
        } else {
            // 变为空白地块
            this.clearTile(tileIndex);
        }
    }

    /**
     * 生成泉水
     * @param tileIndex 地块索引
     */
    private generateSpring(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (tile) {
            // 设置为物品地块
            tile.type = TileType.ITEM;
            tile.stats.health = 150 * this.farmLevel;
            tile.stats.maxHealth = 150 * this.farmLevel;

            // 设置泉水物品数据
            this.eventSystem.emit('farm:spring_generated', { tileIndex, level: this.farmLevel });
        }
    }

    /**
     * 生成炸弹
     * @param tileIndex 地块索引
     */
    private generateBomb(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (tile) {
            // 设置为物品地块
            tile.type = TileType.ITEM;
            tile.stats.health = 100;
            tile.stats.maxHealth = 100;

            // 选择炸弹等级
            const bombLevel = this.getRandomBombLevel();

            // 设置炸弹物品数据
            this.eventSystem.emit('farm:bomb_generated', { tileIndex, level: bombLevel.level, countdown: bombLevel.countdown, range: bombLevel.range });

            // 设置炸弹倒计时
            setTimeout(() => {
                this.explodeBomb(tileIndex, bombLevel.range);
            }, bombLevel.countdown * 1000);
        }
    }

    /**
     * 爆炸炸弹
     * @param tileIndex 炸弹所在地块索引
     * @param range 爆炸范围
     */
    private explodeBomb(tileIndex: number, range: number): void {
        // 获取十字形范围内的所有地块
        const affectedTiles = this.getCrossRangeTiles(tileIndex, range);

        // 清理范围内的杂草
        affectedTiles.forEach(index => {
            if (this.tiles[index] && this.tiles[index].type === TileType.WEED) {
                this.clearTile(index);
            }
        });

        // 变回空白地块
        this.clearTile(tileIndex);

        this.eventSystem.emit('farm:bomb_exploded', { tileIndex, affectedTiles });
    }

    /**
     * 获取十字形范围内的地块索引
     * @param centerIndex 中心地块索引
     * @param range 范围
     */
    private getCrossRangeTiles(centerIndex: number, range: number): number[] {
        const result: number[] = [centerIndex]; // 包含中心点
        const gridWidth = 6; // 农场宽度为6

        // 向上
        for (let i = 1; i <= range; i++) {
            const upIndex = centerIndex - gridWidth * i;
            if (upIndex >= 0) {
                result.push(upIndex);
            }
        }

        // 向下
        for (let i = 1; i <= range; i++) {
            const downIndex = centerIndex + gridWidth * i;
            if (downIndex < this.tiles.length) {
                result.push(downIndex);
            }
        }

        // 向左
        for (let i = 1; i <= range; i++) {
            const leftIndex = centerIndex - i;
            // 确保不会跨行
            if (leftIndex >= 0 && Math.floor(leftIndex / gridWidth) === Math.floor(centerIndex / gridWidth)) {
                result.push(leftIndex);
            }
        }

        // 向右
        for (let i = 1; i <= range; i++) {
            const rightIndex = centerIndex + i;
            // 确保不会跨行
            if (rightIndex < this.tiles.length && Math.floor(rightIndex / gridWidth) === Math.floor(centerIndex / gridWidth)) {
                result.push(rightIndex);
            }
        }

        return result;
    }

    /**
     * 随机获取炸弹等级
     */
    private getRandomBombLevel(): BombLevel {
        const totalWeight = this.bombLevels.reduce((sum, level) => sum + level.weight, 0);
        let random = Math.random() * totalWeight;

        for (const bombLevel of this.bombLevels) {
            random -= bombLevel.weight;
            if (random <= 0) {
                return bombLevel;
            }
        }

        return this.bombLevels[0]; // 默认返回1级炸弹
    }

    /**
     * 生成遗物
     * @param tileIndex 地块索引
     */
    private generateRelic(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (tile) {
            // 设置为物品地块
            tile.type = TileType.ITEM;
            tile.stats.health = 300 * this.relicLevel;
            tile.stats.maxHealth = 300 * this.relicLevel;
            tile.stats.attack = 5 * this.relicLevel;

            // 设置遗物数据
            this.eventSystem.emit('farm:relic_generated', { tileIndex, level: this.relicLevel });

            // 设置10秒倒计时
            setTimeout(() => {
                this.upgradeRelic(tileIndex);
            }, 10000);
        }
    }

    /**
     * 提升遗物层级
     * @param tileIndex 遗物所在地块索引
     */
    private upgradeRelic(tileIndex: number): void {
        this.relicLevel++;
        this.eventSystem.emit('farm:relic_upgraded', { tileIndex, level: this.relicLevel });

        // 生成Boss（在其他系统中处理）
        this.eventSystem.emit('boss:spawn', { level: this.relicLevel });
    }

    /**
     * 生成初始遗物
     */
    private generateInitialRelic(): void {
        // 随机选择一个地块位置
        let randomIndex = Math.floor(Math.random() * 9) + 9; // 从第10个地块开始选

        // 确保该地块是杂草地块
        const tile = this.tiles[randomIndex];
        if (tile) {
            tile.type = TileType.WEED;
            tile.stats.health = 50 + Math.floor(Math.random() * 151); // 50-200的随机血量
            tile.stats.maxHealth = tile.stats.health;
        }

        // 标记该地块是遗物地块（内部标记，不改变类型）
        this.eventSystem.emit('farm:initial_relic_marked', { tileIndex: randomIndex });
    }

    /**
     * 随机生成杂草
     * @param deltaTime 时间增量
     */
    private randomGenerateWeed(deltaTime: number): void {
        // 杂草生成概率
        const weedChance = 0.002 * deltaTime; // 每秒0.2%的概率

        // 随机尝试生成杂草
        if (Math.random() < weedChance) {
            // 找出可生成杂草的空白地块
            const emptyTiles = this.tiles.filter(tile =>
                !tile.isLocked && tile.type === TileType.EMPTY
            );

            // 如果有空白地块，随机选择一个生成杂草
            if (emptyTiles.length > 0) {
                const randomTile = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
                randomTile.type = TileType.WEED;
                randomTile.stats.health = 50 + Math.floor(Math.random() * 151); // 50-200的随机血量
                randomTile.stats.maxHealth = randomTile.stats.health;

                this.eventSystem.emit('farm:weed_generated', { tileIndex: randomTile.index });
            }
        }
    }

    /**
     * 更新炸弹倒计时
     * @param deltaTime 时间增量
     */
    private updateBombs(deltaTime: number): void {
        // 炸弹的倒计时在生成时已通过setTimeout设置，这里不需要额外更新
    }

    /**
     * 清理地块（变为空白）
     * @param tileIndex 地块索引
     */
    private clearTile(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (tile) {
            tile.clear();
            this.eventSystem.emit('farm:tile_cleared', { tileIndex });
        }
    }

    /**
     * 点击地块处理
     * @param tileIndex 地块索引
     */
    public handleTileClick(tileIndex: number): void {
        const tile = this.tiles[tileIndex];

        if (!tile || tile.isLocked) {
            return;
        }

        switch (tile.type) {
            case TileType.WEED:
                // 尝试分配农民清理杂草
                this.tryAssignFarmerToWeed(tileIndex);
                break;

            case TileType.EMPTY:
                // 尝试种植作物
                this.tryPlantCrop(tileIndex);
                break;

            case TileType.GROWING_CROP:
                // 尝试浇水
                this.tryWaterCrop(tileIndex);
                break;

            case TileType.MATURE_CROP:
                // 收获作物
                this.harvestCrop(tileIndex);
                break;

            case TileType.ITEM:
                // 特殊物品交互
                this.interactWithItem(tileIndex);
                break;
        }
    }

    /**
     * 尝试分配农民清理杂草
     * @param tileIndex 地块索引
     */
    private tryAssignFarmerToWeed(tileIndex: number): boolean {
        // 找一个空闲的农民
        const idleFarmer = this.farmers.find(farmer => farmer.status === 'idle');

        if (!idleFarmer) {
            this.eventSystem.emit('farm:no_idle_farmer', { message: "没有可用的农民" });
            return false;
        }

        const tile = this.tiles[tileIndex];
        if (!tile || tile.type !== TileType.WEED) {
            return false;
        }

        // 计算清理时间（与杂草血量成正比）
        const clearTime = tile.stats.health * 20; // 每点血量需要20毫秒

        // 分配农民
        idleFarmer.status = 'working';
        idleFarmer.targetTileIndex = tileIndex;
        idleFarmer.workStartTime = Date.now();
        idleFarmer.workDuration = clearTime;

        this.eventSystem.emit('farm:farmer_assigned', {
            farmerId: idleFarmer.id,
            tileIndex,
            duration: clearTime
        });

        return true;
    }

    /**
     * 尝试种植作物
     * @param tileIndex 地块索引
     */
    private tryPlantCrop(tileIndex: number): boolean {
        if (this.seedCount <= 0) {
            this.eventSystem.emit('farm:no_seeds', { message: "没有足够的种子" });
            return false;
        }

        const tile = this.tiles[tileIndex];
        if (!tile || tile.type !== TileType.EMPTY) {
            return false;
        }

        // 消耗种子
        this.seedCount--;

        // 创建新作物（默认品质为1，后续可以提升）
        const crop = new Crop(1, tile.level);

        // 种植作物
        const success = tile.plantCrop(crop);

        if (success) {
            this.eventSystem.emit('farm:crop_planted', {
                tileIndex,
                cropId: crop.id,
                quality: crop.quality,
                remainingSeeds: this.seedCount
            });
        }

        return success;
    }

    /**
     * 尝试浇水
     * @param tileIndex 地块索引
     */
    private tryWaterCrop(tileIndex: number): boolean {
        if (this.waterAmount <= 0) {
            this.eventSystem.emit('farm:no_water', { message: "没有足够的水" });
            return false;
        }

        const tile = this.tiles[tileIndex];
        if (!tile || tile.type !== TileType.GROWING_CROP || !tile.crop) {
            return false;
        }

        // 消耗水
        this.waterAmount--;

        // 浇水（默认使用普通水壶）
        const success = tile.waterCrop();

        if (success) {
            this.eventSystem.emit('farm:crop_watered', {
                tileIndex,
                cropId: tile.crop.id,
                remainingWater: this.waterAmount,
                growthProgress: tile.crop.getGrowthProgress()
            });
        }

        return success;
    }

    /**
     * 收获作物
     * @param tileIndex 地块索引
     */
    private harvestCrop(tileIndex: number): void {
        const tile = this.tiles[tileIndex];
        if (!tile || tile.type !== TileType.MATURE_CROP) {
            return;
        }

        // 收获作物
        const result = tile.harvestCrop();

        if (result.success) {
            // 增加地块经验
            const expGained = result.quality ? result.quality * 10 : 10;
            const leveledUp = tile.addExperience(expGained);

            this.eventSystem.emit('farm:crop_harvested', {
                tileIndex,
                quality: result.quality,
                expGained,
                leveledUp,
                tileLevel: tile.level,
                tileExp: tile.experience,
                tileExpToNext: tile.experienceToNextLevel
            });
        }
    }

    /**
     * 与特殊物品交互
     * @param tileIndex 地块索引
     */
    private interactWithItem(tileIndex: number): void {
        // 根据物品类型处理不同的交互逻辑
        // 这里需要知道具体是什么物品，可以通过其他属性判断
        // 由于这部分依赖于具体的实现，这里只是一个框架
        this.eventSystem.emit('farm:item_interaction', { tileIndex });
    }

    /**
     * 获取农场地块
     */
    public getTiles(): Tile[] {
        return this.tiles;
    }

    /**
     * 获取农民列表
     */
    public getFarmers(): Farmer[] {
        return this.farmers;
    }

    /**
     * 获取农场等级
     */
    public getFarmLevel(): number {
        return this.farmLevel;
    }

    /**
     * 提升农场等级
     */
    public upgradeFarmLevel(): void {
        this.farmLevel++;

        // 每升级解锁一定数量的地块
        this.unlockTiles(3); // 每级解锁3个地块

        this.eventSystem.emit('farm:level_up', { level: this.farmLevel });
    }

    /**
     * 解锁地块
     * @param count 解锁数量
     */
    private unlockTiles(count: number): void {
        let unlocked = 0;

        for (let i = 0; i < this.tiles.length && unlocked < count; i++) {
            if (this.tiles[i].isLocked) {
                this.tiles[i].isLocked = false;
                unlocked++;

                this.eventSystem.emit('farm:tile_unlocked', { tileIndex: i });
            }
        }
    }

    /**
     * 添加种子
     * @param amount 添加数量
     */
    public addSeeds(amount: number): void {
        this.seedCount += amount;
        this.eventSystem.emit('farm:seeds_added', {
            amount,
            total: this.seedCount
        });
    }

    /**
     * 添加水
     * @param amount 添加数量
     */
    public addWater(amount: number): void {
        this.waterAmount += amount;
        this.eventSystem.emit('farm:water_added', {
            amount,
            total: this.waterAmount
        });
    }
} 