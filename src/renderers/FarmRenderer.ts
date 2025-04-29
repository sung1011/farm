import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { TileType, ItemType } from '../constants/GameConstants';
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
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data: { index: number, type: TileType }) => {
      this.updateTile(data.index, data);
    });
    
    // 监听游戏初始化完成事件
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      const state = this.store.getState();
      if (state && state.tiles && state.tiles.length > 0) {
        this.renderTiles(state.tiles);
      }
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
    const { rows, cols } = this.store.getState().farmSize;
    this.farmGridElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    
    // 创建并添加地块
    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');
      
      // 根据地块类型设置内容
      switch (tile.type) {
        case TileType.EMPTY:
          tileElement.className = 'plot plot-empty';
          break;
        case TileType.WEED:
          tileElement.className = 'plot plot-weed';
          tileElement.textContent = '🌿';
          break;
        case TileType.GROWING_CROP:
          tileElement.className = 'plot plot-crop';
          tileElement.innerHTML = `
            <div class="health-bar">
              <div class="health-bar-fill" style="width: ${tile.crop?.getGrowthProgress() || 20}%;"></div>
            </div>
            🌱
          `;
          break;
        case TileType.MATURE_CROP:
          tileElement.className = 'plot plot-fruit';
          tileElement.innerHTML = `
            <div class="health-bar">
              <div class="health-bar-fill" style="width: 100%;"></div>
            </div>
            🌾
          `;
          break;
        case TileType.ITEM:
          if (tile.item) {
            switch (tile.item.type) {
              case ItemType.WATER_POT:
                tileElement.className = 'plot plot-spring';
                tileElement.textContent = '💧';
                break;
              case ItemType.RELIC:
                tileElement.className = 'plot plot-relic';
                tileElement.textContent = '🗿';
                break;
              case ItemType.EXPLOSIVE:
                tileElement.className = 'plot plot-bomb';
                tileElement.textContent = '💣';
                break;
              default:
                tileElement.className = 'plot plot-item';
                tileElement.textContent = '❓';
            }
          }
          break;
        case TileType.BEAST:
          tileElement.className = 'plot plot-beast';
          if (tile.beast) {
            tileElement.textContent = this.getBeastEmoji(tile.beast.type);
          }
          break;
        default:
          tileElement.className = 'plot';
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
   * 更新单个地块
   * @param index 地块索引
   * @param data 地块数据
   */
  updateTile(index: number, data: Partial<Tile>): void {
    const tileElement = this.tileElements[index];
    if (!tileElement) return;
    
    // 获取完整的地块数据
    const state = this.store.getState();
    const tile = state.tiles[index];
    if (!tile) return;
    
    // 重新渲染该地块
    this.renderTiles(state.tiles);
  }

  /**
   * 获取野兽对应的emoji
   * @param type 野兽类型
   * @returns emoji字符
   */
  private getBeastEmoji(type: string): string {
    switch (type) {
      case 'rat': return '🐀';
      case 'boar': return '🐗';
      case 'fox': return '🦊';
      case 'rabbit': return '🐰';
      case 'chicken': return '🐔';
      case 'wildCat': return '🐱';
      case 'spider': return '🕷️';
      case 'bat': return '🦇';
      case 'bearKing': return '🐻';
      case 'ghostOwl': return '🦉';
      case 'ancientTurtle': return '🐢';
      case 'peacock': return '🦚';
      case 'dragon': return '🐉';
      default: return '🐾';
    }
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    const state = this.store.getState();
    if (state && state.tiles) {
      this.renderTiles(state.tiles);
    }
  }
} 