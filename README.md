# 农场游戏

一个有趣的农场模拟和守卫游戏。

## 项目设置

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建项目

```bash
npm run build
```

### 预览构建结果

```bash
npm run preview
```

## 打包和部署

本项目支持多种打包和部署选项。

### 创建ZIP压缩包

```bash
npm run package
```

这将创建一个`farm-game.zip`文件，包含所有构建资源。

### 构建并预览

```bash
npm run preview-package
```

这将构建项目，创建ZIP包，并启动本地预览服务器。

### 部署到Cloudflare Workers

1. 确保已安装并配置Cloudflare Wrangler:

```bash
npx wrangler login
```

2. 运行部署命令:

```bash
npm run deploy
```

或直接使用wrangler:

```bash
npm run wrangler:publish
```

### 本地测试Cloudflare Worker部署

```bash
npm run wrangler:dev
```

## 配置文件说明

- `wrangler.jsonc`: Cloudflare Workers配置
  - 移除了不需要的`type`字段
  - 添加了`main`字段指向Workers入口文件
  - 配置了静态网站的资源目录
  
- `workers-site/index.js`: Workers运行时入口文件
  - 处理静态资源请求
  - 支持单页应用路由
  - 处理错误和404情况
  
- `_routes.json`: Cloudflare Pages路由配置
  - 配置静态资源的路由规则
  - 支持SPA应用的客户端路由

- `build.sh`: 打包和部署脚本
  - 支持本地构建和打包
  - 支持部署到Cloudflare
  - 支持本地预览

## 自定义部署

如需使用自定义域名和其他高级配置，请修改`wrangler.jsonc`文件的相关配置项：

1. 取消注释并修改`route`和`routes`字段，添加您的自定义域名
2. 根据需要调整`cacheControl`配置
3. 如需添加环境变量，在`vars`对象中定义

## 故障排除

如果部署过程中遇到问题：

1. 确保`workers-site/index.js`文件存在且内容正确
2. 确保已经安装`@cloudflare/kv-asset-handler`依赖
3. 尝试使用`npx wrangler dev`本地测试
4. 检查Cloudflare账户是否有正确的访问权限 