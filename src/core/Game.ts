import { GameStore } from './GameStore';
import { EventSystem, GameEvents } from '../systems/EventSystem';
import { ResourceManager } from '../managers/ResourceManager';
import { EntityManager } from '../managers/EntityManager';
import { RenderManager } from '../managers/RenderManager';
import { DebugManager } from '../managers/DebugManager';
import { TileType, BeastType, GameMode, Tile, Effect } from '../types/index.d';

/**
 * 游戏核心类
 * 负责初始化和协调游戏的各个系统
 */
export class Game {
  private store: GameStore;
  private eventSystem: EventSystem;
  private resourceManager: ResourceManager;
  private entityManager: EntityManager;
  private renderManager: RenderManager;
  private debugManager: DebugManager;
  private gameLoopInterval: number | null = null;
  private lastUpdateTime: number = 0;
  
  /**
   * 构造函数
   */
  constructor() {
    // 创建事件系统
    this.eventSystem = new EventSystem();
    
    // 直接创建状态管理器，而不是通过适配器
    this.store = new GameStore({});
    
    // 设置事件系统和存储之间的事件转发
    this.setupEventForwarding();
    
    // 创建资源管理器
    this.resourceManager = new ResourceManager();
    
    // 创建实体管理器
    this.entityManager = new EntityManager(this.store, this.eventSystem);
    
    // 创建渲染管理器
    this.renderManager = new RenderManager(this.store, this.eventSystem);
    
    // 创建调试管理器
    this.debugManager = new DebugManager(this.store, this.eventSystem);
  }
  
  /**
   * 设置事件系统和存储之间的事件转发
   * 从StoreAdapter中移植过来的功能
   */
  private setupEventForwarding(): void {
    // 监听事件系统中的事件，并将其转发到存储
    this.eventSystem.on(GameEvents.PLAYER_UPDATED, (data) => {
      this.store.dispatch(GameEvents.PLAYER_UPDATED, data);
    });
    
    this.eventSystem.on(GameEvents.ITEM_ADD, (data) => {
        this.store.dispatch(GameEvents.ITEM_ADD, data);
    });
    
    this.eventSystem.on(GameEvents.GAME_MODE_CHANGED, (data) => {
      this.store.dispatch(GameEvents.GAME_MODE_CHANGED, data);
    });
    
    this.eventSystem.on(GameEvents.BATTLE_STARTED, (data) => {
      this.store.dispatch(GameEvents.BATTLE_STARTED, data);
    });
    
    this.eventSystem.on(GameEvents.BATTLE_ENDED, (data) => {
      this.store.dispatch(GameEvents.BATTLE_ENDED, data);
    });
    
    this.eventSystem.on(GameEvents.STATE_UPDATED, (data) => {
      this.store.dispatch(GameEvents.STATE_UPDATED, data);
    });
    
    this.eventSystem.on(GameEvents.TILE_INITIALIZED, (data) => {
      console.log('接收到INIT_FARM_TILES事件', data);
      this.store.dispatch(GameEvents.TILE_INITIALIZED, data);
    });
    
    this.eventSystem.on(GameEvents.TILE_UPDATED, (data) => {
      console.log('接收到UPDATE_TILE事件', data);
      this.store.dispatch(GameEvents.TILE_UPDATED, data);
    });
    
    // 从存储转发状态更改事件到事件系统
    this.store.subscribe('state:updated', (data) => {
      this.eventSystem.emit(GameEvents.STATE_UPDATED, data);
    });
  }
  
  /**
   * 初始化游戏
   * @returns Promise<void>
   */
  async init(): Promise<void> {
    console.log('Initializing game...');
    
    // 加载资源
    await this.loadResources();
    
    // 初始化农场地块
    this.entityManager.initFarmTiles(100); // 10x10网格
    
    // 初始化玩家数据 - 直接使用store而不是storeAdapter
    this.store.dispatch(GameEvents.PLAYER_UPDATED, {
      name: '农场主',
      level: 1,
      gold: 100,
      score: 0,
      staminaMax: 100000,
      staminaCurrent: 100000,
      talentPoints: 0
    });
    
    // 初始化背包 - 直接使用store而不是storeAdapter
    this.store.dispatch(GameEvents.ITEM_ADD, {
      name: '种子',
      quantity: 10,
      quality: 1
    });
    
    this.store.dispatch(GameEvents.ITEM_ADD, {
      name: '水壶',
      quantity: 1,
      type: '普通水壶'
    });
    
    // 设置游戏模式 - 直接使用store而不是storeAdapter
    this.store.dispatch(GameEvents.GAME_MODE_CHANGED, GameMode.PLANTING);
    
    // 启动游戏循环
    this.startGameLoop();
    
    // 检查状态
    this.debugManager.showStateSummary();
    
    // 检查并修复地块
    this.debugManager.checkAndFixFarmTiles();
    
    // 发送游戏初始化完成事件
    this.eventSystem.emit(GameEvents.GAME_INITIALIZED, null);
    
    // 确保地块被渲染 - 延迟执行以确保DOM已就绪
    // setTimeout(() => {
    //   console.log('强制重新渲染农场地块');
    //   this.renderManager.forceRender();
      
    //   // 再次检查状态
    //   this.debugManager.showStateSummary();
    // }, 300);
    
    console.log('Game initialized');
  }
  
