# 📝 qMarkdown — 离线 Markdown 编辑器

基于 **Electron** 构建的本地 Markdown 编辑器，支持实时预览、代码高亮、主题切换等功能。

## 功能特性

- **实时预览** — 左侧编辑，右侧预览，即时渲染
- **代码高亮** — 基于 highlight.js 的语法高亮
- **多主题** — 内置浅色/深色主题切换
- **文件管理** — 新建、打开、保存、另存为 Markdown 文件
- **导出功能** — 支持导出为 HTML / PDF
- **快捷工具栏** — 一键插入加粗、斜体、链接、图片、列表、表格等
- **键盘快捷键** — 常用操作均有快捷绑定
- **拖拽打开** — 支持拖拽 .md 文件到窗口打开
- **分屏拖拽** — 编辑区和预览区宽度可自由调整

## 技术栈

| 技术 | 用途 |
|------|------|
| [Electron](https://www.electronjs.org/) | 桌面应用框架 |
| [marked](https://marked.js.org/) | Markdown 解析器 |
| [highlight.js](https://highlightjs.org/) | 代码高亮 |
| [electron-builder](https://www.electron.build/) | 打包构建 |

## 项目结构

```
qMarkdown/
├── main.js              # Electron 主进程
├── preload.js           # 预加载脚本（安全的 IPC 桥接）
├── index.html           # 入口页面
├── renderer/            # 渲染进程
│   ├── index.html       # 编辑器界面
│   ├── app.js           # 编辑器逻辑
│   └── styles.css       # 编辑器样式
├── icons/               # 应用图标
├── package.json         # 项目配置与依赖
└── README.md            # 项目说明
```

## 快速开始

### 环境要求

- **Node.js** >= 18.x
- **npm** >= 9.x

### 安装与运行

```bash
# 克隆项目
git clone <your-repo-url>
cd qMarkdown

# 安装依赖
npm install

# 启动应用
npm start
```

### 打包构建

```bash
# 构建 Windows 安装包
npm run build
```

构建产物输出在 `dist/` 目录。

## 包管理

本项目使用 **npm** 作为包管理工具，依赖声明在 `package.json` 中。

### 主要依赖

| 包名 | 版本 | 类型 |
|------|------|------|
| electron | ^31.0.0 | devDependencies |
| electron-builder | ^24.13.0 | devDependencies |
| marked | ^12.0.0 | dependencies |
| highlight.js | ^11.9.0 | dependencies |

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+N` | 新建文档 |
| `Ctrl+O` | 打开文件 |
| `Ctrl+S` | 保存文件 |
| `Ctrl+Shift+S` | 另存为 |
| `Ctrl+B` | 加粗 |
| `Ctrl+I` | 斜体 |
| `F12` | 开发者工具 |
| `Ctrl+Q` | 退出应用 |

## License

MIT
