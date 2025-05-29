#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
检查野兽系统文档中的范围图示是否都是6x6格式
"""

import re

def check_range_diagrams():
    """检查范围图示格式"""
    # 读取文档内容
    with open('/Users/tickles/webroot/hortor/idea1/doc/玩法/野兽系统.md', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 查找所有野兽编号和名称
    beast_pattern = r'(\d+)\.\s\*\*(.*?)\*\*'
    beasts = re.findall(beast_pattern, content)
    
    # 查找所有范围图示 - 更宽松的模式
    range_pattern = r'范围图示:\s*\n((?:\s*[·□■]\s+[·□■]\s+[·□■]\s+[·□■]\s+[·□■]\s+[·□■]\s*\n?)+)'
    matches = re.finditer(range_pattern, content)
    
    ranges = []
    for match in matches:
        diagram = match.group(1)
        ranges.append(diagram)
    
    print(f"找到 {len(beasts)} 个野兽")
    print(f"找到 {len(ranges)} 个范围图示")
    
    # 检查每个范围图示
    issues = []
    
    for i, range_diagram in enumerate(ranges):
        lines = range_diagram.strip().split('\n')
        
        # 检查行数
        if len(lines) != 6:
            issues.append(f"野兽 {i+1}: 范围图示行数不是6行，实际为 {len(lines)} 行")
            continue
        
        # 检查每行的列数
        for j, line in enumerate(lines):
            # 移除首尾空白，然后按空格分割
            symbols = line.strip().split()
            if len(symbols) != 6:
                issues.append(f"野兽 {i+1}: 第 {j+1} 行列数不是6列，实际为 {len(symbols)} 列")
                print(f"  问题行: '{line}'")
                print(f"  分割后: {symbols}")
    
    # 输出结果
    if not issues:
        print("\n✅ 所有范围图示都是标准的6x6格式！")
    else:
        print(f"\n❌ 发现 {len(issues)} 个问题:")
        for issue in issues:
            print(f"  - {issue}")
    
    # 详细分析每个范围图示
    print("\n详细分析:")
    for i, range_diagram in enumerate(ranges):
        lines = range_diagram.strip().split('\n')
        beast_name = beasts[i][1] if i < len(beasts) else f"未知野兽{i+1}"
        
        print(f"\n{i+1}. {beast_name}:")
        print(f"   行数: {len(lines)}")
        
        for j, line in enumerate(lines):
            symbols = line.strip().split()
            print(f"   第{j+1}行: {len(symbols)}列 - {symbols}")

if __name__ == "__main__":
    check_range_diagrams()
