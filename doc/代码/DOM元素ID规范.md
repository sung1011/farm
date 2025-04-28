# DOM 元素 ID 使用规范

## 概述

本文档规定了项目中 DOM 元素 ID 的使用规范和最佳实践，以确保前端代码的一致性和可维护性。通过使用统一的 ID 常量，可以避免由于 ID 不匹配导致的渲染问题。

## DOM 元素 ID 常量

所有 DOM 元素 ID 都定义在 `src/constants/UIConstants.ts` 文件的 `DOMElementId` 枚举中：

```typescript
// DOM 元素 ID
export enum DOMElementId {
  FARM_GRID = 'farm-grid',
  CROP_PANEL = 'cropPanel',
  MANA_BAR = 'manaBar',
  MANA_FILL = 'manaFill',
  SKILL_BAR = 'skillBar',
  RESOURCES_PANEL = 'resourcesPanel',
  TOP_BAR = 'topBar',
  BOTTOM_NAV = 'bottomNav',
}
```

## HTML 中的使用

在 HTML 文件中，必须确保元素的 ID 与常量中定义的值完全一致：

```html
<!-- 正确的用法 -->
<div class="farm-map" id="farm-grid">
    <!-- 内容 -->
</div>

<!-- 错误的用法 -->
<div class="farm-map" id="farmGrid">
    <!-- 内容 -->
</div>
```

## JavaScript/TypeScript 中的使用

在 JavaScript/TypeScript 代码中，必须通过导入并使用 `DOMElementId` 常量来获取 DOM 元素，而不是硬编码 ID 字符串：

```typescript
// 引入常量
import { DOMElementId } from '../constants/UIConstants';

// 正确的用法
const farmGridElement = document.getElementById(DOMElementId.FARM_GRID);

// 错误的用法
const farmGridElement = document.getElementById('farm-grid');
```

## 添加新的 DOM 元素 ID

当需要添加新的 DOM 元素 ID 时，遵循以下步骤：

1. 在 `UIConstants.ts` 文件的 `DOMElementId` 枚举中添加新的常量
2. 在 HTML 文件中为相应元素添加匹配的 ID
3. 在 JavaScript/TypeScript 代码中使用新的常量

## 命名规范

DOM 元素 ID 的命名遵循以下规则：

1. 常量名使用大写下划线命名法（如 `FARM_GRID`）
2. 实际 ID 值使用小驼峰命名法（如 `farmGrid`）或连字符分隔（如 `farm-grid`），保持一致性
3. 名称应当清晰表达元素的用途

## 最佳实践

1. 避免使用过于通用的 ID 名称（如 `container`、`wrapper` 等）
2. ID 名称应当反映元素的功能而非外观
3. 保持 HTML 和常量定义之间的同步
4. 在更新 UI 结构时，同时检查和更新 ID 常量

## 使用示例

```typescript
// 在 RenderManager.ts 中
import { DOMElementId } from '../constants/UIConstants';

export class RenderManager {
  private farmGridElement: HTMLElement | null = null;
  
  private initializeDOM(): void {
    this.farmGridElement = document.getElementById(DOMElementId.FARM_GRID);
    
    if (!this.farmGridElement) {
      console.error(`找不到${DOMElementId.FARM_GRID}元素，DOM可能尚未加载`);
    }
  }
}
``` 