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
    this.eventSystem.on(BattleEvents.BEAST_PLACEMENT_NEEDED, () => {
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

    // 设置调试事件监听器
    this.setupDebugEventListeners();
  }

  /**
   * 设置调试事件监听器
   */
  private setupDebugEventListeners(): void {
    // 生成野兽
    this.eventSystem.on('debug:spawn_beast', () => {
      this.eventSystem.emit(BattleEvents.BEAST_SPAWNED, {
        beast: this.createRandomBeast()
      });
      console.log('Debug: 生成了一只野兽');
    });

    // 清除所有野兽
    this.eventSystem.on('debug:clear_all_beasts', () => {
      // 清除场内野兽
      const insideBeasts = [...(this.gameState.insideBeasts || [])];
      insideBeasts.forEach(beast => {
        this.removeBeastFromFarm(beast);
      });
      
      // 清除场外野兽
      this.gameState.outsideBeasts = [];
      
      console.log('Debug: 清除了所有野兽');
    });

    // 所有野兽入场
    this.eventSystem.on('debug:move_beasts_to_farm', () => {
      const outsideBeasts = [...(this.gameState.outsideBeasts || [])];
      outsideBeasts.forEach(beast => {
        this.placeBeastOnFarm(beast);
      });
      console.log('Debug: 所有野兽已入场');
    });

    // 所有野兽离场
    this.eventSystem.on('debug:move_beasts_out', () => {
      const insideBeasts = [...(this.gameState.insideBeasts || [])];
      insideBeasts.forEach(beast => {
        this.removeBeastFromFarm(beast);
      });
      console.log('Debug: 所有野兽已离场');
    });
  }

  /**
   * 创建随机野兽用于调试
   */
  private createRandomBeast(): Beast {
    const beastTypes: BeastType[] = [
      BeastType.FOX,
      BeastType.RABBIT,
      BeastType.BOAR,
      BeastType.RAT,
      BeastType.GHOST_OWL,
      BeastType.BEAR_KING,
      BeastType.MOON_DEER
    ];
    const randomType = beastTypes[Math.floor(Math.random() * beastTypes.length)];

    return new Beast(
      randomType,
      1 + Math.floor(Math.random() * 2),
      { x: -1, y: -1 }
    );
  }

  /**
   * 将野兽放置到农场中（优先落入玩家拖拽/预览选定的泥垄位置）
   * @param beast 要放置的野兽
   * @returns 是否成功放置
   */
  public placeBeastOnFarm(beast: Beast): boolean {
    console.log(`BeastSystem: 开始放置野兽，类型=${beast.type}，ID=${beast.id}`);

    const insideBeasts = this.gameState.insideBeasts || [];
    const isAlreadyInside = insideBeasts.some(b => b.id === beast.id);

    if (isAlreadyInside) {
      console.warn(`BeastSystem: 野兽${beast.id}已经在场内，不能重复放置`);
      return false;
    }

    const hasTileReference = this.gameState.tiles.some(tile =>
      tile.beast && tile.beast.id === beast.id
    );

    if (hasTileReference) {
      console.warn(`BeastSystem: 已有地块引用了野兽${beast.id}，不能重复放置`);
      return false;
    }

    const availableTiles = this.gameState.tiles.filter(tile => !tile.beast);

    if (availableTiles.length === 0) {
      console.error('BeastSystem: 没有可用的地块来放置野兽');
      return false;
    }

    const { cols } = this.gameState.farmSize;

    // 优先采用玩家通过拖拽或范围预览指定的目标泥垄
    let selectedTile: Tile | undefined;
    const preselectedIdx = this.selectedSpawnPositions.get(beast.type);
    if (typeof preselectedIdx === 'number' && preselectedIdx >= 0 && preselectedIdx < this.gameState.tiles.length) {
      const candidate = this.gameState.tiles[preselectedIdx];
      if (candidate && !candidate.beast) {
        selectedTile = candidate;
      }
      this.selectedSpawnPositions.delete(beast.type);
    }

    if (!selectedTile) {
      // 安全落点分层：优先空地 → 杂草 → 成长中作物 → 仅在全田成熟时才回退到全部空位，避免无故覆盖玩家作物
      const emptyTiles = availableTiles.filter(tile => tile.type === TileType.EMPTY);
      const weedTiles = availableTiles.filter(tile => tile.type === TileType.WEED);
      const growingCropTiles = availableTiles.filter(
        tile => tile.type === TileType.CROP && !tile.crop?.isFruit()
      );
      const preferredTier =
        emptyTiles.length > 0
          ? emptyTiles
          : weedTiles.length > 0
          ? weedTiles
          : growingCropTiles.length > 0
          ? growingCropTiles
          : availableTiles;

      const validPositions = this.findValidPositionsForBeast(beast.type, preferredTier);
      const { rows } = this.gameState.farmSize;
      const scoreTile = (tileIdx: number): number => {
        const range = BeastAttackRangeHelper.getAttackRange(beast.type, tileIdx, cols, rows);
        let cropCount = 0;
        for (const rIdx of range) {
          const t = this.gameState.tiles[rIdx];
          if (t && t.type === TileType.CROP && t.crop && t.crop.stats.health > 0) {
            cropCount++;
          }
        }
        return cropCount;
      };

      const candidateIndices = validPositions.length > 0
        ? validPositions
        : preferredTier.map(t => t.index);
      let bestScore = -1;
      let bestIndices: number[] = [];
      for (const idx of candidateIndices) {
        const s = scoreTile(idx);
        if (s > bestScore) {
          bestScore = s;
          bestIndices = [idx];
        } else if (s === bestScore) {
          bestIndices.push(idx);
        }
      }
      const chosenIdx = bestIndices[Math.floor(Math.random() * bestIndices.length)];
      selectedTile = this.gameState.tiles[chosenIdx];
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

      // 入场后清除候场过期倒计时
      beast.expiresAt = 0;

      // 将野兽从场外移动到场内
      outsideBeasts.splice(index, 1);
      insideBeasts.push(beast);

      // 更新游戏状态
      this.gameState.outsideBeasts = outsideBeasts;
      this.gameState.insideBeasts = insideBeasts;

      // 清除地块上原有的内容（作物或杂草）
      if (selectedTile.type === TileType.CROP && selectedTile.crop) {
        console.log(`BeastSystem: 清除地块${selectedTile.index}上的作物`);
        selectedTile.crop = null;
      } else if (selectedTile.type === TileType.WEED) {
        console.log(`BeastSystem: 清除地块${selectedTile.index}上的杂草`);
      }

      // 将地块类型设置为空地
      selectedTile.type = TileType.EMPTY;

      // 更新地块上的野兽引用
      selectedTile.beast = beast;
      console.log(`BeastSystem: 将野兽(${beast.id})放置到地块(${selectedTile.index})上`);

      // 确保地块上的野兽引用正确设置
      this.gameState.updateTile(selectedTile.index, selectedTile);
      console.log(`BeastSystem: 更新后的地块:`, this.gameState.getTile(selectedTile.index));

      // 触发状态更新事件
      this.eventSystem.emit(GameEvents.STATE_UPDATED, {});

      return true;
    } else {
      console.warn(`BeastSystem: 野兽${beast.id}不在场外列表中，无法放置`);
      return false;
    }
  }

  /**
   * 寻找适合野兽放置的有效位置
   * 确保野兽的攻击范围不会越界
   * @param beastType 野兽类型
   * @param availableTiles 所有可用地块（不限于空地块）
   * @returns 有效的地块索引数组
   */
  private findValidPositionsForBeast(beastType: BeastType, availableTiles: Tile[]): number[] {
    const { rows, cols } = this.gameState.farmSize;
    const validPositions: number[] = [];

    // 检查每个可用地块是否适合放置野兽
    for (const tile of availableTiles) {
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
   * 通知场外候场异兽超时离开
   */
  public notifyVisitorExpired(beast: Beast): void {
    this.eventSystem.emit('beast:visitor_expired', { beast });
  }

  /**
   * 生成新的野兽
   * @param type 野兽类型
   * @param level 野兽等级
   * @param waitDurationSeconds 可选场外候场限时（秒）
   * @returns 生成的野兽
   */
  public spawnBeast(type: BeastType, level: number, waitDurationSeconds?: number): Beast {
    // 创建新的野兽实例
    const beast = new Beast(
      type,
      level,
      { x: -1, y: -1 }, // 初始位置在场外
      waitDurationSeconds
    );

    // 触发野兽生成事件
    this.eventSystem.emit(BattleEvents.BEAST_SPAWNED, { beast });

    return beast;
  }
}
