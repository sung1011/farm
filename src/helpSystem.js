export const HelpSystem = {
    // 显示帮助面板
    showHelpPanel() {
        const helpPanel = document.getElementById('help-panel');
        
        if (!helpPanel) {
            console.error('找不到help-panel元素');
            return;
        }
        
        helpPanel.classList.add('active');
        
        // 默认显示简介标签页
        this.showHelpTab('intro');
        
        // 添加标签页切换事件
        const tabs = helpPanel.querySelectorAll('.help-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // 移除所有标签页的active类
                tabs.forEach(t => t.classList.remove('active'));
                
                // 为当前标签页添加active类
                tab.classList.add('active');
                
                // 显示对应的内容
                const tabId = tab.dataset.tab;
                this.showHelpTab(tabId);
            });
        });
        
        // 添加关闭按钮
        const closeBtn = helpPanel.querySelector('.close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                helpPanel.classList.remove('active');
            });
        }
    },
    
    // 显示指定的帮助标签页
    showHelpTab(tabId) {
        // 隐藏所有标签页内容
        const tabContents = document.querySelectorAll('.help-tab-content');
        tabContents.forEach(content => content.classList.remove('active'));
        
        // 显示选中的标签页内容
        const selectedTab = document.getElementById(`help-${tabId}`);
        if (selectedTab) {
            selectedTab.classList.add('active');
            
            // 根据标签页ID加载不同内容
            switch (tabId) {
                case 'intro':
                    this.loadHelpIntro(selectedTab);
                    break;
                case 'items':
                    this.loadItemGuide(selectedTab);
                    break;
                case 'beasts':
                    this.loadBeastGuide(selectedTab);
                    break;
            }
        }
    },
    
    // 加载游戏简介内容
    loadHelpIntro(container) {
        container.innerHTML = `
            <h3>游戏简介</h3>
            <div class="help-section">
                <p>欢迎来到农场养成游戏！在这个游戏中，你将扮演一位农场主，管理和发展自己的农场。</p>
                <h4>基础玩法</h4>
                <ul>
                    <li><b>清理杂草：</b>点击杂草地块，使用工人清理。清理后可能发现隐藏物品。</li>
                    <li><b>种植作物：</b>在空地上使用种子，种植不同品质的作物。</li>
                    <li><b>浇水促进生长：</b>使用水壶给作物浇水，加速生长。</li>
                    <li><b>收获果实：</b>作物成熟后，点击收获获得积分。</li>
                    <li><b>守卫作物：</b>作物被野兽攻击时，进入守卫模式保护作物。</li>
                </ul>
            </div>
            
            <div class="help-section">
                <h4>资源说明</h4>
                <ul>
                    <li><b>工人：</b>用于清理杂草，每个农场有固定数量工人。工人工作完成后会自动返回。</li>
                    <li><b>金币：</b>游戏中的货币，可用于购买物品。</li>
                    <li><b>积分：</b>收获作物获得，可用于解锁天赋。</li>
                    <li><b>作物数量：</b>农场最多同时拥有10个作物和果实。</li>
                </ul>
            </div>
            
            <div class="help-section">
                <h4>特殊功能</h4>
                <ul>
                    <li><b>宠物：</b>提供辅助能力，如兔子可以自动清理杂草，看门狗可以减少野兽伤害。</li>
                    <li><b>天赋：</b>使用积分解锁和升级各种能力，提升农场效率。</li>
                    <li><b>急救技能：</b>在守卫模式中使用，可以治疗地块、增加防御力等。</li>
                    <li><b>赛季排行：</b>与其他玩家竞争，获得额外奖励。</li>
                </ul>
            </div>
        `;
    },
    
    // 加载物品图鉴
    loadItemGuide(container) {
        let content = `<h3>物品图鉴</h3><div class="items-grid">`;
        
        // 遍历物品图鉴，生成物品卡片
        for (const itemName in this.itemGuide) {
            const item = this.itemGuide[itemName];
            content += `
                <div class="item-card">
                    <div class="item-icon">${item.icon}</div>
                    <div class="item-info">
                        <div class="item-name">${itemName}</div>
                        <div class="item-description">${item.description}</div>
                    </div>
                </div>
            `;
        }
        
        content += `</div>`;
        container.innerHTML = content;
        
        // 添加物品卡片点击事件
        const itemCards = container.querySelectorAll('.item-card');
        itemCards.forEach(card => {
            card.addEventListener('click', () => {
                // 移除其他卡片的selected类
                itemCards.forEach(c => c.classList.remove('selected'));
                
                // 为当前卡片添加selected类
                card.classList.add('selected');
            });
        });
    },
    
    // 加载野兽图鉴
    loadBeastGuide(container) {
        let content = `<h3>野兽图鉴</h3><div class="beasts-grid">`;
        
        // 遍历野兽图鉴，生成野兽卡片
        for (const beastName in this.beastGuide) {
            const beast = this.beastGuide[beastName];
            content += `
                <div class="beast-card">
                    <div class="beast-header">
                        <div class="beast-icon">${beast.icon}</div>
                        <div class="beast-name">${beastName}</div>
                        <div class="beast-type">${beast.type}</div>
                    </div>
                    <div class="beast-stats">
                        <div class="beast-stat"><span>生命:</span> ${beast.health}</div>
                        <div class="beast-stat"><span>攻击:</span> ${beast.damage}</div>
                        <div class="beast-stat"><span>速度:</span> ${beast.speed}</div>
                    </div>
                    <div class="beast-special">
                        <div class="special-title">特殊能力</div>
                        <div class="special-description">${beast.special}</div>
                    </div>
                    <div class="beast-strategy">
                        <div class="strategy-title">应对策略</div>
                        <div class="strategy-description">${beast.strategy}</div>
                    </div>
                </div>
            `;
        }
        
        content += `</div>`;
        container.innerHTML = content;
        
        // 添加野兽卡片点击事件
        const beastCards = container.querySelectorAll('.beast-card');
        beastCards.forEach(card => {
            card.addEventListener('click', () => {
                // 移除其他卡片的selected类
                beastCards.forEach(c => c.classList.remove('selected'));
                
                // 为当前卡片添加selected类
                card.classList.add('selected');
            });
        });
    },
    
    // 显示物品用途提示
    showItemTooltip(itemName, element) {
        // 检查物品是否在图鉴中
        if (!this.itemGuide[itemName]) return;
        
        const item = this.itemGuide[itemName];
        
        // 创建提示元素
        const tooltip = document.createElement('div');
        tooltip.className = 'item-tooltip';
        tooltip.innerHTML = `
            <div class="tooltip-header">
                <div class="tooltip-icon">${item.icon}</div>
                <div class="tooltip-name">${itemName}</div>
            </div>
            <div class="tooltip-description">${item.description}</div>
        `;
        
        // 添加到目标元素
        element.appendChild(tooltip);
        
        // 调整提示位置
        const rect = element.getBoundingClientRect();
        tooltip.style.left = `${rect.width}px`;
        tooltip.style.top = '0';
        
        // 确保提示不超出屏幕
        const tooltipRect = tooltip.getBoundingClientRect();
        if (tooltipRect.right > window.innerWidth) {
            tooltip.style.left = `-${tooltipRect.width}px`;
        }
        
        // 鼠标离开时移除提示
        element.addEventListener('mouseleave', () => {
            if (tooltip.parentNode === element) {
                element.removeChild(tooltip);
            }
        });
    },
    
    // 显示野兽提示
    showBeastTooltip(beastType, element) {
        // 检查野兽是否在图鉴中
        if (!this.beastGuide[beastType]) return;
        
        const beast = this.beastGuide[beastType];
        
        // 创建提示元素
        const tooltip = document.createElement('div');
        tooltip.className = 'beast-tooltip';
        tooltip.innerHTML = `
            <div class="tooltip-header">
                <div class="tooltip-icon">${beast.icon}</div>
                <div class="tooltip-name">${beastType}</div>
                <div class="tooltip-type">${beast.type}</div>
            </div>
            <div class="tooltip-stats">
                <div class="tooltip-stat"><span>生命:</span> ${beast.health}</div>
                <div class="tooltip-stat"><span>攻击:</span> ${beast.damage}</div>
                <div class="tooltip-stat"><span>速度:</span> ${beast.speed}</div>
            </div>
            <div class="tooltip-special">${beast.special}</div>
        `;
        
        // 添加到目标元素
        element.appendChild(tooltip);
        
        // 调整提示位置
        const rect = element.getBoundingClientRect();
        tooltip.style.left = `${rect.width}px`;
        tooltip.style.top = '0';
        
        // 确保提示不超出屏幕
        const tooltipRect = tooltip.getBoundingClientRect();
        if (tooltipRect.right > window.innerWidth) {
            tooltip.style.left = `-${tooltipRect.width}px`;
        }
        
        // 鼠标离开时移除提示
        element.addEventListener('mouseleave', () => {
            if (tooltip.parentNode === element) {
                element.removeChild(tooltip);
            }
        });
    },
    
    // 添加帮助提示
    addHelpTip(element, tipText) {
        const tipIcon = document.createElement('div');
        tipIcon.className = 'help-tip-icon';
        tipIcon.textContent = '?';
        
        element.appendChild(tipIcon);
        
        // 鼠标移入显示提示
        tipIcon.addEventListener('mouseenter', () => {
            const tipElement = document.createElement('div');
            tipElement.className = 'help-tip';
            tipElement.textContent = tipText;
            
            element.appendChild(tipElement);
            
            // 调整提示位置
            const iconRect = tipIcon.getBoundingClientRect();
            const tipRect = tipElement.getBoundingClientRect();
            
            if (iconRect.right + tipRect.width > window.innerWidth) {
                tipElement.style.left = `-${tipRect.width}px`;
            } else {
                tipElement.style.left = `${iconRect.width + 5}px`;
            }
            
            // 鼠标离开时移除提示
            tipIcon.addEventListener('mouseleave', () => {
                if (tipElement.parentNode === element) {
                    element.removeChild(tipElement);
                }
            });
        });
    }
}; 