  /**
   * 加载游戏资源
   */
  private async loadResources(): Promise<void> {
    return new Promise((resolve) => {
      this.resourceManager.preloadGameResources(
        (percent) => {
          console.log(`Loading resources: ${percent.toFixed(0)}%`);
        },
        () => {
          console.log('Resources loaded');
          resolve();
        }
      );
    });
  }
  
  /**
   * 启动游戏循环
   */
  private startGameLoop(): void {
    if (this.gameLoopInterval !== null) {
      clearInterval(this.gameLoopInterval);
    }
    
    this.lastUpdateTime = Date.now();
    
    // 使用requestAnimationFrame代替setInterval，以获得更平滑的动画
    const gameLoop = () => {
      const currentTime = Date.now();
      const deltaTime = (currentTime - this.lastUpdateTime) / 1000; // 转换为秒
      
      this.update(deltaTime);
      
      this.lastUpdateTime = currentTime;
      requestAnimationFrame(gameLoop);
    };
    
    requestAnimationFrame(gameLoop);
  }
  
  /**
   * 游戏更新逻辑
   * @param deltaTime 距离上次更新的时间间隔（秒）
   */
  private update(deltaTime: number): void {
    const state = this.store.getState();
    
    // 战斗模式下更新逻辑
    if (state.ui.currentMode === GameMode.BATTLE && state.battle.inProgress) {
      this.updateBattle(deltaTime);
    }
    
    // 种植模式下更新逻辑
    if (state.ui.currentMode === GameMode.PLANTING) {
      this.updateFarm(deltaTime);
    }
    
    // 更新全局效果
    this.updateEffects(deltaTime);
  }
  
  /**
   * 更新战斗逻辑
   * @param deltaTime 时间间隔
   */
  private updateBattle(deltaTime: number): void {
    const state = this.store.getState();
    
    // 更新战斗计时器
    if (state.battle.timer > 0) {
      this.store.dispatch(GameEvents.BATTLE_STARTED, {
        timer: state.battle.timer - deltaTime
      });
    } else if (state.battle.timer <= 0 && state.battle.inProgress) {
      // 战斗时间结束，结算战斗结果
      const victory = this.checkBattleResult();
      this.endBattle(victory);
    }
    
    // 更新野兽行为
    Object.keys(state.beasts).forEach(beastId => {
      this.updateBeastBehavior(beastId, deltaTime);
    });
    
    // 更新地块攻击
    this.updateTileAttacks(deltaTime);
  }
  
  /**
   * 检查战斗结果
   * @returns 是否获胜
   */
  private checkBattleResult(): boolean {
    const state = this.store.getState();
    
    // 如果没有野兽了，玩家获胜
    if (Object.keys(state.beasts).length === 0) {
      return true;
    }
    
    // 如果所有作物都被摧毁，玩家失败
    const hasAliveCrops = state.farm.tiles.some((tile: Tile) => 
      (tile.type === TileType.GROWING_CROP || tile.type === TileType.MATURE_CROP) && 
      tile.health > 0
    );
    
    return hasAliveCrops;
  }
  
  /**
   * 结束战斗
   * @param victory 是否获胜
   */
  private endBattle(victory: boolean): void {
    this.store.dispatch(GameEvents.BATTLE_ENDED, { victory });
    
    // 如果获胜，给予奖励
    if (victory) {
      this.giveReward();
    }
  }
  
  /**
   * 给予战斗奖励
   */
  private giveReward(): void {
    // 根据关卡和难度计算奖励
    const state = this.store.getState();
    const level = state.farm.level;
    const goldReward = 50 * level;
    
    this.store.dispatch(GameEvents.PLAYER_UPDATED, {
      gold: state.player.gold + goldReward
    });
    
    this.store.dispatch(GameEvents.STATE_UPDATED, {
      text: `战斗胜利！获得 ${goldReward} 金币奖励`,
      type: 'success'
    });
  }
  
