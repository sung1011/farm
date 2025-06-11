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
  private isInTargetSelectionMode: boolean = false;
  private globalClickListener: ((event: MouseEvent) => void) | null = null;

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
    this.eventSystem.on(GameEvents.TILE_UPDATED, () => {
      // 强制重新渲染地块，反映最新状态
      this.forceRender();
    });

    // 监听农民分配事件
    this.eventSystem.on(GameEvents.FARMER_ASSIGNED, () => {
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
      // 只负责渲染，不处理业务逻辑
      this.forceRender();
    });

    // 监听目标选择模式事件
    this.eventSystem.on(GameEvents.TARGET_SELECTION_MODE, (data: { slotIndex: number, targetType: string }) => {
      console.log(`FarmRenderer: 进入目标选择模式，槽位${data.slotIndex}，目标类型${data.targetType}`);
      this.enterTargetSelectionMode(data.targetType);
    });

    // 监听退出目标选择模式事件
    this.eventSystem.on('healing:exit_target_selection', () => {
      console.log('FarmRenderer: 退出目标选择模式');
      this.exitTargetSelectionMode();
    });

    // 监听添加地块覆盖事件
    this.eventSystem.on('farm:add_tile_overlay', (data: { tileIndex: number, overlayType: string }) => {
      console.log(`FarmRenderer: 收到farm:add_tile_overlay事件`, data);
      this.addTileOverlay(data.tileIndex, data.overlayType);
    });

    // 监听移除地块覆盖事件
    this.eventSystem.on('farm:remove_tile_overlay', (data: { tileIndex: number, overlayType: string }) => {
      this.removeTileOverlay(data.tileIndex, data.overlayType);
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

    // 保存目标选择模式状态
    const targetSelectionState = this.isInTargetSelectionMode;
    const targetSelectionClasses: { [index: number]: string[] } = {};
    
    // 如果处于目标选择模式，保存当前的CSS类状态
    if (targetSelectionState && this.tileElements.length > 0) {
      this.tileElements.forEach((element, index) => {
        if (element) {
          const classList = [];
          if (element.classList.contains('target-selection-enabled')) {
            classList.push('target-selection-enabled');
          }
          if (element.classList.contains('target-selection-disabled')) {
            classList.push('target-selection-disabled');
          }
          if (classList.length > 0) {
            targetSelectionClasses[index] = classList;
          }
        }
      });
    }

    // 保存现有的buff图标
    const existingBuffIcons: { [index: number]: HTMLElement[] } = {};
    if (this.tileElements.length > 0) {
      this.tileElements.forEach((element, index) => {
        if (element) {
          const buffIcons = Array.from(element.querySelectorAll('.buff-icon')) as HTMLElement[];
          if (buffIcons.length > 0) {
            existingBuffIcons[index] = buffIcons.map(icon => icon.cloneNode(true) as HTMLElement);
          }
        }
      });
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
      
      // 添加地块索引数据属性，供特效系统使用
      tileElement.setAttribute('data-index', index.toString());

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

        // 添加数据属性，方便调试
        tileElement.setAttribute('data-has-beast', 'true');
        tileElement.setAttribute('data-beast-id', tile.beast.id);
        tileElement.setAttribute('data-beast-type', tile.beast.type);

        // 创建野兽容器内容
        const beastContainer = this.createBeastContainer(tile.beast, beastIcon);
        tileElement.appendChild(beastContainer);

        // 添加特殊的点击处理，根据模式决定行为
        tileElement.addEventListener('click', (e) => {
          e.stopPropagation(); // 阻止事件冒泡
          
          if (this.isInTargetSelectionMode) {
            // 在目标选择模式下，触发目标选择事件
            console.log(`FarmRenderer: 目标选择模式下点击有野兽的地块${index}`);
            this.eventSystem.emit(GameEvents.TARGET_SELECTED, { tileIndex: index });
          } else {
            // 非目标选择模式下，显示野兽详情
            console.log(`点击了地块(${index})上的野兽:`, tile.beast);
            this.eventSystem.emit('beast:show_details', { beast: tile.beast });
          }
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
          case TileType.CORPSE:
            tileElement.className = isBeingWorkedOn ? 'plot plot-corpse plot-working' : 'plot plot-corpse';
            tileElement.innerHTML = `
              ${isBeingWorkedOn ? `<div class="working-indicator"><i class="farmer-icon">👨‍🌾</i></div>` : ''}
            `;
            break;
          default:
            tileElement.className = 'plot';
        }

        // 只为没有野兽的地块添加点击事件
        tileElement.addEventListener('click', () => {
          if (this.isInTargetSelectionMode) {
            // 在目标选择模式下，触发目标选择事件
            console.log(`FarmRenderer: 目标选择模式下点击地块${index}`);
            this.eventSystem.emit(GameEvents.TARGET_SELECTED, { tileIndex: index });
          } else {
            // 正常模式下，触发地块点击事件
            this.eventSystem.emit(GameEvents.TILE_CLICKED, { index, tile });
          }
        });
      }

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
      
      // 恢复buff图标
      if (existingBuffIcons[index]) {
        existingBuffIcons[index].forEach(buffIcon => {
          tileElement.appendChild(buffIcon);
        });
      }
      
      // 恢复目标选择模式的CSS类
      if (targetSelectionState && targetSelectionClasses[index]) {
        targetSelectionClasses[index].forEach(className => {
          tileElement.classList.add(className);
        });
      }
    });
  }

  /**
   * 强制重新渲染
   */
  public forceRender(): void {
    // 确保获取最新的游戏状态
    const state = this.store.getState();
    if (state && state.tiles) {
      // 检查是否有带野兽的地块
      const tilesWithBeasts = state.tiles.filter(tile => tile.beast);
      if (tilesWithBeasts.length > 0) {
        // 检查野兽是否有效
        tilesWithBeasts.forEach(tile => {
          if (!tile.beast || !tile.beast.type) {
            console.error('FarmRenderer.forceRender: 发现无效的野兽引用:', tile);
          }
        });
      } else {
        // 检查场内野兽数量
        if (state.insideBeasts && state.insideBeasts.length > 0) {
          console.warn('FarmRenderer.forceRender: 有场内野兽但没有地块引用它们:', state.insideBeasts);

          // 触发事件，让BeastSystem处理修复
          this.eventSystem.emit(BattleEvents.BEAST_PLACEMENT_NEEDED, { beasts: state.insideBeasts });
        }
      }

      this.renderTiles(state.tiles);
    }
  }

  /**
   * 进入目标选择模式
   * @param targetType 目标类型
   */
  private enterTargetSelectionMode(targetType: string): void {
    if (!this.tileElements || this.tileElements.length === 0) {
      console.warn('FarmRenderer: 地块元素未初始化，无法进入目标选择模式');
      return;
    }

    const state = this.store.getState();
    if (!state || !state.tiles) return;

    // 设置目标选择模式标志
    this.isInTargetSelectionMode = true;

    // 添加全局点击监听器
    this.addGlobalClickListener();

    // 遍历所有地块元素，设置可选择状态
    this.tileElements.forEach((tileElement, index) => {
      if (!tileElement) return;

      const tile = state.tiles[index];
      const isValidTarget = this.isValidTargetForType(tile, targetType);

      // 移除之前的目标选择样式
      tileElement.classList.remove('target-selection-enabled', 'target-selection-disabled');

      if (isValidTarget) {
        // 可选择的地块：高亮显示
        tileElement.classList.add('target-selection-enabled');
      } else {
        // 不可选择的地块：置灰显示
        tileElement.classList.add('target-selection-disabled');
      }
    });

    console.log(`FarmRenderer: 已进入目标选择模式，目标类型: ${targetType}`);
  }

  /**
   * 退出目标选择模式
   */
  private exitTargetSelectionMode(): void {
    if (!this.tileElements || this.tileElements.length === 0) {
      return;
    }

    // 清除目标选择模式标志
    this.isInTargetSelectionMode = false;

    // 移除全局点击监听器
    this.removeGlobalClickListener();

    // 移除所有目标选择相关的样式
    this.tileElements.forEach(tileElement => {
      if (tileElement) {
        tileElement.classList.remove('target-selection-enabled', 'target-selection-disabled');
      }
    });

    console.log('FarmRenderer: 已退出目标选择模式');
  }

  /**
   * 添加全局点击事件监听器
   */
  private addGlobalClickListener(): void {
    if (this.globalClickListener) {
      this.removeGlobalClickListener();
    }

    this.globalClickListener = (event: MouseEvent) => {
      this.handleGlobalClick(event);
    };

    // 延迟添加监听器，避免立即触发
    setTimeout(() => {
      document.addEventListener('click', this.globalClickListener as EventListener, true);
    }, 100);
  }

  /**
   * 移除全局点击事件监听器
   */
  private removeGlobalClickListener(): void {
    if (this.globalClickListener) {
      document.removeEventListener('click', this.globalClickListener as EventListener, true);
      this.globalClickListener = null;
    }
  }

  /**
   * 处理全局点击事件
   * @param event 鼠标点击事件
   */
  private handleGlobalClick(event: MouseEvent): void {
    if (!this.isInTargetSelectionMode) {
      return;
    }

    const target = event.target as HTMLElement;
    
    // 检查点击是否在农场网格内
    if (this.farmGridElement && this.farmGridElement.contains(target)) {
      // 点击在农场内，不退出目标选择模式
      return;
    }

    // 检查点击是否在地块元素内
    const clickedOnTile = this.tileElements.some(tileElement => 
      tileElement && tileElement.contains(target)
    );

    if (clickedOnTile) {
      // 点击在地块内，不退出目标选择模式（由地块点击事件处理）
      return;
    }

    // 检查点击是否在技能槽位或其他相关UI元素内
    const clickedOnSkillSlot = target.closest('.skill-slot') !== null;
    const clickedOnDebugPanel = target.closest('.debug-dropdown') !== null;
    
    if (clickedOnSkillSlot || clickedOnDebugPanel) {
      // 点击在技能槽位或调试面板内，不退出目标选择模式
      return;
    }

    // 点击在农场外，退出目标选择模式
    console.log('FarmRenderer: 检测到农场外点击，退出目标选择模式');
    this.eventSystem.emit('healing:exit_target_selection', {});
  }

  /**
   * 检查地块是否为指定目标类型的有效目标
   * @param tile 地块
   * @param targetType 目标类型
   * @returns 是否为有效目标
   */
  private isValidTargetForType(tile: Tile, targetType: string): boolean {
    switch (targetType) {
      case 'specified_crop':
        return tile.type === TileType.CROP;
      case 'specified_fruit':
        return tile.type === TileType.CROP && tile.crop !== null && tile.crop.isFruit();
      case 'specified_empty':
        return tile.type === TileType.EMPTY;
      case 'specified_weed':
        return tile.type === TileType.WEED;
      case 'specified_beast':
        return tile.beast !== null;
      case 'any_tile':
        return true; // 任意地块都可以选择
      default:
        return false;
    }
  }

  /**
   * 获取野兽图标
   * @param beastType 野兽类型
   * @returns 对应的表情符号或图标
   */
  private getBeastIcon(beastType: BeastType): string {
    // 根据野兽类型返回对应的表情符号
    switch (beastType) {
      // 基础野兽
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
      
      // 中级野兽
      case BeastType.WATER_BIRD:
        return '🦆';
      case BeastType.SCORPION:
        return '🦂';
      case BeastType.GOAT:
        return '🐐';
      case BeastType.BAT:
        return '🦇';
      
      // 精英野兽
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
      
      // 传说野兽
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
      
      // 兼容旧版本的野兽类型
      case BeastType.WOLF:
        return '🐺';
      case BeastType.BEAR:
        return '🐻';
      case BeastType.SPIDER:
        return '🕷️';
      case BeastType.SNAKE:
        return '🐍';
      
      default:
        return '🐾'; // 默认使用爪印图标
    }
  }

  /**
   * 创建野兽容器及其进度条
   * @param beast 野兽对象
   * @param beastIcon 野兽图标
   * @returns 野兽容器元素
   */
  private createBeastContainer(beast: any, beastIcon: string): HTMLElement {
    const container = document.createElement('div');
    container.className = 'beast-container';
    
    // 野兽图标
    const iconElement = document.createElement('div');
    iconElement.className = 'beast-icon';
    iconElement.textContent = beastIcon;
    
    // 野兽等级
    const levelElement = document.createElement('div');
    levelElement.className = 'beast-level';
    levelElement.textContent = `Lv.${beast.level}`;
    
    // 进度条容器
    const progressContainer = document.createElement('div');
    progressContainer.className = 'beast-progress-container';
    progressContainer.style.cssText = `
      position: absolute;
      bottom: 2px;
      left: 2px;
      right: 2px;
      display: flex;
      flex-direction: column;
      gap: 1px;
    `;
    
    // 饱腹感进度条
    const satietyBar = this.createProgressBar(beast.satiety, '#4CAF50');
    satietyBar.title = `饱腹感: ${beast.satiety}%`;
    
    // 怒气值进度条
    const rageBar = this.createProgressBar(beast.rage, '#FF5722');
    rageBar.title = `怒气值: ${beast.rage}%`;
    
    // 好感度进度条
    const likabilityBar = this.createProgressBar(beast.likability, '#FF69B4');
    likabilityBar.title = `好感度: ${beast.likability}%`;
    
    progressContainer.appendChild(satietyBar);
    progressContainer.appendChild(rageBar);
    progressContainer.appendChild(likabilityBar);
    
    container.appendChild(iconElement);
    container.appendChild(levelElement);
    container.appendChild(progressContainer);
    
    return container;
  }

  /**
   * 创建单个进度条
   * @param value 进度值 (0-100)
   * @param color 进度条颜色
   * @returns 进度条元素
   */
  private createProgressBar(value: number, color: string): HTMLElement {
    const progressBar = document.createElement('div');
    progressBar.className = 'beast-progress-bar';
    progressBar.style.cssText = `
      width: 100%;
      height: 2px;
      background-color: rgba(255, 255, 255, 0.3);
      border-radius: 1px;
      overflow: hidden;
    `;
    
    const progressFill = document.createElement('div');
    progressFill.className = 'beast-progress-fill';
    progressFill.style.cssText = `
      width: ${Math.max(0, Math.min(100, value))}%;
      height: 100%;
      background-color: ${color};
      border-radius: 1px;
      transition: width 0.3s ease;
    `;
    
    progressBar.appendChild(progressFill);
    return progressBar;
  }

  /**
   * 添加地块覆盖层
   * @param tileIndex 地块索引
   * @param overlayType 覆盖层类型
   */
  private addTileOverlay(tileIndex: number, overlayType: string): void {
    console.log(`FarmRenderer.addTileOverlay: 开始处理地块${tileIndex}, 覆盖层类型: ${overlayType}`);
    
    if (!this.tileElements[tileIndex]) {
      console.warn(`地块${tileIndex}不存在，无法添加覆盖层. tileElements长度: ${this.tileElements.length}`);
      return;
    }

    const tileElement = this.tileElements[tileIndex];
    console.log(`FarmRenderer.addTileOverlay: 找到地块元素`, tileElement);
    
    // 检查是否已存在相同类型的覆盖层
    if (tileElement.querySelector(`.tile-overlay-${overlayType}`)) {
      console.log(`地块${tileIndex}已存在${overlayType}覆盖层`);
      return;
    }

    // 创建覆盖层元素
    const overlayElement = document.createElement('div');
    overlayElement.className = `tile-overlay tile-overlay-${overlayType}`;
    console.log(`FarmRenderer.addTileOverlay: 创建覆盖层元素`, overlayElement);
    
    // 根据覆盖层类型设置样式和内容
    switch (overlayType) {
      case 'life_spring':
        overlayElement.innerHTML = '💧'; // 水滴图标表示泉水
        overlayElement.title = '生命之泉';
        console.log(`FarmRenderer.addTileOverlay: 设置生命之泉样式和内容`);
        break;
      default:
        overlayElement.innerHTML = '⭐'; // 默认星星图标
        overlayElement.title = '特效覆盖';
        break;
    }

    // 添加到地块元素中
    tileElement.appendChild(overlayElement);
    console.log(`FarmRenderer.addTileOverlay: 覆盖层已添加到地块${tileIndex}`, overlayElement);
    
    console.log(`在地块${tileIndex}添加${overlayType}覆盖层`);
  }

  /**
   * 移除地块覆盖层
   * @param tileIndex 地块索引
   * @param overlayType 覆盖层类型
   */
  private removeTileOverlay(tileIndex: number, overlayType: string): void {
    if (!this.tileElements[tileIndex]) {
      console.warn(`地块${tileIndex}不存在，无法移除覆盖层`);
      return;
    }

    const tileElement = this.tileElements[tileIndex];
    const overlayElement = tileElement.querySelector(`.tile-overlay-${overlayType}`);
    
    if (overlayElement) {
      overlayElement.remove();
      console.log(`从地块${tileIndex}移除${overlayType}覆盖层`);
    }
  }

  /**
   * 销毁渲染器，清理事件监听器
   */
  public destroy(): void {
    // 移除全局点击监听器
    this.removeGlobalClickListener();
    
    // 重置状态
    this.isInTargetSelectionMode = false;
    this.farmGridElement = null;
    this.tileElements = [];
    
    console.log('FarmRenderer: 渲染器已销毁，事件监听器已清理');
  }
}