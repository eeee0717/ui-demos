# UI Demos

用于收集和运行 UI Demo 的项目。首页和「AI 流式文本」使用 React、Tailwind CSS 和 Vite+。「知识库同步」使用 NSH 和 `nsh-neobrutalism`，由同一站点提供预览。

## 本地启动

需要 Bun、NSH 0.9 或更高版本，以及 Rust 的 `wasm32-unknown-unknown` 目标。macOS 构建还需要 Homebrew LLVM。

```sh
rustup target add wasm32-unknown-unknown
bun install
bun run dev
```

## 常用命令

| 命令              | 用途                           |
| ----------------- | ------------------------------ |
| `bun run check`   | 检查格式、代码、类型和属性测试 |
| `bun run test`    | 运行流式文本和索引属性测试     |
| `bun run build`   | 检查类型并构建到 `dist/`       |
| `bun run preview` | 预览构建产物                   |

每个 Demo 可以放在 `src/demos/<name>/`，将它使用的组件、样式和素材放在一起。入口页位于 `src/App.tsx`。

从首页进入「AI 流式文本」，用固定的模拟分块对比 Soft edge、Decode、Pixel trail、Blur in 和 Rise。可以切换呈现单位、调整参数、重播或输入自己的测试文字。

从首页进入「知识库同步」，逐个或批量连接资料源，观察并行索引。也可以选择本地文件模拟分块，或重置后重播。

运行浏览器回归时，先用 `bunx playwright install chromium` 安装 Chromium，再运行 `bun run build && bun run test:browser`。用已有的 Chrome 时，运行 `PLAYWRIGHT_CHANNEL=chrome bun run test:browser`。测试边界、反例与 Z3 模型见 [不变量审计](proofs/README.md)。

## NSH 网页打包

`bun run dev:nsh` 启动知识库页面的 NSH 热更新预览。`bun run build:nsh` 用 `nsh package --target web` 生成可独立托管的 `public/knowledge-index/`。部署完整 Demo 站点时，使用 `bun run build` 生成的 `dist/`，其中包含这个 NSH 页面。

## GitHub Pages

[`Deploy to GitHub Pages`](.github/workflows/pages.yml) 在 `main` 更新后运行静态检查和属性测试，并用 Chrome 验证 `dist/` 后发布。也可以在 GitHub Actions 页面手动运行该工作流。站点地址为 <https://eeee0717.github.io/ui-demos/>。
