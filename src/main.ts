import { Game } from './core/Game';
import { ILLUSTRATION_ASSETS } from './ui/ArtAssets';
import './styles/animations.css';

console.log('游戏正在初始化...');

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM加载完成');

  // 注入 2.5D 微缩立体阳光草坪庭院背景（去除雾白遮罩，完整保留翡翠草地、苔藓灌木与鹅卵石景深）
  const backdrop = document.querySelector('.pastoral-backdrop') as HTMLElement | null;
  if (backdrop) {
    backdrop.style.backgroundImage = `radial-gradient(circle at 50% 42%, rgba(255, 248, 205, 0.08) 0%, rgba(12, 32, 10, 0.28) 100%), url('${ILLUSTRATION_ASSETS.pastoralValleyBg}')`;
  }

  createAnimationStyles();

  const game = new Game();
  console.log('游戏实例已创建');

  (window as any).game = game;

  game.start();
  console.log('游戏已启动');

  (window as any).checkRenderers = () => {
    console.log('检查渲染器状态:');
    console.log('顶部信息栏:', document.querySelector('.top-bar') ? '已渲染' : '未渲染');
    console.log('底部导航栏:', document.querySelector('.bottom-nav') ? '已渲染' : '未渲染');
    console.log('农场地图:', document.querySelector('.farm-map') ? '已渲染' : '未渲染');
  };

  setTimeout(() => {
    (window as any).checkRenderers();
  }, 1000);
});

function createAnimationStyles() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }

    @keyframes working-pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.16); }
      100% { transform: scale(1); }
    }

    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
      20%, 40%, 60%, 80% { transform: translateX(4px); }
    }

    @keyframes fade {
      0% { opacity: 1; }
      100% { opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}