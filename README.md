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
npm install -g wrangler
wrangler login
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

## 配置文件

- `wrangler.jsonc`: Cloudflare Workers配置
- `dist/_routes.json`: Cloudflare Pages路由配置
- `build.sh`: 打包和部署脚本

## 自定义部署

如需使用自定义域名和其他高级配置，请修改`wrangler.jsonc`文件的相关配置项。 