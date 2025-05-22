import { EventSystem } from './EventSystem';
import { GameState } from '../core/GameState';
import { GameStore } from '../core/GameStore';
import { Beast } from '../entities/Beast';
import { TileType, BeastType } from '../constants/GameConstants';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { Tile } from '../entities/Tile';
import { BeastAttackRangeHelper } from '../utils/BeastAttackRangeHelper';

/**
 * 野兽系统
 * 负责管理野兽的生成、放置、移动和攻击等逻辑
 */
export class BeastSystem {
  private gameState: GameState;
  private eventSystem: EventSystem;
  private store: GameStore;
  private selectedSpawnPositions: Map<string, number> = new Map(); // 存储野兽类型和对应的出场位置

  /**
   * 构造函数
   * @param gameState 游戏状态
   * @param eventSystem 事件系统
   * @param store 游戏数据存储
   */
  constructor(gameState: GameState, eventSystem: EventSystem, store: GameStore) {
    this.gameState = gameState;
    this.eventSystem = eventSystem;
    this.store = store;

    // 初始化事件监听
    this.setupEventListeners();
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听野兽入场事件
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: any) => {
      console.log('BeastSystem: 野兽入场事件触发');

      // 检查野兽是否已经有地块引用
      const state = this.store.getState();
      if (state && state.tiles && data.beast) {
        const hasTileReference = state.tiles.some((tile: Tile) =>
          tile.beast && tile.beast.id === data.beast.id
        );

        if (!hasTileReference) {
          // 检查野兽是否已经在场内列表中
          const isInside = this.gameState.insideBeasts.some(b => b.id === data.beast.id);

          if (!isInside) {
            console.log(`BeastSystem: 野兽${data.beast.id}没有地块引用，尝试放置到预选位置`);
            this.placeBeastOnFarm(data.beast);
          } else {
            console.log(`BeastSystem: 野兽${data.beast.id}已经在场内列表中，但没有地块引用，可能是重复触发事件`);
          }
        } else {
          console.log(`BeastSystem: 野兽${data.beast.id}已经有地块引用，无需重复放置`);
        }
      }
    });

    // 监听野兽生成事件
    this.eventSystem.on(BattleEvents.BEAST_SPAWNED, (data: any) => {
      console.log('BeastSystem: 野兽生成事件触发');
      // 将野兽添加到场外野兽列表
      if (data.beast) {
        this.addOutsideBeast(data.beast);
      }
    });

    // 监听野兽退场事件
    this.eventSystem.on(BattleEvents.BEAST_EXITED, (data: any) => {
      console.log('BeastSystem: 野兽退场事件触发');
      if (data.beast) {
        this.removeBeastFromFarm(data.beast);
      }
    });

    // 监听野兽被击败事件
    this.eventSystem.on(BattleEvents.BEAST_DEFEATED, (data: any) => {
      console.log('BeastSystem: 野兽被击败事件触发');
      if (data.beast) {
        this.handleBeastDefeated(data.beast);
      }
    });

    // 监听野兽放置需求事件
    this.eventSystem.on(BattleEvents.BEAST_PLACEMENT_NEEDED, (data: any) => {
      console.log('BeastSystem: 野兽放置需求事件触发');
    });

    // 监听野兽出场位置选择事件
    this.eventSystem.on('beast:spawn_position_selected', (data: { beastType: BeastType, positionIndex: number }) => {
      console.log(`BeastSystem: 接收到野兽出场位置选择事件，类型=${data.beastType}，位置=${data.positionIndex}`);
      // 保存野兽类型对应的出场位置
      this.selectedSpawnPositions.set(data.beastType, data.positionIndex);
      console.log(`BeastSystem: 已保存野兽类型${data.beastType}的出场位置${data.positionIndex}`);
      console.log(`BeastSystem: 当前保存的所有出场位置:`, Array.from(this.selectedSpawnPositions.entries()));
    });
  }

  /**
   * 将野兽放置到农场中，优先使用预选位置，如果没有预选位置则使用随机位置
   * @param beast 要放置的野兽
   * @returns 是否成功放置
   */
  public placeBeastOnFarm(beast: Beast): boolean {
    console.log(`BeastSystem: 开始放置野兽，类型=${beast.type}，ID=${beast.id}`);
    console.log(`BeastSystem: 当前保存的所有出场位置:`, Array.from(this.selectedSpawnPositions.entries()));

    // 检查野兽是否已经在场内
    const insideBeasts = this.gameState.insideBeasts || [];
    const isAlreadyInside = insideBeasts.some(b => b.id === beast.id);

    if (isAlreadyInside) {
      console.warn(`BeastSystem: 野兽${beast.id}已经在场内，不能重复放置`);
      return false;
    }

    // 检查是否有地块已经引用了这个野兽
    const hasTileReference = this.gameState.tiles.some(tile =>
      tile.beast && tile.beast.id === beast.id
    );

    if (hasTileReference) {
      console.warn(`BeastSystem: 已有地块引用了野兽${beast.id}，不能重复放置`);
      return false;
    }

    // 找出空地块
    const emptyTiles = this.gameState.tiles.filter(tile =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (emptyTiles.length === 0) {
      console.error('BeastSystem: 没有可用的空白地块来放置野兽');
      return false;
    }

    // 获取农场尺寸
    const { rows, cols } = this.gameState.farmSize;

    // 尝试获取预选的出场位置
    let targetTileIndex: number | null = null;

    // 如果有为该类型野兽预选的位置，优先使用
    if (this.selectedSpawnPositions.has(beast.type)) {
      targetTileIndex = this.selectedSpawnPositions.get(beast.type)!;
      console.log(`BeastSystem: 使用预选位置 ${targetTileIndex} 放置野兽 ${beast.type}`);
    } else {
      // 如果没有预选位置，使用随机位置，但确保攻击范围不会越界
      const validPositions = this.findValidPositionsForBeast(beast.type, emptyTiles);

      if (validPositions.length > 0) {
        // 随机选择一个有效位置
        const randomIndex = Math.floor(Math.random() * validPositions.length);
        targetTileIndex = validPositions[randomIndex];
        console.log(`BeastSystem: 没有预选位置，随机选择位置 ${targetTileIndex} 放置野兽 ${beast.type}`);
      } else {
        // 如果没有有效位置，使用中心位置
        const centerRow = Math.floor(rows / 2);
        const centerCol = Math.floor(cols / 2);
        targetTileIndex = centerRow * cols + centerCol;
        console.log(`BeastSystem: 没有有效的随机位置，使用中心位置 ${targetTileIndex} 放置野兽 ${beast.type}`);
      }
    }

    // 确保targetTileIndex不为null
    if (targetTileIndex === null) {
      // 如果没有有效位置，随机选择一个空地块
      const randomIndex = Math.floor(Math.random() * emptyTiles.length);
      targetTileIndex = emptyTiles[randomIndex].index;
      console.log(`BeastSystem: 没有有效的目标位置，随机选择地块 ${targetTileIndex}`);
    }

    // 检查目标位置是否可用
    const targetTile = this.gameState.tiles[targetTileIndex];
    let selectedTile;

    if (targetTile && targetTile.type === TileType.EMPTY && !targetTile.beast) {
      // 目标位置可用，直接使用
      selectedTile = targetTile;
      console.log(`BeastSystem: 目标位置 ${targetTileIndex} 可用，直接放置野兽`);
    } else {
      // 目标位置不可用，寻找最近的空地块
      console.log(`BeastSystem: 目标位置 ${targetTileIndex} 不可用，寻找最近的空地块`);
      selectedTile = this.findNearestEmptyTile(targetTileIndex, emptyTiles);

      if (!selectedTile) {
        // 如果找不到最近的空地块，随机选择一个
        const randomIndex = Math.floor(Math.random() * emptyTiles.length);
        selectedTile = emptyTiles[randomIndex];
        console.log(`BeastSystem: 找不到最近的空地块，随机选择地块 ${selectedTile.index}`);
      }
    }

    // 从场外移动到场内
    const outsideBeasts = this.gameState.outsideBeasts || [];
    const index = outsideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      // 更新野兽位置
      beast.position = {
        x: selectedTile.index % cols,
        y: Math.floor(selectedTile.index / cols)
      };

      // 将野兽从场外移动到场内
      outsideBeasts.splice(index, 1);
      insideBeasts.push(beast);

      // 更新游戏状态
      this.gameState.outsideBeasts = outsideBeasts;
      this.gameState.insideBeasts = insideBeasts;

      // 更新地块上的野兽引用
      selectedTile.beast = beast;
      console.log(`BeastSystem: 将野兽(${beast.id})放置到地块(${selectedTile.index})上`);

      // 确保地块上的野兽引用正确设置
      this.gameState.updateTile(selectedTile.index, selectedTile);
      console.log(`BeastSystem: 更新后的地块:`, this.gameState.getTile(selectedTile.index));

      // 触发状态更新事件
      this.eventSystem.emit(GameEvents.STATE_UPDATED, {});

      // 不再清除该类型野兽的预选位置，避免影响预览效果
      // this.selectedSpawnPositions.delete(beast.type);

      return true;
    } else {
      console.warn(`BeastSystem: 野兽${beast.id}不在场外列表中，无法放置`);
      return false;
    }
  }

  /**
   * 寻找距离目标位置最近的空地块
   * @param targetIndex 目标位置索引
   * @param emptyTiles 所有空地块
   * @returns 最近的空地块，如果没有则返回null
   */
  private findNearestEmptyTile(targetIndex: number, emptyTiles: Tile[]): Tile | null {
    if (emptyTiles.length === 0) return null;

    const { cols } = this.gameState.farmSize;
    const targetRow = Math.floor(targetIndex / cols);
    const targetCol = targetIndex % cols;

    // 计算每个空地块到目标位置的曼哈顿距离
    const tilesWithDistance = emptyTiles.map(tile => {
      const tileRow = Math.floor(tile.index / cols);
      const tileCol = tile.index % cols;
      const distance = Math.abs(tileRow - targetRow) + Math.abs(tileCol - targetCol);
      return { tile, distance };
    });

    // 按距离排序
    tilesWithDistance.sort((a, b) => a.distance - b.distance);

    // 返回最近的空地块
    return tilesWithDistance[0].tile;
  }

  /**
   * 寻找适合野兽放置的有效位置
   * 确保野兽的攻击范围不会越界
   * @param beastType 野兽类型
   * @param emptyTiles 所有空地块
   * @returns 有效的地块索引数组
   */
  private findValidPositionsForBeast(beastType: BeastType, emptyTiles: Tile[]): number[] {
    const { rows, cols } = this.gameState.farmSize;
    const validPositions: number[] = [];

    // 检查每个空地块是否适合放置野兽
    for (const tile of emptyTiles) {
      const tileIndex = tile.index;

      // 获取该位置的攻击范围
      const attackRange = BeastAttackRangeHelper.getAttackRange(
        beastType,
        tileIndex,
        cols,
        rows
      );

      // 检查攻击范围是否完全在农场内
      const isRangeValid = attackRange.every((index: number) => index >= 0 && index < rows * cols);

      if (isRangeValid) {
        validPositions.push(tileIndex);
      }
    }

    return validPositions;
  }

  /**
   * 添加野兽到场外野兽列表
   * @param beast 要添加的野兽
   */
  private addOutsideBeast(beast: Beast): void {
    const outsideBeasts = this.gameState.outsideBeasts || [];
    outsideBeasts.push(beast);
    this.gameState.outsideBeasts = outsideBeasts;

    // 触发状态更新事件
    this.eventSystem.emit(GameEvents.STATE_UPDATED, {});
  }

  /**
   * 从农场移除野兽（内部方法）
   * @param beast 要移除的野兽
   */
  private removeBeastFromFarm(beast: Beast): void {
    // 从场内野兽列表中移除
    const insideBeasts = this.gameState.insideBeasts || [];
    const index = insideBeasts.findIndex(b => b.id === beast.id);

    if (index !== -1) {
      insideBeasts.splice(index, 1);
      this.gameState.insideBeasts = insideBeasts;

      // 从地块上移除野兽引用
      const tile = this.gameState.tiles.find(t => t.beast && t.beast.id === beast.id);
      if (tile) {
        tile.beast = null;
        this.gameState.updateTile(tile.index, tile);
      }

      // 触发状态更新事件
      this.eventSystem.emit(GameEvents.STATE_UPDATED, {});
    }
  }

  /**
   * 从农场移除野兽（公共方法）
   * @param beast 要移除的野兽
   */
  public removeBeastFromTile(beast: Beast): void {
    this.removeBeastFromFarm(beast);
  }

  /**
   * 处理野兽被击败
   * @param beast 被击败的野兽
   */
  private handleBeastDefeated(beast: Beast): void {
    // 从场内野兽列表中移除
    this.removeBeastFromFarm(beast);

    // 根据好感度决定是否转化为宠物
    if (beast.canBeTamed()) {
      // 转化为宠物的逻辑（待实现）
      console.log(`BeastSystem: 野兽${beast.id}被收服为宠物`);
    } else {
      console.log(`BeastSystem: 野兽${beast.id}逃跑了`);
    }
  }

  /**
   * 生成新的野兽
   * @param type 野兽类型
   * @param level 野兽等级
   * @returns 生成的野兽
   */
  public spawnBeast(type: BeastType, level: number): Beast {
    // 创建新的野兽实例
    const beast = new Beast(
      type,
      level,
      { x: -1, y: -1 } // 初始位置在场外
    );

    // 触发野兽生成事件
    this.eventSystem.emit(BattleEvents.BEAST_SPAWNED, { beast });

    return beast;
  }
}
