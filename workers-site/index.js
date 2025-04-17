import { getAssetFromKV, serveSinglePageApp } from '@cloudflare/kv-asset-handler';

/**
 * 处理请求的主函数
 */
async function handleRequest(event) {
  const url = new URL(event.request.url);
  let options = {
    // 如果请求匹配了静态文件，使用浏览器缓存
    cacheControl: {
      browserTTL: 60 * 60 * 24 * 365, // 1年
      edgeTTL: 60 * 60 * 24 * 30, // 30天
    },
    // 启用SPA模式（所有路由通过index.html处理）
    mapRequestToAsset: serveSinglePageApp,
  };

  try {
    // 获取静态资源
    return await getAssetFromKV(event, options);
  } catch (e) {
    // 如果出错（如404），返回到index.html
    return new Response(`找不到页面 - ${url.pathname}`, { status: 404 });
  }
}

// 监听fetch事件
addEventListener('fetch', (event) => {
  try {
    event.respondWith(handleRequest(event));
  } catch (e) {
    // 如有错误，返回服务器错误
    event.respondWith(new Response('发生内部错误', { status: 500 }));
  }
}); 