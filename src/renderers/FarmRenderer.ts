import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents, BattleEvents } from '../constants/EventConstants';
import { TileType, BeastType } from '../constants/GameConstants';
import { Tile } from '../entities/Tile';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 农场渲染器
 * 负责将农场状态渲染到UI界面
 */
export class FarmRenderer {
  private store: GameStore;
  private eventSystem: EventSystem;
  private farmGridElement: HTMLElement | null = null;
  private tileElements: HTMLElement[] = [];

  /**
   * 构造函数
   * @param store 游戏状态存储
   * @param eventSystem 事件系统
   */
  constructor(store: GameStore, eventSystem: EventSystem) {
    this.store = store;
    this.eventSystem = eventSystem;

    // 在document加载完成后再获取元素
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeDOM();
      });
    } else {
      this.initializeDOM();
    }

    // 监听状态变化事件
    this.setupEventListeners();
  }

  /**
   * 初始化DOM元素
   */
  private initializeDOM(): void {
    this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);

    if (!this.farmGridElement) {
      console.error(`找不到${DOMElementId.FARM_GRID}元素，DOM可能尚未加载`);
    } else {
      // 立即检查当前状态并渲染
      this.checkAndRenderCurrentState();
    }
  }

  /**
   * 检查当前状态并渲染
   */
  private checkAndRenderCurrentState(): void {
    const state = this.store.getState();
    if (state && state.tiles && state.tiles.length > 0) {
      this.renderTiles(state.tiles);
    }
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 监听地块初始化事件
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (tiles: Tile[]) => {
      this.renderTiles(tiles);
    });

    // 监听地块更新事件
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data: any) => {
      // 强制重新渲染地块，反映最新状态
      this.forceRender();
    });

    // 监听农民分配事件
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, (data: any) => {
      // 强制重新渲染地块，显示工作状态
      this.forceRender();
    });

    // 监听农民完成工作事件
    this.eventSystem.on(GameEvents.FARMER_FINISHED, () => {
      // 强制重新渲染地块，更新工作状态
      this.forceRender();
    });

    // 监听游戏状态更新事件
    this.eventSystem.on(GameEvents.STATE_UPDATED, () => {
      this.forceRender();
    });

    // 监听游戏初始化完成事件
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      const state = this.store.getState();
      if (state && state.tiles && state.tiles.length > 0) {
        this.renderTiles(state.tiles);
      }
    });

    // 监听野兽入场事件
    this.eventSystem.on(BattleEvents.BEAST_ENTERED, (data: any) => {
      console.log('FarmRenderer: 野兽入场事件触发，更新农场显示', data);

      // 检查野兽是否已经有地块引用
      const state = this.store.getState();
      if (state && state.tiles && data.beast) {
        const hasTileReference = state.tiles.some((tile: Tile) =>
          tile.beast && tile.beast.id === data.beast.id
        );

        if (!hasTileReference) {
          console.warn(`FarmRenderer: 野兽${data.beast.id}没有地块引用，尝试随机放置`);
          this.placeRandomBeastOnFarm(data.beast);
        }
      }

      this.forceRender();
    });
  }

  /**
   * 渲染农场地块
   * @param tiles 地块数组
   */
  renderTiles(tiles: Tile[]): void {
    if (!this.farmGridElement) {
      this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
      if (!this.farmGridElement) return;
    }

    // 清空现有地块
    this.farmGridElement.innerHTML = '';
    this.tileElements = [];

    // 计算网格大小
    const { cols } = this.store.getState().farmSize;
    this.farmGridElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

    // 创建并添加地块
    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');

      // 检查该地块是否有农民正在工作
      const state = this.store.getState();
      const workingFarmer = state.farmers ? state.farmers.find((farmer: any) =>
        farmer.status === 'working' && farmer.targetTileIndex === index
      ) : null;
      const isBeingWorkedOn = workingFarmer !== null && workingFarmer !== undefined;

      // 检查地块上是否有野兽
      if (tile.beast) {
        // 如果有野兽，优先显示野兽，无论地块类型
        tileElement.className = 'plot plot-beast';

        // 获取野兽类型对应的表情符号或图标
        const beastIcon = this.getBeastIcon(tile.beast.type);

        console.log(`渲染地块(${index})上的野兽:`, tile.beast);

        // 添加数据属性，方便调试
        tileElement.setAttribute('data-has-beast', 'true');
        tileElement.setAttribute('data-beast-id', tile.beast.id);
        tileElement.setAttribute('data-beast-type', tile.beast.type);

        tileElement.innerHTML = `
          <div class="beast-container">
            <div class="beast-icon">${beastIcon}</div>
            <div class="beast-level">Lv.${tile.beast.level}</div>
          </div>
        `;

        // 添加特殊的点击处理，显示野兽详情
        tileElement.addEventListener('click', (e) => {
          e.stopPropagation(); // 阻止事件冒泡
          console.log(`点击了地块(${index})上的野兽:`, tile.beast);
          // 这里可以添加显示野兽详情的逻辑
        });
      } else {
        // 如果没有野兽，按照地块类型正常显示
        switch (tile.type) {
          case TileType.EMPTY:
            tileElement.className = 'plot plot-empty';
            break;
          case TileType.WEED:
            tileElement.className = isBeingWorkedOn ? 'plot plot-weed plot-working' : 'plot plot-weed';

            // 显示杂草血量
            const healthPercent = (tile.stats.health / tile.stats.maxHealth) * 100;

            // 构建HTML内容，使用农民图标替代倒计时
            tileElement.innerHTML = `
              <div class="health-bar">
                <div class="health-bar-fill" style="width: ${healthPercent}%;"></div>
              </div>
              ${isBeingWorkedOn ? `<div class="working-indicator"><i class="farmer-icon">👨‍🌾</i></div>` : ''}
            `;

            // 移除定时器更新逻辑，因为不再显示倒计时
            // 清理中只需要显示农民图标
            break;
          case TileType.CROP:
              if (tile.crop?.isFruit()) {
                  tileElement.className = 'plot plot-fruit';
                  tileElement.innerHTML = `
                      <div class="health-bar">
                          <div class="health-bar-fill" style="width: 100%;"></div>
                      </div>
                  `;
              } else {
                  tileElement.className = 'plot plot-crop';
                  if (tile.crop) {
                      const healthPercent = (tile.crop.stats.health / tile.crop.stats.maxHealth) * 100;
                      tileElement.innerHTML = `<div class="health-bar"><div class="health-bar-fill" style="width: ${healthPercent}%;"></div></div>`;
                  }
              }
              break;
          default:
            tileElement.className = 'plot';
        }
      }

      // 添加点击事件
      tileElement.addEventListener('click', () => {
        this.eventSystem.emit(GameEvents.TILE_CLICKED, { index, tile });
      });

      // 添加触摸反馈效果
      tileElement.addEventListener('touchstart', function() {
        this.style.transform = 'scale(0.95)';
      });

      tileElement.addEventListener('touchend', function() {
        this.style.transform = 'scale(1)';
      });

      // 添加到DOM
      this.farmGridElement?.appendChild(tileElement);
      this.tileElements[index] = tileElement;
    });
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    // 确保获取最新的游戏状态
    const state = this.store.getState();
    if (state && state.tiles) {
      console.log('FarmRenderer.forceRender: 开始重新渲染农场');

      // 检查是否有带野兽的地块
      const tilesWithBeasts = state.tiles.filter(tile => tile.beast);
      if (tilesWithBeasts.length > 0) {
        console.log('FarmRenderer.forceRender: 发现带野兽的地块:', tilesWithBeasts);

        // 检查野兽是否有效
        tilesWithBeasts.forEach(tile => {
          if (!tile.beast || !tile.beast.type) {
            console.error('FarmRenderer.forceRender: 发现无效的野兽引用:', tile);
          }
        });
      } else {
        console.log('FarmRenderer.forceRender: 没有发现带野兽的地块');

        // 检查场内野兽数量
        if (state.insideBeasts && state.insideBeasts.length > 0) {
          console.warn('FarmRenderer.forceRender: 有场内野兽但没有地块引用它们:', state.insideBeasts);

          // 尝试修复：将场内野兽放置到空地块上
          this.fixBeastsWithoutTiles(state);
        }
      }

      this.renderTiles(state.tiles);
      console.log('FarmRenderer.forceRender: 农场渲染完成');
    }
  }

  /**
   * 修复没有地块引用的场内野兽
   * @param state 游戏状态
   */
  private fixBeastsWithoutTiles(state: any): void {
    if (!state.insideBeasts || state.insideBeasts.length === 0) return;

    // 找出所有空地块
    const emptyTiles = state.tiles.filter((tile: Tile) =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (emptyTiles.length === 0) {
      console.error('FarmRenderer.fixBeastsWithoutTiles: 没有可用的空地块来放置野兽');
      return;
    }

    // 遍历所有场内野兽，检查是否有地块引用它们
    state.insideBeasts.forEach((beast: any) => {
      // 检查是否已经有地块引用了这个野兽
      const hasTileReference = state.tiles.some((tile: Tile) => tile.beast && tile.beast.id === beast.id);

      if (!hasTileReference) {
        console.warn(`FarmRenderer.fixBeastsWithoutTiles: 野兽${beast.id}没有地块引用，尝试修复`);

        // 随机选择一个空地块
        const randomIndex = Math.floor(Math.random() * emptyTiles.length);
        const randomTile = emptyTiles.splice(randomIndex, 1)[0]; // 从数组中移除并获取随机选择的地块
        if (randomTile) {
          // 更新野兽位置
          beast.position = {
            x: randomTile.index % state.farmSize.cols,
            y: Math.floor(randomTile.index / state.farmSize.cols)
          };

          // 更新地块上的野兽引用
          randomTile.beast = beast;

          // 更新游戏状态
          this.store.dispatch(GameEvents.TILE_UPDATED, {
            index: randomTile.index,
            tile: randomTile
          });

          console.log(`FarmRenderer.fixBeastsWithoutTiles: 已将野兽${beast.id}放置到地块${randomTile.index}上`);
        }
      }
    });
  }

  /**
   * 随机将野兽放置到农场空地块上
   * @param beast 要放置的野兽
   */
  private placeRandomBeastOnFarm(beast: any): void {
    const state = this.store.getState();
    if (!state || !state.tiles) return;

    // 找出所有空地块
    const emptyTiles = state.tiles.filter((tile: Tile) =>
      tile.type === TileType.EMPTY && !tile.beast
    );

    if (emptyTiles.length === 0) {
      console.error('FarmRenderer.placeRandomBeastOnFarm: 没有可用的空地块来放置野兽');
      return;
    }

    // 随机选择一个空地块
    const randomIndex = Math.floor(Math.random() * emptyTiles.length);
    const randomTile = emptyTiles[randomIndex];

    console.log(`FarmRenderer.placeRandomBeastOnFarm: 随机选择地块索引=${randomTile.index}, 总空地块数量=${emptyTiles.length}`);

    // 更新野兽位置
    beast.position = {
      x: randomTile.index % state.farmSize.cols,
      y: Math.floor(randomTile.index / state.farmSize.cols)
    };

    // 更新地块上的野兽引用
    randomTile.beast = beast;

    // 更新游戏状态
    this.store.dispatch(GameEvents.TILE_UPDATED, {
      index: randomTile.index,
      tile: randomTile
    });

    console.log(`FarmRenderer.placeRandomBeastOnFarm: 已将野兽${beast.id}放置到地块${randomTile.index}上`);
  }

  /**
   * 获取野兽图标
   * @param beastType 野兽类型
   * @returns 对应的表情符号或图标
   */
  private getBeastIcon(beastType: BeastType): string {
    // 根据野兽类型返回对应的表情符号
    switch (beastType) {
      case BeastType.RAT:
        return '🐀';
      case BeastType.BOAR:
        return '🐗';
      case BeastType.FOX:
        return '🦊';
      case BeastType.RABBIT:
        return '🐇';
      case BeastType.CHICKEN:
        return '🐓';
      case BeastType.WILD_CAT:
        return '🐈';
      case BeastType.WATER_BIRD:
        return '🦆';
      case BeastType.SCORPION:
        return '🦂';
      case BeastType.GOAT:
        return '🐐';
      case BeastType.SPIDER:
        return '🕷️';
      case BeastType.BAT:
        return '🦇';
      case BeastType.BEAR_KING:
        return '🐻';
      case BeastType.GHOST_OWL:
        return '🦉';
      case BeastType.SQUIRREL_PACK:
        return '🐿️';
      case BeastType.ANCIENT_TURTLE:
        return '🐢';
      case BeastType.PEACOCK:
        return '🦚';
      case BeastType.WOLF:
        return '🐺';
      case BeastType.BEAR:
        return '🐻';
      case BeastType.SNAKE:
        return '🐍';
      case BeastType.ANCIENT_BULL:
        return '🐂';
      case BeastType.MOON_DEER:
        return '🦌';
      case BeastType.FIRE_BIRD:
        return '🔥';
      case BeastType.DRAGON:
        return '🐉';
      case BeastType.TREE_SPIRIT:
        return '🌳';
      default:
        return '🐾'; // 默认使用爪印图标
    }
  }
}