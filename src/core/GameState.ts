import { GameMode, TileType, Tile } from '../types/index.d';

/**
 * 游戏状态类
 * 管理游戏中的所有状态数据
 */
export class GameState {
  // 资源相关状态
  public mana: number = 3;
  public maxMana: number = 10;
  public farmers: number = 2;
  public maxFarmers: number = 5;
  public busyFarmers: number = 0;
  public water: number = 10;
  public coins: number = 100;
  
  // 游戏模式相关
  public activePage: string = 'farm';
  
  // 农场地图相关
  public farmTiles: Tile[] = [];
  public farmSize: { rows: number, cols: number } = { rows: 9, cols: 6 };

  // 野兽相关
  public beasts: { id: string, type: string, position: { x: number, y: number } }[] = [
    { id: 'beast1', type: '🐗', position: { x: 35, y: 45 } },
    { id: 'beast2', type: '🦊', position: { x: 65, y: 25 } }
  ];
  
  // 技能相关
  public activeSkill: string = '生命涌动';
  public skillDeck: string[] = ['生命之雨', '', '', ''];

  /**
   * 构造函数
   */
  constructor() {
    this.initFarmTiles();
  }
  
  /**
   * 创建当前状态的快照
   * @returns 状态快照对象
   */
  public createSnapshot(): Partial<GameState> {
    return {
      mana: this.mana,
      maxMana: this.maxMana,
      farmers: this.farmers,
      maxFarmers: this.maxFarmers,
      busyFarmers: this.busyFarmers,
      water: this.water,
      coins: this.coins,
      activePage: this.activePage,
      farmTiles: JSON.parse(JSON.stringify(this.farmTiles)),
      farmSize: { ...this.farmSize },
      beasts: JSON.parse(JSON.stringify(this.beasts)),
      activeSkill: this.activeSkill,
      skillDeck: [...this.skillDeck]
    };
  }
  
  /**
   * 从快照恢复状态
   * @param snapshot 状态快照对象
   */
  public restoreFromSnapshot(snapshot: Partial<GameState>): void {
    // 只更新提供的属性
    Object.keys(snapshot).forEach(key => {
      // 使用类型断言来告诉TypeScript这是合法的操作
      (this as any)[key] = (snapshot as any)[key];
    });
  }
  
  /**
   * 初始化农场地块
   */
  private initFarmTiles(): void {
    const { rows, cols } = this.farmSize;
    const totalTiles = rows * cols;
    
    // 创建初始地块
    for (let i = 0; i < totalTiles; i++) {
      // 根据index.html中的地块布局创建相应的地块
      let tileType = TileType.EMPTY; // 默认为空地
      let health = 100;
      let growth = 0;
      
      // 根据原型中的地块布局进行初始化
      // 第一行
      if (i === 1 || i === 4) tileType = TileType.WEED;
      
      // 第二行
      if (i === 8) {
        tileType = TileType.GROWING_CROP;
        growth = 65;
      }
      if (i === 11) tileType = TileType.ITEM; // 泉水
      
      // 第三行
      if (i === 12 || i === 17) tileType = TileType.WEED;
      if (i === 15) {
        tileType = TileType.MATURE_CROP;
        growth = 100;
      }
      
      // 第四行
      if (i === 19) {
        tileType = TileType.GROWING_CROP;
        growth = 40;
      }
      if (i === 21) tileType = TileType.WEED;
      
      // 第五行
      if (i === 25) tileType = TileType.WEED;
      if (i === 26) tileType = TileType.ITEM; // 炸弹
      if (i === 28) {
        tileType = TileType.GROWING_CROP;
        growth = 80;
      }
      if (i === 29) tileType = TileType.WEED;
      
      // 第六行
      if (i === 30 || i === 33) tileType = TileType.WEED;
      
      // 第七行
      if (i === 38) tileType = TileType.ITEM; // 遗物
      if (i === 40) tileType = TileType.WEED;
      
      // 第八行
      if (i === 42 || i === 44 || i === 47) tileType = TileType.WEED;
      if (i === 45) {
        tileType = TileType.GROWING_CROP;
        growth = 20;
      }
      
      // 第九行
      if (i === 49 || i === 52) tileType = TileType.WEED;
      
      // 创建地块对象
      const tile: Tile = {
        type: tileType,
        index: i,
        health: health,
        maxHealth: 100,
        attackPower: 0,
        level: 1,
        experience: 0,
        effects: []
      };
      
      // 如果是作物，添加作物信息
      if (tileType === TileType.GROWING_CROP || tileType === TileType.MATURE_CROP) {
        tile.crop = {
          quality: 1,
          growth: growth,
          maxGrowth: 100,
          health: health,
          maxHealth: 100,
          waterLevel: 50
        };
      }
      
      this.farmTiles.push(tile);
    }
  }
  
