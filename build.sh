#!/bin/bash

# 清理旧的打包文件
echo "清理旧的打包文件..."
rm -rf dist
rm -f farm-game.zip

# 构建项目
echo "开始构建项目..."
npm run build

# 检查构建是否成功
if [ ! -d "dist" ]; then
  echo "构建失败，dist目录不存在！"
  exit 1
fi

# 创建zip压缩包
echo "正在创建压缩包..."
cd dist && zip -r ../farm-game.zip * && cd ..

echo "打包完成！生成文件：farm-game.zip"
echo "文件大小：$(du -h farm-game.zip | cut -f1)" 