/**
 * 简化版本的游戏入口点
 * 不依赖复杂的导入路径，便于调试
 */

// 基本初始化
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing simple version...');
  
  // 创建一个简单的游戏对象
  const game = {
    init: function() {
      console.log('Simple game initialized');
      this.setupUI();
      this.showWelcomeMessage();
    },
    
    setupUI: function() {
      // 获取DOM元素
      const farmGrid = document.getElementById('farm-grid');
      const waterBtn = document.getElementById('water-btn');
      const seedBtn = document.getElementById('seed-btn');
      const devBtn = document.getElementById('dev-btn');
      
      // 初始化农场网格
      if (farmGrid) {
        this.createFarmGrid(farmGrid, 5, 5);
      }
      
      // 添加按钮事件监听器
      if (waterBtn) {
        waterBtn.addEventListener('click', () => this.showMessage('水壶功能尚未实现'));
      }
      
      if (seedBtn) {
        seedBtn.addEventListener('click', () => this.showMessage('种子功能尚未实现'));
      }
      
      if (devBtn) {
        devBtn.addEventListener('click', () => this.toggleDevPanel());
      }
    },
    
    createFarmGrid: function(container: HTMLElement, rows: number, cols: number) {
      container.innerHTML = '';
      container.style.display = 'grid';
      container.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      container.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
      container.style.gap = '5px';
      
      for (let i = 0; i < rows * cols; i++) {
        const tile = document.createElement('div');
        tile.className = 'farm-tile';
        tile.textContent = '🟩';
        tile.style.padding = '10px';
        tile.style.textAlign = 'center';
        tile.style.fontSize = '24px';
        tile.style.cursor = 'pointer';
        
        tile.addEventListener('click', () => {
          this.onTileClick(tile, i);
        });
        
        container.appendChild(tile);
      }
    },
    
    onTileClick: function(tile: HTMLElement, index: number) {
      tile.textContent = '🌱';
      this.showMessage(`点击了地块 ${index + 1}`);
    },
    
    showMessage: function(message: string) {
      const messageContainer = document.getElementById('message-container');
      if (!messageContainer) return;
      
      const messageElement = document.createElement('div');
      messageElement.className = 'message';
      messageElement.textContent = message;
      
      messageContainer.appendChild(messageElement);
      
      // 3秒后自动消失
      setTimeout(() => {
        if (messageElement.parentElement) {
          messageElement.parentElement.removeChild(messageElement);
        }
      }, 3000);
    },
    
    showWelcomeMessage: function() {
      this.showMessage('欢迎来到简化版农场游戏！');
    },
    
    toggleDevPanel: function() {
      const devPanel = document.getElementById('dev-panel');
      if (devPanel) {
        devPanel.classList.toggle('active');
      }
    }
  };
  
  // 初始化游戏
  game.init();
}); 