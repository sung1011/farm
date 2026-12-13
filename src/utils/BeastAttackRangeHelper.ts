import { BeastType } from '../constants/GameConstants';

/**
 * 野兽攻击范围辅助类
 * 用于获取不同野兽类型的攻击范围
 */
export class BeastAttackRangeHelper {
  /**
   * 获取野兽攻击范围
   * @param beastType 野兽类型
   * @param centerIndex 中心位置索引
   * @param cols 农场列数
   * @param rows 农场行数
   * @returns 攻击范围内的地块索引数组
   */
  public static getAttackRange(
    beastType: BeastType,
    centerIndex: number,
    cols: number,
    rows: number
  ): number[] {
    // 计算中心位置的行列
    const centerRow = Math.floor(centerIndex / cols);
    const centerCol = centerIndex % cols;

    // 根据野兽类型返回不同的攻击范围
    switch (beastType) {
      case BeastType.RAT: // 田鼠：十字形
        return this.getCrossRange(centerRow, centerCol, 1, cols, rows);
      
      case BeastType.BOAR: // 野猪：直线冲锋
        return this.getLineRange(centerRow, centerCol, 3, 'right', cols, rows);
      
      case BeastType.FOX: // 狐狸：垂直线
        return this.getLineRange(centerRow, centerCol, 1, 'vertical', cols, rows);
      
      case BeastType.RABBIT: // 野兔：跳跃攻击
        return this.getDiamondRange(centerRow, centerCol, 2, cols, rows);
      
      case BeastType.CHICKEN: // 山鸡：十字形
        return this.getCrossRange(centerRow, centerCol, 1, cols, rows);
      
      case BeastType.WILD_CAT: // 草原猫：L形
        return this.getLShapeRange(centerRow, centerCol, cols, rows);
      
      case BeastType.WATER_BIRD: // 水鸟：扇形
        return this.getFanShapeRange(centerRow, centerCol, 3, 'up', cols, rows);
      
      case BeastType.SCORPION: // 蝎子：钳形
        return this.getPincerRange(centerRow, centerCol, cols, rows);
      
      case BeastType.GOAT: // 山羊：扇形
        return this.getFanShapeRange(centerRow, centerCol, 2, 'up', cols, rows);
      
      case BeastType.BAT: // 蝙蝠：菱形
        return this.getDiamondRange(centerRow, centerCol, 2, cols, rows);
      
      case BeastType.BEAR_KING: // 森林熊王：大范围
        return this.getSquareRange(centerRow, centerCol, 2, cols, rows);
      
      case BeastType.GHOST_OWL: // 幽灵猫头鹰：十字加对角
        return this.getCrossAndDiagonalRange(centerRow, centerCol, 1, cols, rows);
      
      case BeastType.SQUIRREL_PACK: // 野松鼠群：花形
        return this.getFlowerRange(centerRow, centerCol, cols, rows);
      
      case BeastType.ANCIENT_TURTLE: // 远古乌龟：方形
        return this.getSquareRange(centerRow, centerCol, 1, cols, rows);
      
      case BeastType.PEACOCK: // 华丽孔雀：扇形
        return this.getFanShapeRange(centerRow, centerCol, 3, 'down', cols, rows);
      
      // 默认返回十字形攻击范围
      default:
        return this.getCrossRange(centerRow, centerCol, 1, cols, rows);
    }
  }

