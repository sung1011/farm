#!/bin/bash

# 参数处理
DEPLOY=false
PREVIEW=false

while [[ "$#" -gt 0 ]]; do
    case $1 in
        --deploy) DEPLOY=true ;;
        --preview) PREVIEW=true ;;
        *) echo "未知参数: $1"; exit 1 ;;
    esac
    shift
done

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

# 创建目录结构
echo "创建目录结构..."
mkdir -p dist/js
mkdir -p dist/css

# 确保复制_routes.json到dist目录
echo "复制配置文件到dist目录..."
if [ -f "_routes.json" ]; then
  cp _routes.json dist/
else
  echo "警告：未找到_routes.json文件"
fi

# 复制src目录下的文件
echo "复制src文件到dist目录..."
if [ -d "src" ]; then
  cp -r src/* dist/src/
  echo "已复制src文件"
else
  echo "警告：未找到src目录"
fi

# 复制css目录下的文件
echo "复制css文件到dist目录..."
if [ -d "css" ]; then
  cp -r css/* dist/css/
  echo "已复制css文件"
fi

# 复制_redirects文件（用于Cloudflare Pages的SPA路由）
echo "创建_redirects文件..."
echo "/* /index.html 200" > dist/_redirects

# 创建zip压缩包
echo "正在创建压缩包..."
cd dist && zip -r ../farm-game.zip * && cd ..

echo "打包完成！生成文件：farm-game.zip"
echo "文件大小：$(du -h farm-game.zip | cut -f1)"

# 如果指定了预览参数，则启动本地预览
if [ "$PREVIEW" = true ]; then
  echo "启动本地预览服务器..."
  npm run preview
fi

# 如果指定了部署参数，则部署到Cloudflare Workers
if [ "$DEPLOY" = true ]; then
  echo "开始部署到Cloudflare Workers..."
  # 检查是否安装了wrangler
  if ! command -v npx &> /dev/null; then
    echo "未找到npx命令，请确保Node.js正确安装"
    exit 1
  fi
  
  # 使用npx wrangler发布
  echo "正在部署..."
  npx wrangler publish
  
  echo "部署完成！"
fi

echo "全部操作已完成。" 