  /**
   * 更新野兽行为
   * @param beastId 野兽ID
   * @param deltaTime 时间间隔
   */
  private updateBeastBehavior(beastId: string, deltaTime: number): void {
    const state = this.store.getState();
    const beast = state.beasts[beastId];
    
    if (!beast) return;
    
    // 更新野兽特殊能力冷却
    if (beast.specialAbilities && beast.specialAbilities.length > 0) {
      const updatedAbilities = beast.specialAbilities.map((ability: any) => {
        if (ability.currentCooldown > 0) {
          return {
            ...ability,
            currentCooldown: ability.currentCooldown - deltaTime
          };
        }
        return ability;
      });
      
      this.entityManager.updateBeast(beastId, {
        specialAbilities: updatedAbilities
      });
    }
    
    // TODO: 实现更复杂的野兽AI行为
  }
  
  /**
   * 更新地块攻击
   * @param deltaTime 时间间隔
   */
  private updateTileAttacks(deltaTime: number): void {
    // TODO: 实现地块攻击逻辑
  }
  
  /**
   * 更新农场逻辑
   * @param deltaTime 时间间隔
   */
  private updateFarm(deltaTime: number): void {
    const state = this.store.getState();
    
    // 更新作物生长
    state.farm.tiles.forEach((tile: Tile, index: number) => {
      if (tile.type === TileType.GROWING_CROP && tile.crop) {
        const crop = tile.crop;
        
        // 计算生长增量
        let growthIncrement = deltaTime * 5; // 基础生长速度
        
        // 水分影响生长速度
        if (crop.waterLevel > 70) {
          growthIncrement *= 1.5; // 水分充足，生长加速
        } else if (crop.waterLevel < 30) {
          growthIncrement *= 0.5; // 水分不足，生长减慢
        }
        
        // 更新作物生长进度
        const newGrowth = Math.min(crop.growth + growthIncrement, crop.maxGrowth);
        
        // 更新作物水分，随时间自然减少
        const newWaterLevel = Math.max(0, crop.waterLevel - deltaTime * 2);
        
        // 检查是否已经成熟
        if (newGrowth >= crop.maxGrowth) {
          // 作物成熟，转为成熟状态
          this.entityManager.updateTile(index, {
            type: TileType.MATURE_CROP,
            crop: {
              ...crop,
              growth: crop.maxGrowth,
              waterLevel: newWaterLevel
            }
          });
          
          // 发送作物成熟事件
          this.eventSystem.emit(GameEvents.CROP_HARVESTED, { index, crop });
        } else {
          // 更新作物生长状态
          this.entityManager.updateTile(index, {
            crop: {
              ...crop,
              growth: newGrowth,
              waterLevel: newWaterLevel
            }
          });
        }
      }
    });
  }
  
  /**
   * 更新效果
   * @param deltaTime 时间间隔
   */
  private updateEffects(deltaTime: number): void {
    const state = this.store.getState();
    
    // 更新地块效果
    state.farm.tiles.forEach((tile: Tile, index: number) => {
      if (tile.effects && tile.effects.length > 0) {
        const currentTime = Date.now();
        const activeEffects = tile.effects.filter((effect: Effect) => {
          return (effect.startTime + effect.duration * 1000) > currentTime;
        });
        
        // 如果有效果过期，更新地块
        if (activeEffects.length !== tile.effects.length) {
          this.entityManager.updateTile(index, {
            effects: activeEffects
          });
        }
      }
    });
    
    // 更新野兽效果
    Object.keys(state.beasts).forEach(beastId => {
      const beast = state.beasts[beastId];
      if (beast.effects && beast.effects.length > 0) {
        const currentTime = Date.now();
        const activeEffects = beast.effects.filter((effect: any) => {
          return (effect.startTime + effect.duration * 1000) > currentTime;
        });
        
        // 如果有效果过期，更新野兽
        if (activeEffects.length !== beast.effects.length) {
          this.entityManager.updateBeast(beastId, {
            effects: activeEffects
          });
        }
      }
    });
  }
  
  /**
   * 获取事件系统
   * @returns EventSystem 实例
   */
  getEventSystem(): EventSystem {
    return this.eventSystem;
  }
  
  /**
   * 获取存储实例
   * @returns GameStore 实例
   */
  getStore(): GameStore {
    return this.store;
  }
  
  /**
   * 获取资源管理器
   * @returns 资源管理器
   */
  getResourceManager(): ResourceManager {
    return this.resourceManager;
  }
  
  /**
   * 获取实体管理器
   * @returns 实体管理器
   */
  getEntityManager(): EntityManager {
    return this.entityManager;
  }
  
  /**
   * 获取渲染管理器
   * @returns 渲染管理器
   */
  getRenderManager(): RenderManager {
    return this.renderManager;
  }
  
  /**
   * 获取调试管理器
   * @returns 调试管理器
   */
  getDebugManager(): DebugManager {
    return this.debugManager;
  }
} 