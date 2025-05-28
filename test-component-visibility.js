// 组件可见性测试脚本
// 在浏览器控制台中运行此脚本来测试组件的显示/隐藏功能

function testComponentVisibility() {
    console.log('=== 开始组件可见性测试 ===');
    
    // 检查游戏实例是否存在
    if (!window.game) {
        console.error('游戏实例未找到！请确保游戏已正确加载。');
        return;
    }
    
    const game = window.game;
    
    // 检查组件元素是否存在
    const beastBar = document.querySelector('.beast-data-bar') || document.querySelector('.beast-bar');
    const healingSkills = document.querySelector('.healing-skill-slots');
    
    console.log('野兽数据栏元素:', beastBar ? '找到' : '未找到');
    console.log('治疗技能栏元素:', healingSkills ? '找到' : '未找到');
    
    if (!beastBar && !healingSkills) {
        console.error('两个组件都未找到！');
        return;
    }
    
    // 获取当前页面状态
    const currentPage = game.gameState.activePage;
    console.log('当前页面:', currentPage);
    
    // 检查组件当前状态
    function checkComponentStatus() {
        const beastVisible = beastBar ? (window.getComputedStyle(beastBar).display !== 'none') : false;
        const healingVisible = healingSkills ? (window.getComputedStyle(healingSkills).display !== 'none') : false;
        
        console.log(`野兽数据栏可见性: ${beastVisible ? '可见' : '隐藏'}`);
        console.log(`治疗技能栏可见性: ${healingVisible ? '可见' : '隐藏'}`);
        
        return { beastVisible, healingVisible };
    }
    
    console.log('\n--- 当前状态 ---');
    checkComponentStatus();
    
    // 测试页面切换功能
    const pages = ['farm', 'shop', 'backpack', 'map'];
    let testIndex = 0;
    
    function runNextTest() {
        if (testIndex >= pages.length) {
            console.log('\n=== 测试完成 ===');
            // 恢复到农场页面
            switchToPage('farm');
            return;
        }
        
        const page = pages[testIndex];
        console.log(`\n--- 测试切换到: ${page} ---`);
        
        switchToPage(page);
        
        // 等待一点时间让事件处理完成
        setTimeout(() => {
            const status = checkComponentStatus();
            const shouldBeVisible = page === 'farm';
            
            // 验证结果
            if (beastBar) {
                const beastCorrect = status.beastVisible === shouldBeVisible;
                console.log(`野兽数据栏状态: ${beastCorrect ? '✓ 正确' : '✗ 错误'}`);
            }
            
            if (healingSkills) {
                const healingCorrect = status.healingVisible === shouldBeVisible;
                console.log(`治疗技能栏状态: ${healingCorrect ? '✓ 正确' : '✗ 错误'}`);
            }
            
            testIndex++;
            setTimeout(runNextTest, 500);
        }, 200);
    }
    
    function switchToPage(page) {
        // 更新游戏状态
        game.gameState.activePage = page;
        
        // 触发页面切换事件
        game.eventSystem.emit('game:mode_changed', { mode: page });
        
        console.log(`已切换到页面: ${page}`);
    }
    
    // 开始测试
    setTimeout(runNextTest, 1000);
}

// 检查位置和宽度设置
function testComponentLayout() {
    console.log('\n=== 检查组件布局 ===');
    
    const beastBar = document.querySelector('.beast-data-bar') || document.querySelector('.beast-bar');
    const healingSkills = document.querySelector('.healing-skill-slots');
    
    if (beastBar) {
        const style = window.getComputedStyle(beastBar);
        console.log('野兽数据栏布局:');
        console.log(`  position: ${style.position}`);
        console.log(`  left: ${style.left}`);
        console.log(`  transform: ${style.transform}`);
        console.log(`  max-width: ${style.maxWidth}`);
        console.log(`  width: ${style.width}`);
        console.log(`  bottom: ${style.bottom}`);
    }
    
    if (healingSkills) {
        const style = window.getComputedStyle(healingSkills);
        console.log('治疗技能栏布局:');
        console.log(`  position: ${style.position}`);
        console.log(`  left: ${style.left}`);
        console.log(`  transform: ${style.transform}`);
        console.log(`  max-width: ${style.maxWidth}`);
        console.log(`  width: ${style.width}`);
        console.log(`  bottom: ${style.bottom}`);
    }
    
    // 检查农场网格宽度作为对比
    const farmGrid = document.getElementById('farm-grid');
    if (farmGrid) {
        const style = window.getComputedStyle(farmGrid);
        console.log('农场网格布局:');
        console.log(`  max-width: ${style.maxWidth}`);
        console.log(`  width: ${style.width}`);
    }
}

// 自动运行测试
console.log('组件可见性测试脚本已加载');
console.log('运行 testComponentVisibility() 开始测试组件显示/隐藏');
console.log('运行 testComponentLayout() 检查组件布局');

// 等待页面加载完成后自动运行测试
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(testComponentVisibility, 2000);
    });
} else {
    setTimeout(testComponentVisibility, 2000);
}
