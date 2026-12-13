# 农场游戏

一个有趣的农场模拟和守卫游戏。

## [文档](./doc/)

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

### 部署到Cloudflare Pages

该项目也支持直接部署到Cloudflare Pages：

1. 在Cloudflare Pages控制台创建新项目
2. 连接您的Git仓库
3. 构建设置:
   - 构建命令: `npm run pages:build`
   - 构建输出目录: `dist`
   - Node.js版本: 16或更高

所有必要的配置文件已经添加到项目中：
- `netlify.toml`
- `.cloudflare/pages.json`
- `_routes.json`
- `_redirects`（自动生成）

### 本地测试Cloudflare Worker部署

```bash
npm run wrangler:dev
```

## 资源文件管理

项目使用两种方式管理资源文件：

1. **Vite打包资源**：通过`import`或`type="module"`标记的脚本会被Vite处理并打包
2. **直接复制资源**：非模块化的资源（如CSS、图片等）将通过构建脚本直接复制到`dist`目录

特别注意：
- 所有脚本标签都应添加`type="module"`属性，以确保正确打包
- `build-pages.sh`脚本会复制`js`和`css`目录到构建目录
- 如果添加新的资源目录，请更新构建脚本以包含这些目录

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

- `.cloudflare/pages.json`: Cloudflare Pages特有配置
  - 指定构建命令和输出目录
  - 设置兼容性选项

- `build.sh` & `build-pages.sh`: 打包和部署脚本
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
2. 确保已经安装正确版本的`@cloudflare/kv-asset-handler`依赖
3. 如果遇到包版本不匹配的问题，运行`npm install`更新package-lock.json
4. 对于Cloudflare Pages部署，使用`npm run pages:build`脚本
5. 检查Cloudflare账户是否有正确的访问权限
6. 如果资源文件未找到，检查以下几点：
   - HTML中的脚本标签是否有`type="module"`属性
   - 资源路径是否正确（应使用相对路径）
   - 构建脚本是否正确复制了所有必要的资源文件 