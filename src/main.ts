import { Game } from './core/Game';

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', async () => {
  console.log('DOM loaded, initializing game...');
  
  try {
    // 创建游戏实例
    const game = new Game();
    
    // 初始化游戏
    await game.init();
    
    // 将游戏实例挂载到全局变量，方便调试
    (window as any).game = game;
    
    console.log('Game successfully initialized');
  } catch (error) {
    console.error('Error initializing game:', error);
  }
}); 