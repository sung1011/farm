# Cocos Creator 架构设计

## 概述

本文档描述了使用Cocos Creator重构游戏的架构设计和开发规范。

## 项目结构

```
assets/
├── scripts/           # 脚本文件
│   ├── constants/     # 常量定义
│   │   ├── EventConstants.ts  # 事件常量定义
│   │   ├── GameConstants.ts   # 游戏常量定义
│   │   └── UIConstants.ts     # UI常量定义
│   │
│   ├── core/          # 核心系统
│   │   ├── Game.ts           # 游戏核心类，负责初始化和协调所有系统
│   │   ├── GameState.ts      # 游戏状态管理，包含状态数据并处理事件逻辑
│   │   ├── GameStore.ts      # 游戏数据存储，负责状态存储和观察者模式
│   │   └── GameConfig.ts     # 游戏配置类，定义游戏的各种参数设置
│   │
│   ├── entities/      # 游戏实体
│   │   ├── Crop.ts           # 作物实体
│   │   ├── Item.ts           # 物品实体
│   │   ├── Tile.ts           # 地块实体
│   │   └── Beast.ts          # 野兽实体
│   │
│   ├── managers/      # 管理器
│   │   ├── EntityManager.ts  # 实体管理器，负责创建和管理游戏实体
│   │   └── ResourceManager.ts # 资源管理器，负责加载和管理游戏资源
│   │
│   ├── systems/       # 游戏系统
│   │   ├── EventSystem.ts    # 事件系统，负责事件的分发和处理
│   │   ├── FarmSystem.ts     # 农场系统，负责管理农场相关逻辑
│   │   ├── BeastSystem.ts    # 野兽系统，负责管理野兽相关逻辑
│   │   └── BeastCombatSystem.ts # 野兽战斗系统，负责管理战斗相关逻辑
│   │
│   └── ui/            # UI组件
│       ├── UIManager.ts      # UI管理器，负责处理用户交互和特效
│       ├── TopBar.ts         # 顶部信息栏组件
│       ├── BottomNav.ts      # 底部导航栏组件
│       ├── SkillBar.ts       # 技能栏组件
│       ├── FarmGrid.ts       # 农场网格组件
│       └── BeastBar.ts       # 野兽数据栏组件
│
├── resources/         # 游戏资源
│   ├── prefabs/       # 预制体
│   │   ├── Tile.prefab       # 地块预制体
│   │   ├── Crop.prefab       # 作物预制体
│   │   └── Beast.prefab      # 野兽预制体
│   │
│   ├── textures/      # 纹理资源
│   ├── animations/    # 动画资源
│   ├── audio/         # 音频资源
│   └── data/          # 配置数据
│
└── scenes/            # 游戏场景
    ├── Main.scene     # 主场景
    └── Loading.scene  # 加载场景
```

## 架构设计

### 1. 组件化架构

Cocos Creator使用基于组件的架构，每个游戏对象由多个组件组成。我们将保持原有架构的核心思想，但使用Cocos Creator的组件系统进行实现。

- **节点（Node）**：游戏对象的容器，可以包含多个组件
- **组件（Component）**：实现特定功能的代码单元，附加到节点上

### 2. 单例管理器

对于全局管理器类，我们将使用单例模式实现：

```typescript
// 单例管理器示例
export class GameManager {
    private static _instance: GameManager = null;
    
    public static get instance(): GameManager {
        if (this._instance === null) {
            this._instance = new GameManager();
        }
        return this._instance;
    }
    
    // 管理器方法和属性
}
```

### 3. 事件系统

我们将使用Cocos Creator的事件系统替代原有的EventSystem：

```typescript
// 使用Cocos Creator的事件系统
import { EventTarget } from 'cc';

export class GameEventSystem {
    private static _instance: GameEventSystem = null;
    private eventTarget: EventTarget = new EventTarget();
    
    public static get instance(): GameEventSystem {
        if (this._instance === null) {
            this._instance = new GameEventSystem();
        }
        return this._instance;
    }
    
    public on(eventName: string, callback: Function, target?: any): void {
        this.eventTarget.on(eventName, callback, target);
    }
    
    public off(eventName: string, callback: Function, target?: any): void {
        this.eventTarget.off(eventName, callback, target);
    }
    
    public emit(eventName: string, ...args: any[]): void {
        this.eventTarget.emit(eventName, ...args);
    }
}
```

