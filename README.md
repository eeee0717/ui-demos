# UI Demos

用于收集和运行 UI Demo 的 React + TypeScript 项目。用 Tailwind CSS 编写样式，Bun 安装依赖，Vite+ 负责开发、检查和构建。

## 本地启动

```sh
bun install
bun run dev
```

## 常用命令

| 命令              | 用途                             |
| ----------------- | -------------------------------- |
| `bun run check`   | 检查格式、代码和 TypeScript 类型 |
| `bun run build`   | 检查类型并构建到 `dist/`         |
| `bun run preview` | 预览构建产物                     |

每个 Demo 可以放在 `src/demos/<name>/`，将它使用的组件、样式和素材放在一起。入口页位于 `src/App.tsx`。
