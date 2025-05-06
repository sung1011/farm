import { Game } from './core/Game';
import './styles/animations.css';

/**
 * 在窗口加载完成后初始化游戏
 */
document.addEventListener('DOMContentLoaded', () => {
  // 创建动画样式
  createAnimationStyles();
  
  // 创建并启动游戏
  const game = new Game();
  game.start();
  
  console.log('游戏初始化成功');
});

/**
 * 创建并附加动画样式到DOM
 */
function createAnimationStyles() {
  const style = document.createElement('style');
  
  // 定义动画样式
  style.textContent = `
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }
    
    @keyframes working-pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.2); }
      100% { transform: scale(1); }
    }
    
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }
    
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
      20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    
    @keyframes fade {
      0% { opacity: 1; }
      100% { opacity: 0; }
    }
  `;
  
  // 将样式添加到文档头部
  document.head.appendChild(style);
}