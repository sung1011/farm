/**
 * closeModalOnOutsideClick.js
 * 
 * 点击弹框以外区域关闭弹框
 */

// 当文档加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 使用setTimeout确保在游戏实例完全初始化后执行
    setTimeout(() => {
        initializeOutsideClickHandler();
    }, 500);
});

// 初始化外部点击处理函数
function initializeOutsideClickHandler() {
    // 特别处理help-icon的点击事件，确保它能正常工作
    const helpIcon = document.getElementById('help-icon');
    if (helpIcon) {
        const gameInstance = window.game; // 获取游戏实例
        
        helpIcon.addEventListener('click', (e) => {
            // 确保事件不会冒泡到文档
            e.stopPropagation();
            
            // 直接调用游戏实例的showHelpPanel方法
            if (gameInstance && typeof gameInstance.showHelpPanel === 'function') {
                gameInstance.showHelpPanel();
            }
        }, true);
    }
    
    // 使用事件委托，给文档添加点击事件
    document.addEventListener('click', (event) => {
        // 检查是否点击的是help-icon或其内部元素，如果是则不处理
        if (event.target.closest('#help-icon')) {
            return;
        }
        
        // 检查当前页面上所有激活的弹框
        const activeModals = document.querySelectorAll('.panel.active, .talent-panel.active, #skill-slots-panel.active, .skill-selection-panel, .battle-stats-panel, #season-panel.active');
        
        if (!activeModals.length) return; // 如果没有激活的弹框，不执行任何操作
        
        // 检查点击元素是否是在按钮上，如果是按钮点击则不处理
        if (event.target.tagName === 'BUTTON' || 
            event.target.closest('button') || 
            event.target.classList.contains('talent-button') || 
            event.target.classList.contains('skill-button') ||
            event.target.closest('.talent-button') ||
            event.target.closest('.skill-button')) {
            return;
        }
        
        let clickedInsideModal = false;
        
        // 检查点击是否发生在某个弹框内部
        activeModals.forEach(modal => {
            if (modal.contains(event.target)) {
                clickedInsideModal = true;
            }
        });
        
        // 如果点击不是在弹框内部，关闭弹框
        if (!clickedInsideModal) {
            activeModals.forEach(modal => {
                // 如果是战斗统计面板，使用特殊的关闭动画
                if (modal.classList.contains('battle-stats-panel')) {
                    modal.classList.add('closing');
                    setTimeout(() => {
                        if (modal.parentNode) {
                            modal.parentNode.removeChild(modal);
                        }
                    }, 300);
                } else if (modal.id === 'skill-selection-panel') {
                    // 对于技能选择面板，需要完全移除
                    if (modal.parentNode) {
                        modal.parentNode.removeChild(modal);
                    }
                } else {
                    // 常规面板使用移除active类的方式关闭
                    modal.classList.remove('active');
                }
            });
        }
    });
    
    // 动态监听DOM变化，处理新添加的弹框
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length) {
                mutation.addedNodes.forEach((node) => {
                    // 如果添加的是元素节点且是弹框相关
                    if (node.nodeType === 1 && 
                        (node.classList && 
                         (node.classList.contains('panel') || 
                          node.classList.contains('talent-panel') || 
                          node.id === 'skill-slots-panel' || 
                          node.classList.contains('skill-selection-panel') || 
                          node.classList.contains('battle-stats-panel') ||
                          node.id === 'season-panel'))) {
                        // 确保弹框内的交互元素点击事件不冒泡
                        const buttons = node.querySelectorAll('button, select, input, .talent-button, .skill-button');
                        buttons.forEach(button => {
                            button.addEventListener('click', (e) => {
                                e.stopPropagation();
                            });
                        });
                    }
                });
            }
        });
    });
    
    // 配置观察选项
    const config = { childList: true, subtree: true };
    
    // 开始在整个文档上观察变化
    observer.observe(document.body, config);
} 