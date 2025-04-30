import { Game } from './core/Game';
import { GameConfig } from './core/GameConfig';

/**
 * 农场游戏入口函数
 * 初始化游戏实例
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('DOM加载完成，正在初始化游戏...');
  
  try {
    // 创建动画样式
    createAnimationStyles();
    
    // 创建并启动游戏
    const game = new Game();
    game.start();
    
    console.log('游戏初始化成功');
  } catch (error) {
    console.error('游戏初始化错误:', error);
  }
});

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