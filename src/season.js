// 赛季系统
class SeasonSystem {
    constructor() {
        // 获取DOM元素
        this.seasonPanel = document.getElementById('season-panel');
        this.rankingsList = document.getElementById('rankings-list');
        this.seasonCountdown = document.getElementById('season-countdown');
        this.seasonBtn = document.getElementById('season-btn');
        this.closeBtn = this.seasonPanel.querySelector('.close-btn');
        
        // 初始化赛季数据（生成随机玩家数据）
        this.players = this.generateRandomPlayers(30);
        
        // 当前玩家信息
        this.currentPlayer = {
            id: 'player1',
            name: '农场主',
            avatar: '👨‍🌾',
            score: 0, // 以积分作为排名依据
            reward: '500金币'
        };
        
        // 初始化赛季倒计时
        this.countdownTime = {
            hours: 21,
            minutes: 30,
            seconds: 45
        };
        
        // 获取游戏实例以便能够访问实时积分
        this.gameInstance = null;
        this.tryGetGameInstance();
        
        this.init();
    }
    
    /**
     * 尝试获取游戏实例并设置积分变化监听
     */
    tryGetGameInstance() {
        if (window.game) {
            this.gameInstance = window.game;
            // 初次设置当前玩家积分
            this.updateCurrentPlayerScore();
            
            // 重写游戏的updateUI方法以便在积分变化时更新排行榜
            const originalUpdateUI = this.gameInstance.updateUI;
            this.gameInstance.updateUI = (...args) => {
                // 调用原始方法
                originalUpdateUI.apply(this.gameInstance, args);
                
                // 检查积分是否变化并更新排行榜
                this.updateCurrentPlayerScore();
            };
        } else {
            // 如果游戏实例尚未创建，稍后再试
            setTimeout(() => this.tryGetGameInstance(), 500);
        }
    }
    
    /**
     * 更新当前玩家积分并在需要时更新排行榜
     */
    updateCurrentPlayerScore() {
        if (this.gameInstance) {
            const newScore = this.gameInstance.score;
            // 只有积分变化时才更新排行榜
            if (this.currentPlayer.score !== newScore) {
                this.currentPlayer.score = newScore;
                // 更新排行榜
                this.updateRankings();
            }
        }
    }
    
    /**
     * 初始化赛季系统
     */
    init() {
        // 绑定事件
        this.seasonBtn.addEventListener('click', () => this.showSeasonPanel());
        this.closeBtn.addEventListener('click', () => this.hideSeasonPanel());
        
        // 渲染排行榜
        this.renderRankings();
        
        // 启动倒计时
        this.startCountdown();
        
        // 启动排名变化模拟
        this.startRankingSimulation();
        
        // 修改排行榜标题和描述，使其与积分相关
        const seasonDescription = document.querySelector('.season-description');
        if (seasonDescription) {
            seasonDescription.textContent = '以当前积分为排名依据，每天22:00结算并重新分组，按照排名发放奖励。';
        }
        
        // 修改排行榜表头
        const headerCells = document.querySelectorAll('.rankings-header div');
        if (headerCells && headerCells.length >= 3) {
            headerCells[2].textContent = '积分';
        }
    }
    
    /**
     * 显示赛季排行榜面板
     */
    showSeasonPanel() {
        this.seasonPanel.classList.add('active');
        this.renderRankings(); // 刷新排行榜
    }
    
    /**
     * 隐藏赛季排行榜面板
     */
    hideSeasonPanel() {
        this.seasonPanel.classList.remove('active');
    }
    
    /**
     * 更新排行榜（仅当面板可见时）
     */
    updateRankings() {
        // 只有当排行榜处于打开状态时才进行更新，避免不必要的DOM操作
        if (this.seasonPanel.classList.contains('active')) {
            this.renderRankings();
        }
    }
    