  /**
   * 获取十字形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getCrossRange(
    centerRow: number,
    centerCol: number,
    range: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    // 上
    for (let i = 1; i <= range; i++) {
      const row = centerRow - i;
      if (row >= 0) {
        indices.push(row * cols + centerCol);
      }
    }

    // 下
    for (let i = 1; i <= range; i++) {
      const row = centerRow + i;
      if (row < rows) {
        indices.push(row * cols + centerCol);
      }
    }

    // 左
    for (let i = 1; i <= range; i++) {
      const col = centerCol - i;
      if (col >= 0) {
        indices.push(centerRow * cols + col);
      }
    }

    // 右
    for (let i = 1; i <= range; i++) {
      const col = centerCol + i;
      if (col < cols) {
        indices.push(centerRow * cols + col);
      }
    }

    return indices;
  }

  /**
   * 获取直线攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param direction 方向：'up', 'down', 'left', 'right', 'vertical', 'horizontal'
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getLineRange(
    centerRow: number,
    centerCol: number,
    range: number,
    direction: 'up' | 'down' | 'left' | 'right' | 'vertical' | 'horizontal',
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    if (direction === 'up' || direction === 'vertical') {
      // 上
      for (let i = 1; i <= range; i++) {
        const row = centerRow - i;
        if (row >= 0) {
          indices.push(row * cols + centerCol);
        }
      }
    }

    if (direction === 'down' || direction === 'vertical') {
      // 下
      for (let i = 1; i <= range; i++) {
        const row = centerRow + i;
        if (row < rows) {
          indices.push(row * cols + centerCol);
        }
      }
    }

    if (direction === 'left' || direction === 'horizontal') {
      // 左
      for (let i = 1; i <= range; i++) {
        const col = centerCol - i;
        if (col >= 0) {
          indices.push(centerRow * cols + col);
        }
      }
    }

    if (direction === 'right' || direction === 'horizontal') {
      // 右
      for (let i = 1; i <= range; i++) {
        const col = centerCol + i;
        if (col < cols) {
          indices.push(centerRow * cols + col);
        }
      }
    }

    return indices;
  }

  /**
   * 获取菱形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getDiamondRange(
    centerRow: number,
    centerCol: number,
    range: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [];

    for (let r = -range; r <= range; r++) {
      for (let c = -range; c <= range; c++) {
        // 曼哈顿距离
        if (Math.abs(r) + Math.abs(c) <= range) {
          const row = centerRow + r;
          const col = centerCol + c;
          if (row >= 0 && row < rows && col >= 0 && col < cols) {
            indices.push(row * cols + col);
          }
        }
      }
    }

    return indices;
  }

  /**
   * 获取方形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getSquareRange(
    centerRow: number,
    centerCol: number,
    range: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [];

    for (let r = -range; r <= range; r++) {
      for (let c = -range; c <= range; c++) {
        const row = centerRow + r;
        const col = centerCol + c;
        if (row >= 0 && row < rows && col >= 0 && col < cols) {
          indices.push(row * cols + col);
        }
      }
    }

    return indices;
  }

  /**
   * 获取L形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getLShapeRange(
    centerRow: number,
    centerCol: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    // L形状 - 上、左、右、右下、左下
    const offsets = [
      [-1, 0], // 上
      [0, -1], // 左
      [0, 1],  // 右
      [1, 1],  // 右下
      [1, -1]  // 左下
    ];

    for (const [rowOffset, colOffset] of offsets) {
      const row = centerRow + rowOffset;
      const col = centerCol + colOffset;
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        indices.push(row * cols + col);
      }
    }

    return indices;
  }

  /**
   * 获取扇形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param direction 方向：'up', 'down', 'left', 'right'
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getFanShapeRange(
    centerRow: number,
    centerCol: number,
    range: number,
    direction: 'up' | 'down' | 'left' | 'right',
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    for (let r = 1; r <= range; r++) {
      const width = r * 2 - 1;
      const halfWidth = Math.floor(width / 2);

      let startRow, startCol;

      switch (direction) {
        case 'up':
          startRow = centerRow - r;
          startCol = centerCol - halfWidth;
          if (startRow >= 0) {
            for (let c = 0; c < width; c++) {
              const col = startCol + c;
              if (col >= 0 && col < cols) {
                indices.push(startRow * cols + col);
              }
            }
          }
          break;
        case 'down':
          startRow = centerRow + r;
          startCol = centerCol - halfWidth;
          if (startRow < rows) {
            for (let c = 0; c < width; c++) {
              const col = startCol + c;
              if (col >= 0 && col < cols) {
                indices.push(startRow * cols + col);
              }
            }
          }
          break;
        case 'left':
          startCol = centerCol - r;
          startRow = centerRow - halfWidth;
          if (startCol >= 0) {
            for (let r = 0; r < width; r++) {
              const row = startRow + r;
              if (row >= 0 && row < rows) {
                indices.push(row * cols + startCol);
              }
            }
          }
          break;
        case 'right':
          startCol = centerCol + r;
          startRow = centerRow - halfWidth;
          if (startCol < cols) {
            for (let r = 0; r < width; r++) {
              const row = startRow + r;
              if (row >= 0 && row < rows) {
                indices.push(row * cols + startCol);
              }
            }
          }
          break;
      }
    }

    return indices;
  }

  /**
   * 获取钳形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getPincerRange(
    centerRow: number,
    centerCol: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    // 钳形 - 上、上左、上右、左、右
    const offsets = [
      [-1, 0],  // 上
      [-1, -1], // 上左
      [-1, 1],  // 上右
      [0, -1],  // 左
      [0, 1]    // 右
    ];

    for (const [rowOffset, colOffset] of offsets) {
      const row = centerRow + rowOffset;
      const col = centerCol + colOffset;
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        indices.push(row * cols + col);
      }
    }

    return indices;
  }

  /**
   * 获取十字加对角线攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param range 范围
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getCrossAndDiagonalRange(
    centerRow: number,
    centerCol: number,
    range: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    // 十字形
    const crossOffsets = [
      [-1, 0], // 上
      [1, 0],  // 下
      [0, -1], // 左
      [0, 1]   // 右
    ];

    // 对角线
    const diagonalOffsets = [
      [-1, -1], // 左上
      [-1, 1],  // 右上
      [1, -1],  // 左下
      [1, 1]    // 右下
    ];

    // 添加十字形范围
    for (const [rowOffset, colOffset] of crossOffsets) {
      for (let i = 1; i <= range; i++) {
        const row = centerRow + rowOffset * i;
        const col = centerCol + colOffset * i;
        if (row >= 0 && row < rows && col >= 0 && col < cols) {
          indices.push(row * cols + col);
        }
      }
    }

    // 添加对角线范围
    for (const [rowOffset, colOffset] of diagonalOffsets) {
      for (let i = 1; i <= range; i++) {
        const row = centerRow + rowOffset * i;
        const col = centerCol + colOffset * i;
        if (row >= 0 && row < rows && col >= 0 && col < cols) {
          indices.push(row * cols + col);
        }
      }
    }

    return indices;
  }

  /**
   * 获取花形攻击范围
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @param cols 总列数
   * @param rows 总行数
   * @returns 攻击范围内的地块索引数组
   */
  private static getFlowerRange(
    centerRow: number,
    centerCol: number,
    cols: number,
    rows: number
  ): number[] {
    const indices: number[] = [centerRow * cols + centerCol]; // 中心点

    // 花形 - 上、下、左、右、左上、右上、左下、右下、上上、下下、左左、右右
    const offsets = [
      [-1, 0],  // 上
      [1, 0],   // 下
      [0, -1],  // 左
      [0, 1],   // 右
      [-1, -1], // 左上
      [-1, 1],  // 右上
      [1, -1],  // 左下
      [1, 1],   // 右下
      [-2, 0],  // 上上
      [2, 0],   // 下下
      [0, -2],  // 左左
      [0, 2]    // 右右
    ];

    for (const [rowOffset, colOffset] of offsets) {
      const row = centerRow + rowOffset;
      const col = centerCol + colOffset;
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        indices.push(row * cols + col);
      }
    }

    return indices;
  }
}
