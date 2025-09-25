// esbuild-http-plugin.js
// 一个支持从 HTTP(S) URL 导入模块的 esbuild 插件
module.exports = function httpImportPlugin() {
  return {
    name: "esbuild:http",
    setup(build) {
      const https = require("https");
      const http = require("http");

      // 1. 拦截以 http(s):// 开头的路径
      build.onResolve({ filter: /^https?:\/\// }, (args) => {
        return {
          path: args.path, // 原始 URL
          namespace: "http-url", // 自定义命名空间
        };
      });

      // 2. 在 http-url 命名空间内继续处理相对路径
      build.onResolve({ filter: /.*/, namespace: "http-url" }, (args) => {
        if (/^https?:\/\//.test(args.path)) {
          // 如果本身就是绝对 URL，则直接返回
          return { path: args.path, namespace: "http-url" };
        }
        // 否则把相对路径转成基于 importer 的绝对 URL
        return {
          path: new URL(args.path, args.importer).toString(),
          namespace: "http-url",
        };
      });

      // 3. 加载 http-url 命名空间的资源
      build.onLoad({ filter: /.*/, namespace: "http-url" }, async (args) => {
        let contents = await new Promise((resolve, reject) => {
          function fetch(url) {
            console.log(`Downloading: ${url}`);
            const lib = url.startsWith("https") ? https : http;
            const req = lib.get(url, (res) => {
              if ([301, 302, 307, 308].includes(res.statusCode)) {
                // 处理重定向
                fetch(new URL(res.headers.location, url).toString());
                req.destroy();
              } else if (res.statusCode === 200) {
                // 请求成功，收集数据
                const chunks = [];
                res.on("data", (chunk) => chunks.push(chunk));
                res.on("end", () => resolve(Buffer.concat(chunks)));
              } else {
                reject(
                  new Error(`GET ${url} failed: status ${res.statusCode}`)
                );
              }
            });
            req.on("error", reject);
          }
          fetch(args.path);
        });

        return { contents }; // 默认 loader 是 "js"
      });
    },
  };
};

/*
逐行解释：
1. `onResolve` (filter: /^https?:\/\//)：捕获以 http(s):// 开头的路径，把它放到自定义的 `http-url` 命名空间。
2. `onResolve` (namespace: http-url)：解决模块内部的相对导入路径，把它们解析成绝对 URL。
3. `onLoad` (namespace: http-url)：真正去下载对应的资源。用 Node 的 http/https 请求，支持 301/302/307/308 重定向。
   - 收到 200 状态时，把响应内容拼接成 Buffer 返回。
   - esbuild 默认把返回的数据当作 JS 代码解析（loader 默认为 "js"）。
*/
