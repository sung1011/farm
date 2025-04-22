export const InventorySystem = {
    // 显示背包面板
    showBackpackPanel() {
        document.getElementById('backpack-panel').classList.add('active');
    },
    
    // 显示背包内容
    showBackpack() {
        // 获取背包面板
        const backpackPanel = document.getElementById('backpack-panel');
        backpackPanel.classList.add('active');
        
        // 获取背包内容区域
        const backpackContent = document.getElementById('backpack-content');
        backpackContent.innerHTML = '';
        
        // 获取物品分类标签区域
        const tabsContainer = document.getElementById('backpack-tabs');
        tabsContainer.innerHTML = '';
        
        // 获取所有物品
        const items = this.inventory.getItems();
        
        // 按类型分组
        const itemsByType = {};
        items.forEach(item => {
            if (!itemsByType[item.name]) {
                itemsByType[item.name] = [];
            }
            itemsByType[item.name].push(item);
        });
        
        // 创建分类标签
        for (const itemType in itemsByType) {
            const tab = document.createElement('div');
            tab.className = 'backpack-tab';
            tab.textContent = itemType;
            tab.setAttribute('data-type', itemType);
            
            tab.addEventListener('click', () => {
                // 移除所有标签的活动状态
                document.querySelectorAll('.backpack-tab').forEach(t => t.classList.remove('active'));
                // 设置当前标签为活动状态
                tab.classList.add('active');
                
                // 显示该类型的物品
                this.showBackpackItems(itemType);
            });
            
            tabsContainer.appendChild(tab);
        }
        
        // 默认选中第一个标签
        if (tabsContainer.firstChild) {
            tabsContainer.firstChild.classList.add('active');
            this.showBackpackItems(tabsContainer.firstChild.getAttribute('data-type'));
        }
        
        // 添加关闭按钮
        const closeButton = document.getElementById('close-backpack');
        if (!closeButton.hasListener) {
            closeButton.addEventListener('click', () => {
                backpackPanel.classList.remove('active');
            });
            closeButton.hasListener = true;
        }
    },
    
    // 显示指定类型的背包物品
    showBackpackItems(itemType) {
        const backpackContent = document.getElementById('backpack-content');
        backpackContent.innerHTML = '';
        
        // 获取该类型的所有物品
        const items = this.inventory.getItems().filter(item => item.name === itemType);
        
        // 按品质和类型分组
        const groupedItems = {};
        
        items.forEach(item => {
            // 创建分组键
            let key;
            if (item.quality) {
                key = `${item.quality}级`;
            } else if (item.type) {
                key = item.type;
            } else {
                key = '普通';
            }
            
            if (!groupedItems[key]) {
                groupedItems[key] = { ...item, count: 0 };
            }
            
            groupedItems[key].count += item.count || 1;
        });
        
        // 为每组物品创建条目
        for (const key in groupedItems) {
            const group = groupedItems[key];
            
            const itemElement = document.createElement('div');
            itemElement.className = 'backpack-item';
            
            // 物品图标
            const icon = document.createElement('div');
            icon.className = 'item-icon';
            // 根据物品类型设置图标
            if (this.itemGuide[group.name] && this.itemGuide[group.name].icon) {
                icon.innerHTML = this.itemGuide[group.name].icon;
            } else {
                icon.innerHTML = '📦'; // 默认图标
            }
            itemElement.appendChild(icon);
            
            // 物品信息
            const info = document.createElement('div');
            info.className = 'item-info';
            
            // 名称
            const name = document.createElement('div');
            name.className = 'item-name';
            name.textContent = `${group.name} ${key}`;
            info.appendChild(name);
            
            // 数量
            const count = document.createElement('div');
            count.className = 'item-count';
            count.textContent = `x${group.count}`;
            info.appendChild(count);
            
            itemElement.appendChild(info);
            
            // 物品描述
            if (this.itemGuide[group.name] && this.itemGuide[group.name].description) {
                const description = document.createElement('div');
                description.className = 'item-description';
                description.textContent = this.itemGuide[group.name].description;
                itemElement.appendChild(description);
            }
            
            // 使用按钮
            const useBtn = document.createElement('button');
            useBtn.className = 'use-item-btn';
            useBtn.textContent = '使用';
            useBtn.addEventListener('click', () => {
                this.useItem(group.name, group.quality, group.type);
                document.getElementById('backpack-panel').classList.remove('active');
            });
            itemElement.appendChild(useBtn);
            
            backpackContent.appendChild(itemElement);
        }
    },
    
    // 使用物品
    useItem(name, quality = null, type = null) {
        // 检查是否有此物品
        const items = this.inventory.getItems().filter(item => 
            item.name === name && 
            (quality === null || item.quality === quality) &&
            (type === null || item.type === type)
        );
        
        if (items.length === 0 || items[0].count <= 0) {
            this.showMessage(`没有${quality ? quality + '级' : ''}${type ? type : ''}${name}！`, 'error');
            return;
        }
        
        // 根据物品类型执行不同操作
        if (name === '种子') {
            // 选择种子品质
            this.selectSeed(quality);
            this.showMessage(`已选择${quality}级种子，点击空地即可种植`, 'success');
        } else if (name === '水壶') {
            // 选择水壶类型
            this.selectWaterPot(type);
            this.showMessage(`已选择${type}，点击作物即可浇水`, 'success');
        } else if (name === '宠物') {
            // 启用宠物
            this.selectPet(type);
            this.showMessage(`已启用${type}的辅助能力`, 'success');
        } else if (name === '炸弹') {
            // 设置为炸弹模式
            this.mode = 'explosive';
            this.showMessage('选择一个空地块放置炸弹', 'info');
            
            // 消耗一个炸弹
            this.inventory.removeItem(name, 1);
        }
    },
    
    // 显示种子选择面板
    showSeedSelection(quality) {
        const selectionPanel = document.getElementById('seed-selection-panel');
        selectionPanel.innerHTML = '';
        selectionPanel.classList.add('active');
        
        // 标题
        const title = document.createElement('h3');
        title.textContent = '选择种子品质';
        selectionPanel.appendChild(title);
        
        // 获取所有种子物品
        const seedItems = this.inventory.getItems().filter(item => item.name === '种子');
        const seedsByQuality = {};
        
        // 按品质分组
        seedItems.forEach(item => {
            if (!seedsByQuality[item.quality]) {
                seedsByQuality[item.quality] = 0;
            }
            seedsByQuality[item.quality] += item.count;
        });
        
        // 创建品质选择按钮
        for (const quality in seedsByQuality) {
            const qualityBtn = document.createElement('div');
            qualityBtn.className = 'seed-quality-btn';
            if (parseInt(quality) === this.selectedSeedQuality) {
                qualityBtn.classList.add('selected');
            }
            
            qualityBtn.innerHTML = `
                <span class="quality-star">${quality}★</span>
                <span class="quality-count">x${seedsByQuality[quality]}</span>
            `;
            
            qualityBtn.addEventListener('click', () => {
                this.selectSeed(parseInt(quality));
                selectionPanel.classList.remove('active');
            });
            
            selectionPanel.appendChild(qualityBtn);
        }
        
        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            selectionPanel.classList.remove('active');
        });
        selectionPanel.appendChild(closeBtn);
    },
    
    // 选择种子品质
    selectSeed(quality) {
        const seedItems = this.inventory.getItems().filter(item => 
            item.name === '种子' && item.quality === quality);
        
        if (seedItems.length === 0) {
            this.showMessage(`没有${quality}级种子！`, 'error');
            return;
        }
        
        this.selectedSeedQuality = quality;
        this.updateSeedButton();
        
        // 将用户模式设置为种植模式
        this.mode = 'plant';
        
        // 更新按钮样式
        const seedQualityBtns = document.querySelectorAll('.seed-quality-btn');
        seedQualityBtns.forEach(btn => {
            btn.classList.remove('selected');
            if (btn.querySelector('.quality-star').textContent.startsWith(quality.toString())) {
                btn.classList.add('selected');
            }
        });
    },
    
    // 更新种子按钮
    updateSeedButton() {
        const seedBtn = document.getElementById('seed-btn');
        const seedItems = this.inventory.getItems().filter(item => item.name === '种子');
        
        // 更新种子按钮显示
        if (seedItems.length > 0) {
            // 按品质分组统计种子数量
            const seedsByQuality = {};
            seedItems.forEach(item => {
                if (!seedsByQuality[item.quality]) {
                    seedsByQuality[item.quality] = 0;
                }
                seedsByQuality[item.quality] += item.count;
            });
            
            // 更新按钮内容
            let buttonContent = '';
            
            // 添加种子图标
            buttonContent += '<div class="tool-icon">' + (this.itemGuide['种子'].icon || '🌱') + '</div>';
            
            // 添加已选种子品质星级
            buttonContent += `<div class="selected-quality">${this.selectedSeedQuality}★</div>`;
            
            // 添加种子数量显示
            buttonContent += '<div class="tool-count">';
            for (const quality in seedsByQuality) {
                buttonContent += `<div class="quality-count">${quality}★: ${seedsByQuality[quality]}</div>`;
            }
            buttonContent += '</div>';
            
            seedBtn.innerHTML = buttonContent;
            seedBtn.classList.remove('disabled');
        } else {
            // 没有种子时显示禁用状态
            seedBtn.innerHTML = '<div class="tool-icon">🌱</div><div class="tool-label">种子</div><div class="tool-count">无</div>';
            seedBtn.classList.add('disabled');
        }
    },
    
    // 显示水壶选择面板
    showWaterPotSelection() {
        const selectionPanel = document.getElementById('water-selection-panel');
        selectionPanel.innerHTML = '';
        selectionPanel.classList.add('active');
        
        // 标题
        const title = document.createElement('h3');
        title.textContent = '选择水壶类型';
        selectionPanel.appendChild(title);
        
        // 获取所有水壶物品
        const waterItems = this.inventory.getItems().filter(item => item.name === '水壶');
        const waterByType = {};
        
        // 按类型分组
        waterItems.forEach(item => {
            if (!waterByType[item.type]) {
                waterByType[item.type] = 0;
            }
            waterByType[item.type] += item.count;
        });
        
        // 创建类型选择按钮
        for (const type in waterByType) {
            const typeBtn = document.createElement('div');
            typeBtn.className = 'water-type-btn';
            if (type === this.selectedWaterPotType) {
                typeBtn.classList.add('selected');
            }
            
            // 根据类型设置不同图标和样式
            let icon = '💧';
            let className = '';
            
            if (type === '高效水壶') {
                icon = '🚿';
                className = 'efficient-pot';
            } else if (type === '魔法水壶') {
                icon = '✨';
                className = 'magic-pot';
            }
            
            typeBtn.innerHTML = `
                <span class="water-icon ${className}">${icon}</span>
                <span class="water-type">${type}</span>
                <span class="water-count">x${waterByType[type]}</span>
            `;
            
            typeBtn.addEventListener('click', () => {
                this.selectWaterPot(type);
                selectionPanel.classList.remove('active');
            });
            
            selectionPanel.appendChild(typeBtn);
        }
        
        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            selectionPanel.classList.remove('active');
        });
        selectionPanel.appendChild(closeBtn);
    },
    
    // 选择水壶类型
    selectWaterPot(type) {
        const waterItems = this.inventory.getItems().filter(item => 
            item.name === '水壶' && item.type === type);
        
        if (waterItems.length === 0) {
            this.showMessage(`没有${type}！`, 'error');
            return;
        }
        
        this.selectedWaterPotType = type;
        this.updateWaterButton();
        
        // 将用户模式设置为浇水模式
        this.mode = 'water';
        
        // 更新按钮样式
        const waterTypeBtns = document.querySelectorAll('.water-type-btn');
        waterTypeBtns.forEach(btn => {
            btn.classList.remove('selected');
            if (btn.querySelector('.water-type').textContent === type) {
                btn.classList.add('selected');
            }
        });
    },
    
    // 更新水壶按钮
    updateWaterButton() {
        const waterBtn = document.getElementById('water-btn');
        const waterItems = this.inventory.getItems().filter(item => item.name === '水壶');
        
        // 更新水壶按钮显示
        if (waterItems.length > 0) {
            // 按类型分组统计水壶数量
            const waterByType = {};
            waterItems.forEach(item => {
                if (!waterByType[item.type]) {
                    waterByType[item.type] = 0;
                }
                waterByType[item.type] += item.count;
            });
            
            // 更新按钮内容
            let buttonContent = '';
            
            // 添加水壶图标
            let icon = '💧';
            let className = '';
            
            if (this.selectedWaterPotType === '高效水壶') {
                icon = '🚿';
                className = 'efficient-pot';
            } else if (this.selectedWaterPotType === '魔法水壶') {
                icon = '✨';
                className = 'magic-pot';
            }
            
            buttonContent += `<div class="tool-icon ${className}">${icon}</div>`;
            
            // 添加已选水壶类型
            buttonContent += `<div class="selected-type">${this.selectedWaterPotType}</div>`;
            
            // 添加水壶数量显示
            buttonContent += '<div class="tool-count">';
            for (const type in waterByType) {
                buttonContent += `<div class="type-count">${type}: ${waterByType[type]}</div>`;
            }
            buttonContent += '</div>';
            
            waterBtn.innerHTML = buttonContent;
            waterBtn.classList.remove('disabled');
        } else {
            // 没有水壶时显示禁用状态
            waterBtn.innerHTML = '<div class="tool-icon">💧</div><div class="tool-label">水壶</div><div class="tool-count">无</div>';
            waterBtn.classList.add('disabled');
        }
    },
    
    // 更新背包按钮
    updateBackpackButton() {
        const backpackBtn = document.getElementById('backpack-btn');
        if (!backpackBtn) return;
        
        const itemCount = this.inventory.getTotalItemCount();
        
        backpackBtn.innerHTML = `
            <div class="backpack-icon">🎒</div>
            <div class="backpack-count">${itemCount}</div>
        `;
    },
    
    // 从黑市购买物品
    buyFromMarket(itemName) {
        // 黑市物品价格表
        const marketPrices = {
            '种子(1级)': 15,
            '种子(2级)': 30,
            '种子(3级)': 50,
            '水壶': 25,
            '高效水壶': 100,
            '魔法水壶': 200,
            '炸弹': 45
        };
        
        const price = marketPrices[itemName];
        
        if (this.gold < price) {
            this.showMessage('金币不足！', 'error');
            return;
        }
        
        // 扣除金币
        this.gold -= price;
        
        // 添加物品到背包
        if (itemName.startsWith('种子')) {
            const qualityMatch = itemName.match(/\((\d+)级\)/);
            const quality = qualityMatch ? parseInt(qualityMatch[1]) : 1;
            this.inventory.addItem('种子', 1, quality);
            this.showMessage(`购买了1个${quality}级种子！`, 'success');
        } else if (itemName === '水壶') {
            this.inventory.addItem('水壶', 1, null, '普通水壶');
            this.showMessage('购买了1个普通水壶！', 'success');
        } else if (itemName === '高效水壶') {
            this.inventory.addItem('水壶', 1, null, '高效水壶');
            this.showMessage('购买了1个高效水壶！', 'success');
        } else if (itemName === '魔法水壶') {
            this.inventory.addItem('水壶', 1, null, '魔法水壶');
            this.showMessage('购买了1个魔法水壶！', 'success');
        } else if (itemName === '炸弹') {
            this.inventory.addItem('炸弹', 1);
            this.showMessage('购买了1个炸弹！', 'success');
        }
        
        // 更新UI
        this.updateUI();
    },
    
    // 显示卖出果实面板
    showSellFruitPanel() {
        // 获取所有果实
        const fruitTiles = this.farm.tiles.filter(tile => tile.type === 'fruit');
        
        // 按品质分组统计
        const fruitsByQuality = {};
        fruitTiles.forEach(tile => {
            if (!fruitsByQuality[tile.quality]) {
                fruitsByQuality[tile.quality] = 0;
            }
            fruitsByQuality[tile.quality]++;
        });
        
        if (Object.keys(fruitsByQuality).length === 0) {
            this.showMessage('农场中没有成熟的果实！', 'warning');
            return;
        }
        
        // 创建卖出面板
        const sellPanel = document.getElementById('sell-panel');
        sellPanel.innerHTML = '';
        sellPanel.classList.add('active');
        
        // 标题
        const title = document.createElement('h3');
        title.textContent = '出售果实';
        sellPanel.appendChild(title);
        
        // 创建品质选择按钮
        for (const quality in fruitsByQuality) {
            const qualityBtn = document.createElement('div');
            qualityBtn.className = 'fruit-quality-btn';
            
            // 计算售价
            const price = parseInt(quality) * 15; // 每级果实15金币
            
            qualityBtn.innerHTML = `
                <span class="quality-star">${quality}★ 果实</span>
                <span class="quality-count">x${fruitsByQuality[quality]}</span>
                <span class="fruit-price">${price}金币/个</span>
            `;
            
            // 创建数量选择和卖出按钮
            const sellControls = document.createElement('div');
            sellControls.className = 'sell-controls';
            
            // 数量选择
            const quantityInput = document.createElement('input');
            quantityInput.type = 'number';
            quantityInput.min = '1';
            quantityInput.max = fruitsByQuality[quality].toString();
            quantityInput.value = '1';
            quantityInput.className = 'quantity-input';
            sellControls.appendChild(quantityInput);
            
            // 卖出按钮
            const sellBtn = document.createElement('button');
            sellBtn.className = 'sell-btn';
            sellBtn.textContent = '卖出';
            sellBtn.addEventListener('click', () => {
                const quantity = parseInt(quantityInput.value);
                if (quantity > 0 && quantity <= fruitsByQuality[quality]) {
                    this.sellFruit(parseInt(quality), quantity);
                    
                    // 更新数量显示或删除此行
                    fruitsByQuality[quality] -= quantity;
                    if (fruitsByQuality[quality] <= 0) {
                        qualityBtn.remove();
                    } else {
                        qualityBtn.querySelector('.quality-count').textContent = `x${fruitsByQuality[quality]}`;
                        quantityInput.max = fruitsByQuality[quality].toString();
                        if (parseInt(quantityInput.value) > fruitsByQuality[quality]) {
                            quantityInput.value = fruitsByQuality[quality].toString();
                        }
                    }
                    
                    // 检查是否还有果实可卖
                    if (Object.values(fruitsByQuality).reduce((sum, val) => sum + val, 0) <= 0) {
                        sellPanel.classList.remove('active');
                    }
                }
            });
            sellControls.appendChild(sellBtn);
            
            qualityBtn.appendChild(sellControls);
            sellPanel.appendChild(qualityBtn);
        }
        
        // 关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-panel-btn';
        closeBtn.textContent = '关闭';
        closeBtn.addEventListener('click', () => {
            sellPanel.classList.remove('active');
        });
        sellPanel.appendChild(closeBtn);
    },
    
    // 卖出果实
    sellFruit(quality, quantity = 1) {
        // 找到农场中对应品质的果实
        const fruitTiles = this.farm.tiles.filter(tile => 
            tile.type === 'fruit' && tile.quality === quality);
        
        if (fruitTiles.length < quantity) {
            this.showMessage(`农场中没有足够的${quality}级果实！`, 'error');
            return;
        }
        
        // 计算总收益
        const pricePerFruit = quality * 15; // 每级果实15金币
        const totalGain = pricePerFruit * quantity;
        
        // 增加金币
        this.gold += totalGain;
        
        // 移除果实
        let removed = 0;
        for (let i = 0; i < this.farm.tiles.length && removed < quantity; i++) {
            if (this.farm.tiles[i].type === 'fruit' && this.farm.tiles[i].quality === quality) {
                this.farm.tiles[i] = { type: 'empty' };
                this.updateTileVisual(i);
                removed++;
            }
        }
        
        // 显示消息
        this.showMessage(`成功卖出${quantity}个${quality}级果实，获得了${totalGain}金币！`, 'success');
        
        // 更新UI
        this.updateUI();
    }
}; 