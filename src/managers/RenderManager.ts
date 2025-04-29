import { GameStore } from '../core/GameStore';
import { EventSystem } from '../systems/EventSystem';
import { GameEvents } from '../constants/EventConstants';
import { TileType } from '../types/index.d';
import { Tile } from '../entities/Tile';
import { DOMElementId } from '../constants/UIConstants';

/**
 * 渲染管理器
 * 负责将游戏状态渲染到UI界面
 */
export class RenderManager {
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
    console.log('RenderManager构造函数被调用');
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
    console.log('RenderManager初始化DOM元素');
    this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
    
    if (!this.farmGridElement) {
      console.error(`找不到${DOMElementId.FARM_GRID}元素，DOM可能尚未加载`);
    } else {
      console.log(`${DOMElementId.FARM_GRID}元素已找到`);
      
      // 立即检查当前状态并渲染
      this.checkAndRenderCurrentState();
    }
  }
  
  /**
   * 检查当前状态并渲染
   */
  private checkAndRenderCurrentState(): void {
    console.log('检查当前状态并渲染');
    const state = this.store.getState();
    if (state && state.tiles && state.tiles.length > 0) {
      console.log(`当前状态中有 ${state.tiles.length} 个地块，准备渲染`);
      this.renderTiles(state.tiles);
    } else {
      console.log('当前状态中没有地块数据，等待初始化...');
    }
  }
  
  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    console.log('设置RenderManager事件监听器');
    
    // 监听地块初始化事件
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (tiles: Tile[]) => {
      console.log('收到地块初始化事件，准备渲染地块...');
      this.renderTiles(tiles);
    });
    
    // 监听地块更新事件
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data: { index: number, type: TileType }) => {
      console.log(`收到UPDATE_TILE事件，更新第 ${data.index} 个地块，类型为 ${data.type}`);
      this.updateTile(data.index, data);
    });
    
    // 监听游戏初始化完成事件
    this.eventSystem.on(GameEvents.GAME_INITIALIZED, () => {
      console.log('收到GAME_INITIALIZED事件，游戏初始化完成');
      // 获取初始状态并渲染
      const state = this.store.getState();
      if (state && state.tiles && state.tiles.length > 0) {
        console.log(`游戏初始化完成后，状态中有 ${state.tiles.length} 个地块，准备渲染`);
        this.renderTiles(state.tiles);
      } else {
        console.log('游戏初始化完成，但没有地块数据');
      }
    });
    
    // 添加额外的状态更新监听器
    this.eventSystem.on(GameEvents.STATE_UPDATED, (state: any) => {
      console.log('收到STATE_UPDATED事件，状态已更新');
      if (state.farm && state.tiles && state.tiles.length > 0 && this.tileElements.length === 0) {
        console.log('检测到状态更新，且当前没有渲染地块，开始渲染...');
        this.renderTiles(state.tiles);
      }
    });
  }
  
  /**
   * 渲染农场地块
   * @param tiles 地块数组
   */
  renderTiles(tiles: Tile[]): void {
    console.log(`开始渲染 ${tiles.length} 个农场地块`);
    
    if (!this.farmGridElement) {
      console.error(`找不到${DOMElementId.FARM_GRID}元素，无法渲染地块`);
      
      // 尝试再次获取元素
      this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
      if (!this.farmGridElement) {
        console.error(`再次尝试获取${DOMElementId.FARM_GRID}元素失败`);
        return;
      } else {
        console.log(`再次尝试获取${DOMElementId.FARM_GRID}元素成功`);
      }
    }
    
    // 清空现有地块
    this.farmGridElement.innerHTML = '';
    this.tileElements = [];
    
    // 计算网格大小
    const gridSize = Math.sqrt(tiles.length);
    console.log(`计算网格大小为 ${gridSize} x ${gridSize}`);
    this.farmGridElement.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
    
    // 创建并添加地块
    tiles.forEach((tile, index) => {
      const tileElement = document.createElement('div');
      tileElement.className = `farm-tile ${this.getTileClassName(tile.type)}`;
      tileElement.dataset.index = index.toString();
      
      // 设置地块内容
      tileElement.innerHTML = this.getTileContent(tile);
      
      // 添加点击事件
      tileElement.addEventListener('click', () => {
        console.log(`点击了第 ${index} 个地块`);
        this.eventSystem.emit(GameEvents.TILE_CLICKED, { index, tile });
      });
      
      // 添加到DOM
      this.farmGridElement?.appendChild(tileElement);
      this.tileElements[index] = tileElement;
    });
    
    console.log(`成功渲染了 ${tiles.length} 个农场地块`);
    
    // 显示farm-grid的样式信息
    if (this.farmGridElement) {
      const style = window.getComputedStyle(this.farmGridElement);
      console.log('farm-grid样式：', {
        display: style.display,
        gridTemplateColumns: style.gridTemplateColumns,
        width: style.width,
        height: style.height,
        visibility: style.visibility,
        opacity: style.opacity
      });
    }
  }
  
  /**
   * 更新单个地块
   * @param index 地块索引
   * @param data 地块数据
   */
  updateTile(index: number, data: Partial<Tile>): void {
    console.log(`更新第 ${index} 个地块`);
    
    const tileElement = this.tileElements[index];
    if (!tileElement) {
      console.error(`找不到索引为 ${index} 的地块元素`);
      return;
    }
    
    // 获取完整的地块数据
    const state = this.store.getState();
    const tile = state.tiles[index];
    if (!tile) {
      console.error(`找不到索引为 ${index} 的地块数据`);
      return;
    }
    
    // 更新类名
    if (data.type) {
      console.log(`更新地块类型从 ${tile.type} 到 ${data.type}`);
      // 移除所有类型类名
      tileElement.classList.remove('empty', 'weed', 'growing-crop', 'mature-crop', 'item');
      // 添加新的类型类名
      tileElement.classList.add(this.getTileClassName(data.type));
    }
    
    // 更新内容
    tileElement.innerHTML = this.getTileContent(tile);
    console.log(`地块 ${index} 更新完成`);
  }
  
  /**
   * 获取地块的类名
   * @param type 地块类型
   * @returns 对应的CSS类名
   */
  private getTileClassName(type: TileType): string {
    switch (type) {
      case TileType.EMPTY:
        return 'empty';
      case TileType.WEED:
        return 'weed';
      case TileType.GROWING_CROP:
        return 'growing-crop';
      case TileType.MATURE_CROP:
        return 'mature-crop';
      case TileType.ITEM:
        return 'item';
      default:
        return 'empty';
    }
  }
  
  /**
   * 获取地块的HTML内容
   * @param tile 地块数据
   * @returns HTML内容
   */
  private getTileContent(tile: Tile): string {
    let content = '';
    
    switch (tile.type) {
      case TileType.EMPTY:
        content = '<span class="tile-icon">🟫</span>';
        break;
      case TileType.WEED:
        content = '<span class="tile-icon">🌿</span>';
        break;
      case TileType.GROWING_CROP:
        if (tile.crop) {
          const progress = tile.crop.getGrowthProgress();
          content = `
            <span class="tile-icon">🌱</span>
            <div class="growth-bar">
              <div class="growth-progress" style="width: ${progress}%"></div>
            </div>
            <div class="health-bar-container">
              <div class="health-bar" style="width: ${(tile.stats.health / tile.stats.maxHealth) * 100}%"></div>
            </div>
          `;
        }
        break;
      case TileType.MATURE_CROP:
        if (tile.crop) {
          content = `
            <span class="tile-icon">🌾</span>
            <div class="health-bar-container">
              <div class="health-bar" style="width: ${(tile.stats.health / tile.stats.maxHealth) * 100}%"></div>
            </div>
          `;
        }
        break;
      case TileType.ITEM:
        if (tile.item) {
          content = `<span class="tile-icon">${tile.item.icon}</span>`;
        }
        break;
      case TileType.BEAST:
        if (tile.beast) {
          content = `
            <span class="tile-icon">👾</span>
            <div class="health-bar-container">
              <div class="health-bar" style="width: ${(tile.stats.health / tile.stats.maxHealth) * 100}%"></div>
            </div>
          `;
        }
        break;
      default:
        content = '<span class="tile-icon">❓</span>';
    }
    
    // 添加效果图标
    if (tile.effects && tile.effects.length > 0) {
      content += '<div class="effect-icons">';
      tile.effects.forEach(effect => {
        content += `<span class="effect-icon">${this.getEffectIcon(effect.type)}</span>`;
      });
      content += '</div>';
    }
    
    return content;
  }
  
  /**
   * 获取效果的图标
   * @param effectType 效果类型
   * @returns 对应的图标
   */
  private getEffectIcon(effectType: string): string {
    switch (effectType) {
      case 'poison':
        return '☠️';
      case 'healing':
        return '💚';
      case 'shield':
        return '🛡️';
      case 'speed':
        return '⚡';
      case 'slow':
        return '🐌';
      default:
        return '✨';
    }
  }
  
  /**
   * 手动触发重新渲染
   * 可以在调试时使用
   */
  public forceRender(): void {
    console.log('手动触发重新渲染');
    const state = this.store.getState();
    if (state && state.tiles) {
      this.renderTiles(state.tiles);
    } else {
      console.error('没有找到地块数据，无法强制渲染');
    }
  }
} 