    /**
     * 渲染排行榜内容
     */
    renderRankings() {
        // 先清空排行榜
        this.rankingsList.innerHTML = '';
        
        // 按照积分排序玩家（从高到低）
        this.players.sort((a, b) => b.score - a.score);
        
        // 为玩家设置排名和奖励
        this.players.forEach((player, index) => {
            const rank = index + 1;
            player.rank = rank;
            
            // 根据排名设置奖励
            if (rank === 1) {
                player.reward = '10000金币';
            } else if (rank === 2) {
                player.reward = '5000金币';
            } else if (rank === 3) {
                player.reward = '3000金币';
            } else if (rank <= 10) {
                player.reward = '1000金币';
            } else if (rank <= 20) {
                player.reward = '500金币';
            } else if (rank <= 50) {
                player.reward = '200金币';
            } else {
                player.reward = '50金币';
            }
        });
        
        // 将当前玩家加入并排序
        const playerIndex = this.findCurrentPlayerPosition();
        if (playerIndex !== -1) {
            // 更新当前玩家的排名和奖励
            this.currentPlayer.rank = playerIndex + 1;
            this.currentPlayer.reward = this.players[playerIndex].reward;
        }

        // 渲染排行榜（只显示前20名）
        const playersToShow = this.players.slice(0, 20);
        
        // 检查当前玩家是否在前20名中
        const isCurrentPlayerInTop20 = playerIndex < 20 && playerIndex !== -1;
        
        // 渲染前20名
        playersToShow.forEach((player, index) => {
            const rank = index + 1;
            
            // 为当前玩家创建特殊的排名项（高亮显示）
            if (player.id === this.currentPlayer.id) {
                const rankingItem = this.createRankingItem(player, rank, true);
                this.rankingsList.appendChild(rankingItem);
            } else {
                const rankingItem = this.createRankingItem(player, rank, false);
                this.rankingsList.appendChild(rankingItem);
            }
        });
        
        // 如果当前玩家不在前20名，添加一个分隔线和当前玩家的条目
        if (!isCurrentPlayerInTop20 && playerIndex !== -1) {
            const separator = document.createElement('div');
            separator.className = 'ranking-item';
            separator.innerHTML = '<div colspan="4" style="text-align: center; grid-column: 1 / span 4;">...</div>';
            this.rankingsList.appendChild(separator);
            
            const currentPlayerItem = this.createRankingItem(
                this.currentPlayer, 
                this.currentPlayer.rank, 
                true
            );
            this.rankingsList.appendChild(currentPlayerItem);
        }
    }
    
    /**
     * 创建单个排名项
     * @param {Object} player 玩家信息
     * @param {Number} rank 排名
     * @param {Boolean} isCurrentPlayer 是否为当前玩家
     * @returns {HTMLElement} 排名条目DOM元素
     */
    createRankingItem(player, rank, isCurrentPlayer) {
        const item = document.createElement('div');
        item.className = 'ranking-item';
        if (isCurrentPlayer) {
            item.classList.add('current-player');
        }
        
        // 排名
        const rankDiv = document.createElement('div');
        rankDiv.className = 'rank';
        if (rank <= 3) {
            rankDiv.classList.add(`rank-${rank}`);
        }
        rankDiv.textContent = rank;
        item.appendChild(rankDiv);
        
        // 玩家信息
        const playerInfo = document.createElement('div');
        playerInfo.className = 'player-info';
        
        const avatar = document.createElement('div');
        avatar.className = 'player-avatar';
        avatar.textContent = player.avatar;
        playerInfo.appendChild(avatar);
        
        const name = document.createElement('div');
        name.className = 'player-name';
        name.textContent = player.name;
        playerInfo.appendChild(name);
        
        item.appendChild(playerInfo);
        
        // 积分
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'level'; // 保留原样式类
        scoreDiv.textContent = `${player.score}积分`;
        item.appendChild(scoreDiv);
        
        // 奖励
        const reward = document.createElement('div');
        reward.className = 'reward';
        reward.textContent = player.reward;
        item.appendChild(reward);
        
        return item;
    }
    
    /**
     * 查找当前玩家在排名中的位置
     * @returns {Number} 玩家在数组中的索引，如果不存在则返回-1
     */
    findCurrentPlayerPosition() {
        // 查找当前玩家在排名中的位置
        for (let i = 0; i < this.players.length; i++) {
            if (this.players[i].id === this.currentPlayer.id) {
                return i;
            }
            
            // 如果找到一个积分小于当前玩家的玩家，则将当前玩家插入到这个位置
            if (this.players[i].score < this.currentPlayer.score) {
                this.players.splice(i, 0, this.currentPlayer);
                return i;
            }
        }
        
        // 如果没有找到合适的位置，将当前玩家添加到末尾
        this.players.push(this.currentPlayer);
        return this.players.length - 1;
    }
    
