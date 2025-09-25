
// 打包功能
import * as esbuild from "esbuild";
import httpImport from "./http_import_plugin.js";
import htmlPlugin from "./html_plugin.js";

async function runBuild() {
  // 创建一个构建上下文 context
  const context = await esbuild.context({
    // 项目根目录
    absWorkingDir: process.cwd(),
    // 入口文件
    entryPoints: ["./src/index.jsx"],
    // 打包输出目录
    outdir: "dist",
    // 打包开关
    bundle: true,
    // 模块格式（esm/cjs/iife）
    format: "esm",
    // 排除不需要打包的依赖（比如 react/react-dom）
    external: [],
    // 自动拆包，配合 ESM 格式使用
    splitting: true,
    // 开启 sourcemap 方便调试
    sourcemap: true,
    // 生成打包的元信息（体积分析）
    metafile: true,
    // 是否压缩代码
    minify: false,
    // 是否将产物写入磁盘
    write: true,
    // loader 规则，告诉 esbuild 如何处理不同类型的文件
    loader: {
      ".png": "base64", // 遇到 png 文件时转成 base64
    },
    plugins: [httpImport(),htmlPlugin()], // 支持从 HTTP(S) URL 导入模块
  });

  // 执行一次构建
  await context.rebuild();

  // 构建完成后释放资源（避免进程常驻）
  await context.dispose();

  console.log("✅ Build finished!");
}

runBuild();

async function runDev() {
   //serve 
//   // 开启 serve 模式后，将在指定的端口和目录上搭建一个静态文件服务，这个服务器用原生 Go 语言实现，性能比 Nodejs 更高。
//   // 类似 webpack-dev-server，所有的产物文件都默认不会写到磁盘，而是放在内存中，通过请求服务来访问。
//   // 每次请求到来时，都会进行重新构建(rebuild)，永远返回新的产物。注意：触发 rebuild 的条件并不是代码改动，而是新的请求到来。
  // 创建一个构建上下文 context
  const context = await esbuild.context({
    entryPoints: ["src/index.jsx"], // 入口文件
    bundle: true,                   // 开启打包
    outfile: "dist/out.js",         // 输出文件
    sourcemap: true,                // 开启调试用的 sourcemap
  });

  // 开启静态文件服务
  await context.serve({
    servedir: "dist", // 指定服务目录
    port: 8000,       // 服务端口（默认 8000，可以改）
  });

  // 开启监听模式：文件变化后自动重新构建
  await context.watch();

  console.log("🚀 Server running at http://localhost:8000");
}

// runDev();
