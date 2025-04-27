import { GameState } from './core/GameState';
import { UIManager } from './ui/UIManager';
import { EventSystem, GameEvents } from './systems/EventSystem';
import { FarmSystem } from './systems/FarmSystem';
import { TileType } from './constants/GameConstants';

/**
 * 农场游戏入口函数
 * 初始化游戏状态和UI管理器
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('DOM加载完成，正在初始化游戏...');
  
  try {
    // 创建动画样式
    createAnimationStyles();
    
    // 创建事件系统
    const eventSystem = new EventSystem();
    
    // 创建游戏状态
    const gameState = new GameState();
    
    // 创建农场系统
    const farmSystem = new FarmSystem(eventSystem);
    
    // 初始化农场 (6x9格子 = 54个地块)
    farmSystem.initialize(54);
    
    // 创建UI管理器
    const uiManager = new UIManager(gameState);
    
    // 设置魔力恢复定时器
    setInterval(() => {
      if (gameState.mana < gameState.maxMana) {
        gameState.updateMana(1);
        uiManager.updateUI();
      }
    }, 1000);
    
    // 注册地块点击事件处理
    eventSystem.on(GameEvents.TILE_CLICKED, (data: { index: number }) => {
      farmSystem.handleTileClick(data.index);
    });
    
    // 注册农场事件与游戏状态的联动
    setupFarmEventHandlers(eventSystem, gameState, uiManager);
    
    // 将游戏实例挂载到全局变量，方便调试
    (window as any).game = {
      state: gameState,
      ui: uiManager,
      events: eventSystem,
      farm: farmSystem
    };
    
    console.log('游戏初始化成功');
  } catch (error) {
    console.error('游戏初始化错误:', error);
  }
});

/**
 * 设置农场事件处理器
 */
function setupFarmEventHandlers(eventSystem: EventSystem, gameState: GameState, uiManager: UIManager): void {
  // 处理种子获取事件
  eventSystem.on(GameEvents.FARM_SEED_OBTAINED, (data: { seeds: number }) => {
    // 这里可以更新游戏状态中的种子数量
    console.log(`获得了${data.seeds}个种子`);
  });
  
  // 处理水量增加事件
  eventSystem.on(GameEvents.FARM_WATER_ADDED, (data: { amount: number, total: number }) => {
    gameState.updateWater(data.amount);
    uiManager.updateUI();
  });
  
  // 处理农民分配事件
  eventSystem.on(GameEvents.FARM_FARMER_ASSIGNED, (data: { farmerId: string, tileIndex: number, duration: number }) => {
    gameState.updateBusyFarmers(1);
    uiManager.updateUI();
  });
  
  // 处理农民完成工作事件
  eventSystem.on(GameEvents.FARM_FARMER_FINISHED, () => {
    gameState.updateBusyFarmers(-1);
    uiManager.updateUI();
  });
  
  // 处理作物收获事件
  eventSystem.on(GameEvents.FARM_CROP_HARVESTED, (data: { tileIndex: number, quality: number }) => {
    // 根据品质增加金币
    const coins = data.quality * 5; // 简单的品质乘以5的收益
    gameState.updateCoins(coins);
    
    // 更新地块状态
    gameState.changeTileType(data.tileIndex, TileType.EMPTY);
    
    uiManager.updateUI();
  });
  
  // 其他事件处理...
}

/**
 * 创建动画样式
 */
function createAnimationStyles(): void {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeOut {
      from { opacity: 1; transform: translateY(0); }
      to { opacity: 0; transform: translateY(-20px); }
    }
    
    @keyframes floatUp {
      from { opacity: 1; transform: translateY(0); }
      to { opacity: 0; transform: translateY(-30px); }
    }
    
    @keyframes explosion {
      0% { transform: scale(0.5); opacity: 0; }
      20% { transform: scale(1.5); opacity: 1; }
      100% { transform: scale(2); opacity: 0; }
    }
    
    @keyframes fadeInOut {
      0% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
      10% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
    }
    
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }
  `;
  document.head.appendChild(style);
}