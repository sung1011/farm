#!/bin/bash

# 构建项目
echo "开始构建项目..."
npm run build

# 检查构建是否成功
if [ ! -d "dist" ]; then
  echo "构建失败，dist目录不存在！"
  exit 1
fi

# 确保复制_routes.json到dist目录
echo "复制_routes.json到dist目录..."
if [ -f "_routes.json" ]; then
  cp _routes.json dist/
else
  echo "警告：未找到_routes.json文件"
fi

# 复制_redirects文件（用于Cloudflare Pages的SPA路由）
echo "创建_redirects文件..."
echo "/* /index.html 200" > dist/_redirects

echo "构建完成！" 