### 4. 状态管理

我们将保持原有的GameState和GameStore的职责分离，但使用Cocos Creator的特性进行实现：

```typescript
// GameState示例
export class GameState {
    private static _instance: GameState = null;
    
    // 游戏状态数据
    public mana: number = 0;
    public maxMana: number = 100;
    public gold: number = 0;
    // 其他状态数据...
    
    public static get instance(): GameState {
        if (this._instance === null) {
            this._instance = new GameState();
        }
        return this._instance;
    }
    
    // 状态更新方法
    public updateMana(value: number): void {
        this.mana = Math.max(0, Math.min(this.maxMana, this.mana + value));
        GameEventSystem.instance.emit('state:mana_updated', this.mana);
    }
    
    // 其他状态更新方法...
}
```

### 5. 预制体系统

我们将使用Cocos Creator的预制体系统管理可复用的游戏对象：

```typescript
// 加载和实例化预制体
import { instantiate, Prefab, resources } from 'cc';

export class PrefabManager {
    private static _instance: PrefabManager = null;
    private prefabCache: Map<string, Prefab> = new Map();
    
    public static get instance(): PrefabManager {
        if (this._instance === null) {
            this._instance = new PrefabManager();
        }
        return this._instance;
    }
    
    // 预加载预制体
    public preloadPrefab(path: string, callback?: (error: Error) => void): void {
        resources.load(path, Prefab, (err, prefab) => {
            if (!err) {
                this.prefabCache.set(path, prefab);
            }
            if (callback) callback(err);
        });
    }
    
    // 实例化预制体
    public instantiatePrefab(path: string, parent?: Node): Node {
        const prefab = this.prefabCache.get(path);
        if (prefab) {
            const node = instantiate(prefab);
            if (parent) node.parent = parent;
            return node;
        }
        return null;
    }
}
```

## 开发规范

### 1. 命名规范

- **类名**：使用大驼峰命名法，如`FarmSystem`、`BeastManager`
- **方法和属性**：使用小驼峰命名法，如`updateMana`、`playerName`
- **常量**：使用大写下划线命名法，如`MAX_MANA`、`TILE_SIZE`
- **文件名**：使用大驼峰命名法，与类名一致，如`FarmSystem.ts`

### 2. 代码组织

- 每个类应该只有一个主要职责
- 相关的功能应该放在同一个文件夹中
- 使用接口定义组件之间的契约
- 避免在组件中直接引用其他组件，使用事件系统进行通信

### 3. 资源管理

- 使用资源文件夹组织不同类型的资源
- 使用有意义的命名约定，如`tile_grass.png`、`beast_wolf.png`
- 优化资源大小和加载时机，使用动态加载技术

### 4. 性能优化

- 使用对象池管理频繁创建和销毁的对象
- 避免在update方法中进行复杂计算
- 使用批处理技术优化渲染
- 合理设置碰撞组和碰撞掩码

## 迁移策略

### 1. 核心系统迁移

1. 实现基于Cocos Creator的事件系统
2. 迁移GameState和GameStore
3. 迁移GameConfig

### 2. 实体系统迁移

1. 创建实体预制体
2. 实现实体组件
3. 迁移实体管理器

### 3. UI系统迁移

1. 创建UI预制体
2. 实现UI组件
3. 迁移UI管理器

### 4. 游戏系统迁移

1. 迁移农场系统
2. 迁移野兽系统
3. 迁移战斗系统

## 注意事项

1. Cocos Creator使用组件化架构，需要调整原有的架构思想
2. 使用Cocos Creator的生命周期方法，如onLoad、start、update等
3. 使用Cocos Creator的资源管理系统，而不是直接操作DOM
4. 使用Cocos Creator的物理系统，而不是自定义物理逻辑
5. 使用Cocos Creator的动画系统，而不是CSS动画
