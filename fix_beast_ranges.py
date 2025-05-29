#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
修复野兽系统文档中的范围图示格式问题
"""

import re

def fix_range_diagrams():
    """修复范围图示格式"""
    # 读取文档内容
    with open('/Users/tickles/webroot/hortor/idea1/doc/玩法/野兽系统.md', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 查找并修复范围图示
    # 更精确的正则表达式，匹配"范围图示:"开始到下一个野兽编号或者其他标题
    range_pattern = r'(范围图示:\s*\n)((?:\s*[·□■\s]+\n?)+?)(?=\n\d+\.\s|\n###|\n##|\n####|\n-\s|\n\s*$|\Z)'
    
    def fix_diagram(match):
        header = match.group(1)  # "范围图示:"
        diagram_content = match.group(2)
        
        # 分割成行
        lines = diagram_content.strip().split('\n')
        fixed_lines = []
        
        for line in lines:
            # 移除行首的空白，保留行内的空格
            stripped_line = line.strip()
            if not stripped_line:
                continue
                
            # 按空格分割符号
            symbols = stripped_line.split()
            
            # 如果这一行包含野兽符号（·□■），需要修复到6列
            if any(symbol in ['·', '□', '■'] for symbol in symbols):
                # 补齐到6列
                while len(symbols) < 6:
                    symbols.append('·')
                # 截断到6列（如果超过）
                symbols = symbols[:6]
                
                # 重新组合为一行，每个符号之间用空格分隔
                fixed_line = '        ' + ' '.join(symbols)
                fixed_lines.append(fixed_line)
        
        # 确保有6行
        while len(fixed_lines) < 6:
            fixed_lines.append('        · · · · · ·')
        
        # 截断到6行（如果超过）
        fixed_lines = fixed_lines[:6]
        
        # 重新组合
        fixed_diagram = header + '\n'.join(fixed_lines) + '\n'
        return fixed_diagram
    
    # 应用修复
    fixed_content = re.sub(range_pattern, fix_diagram, content, flags=re.MULTILINE)
    
    # 写回文件
    with open('/Users/tickles/webroot/hortor/idea1/doc/玩法/野兽系统.md', 'w', encoding='utf-8') as f:
        f.write(fixed_content)
    
    print("✅ 范围图示格式修复完成!")

if __name__ == "__main__":
    fix_range_diagrams()