    /**
     * 生成随机玩家数据
     * @param {Number} count 生成的玩家数量
     * @returns {Array} 玩家数据数组
     */
    generateRandomPlayers(count) {
        const avatars = ['👨‍🌾', '👩‍🌾', '👨‍🔧', '👩‍🔧', '🧙‍♂️', '🧙‍♀️', '👨‍💼', '👩‍💼', '👸', '🤴', '🧝‍♂️', '🧝‍♀️'];
        const namePrefix = ['小', '大', '老', '阿', '天', '地', '风', '火', '水', '电', '光', '暗'];
        const nameSuffix = ['明', '强', '勇', '丽', '花', '叶', '雨', '风', '雪', '雷', '电', '火', '狐', '虎', '龙', '蛇'];
        
        const players = [];
        
        // 随机生成玩家数据
        for (let i = 2; i <= count + 1; i++) {
            const prefix = namePrefix[Math.floor(Math.random() * namePrefix.length)];
            const suffix = nameSuffix[Math.floor(Math.random() * nameSuffix.length)];
            const name = prefix + suffix;
            
            const avatar = avatars[Math.floor(Math.random() * avatars.length)];
            
            // 随机积分，让分数分布在100-2000之间
            const score = Math.floor(Math.random() * 1900) + 100;
            
            players.push({
                id: `player${i}`,
                name,
                avatar,
                score
            });
        }
        
        return players;
    }
    
    /**
     * 启动赛季倒计时
     */
    startCountdown() {
        // 更新倒计时显示
        this.updateCountdown();
        
        // 每秒更新一次倒计时
        setInterval(() => {
            // 减少一秒
            this.countdownTime.seconds--;
            
            // 处理时间进位
            if (this.countdownTime.seconds < 0) {
                this.countdownTime.seconds = 59;
                this.countdownTime.minutes--;
                
                if (this.countdownTime.minutes < 0) {
                    this.countdownTime.minutes = 59;
                    this.countdownTime.hours--;
                    
                    if (this.countdownTime.hours < 0) {
                        // 当倒计时结束时，重置为24小时
                        this.countdownTime.hours = 23;
                        this.countdownTime.minutes = 59;
                        this.countdownTime.seconds = 59;
                        
                        // 模拟赛季结算
                        this.simulateSeasonSettlement();
                    }
                }
            }
            
            this.updateCountdown();
        }, 1000);
    }
    
    /**
     * 更新倒计时显示
     */
    updateCountdown() {
        const hours = String(this.countdownTime.hours).padStart(2, '0');
        const minutes = String(this.countdownTime.minutes).padStart(2, '0');
        const seconds = String(this.countdownTime.seconds).padStart(2, '0');
        
        // 更新倒计时显示
        this.seasonCountdown.textContent = `${hours}:${minutes}:${seconds}`;
    }
    
    /**
     * 模拟赛季结算
     */
    simulateSeasonSettlement() {
        // 模拟赛季结算，重新生成玩家数据
        this.players = this.generateRandomPlayers(30);
        
        // 保留当前玩家积分（来自游戏实例）
        if (this.gameInstance) {
            this.currentPlayer.score = this.gameInstance.score;
        } else {
            // 如果没有游戏实例，随机设置积分（仅用于测试）
            this.currentPlayer.score = Math.floor(Math.random() * 1000);
        }
        
        // 更新排行榜
        if (this.seasonPanel.classList.contains('active')) {
            this.renderRankings();
        }
    }
    
    /**
     * 启动排名变化模拟（使其他玩家数据看起来也在实时变动）
     */
    startRankingSimulation() {
        // 模拟排名变化，每隔一段时间随机调整玩家积分
        setInterval(() => {
            // 随机选择1-3个玩家调整积分
            const numPlayersToChange = Math.floor(Math.random() * 3) + 1;
            
            for (let i = 0; i < numPlayersToChange; i++) {
                const playerIndex = Math.floor(Math.random() * this.players.length);
                const player = this.players[playerIndex];
                
                // 跳过当前玩家（玩家的积分应该只由游戏操作变更）
                if (player.id === this.currentPlayer.id) continue;
                
                // 随机增加或减少积分（10-100）
                const change = (Math.floor(Math.random() * 91) + 10) * (Math.random() < 0.6 ? 1 : -1);
                player.score = Math.max(0, player.score + change);
            }
            
            // 只有当排行榜处于打开状态时才更新
            if (this.seasonPanel.classList.contains('active')) {
                this.renderRankings();
            }
        }, 5000); // 每5秒变化一次
    }
}

// 初始化赛季系统并挂载到全局对象以便其他代码访问
document.addEventListener('DOMContentLoaded', () => {
    window.seasonSystem = new SeasonSystem();
}); 