  /**
   * 获取可用农民数量
   */
  public getAvailableFarmers(): number {
    return this.farmers - this.busyFarmers;
  }
  
  /**
   * 更新魔力值
   * @param amount 要增加的魔力值
   */
  public updateMana(amount: number): void {
    this.mana = Math.max(0, Math.min(this.mana + amount, this.maxMana));
  }
  
  /**
   * 更新金币
   * @param amount 要增加的金币数量
   */
  public updateCoins(amount: number): void {
    this.coins = Math.max(0, this.coins + amount);
  }
  
  /**
   * 更新水量
   * @param amount 要增加的水量
   */
  public updateWater(amount: number): void {
    this.water = Math.max(0, this.water + amount);
  }
  
  /**
   * 更新忙碌农民数量
   * @param amount 要增加的忙碌农民数量
   */
  public updateBusyFarmers(amount: number): void {
    this.busyFarmers = Math.max(0, Math.min(this.busyFarmers + amount, this.farmers));
  }
  
  /**
   * 更新地块状态
   * @param index 地块索引
   * @param updates 要更新的属性
   */
  public updateTile(index: number, updates: Partial<Tile>): void {
    if (index < 0 || index >= this.farmTiles.length) {
      console.error('Invalid tile index:', index);
      return;
    }
    
    this.farmTiles[index] = { ...this.farmTiles[index], ...updates };
  }
  
  /**
   * 更改地块类型
   * @param index 地块索引
   * @param type 新的地块类型
   */
  public changeTileType(index: number, type: TileType): void {
    if (index < 0 || index >= this.farmTiles.length) {
      console.error('Invalid tile index:', index);
      return;
    }
    
    this.farmTiles[index].type = type;
  }
  
  /**
   * 设置地块的作物生长度
   * @param index 地块索引
   * @param growth 新的生长度
   */
  public setTileGrowth(index: number, growth: number): void {
    if (index < 0 || index >= this.farmTiles.length || !this.farmTiles[index].crop) {
      console.error('Invalid tile index or no crop:', index);
      return;
    }
    
    this.farmTiles[index].crop!.growth = Math.max(0, Math.min(growth, 100));
    
    // 如果生长度达到100%，将地块类型更新为成熟作物
    if (this.farmTiles[index].crop!.growth >= 100) {
      this.farmTiles[index].type = TileType.MATURE_CROP;
    }
  }
  
  /**
   * 切换活动页面
   * @param page 页面名称
   */
  public setActivePage(page: string): void {
    this.activePage = page.toLowerCase();
  }
  
  /**
   * 重置状态（用于新游戏或测试）
   */
  public reset(): void {
    this.mana = 3;
    this.maxMana = 10;
    this.farmers = 2;
    this.maxFarmers = 5;
    this.busyFarmers = 0;
    this.water = 10;
    this.coins = 100;
    this.activePage = 'farm';
    
    this.farmTiles = [];
    this.initFarmTiles();
  }
}