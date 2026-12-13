import { Game } from './core/Game';
import { ILLUSTRATION_ASSETS } from './ui/ArtAssets';
import './styles/animations.css';

console.log('游戏正在初始化...');

// 在DOM加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM加载完成');

  const backdrop = document.querySelector('.pastoral-backdrop') as HTMLElement | null;
  if (backdrop) {
    backdrop.style.backgroundImage = `linear-gradient(180deg, rgba(247, 243, 232, 0.36) 0%, rgba(247, 243, 232, 0.2) 45%, rgba(236, 228, 208, 0.52) 100%), url('${ILLUSTRATION_ASSETS.pastoralValleyBg}')`;
  }

  // 创建动画样式
  createAnimationStyles();

  // 创建并启动游戏
  const game = new Game();
  console.log('游戏实例已创建');

  // 将game对象添加到window对象中，以便ToastUtil等工具类使用
  (window as any).game = game;

  // 启动游戏
  game.start();
  console.log('游戏已启动');

  // 添加全局调试辅助函数
  (window as any).checkRenderers = () => {
    console.log('检查渲染器状态:');
    console.log('顶部信息栏:', document.querySelector('.top-bar') ? '已渲染' : '未渲染');
    console.log('底部导航栏:', document.querySelector('.bottom-nav') ? '已渲染' : '未渲染');
    console.log('农场地图:', document.querySelector('.farm-map') ? '已渲染' : '未渲染');
  };

  // 延迟检查渲染器状态
  setTimeout(() => {
    (window as any).checkRenderers();
  }, 1000);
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