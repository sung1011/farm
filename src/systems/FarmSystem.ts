import { EventSystem, GameEvents } from './EventSystem';
import { Tile } from '../entities/Tile';
import { Crop } from '../entities/Crop';
import { TileType, GameConfig, ItemIcon } from '../constants/GameConstants';
import { Stats } from '../types/index.d';
import { v4 as uuidv4 } from 'uuid';
import { ItemType, Item } from '../entities/Item';
import { GameState } from '../core/GameState';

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
 * 处理农场相关的业务逻辑，但不存储状态
 */
export class FarmSystem {
    private eventSystem: EventSystem;
    private gameState: GameState;

    constructor(eventSystem: EventSystem, gameState: GameState) {
        this.eventSystem = eventSystem;
        this.gameState = gameState;

        // 订阅事件
        this.eventSystem.on(GameEvents.UPDATE, this.update.bind(this));
    }

    /**
     * 初始化农场系统
     * @param gridSize 农场网格大小
     */
    public initialize(gridSize: number = 54): void { // 6x9的网格，共54个地块
        // GameState.initFarmTiles方法会初始化地块
        // 不需要在这里做任何事
        this.eventSystem.emit(GameEvents.FARM_INITIALIZED, this.gameState.tiles);
    }

    /**
     * 更新函数，每帧调用
     * @param deltaTime 时间增量（秒）
     */
    private update(deltaTime: number): void {
        // 现在GameState处理更新
        this.gameState.update(deltaTime);
    }

    /**
     * 点击地块处理
     * @param tileIndex 地块索引
     */
    public handleTileClick(tileIndex: number): void {
        const result = this.gameState.handleTileClick(tileIndex) as { 
            success: boolean; 
            message?: string; 
            action?: string;
            quality?: number;
        };
        
        if (!result.success) {
            // 处理失败情况
            switch (result.action) {
                case "no_farmer":
                    this.eventSystem.emit(GameEvents.FARM_NO_IDLE_FARMER, { message: result.message });
                    break;
                case "no_seeds":
                    this.eventSystem.emit(GameEvents.FARM_NO_SEEDS, { message: result.message });
                    break;
                case "no_water":
                    this.eventSystem.emit(GameEvents.FARM_NO_WATER, { message: result.message });
                    break;
                default:
                    console.error(result.message);
            }
            return;
        }
        
        // 处理成功情况，发出相应事件
        switch (result.action) {
            case "weed_clearing_started":
                this.eventSystem.emit(GameEvents.FARM_FARMER_ASSIGNED, {
                    farmerId: "some-id", // 实际上应该从GameState获取分配的农民ID
                    tileIndex,
                    duration: 1000 // 实际上应该从GameState获取持续时间
                });
                break;
                
            case "crop_planted":
                this.eventSystem.emit(GameEvents.FARM_CROP_PLANTED, {
                    tileIndex,
                    cropId: "some-id", // 实际上应该从GameState获取作物ID
                    quality: 1,
                    remainingSeeds: this.gameState.seedCount
                });
                break;
                
            case "crop_watered":
                this.eventSystem.emit(GameEvents.FARM_CROP_WATERED, {
                    tileIndex,
                    remainingWater: this.gameState.waterAmount,
                    growthProgress: this.gameState.tiles[tileIndex].crop?.getGrowthProgress() || 0
                });
                break;
                
            case "crop_harvested":
                this.eventSystem.emit(GameEvents.FARM_CROP_HARVESTED, {
                    tileIndex,
                    quality: result.quality || 1
                });
                break;
                
            case "spring_collected":
                this.eventSystem.emit(GameEvents.FARM_SPRING_COLLECTED, {
                    tileIndex,
                    waterAmount: 10, // 实际上应该从GameState获取水量
                    totalWater: this.gameState.waterAmount
                });
                break;
                
            case "bomb_interaction":
                this.eventSystem.emit(GameEvents.FARM_BOMB_INTERACTION, {
                    tileIndex,
                    message: result.message
                });
                break;
                
            case "relic_upgraded":
                this.eventSystem.emit(GameEvents.FARM_RELIC_UPGRADED, {
                    tileIndex,
                    level: this.gameState.relicLevel
                });
                break;
                
            case "item_interaction":
                this.eventSystem.emit(GameEvents.FARM_ITEM_INTERACTION, {
                    tileIndex,
                    itemType: this.gameState.tiles[tileIndex].item?.type || "unknown"
                });
                break;
                
            default:
                console.log(`未处理的操作类型: ${result.action}`);
        }
    }

    /**
     * 设置导弹爆炸
     * @param tileIndex 炸弹所在地块索引 
     * @param range 爆炸范围
     */
    public explodeBomb(tileIndex: number, range: number): void {
        // 获取十字形范围内的所有地块
        const affectedTiles = this.getCrossRangeTiles(tileIndex, range);

        // 清理范围内的杂草
        affectedTiles.forEach(index => {
            if (index >= 0 && index < this.gameState.tiles.length && 
                this.gameState.tiles[index].type === TileType.WEED) {
                this.gameState.clearTile(index);
            }
        });

        // 变回空白地块
        this.gameState.clearTile(tileIndex);

        this.eventSystem.emit(GameEvents.FARM_BOMB_EXPLODED, { tileIndex, affectedTiles });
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
            if (downIndex < this.gameState.tiles.length) {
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
            if (rightIndex < this.gameState.tiles.length && Math.floor(rightIndex / gridWidth) === Math.floor(centerIndex / gridWidth)) {
                result.push(rightIndex);
            }
        }

        return result;
    }

    /**
     * 添加种子
     * @param amount 添加数量
     */
    public addSeeds(amount: number): void {
        this.gameState.seedCount += amount;
        this.eventSystem.emit(GameEvents.FARM_SEEDS_ADDED, {
            amount,
            total: this.gameState.seedCount
        });
    }

    /**
     * 添加水
     * @param amount 添加数量
     */
    public addWater(amount: number): void {
        this.gameState.waterAmount += amount;
        this.gameState.water = Math.min(this.gameState.water + amount, this.gameState.maxMana);
        this.eventSystem.emit(GameEvents.FARM_WATER_ADDED, {
            amount,
            total: this.gameState.waterAmount
        });
    }
} 