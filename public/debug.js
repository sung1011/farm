// 调试辅助工具

(function() {
  // 在控制台中添加全局变量以便于访问
  window.debugFarm = {
    // 检查farm-grid元素
    checkFarmGrid: function() {
      const farmGrid = document.getElementById('farm-grid');
      console.log('Farm Grid 元素:', farmGrid);
      
      if (farmGrid) {
        // 检查计算样式
        const style = window.getComputedStyle(farmGrid);
        console.log('Farm Grid 样式:', {
          display: style.display,
          width: style.width,
          height: style.height,
          visibility: style.visibility,
          opacity: style.opacity,
          gridTemplateColumns: style.gridTemplateColumns
        });
        
        // 检查子元素数量
        console.log('Farm Grid 子元素数量:', farmGrid.children.length);
        
        // 返回计算高度（用于判断是否显示）
        return farmGrid.clientHeight;
      } else {
        console.error('找不到Farm Grid元素!');
        return 0;
      }
    },
    
    // 强制重新渲染地块
    forceRender: function() {
      if (window.game && window.game.getRenderManager) {
        const renderManager = window.game.getRenderManager();
        if (renderManager && typeof renderManager.forceRender === 'function') {
          console.log('正在强制重新渲染地块...');
          renderManager.forceRender();
          return true;
        } else {
          console.error('无法访问RenderManager的forceRender方法');
          return false;
        }
      } else {
        console.error('无法访问游戏实例或getRenderManager方法');
        return false;
      }
    },
    
    // 获取调试管理器
    getDebugManager: function() {
      if (window.game && window.game.getDebugManager) {
        return window.game.getDebugManager();
      } else {
        console.error('无法访问DebugManager');
        return null;
      }
    },
    
    // 检查并修复地块
    checkAndFixTiles: function() {
      const debugManager = this.getDebugManager();
      if (debugManager) {
        console.log('调用DebugManager修复地块');
        debugManager.checkAndFixFarmTiles();
        // 修复后强制渲染
        setTimeout(() => this.forceRender(), 100);
        return true;
      } else {
        console.error('无法修复地块 - DebugManager不可用');
        this.addPlaceholderTiles(); // 降级处理：使用占位地块
        return false;
      }
    },
    
    // 测试地块初始化事件流程
    testInitFarmTiles: function(size = 100) {
      const debugManager = this.getDebugManager();
      if (debugManager && typeof debugManager.testInitFarmTiles === 'function') {
        console.log(`开始测试地块初始化事件流程 (${size}个地块)`);
        debugManager.testInitFarmTiles(size);
        // 测试后强制渲染
        setTimeout(() => this.forceRender(), 200);
        return true;
      } else {
        console.error('无法测试地块初始化 - DebugManager不可用或方法不存在');
        return false;
      }
    },
    
    // 创建默认地块
    createDefaultTiles: function(count = 100) {
      const debugManager = this.getDebugManager();
      if (debugManager) {
        console.log(`调用DebugManager创建${count}个默认地块`);
        debugManager.createDefaultTiles(count);
        // 创建后强制渲染
        setTimeout(() => this.forceRender(), 100);
        return true;
      } else {
        console.error('无法创建默认地块 - DebugManager不可用');
        this.createTestTiles(); // 降级处理：使用测试地块
        return false;
      }
    },
    
    // 显示游戏状态摘要
    showStateSummary: function() {
      const debugManager = this.getDebugManager();
      if (debugManager) {
        console.log('获取游戏状态摘要');
        debugManager.showStateSummary();
        return true;
      } else {
        console.error('无法显示状态摘要 - DebugManager不可用');
        return false;
      }
    },
    
    // 创建测试地块
    createTestTiles: function() {
      const farmGrid = document.getElementById('farm-grid');
      if (!farmGrid) {
        console.error('找不到Farm Grid元素!');
        return;
      }
      
      // 清空现有内容
      farmGrid.innerHTML = '';
      
      // 创建测试地块
      const size = 10;
      farmGrid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      
      for (let i = 0; i < size * size; i++) {
        const tileElement = document.createElement('div');
        tileElement.className = 'farm-tile';
        tileElement.classList.add(['empty', 'weed', 'growing-crop', 'mature-crop', 'item'][i % 5]);
        tileElement.dataset.index = i.toString();
        
        // 添加图标
        const iconElement = document.createElement('span');
        iconElement.className = 'tile-icon';
        iconElement.textContent = ['🟫', '🌿', '🌱', '🍎', '📦'][i % 5];
        tileElement.appendChild(iconElement);
        
        // 点击事件
        tileElement.addEventListener('click', () => {
          console.log(`点击了测试地块 ${i}`);
        });
        
        farmGrid.appendChild(tileElement);
      }
      
      console.log(`创建了 ${size * size} 个测试地块`);
    },
    
    // 添加固定位置占位地块（不依赖游戏状态）
    addPlaceholderTiles: function() {
      const farmGrid = document.getElementById('farm-grid');
      if (!farmGrid) {
        console.error('找不到Farm Grid元素!');
        return;
      }
      
      // 如果已经有子元素则不添加
      if (farmGrid.children.length > 0) {
        console.log('农场网格已有地块，不添加占位地块');
        return;
      }
      
      // 添加占位地块
      farmGrid.style.gridTemplateColumns = 'repeat(10, 1fr)';
      
      // 添加100个占位地块
      for (let i = 0; i < 100; i++) {
        const tile = document.createElement('div');
        tile.className = 'farm-tile empty';
        tile.innerHTML = '<span class="tile-icon">🟫</span>';
        farmGrid.appendChild(tile);
      }
      
      console.log('已添加100个占位地块');
    }
  };
  
  // 检查并修复初始渲染问题
  window.addEventListener('DOMContentLoaded', function() {
    console.log('DOM加载完成，检查地块渲染...');
    
    // 延迟执行检查，给游戏初始化一些时间
    setTimeout(function() {
      const farmGrid = document.getElementById('farm-grid');
      
      if (farmGrid && farmGrid.children.length === 0) {
        console.log('检测到地块未渲染，尝试修复...');
        window.debugFarm.checkAndFixTiles();
      } else {
        console.log('地块已正常渲染或无法判断');
      }
    }, 800); // 增加延迟时间，确保游戏初始化完成
  });
  
  console.log('调试工具已加载，使用window.debugFarm访问');
})(); 