#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
分析野兽系统文档中的野兽位置统计
统计每个坐标位置有哪些野兽
"""

import re

def parse_beast_data():
    """解析野兽数据"""
    # 读取文档内容
    with open('/Users/tickles/webroot/hortor/idea1/doc/玩法/野兽详情.md', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 分段处理，寻找每个野兽的范围图示
    lines = content.split('\n')
    beasts_data = []
    
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        # 匹配野兽标题
        beast_match = re.match(r'(\d+)\.\s\*\*([^*]+)\*\*', line)
        if beast_match:
            beast_id = beast_match.group(1)
            beast_name = beast_match.group(2)
            
            # 寻找范围图示
            j = i + 1
            while j < len(lines) and '范围图示:' not in lines[j]:
                j += 1
            
            if j < len(lines):
                # 找到范围图示标题，提取后面的6行
                grid_lines = []
                j += 1  # 跳过"范围图示:"这一行
                while j < len(lines) and len(grid_lines) < 6:
                    grid_line = lines[j].strip()
                    if grid_line and any(c in grid_line for c in '·□■'):
                        grid_lines.append(grid_line)
                    j += 1
                
                if len(grid_lines) == 6:
                    beasts_data.append((beast_id, beast_name, grid_lines))
        i += 1
    
    # 统计每个位置的野兽
    position_beasts = {}
    
    for beast_id, beast_name, grid_lines in beasts_data:
        # 找到野兽位置（■）
        beast_position = None
        for row in range(6):
            if row >= len(grid_lines):
                continue
            line = grid_lines[row]
            # 移除空格，按字符分割
            chars = [c for c in line if c in '·□■']
            if len(chars) != 6:
                print(f"警告：野兽 {beast_id}.{beast_name} 第{row+1}行不是6列: {chars}")
                continue
                
            for col in range(6):
                if col < len(chars) and chars[col] == '■':
                    beast_position = (row, col)
                    break
            if beast_position:
                break
        
        if beast_position:
            pos_key = f"({beast_position[0]},{beast_position[1]})"
            if pos_key not in position_beasts:
                position_beasts[pos_key] = []
            position_beasts[pos_key].append(f"{beast_id}.{beast_name}")
        else:
            print(f"警告：未找到野兽 {beast_id}.{beast_name} 的位置（■）")
    
    return position_beasts

def main():
    """主函数"""
    print("=== 野兽位置统计分析 ===\n")
    
    position_beasts = parse_beast_data()
    
    # 创建6x6网格统计表
    print("6x6农场坐标系统（行,列）:")
    print("   0   1   2   3   4   5")
    for row in range(6):
        print(f"{row}: ", end="")
        for col in range(6):
            pos_key = f"({row},{col})"
            count = len(position_beasts.get(pos_key, []))
            print(f"{count:2d}  ", end="")
        print()
    
    print("\n=== 各坐标位置的野兽详情 ===\n")
    
    # 按坐标顺序输出
    for row in range(6):
        for col in range(6):
            pos_key = f"({row},{col})"
            if pos_key in position_beasts:
                beasts = position_beasts[pos_key]
                print(f"坐标 {pos_key}: {len(beasts)}只野兽")
                for beast in beasts:
                    print(f"  - {beast}")
                print()
    
    # 统计总数
    total_positions = len(position_beasts)
    total_beasts = sum(len(beasts) for beasts in position_beasts.values())
    
    print(f"=== 统计摘要 ===")
    print(f"总共有野兽的坐标位置: {total_positions}/36")
    print(f"总野兽数量: {total_beasts}")
    print(f"空坐标数量: {36 - total_positions}")
    
    # 找出最热门的位置
    if position_beasts:
        max_count = max(len(beasts) for beasts in position_beasts.values())
        popular_positions = [pos for pos, beasts in position_beasts.items() if len(beasts) == max_count]
        print(f"最热门位置（{max_count}只野兽）: {', '.join(popular_positions)}")

if __name__ == "__main__":
    main()
