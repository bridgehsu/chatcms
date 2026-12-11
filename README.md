<p align="center">
  <img src="docs/public/logo.svg" alt="ChatCMS" width="72" height="72" />
</p>

<h1 align="center">ChatCMS</h1>

<p align="center">
  <strong>开源 AI 内容管理系统</strong><br />
  本地优先 · 生成 · 管理 · 发布
</p>

<p align="center">
  <a href="https://chatcms.org/">文档站</a> ·
  <a href="https://chatcms.org/guide/getting-started">快速开始</a> ·
  <a href="https://github.com/bridgehsu/chatcms">GitHub</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Rust-stable-DEA584?style=flat-square&logo=rust&logoColor=black" alt="Rust" />
  <img src="https://img.shields.io/badge/license-see%20repo-lightgrey?style=flat-square" alt="License" />
</p>

<br />

<!-- github-trim:start -->
<p align="center">
  <img
    src="docs/public/hero-app.png"
    alt="ChatCMS 桌面端：智能会话工作台"
    width="920"
  />
</p>
<!-- github-trim:end -->

---

## 为什么是 ChatCMS

生成、整理、发稿如果拆在十几个工具里，效率会被来回切换吃掉。  
ChatCMS 把 **AI 生成、内容管理与发布桥接** 装回一张**本机桌面**，数据留在你的机器上。

| 环节 | 你能做什么 |
|------|------------|
| **生成** | 智能会话 + 多 Agent、图片 / 视频工厂、Skills / MCP |
| **管理** | 笔记、标签、内容创作草稿（动态 / 文章 / 视频）、知识库 |
| **发布** | 浏览器插件填表、发布桥接、账号保险柜、调度任务 |

<!-- github-trim:start -->
<p align="center">
  <img src="docs/public/platforms/xiaohongshu.svg" alt="小红书" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/douyin.svg" alt="抖音" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/wechat.svg" alt="微信" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/wechat-channels.svg" alt="视频号" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/bilibili.svg" alt="B站" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/zhihu.svg" alt="知乎" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/kuaishou.svg" alt="快手" height="28" />
  &nbsp;&nbsp;
  <img src="docs/public/platforms/weibo.svg" alt="微博" height="28" />
</p>

<p align="center"><sub>覆盖图文 / 短视频 / 长文等常见创作者平台（更多见文档站）</sub></p>
<!-- github-trim:end -->

---

## 工作台一览

| 区域 | 能力 |
|------|------|
| **智能会话** | Ask / Agent / Search |
| **导航配置** | 常用工具与分类网站（扩展「导航」Tab 同源） |
| **插件脚本** | 页面动作脚本包，供任务串联或插件 @ |
| **调度中心** | 任务工作流，串联多个插件脚本 |
| **内容管理** | 笔记管理、标签、图片工厂、视频工厂 |
| **发布中心** | 内容创作、账号管理 |
| **观测评测** | 意图评测、运行观测 |
| **智能配置** | 代理档案、技能、MCP、模型、意图规则、知识库 |
| **系统设置** | 全局配置、权限、渠道 |

### 三种会话模式

- **Ask** — 纯问答，不调用工具  
- **Agent** — 内置工具 + MCP，可注入技能与知识（内容执行主模式）  
- **Search** — 侧重知识库检索增强回答  

主 Agent 在顶栏选择：可自动选角，也可固定「文案」「短视频策划」等角色。

---

## 浏览器插件

桌面端产出内容，侧栏在创作者页完成对话、导航与一键填表——和本机工作台互补，数据仍走你的发布桥。填表**不会自动点发布**。

代理可绑定渠道脚本：插件侧输入 `@` 引用脚本，经会话由 Agent 在当前页执行；桌面会话 `@` 仅技能 / MCP。

<!-- github-trim:start -->
<p align="center">
  <img src="docs/public/extension/ext1.png" alt="插件 · 对话" width="240" />
  &nbsp;
  <img src="docs/public/extension/ext2.png" alt="插件 · 导航" width="240" />
  &nbsp;
  <img src="docs/public/extension/ext3.png" alt="插件 · 发布填表" width="240" />
</p>
<!-- github-trim:end -->

相关仓库：[chatcms-extension](https://github.com/bridgehsu/chatcms-extension)

---

## 技术栈

```text
前端   React 19 · Vite · Zustand · CabinX
后端   Rust · Tauri v2 · SQLite
分层   session → intent → decision → plan ⇄ execute → response
```

Agent Loop 与多 Agent 说明见文档：[Agent Loop](https://chatcms.org/concepts/agent-loop) · [多 Agent](https://chatcms.org/concepts/multi-agent)

---

## 快速开始

### 环境

- Node.js 20+ 与 [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/) 工具链（Tauri 需要）
- macOS / Windows

### 安装与开发

```bash
git clone https://github.com/bridgehsu/chatcms.git
cd chatcms
pnpm install

# 推荐：清理端口后启动桌面端
bash scripts/dev.sh

# 或
pnpm tauri dev
```

前端开发服务器默认：`http://localhost:15420/`。

### 文档站

```bash
pnpm docs:dev      # http://localhost:6173/
pnpm docs:build
pnpm docs:preview
```

正式文档：[https://chatcms.org/](https://chatcms.org/)

---

## 打包

产物输出到 `release/`。

```bash
pnpm package            # 按当前系统
pnpm package:mac        # → release/mac/（ChatCMS.app + .dmg）
pnpm package:win        # Windows 本机 → release/windows/

# macOS 可选
./bin/package-mac.sh --universal   # arm64 + x86_64
./bin/package-mac.sh --no-sign     # 跳过代码签名
```

---

## 仓库结构（简）

```text
chatcms/
├── src/                 # React 前端
├── src-tauri/           # Tauri / Rust 后端
├── scripts/             # 开发脚本、DB schema、内置 Skills
├── docs/                # VitePress 文档站（含本 README 引用的截图）
├── bin/                 # macOS / Windows 打包脚本
└── package.json
```

流程图源文件：[`docs/drawio/`](./docs/drawio/)

---

## 文档站部署（GitHub Pages）

仓库 **Settings → Pages**：

1. **Source** → Deploy from a branch  
2. **Branch** → `gh-pages` / `/ (root)`  

不要选 `main` 当 Pages 源（会走 Jekyll，页面几乎空白）。  
CI（`Deploy Docs`）会把 VitePress 构建推到 `gh-pages`，域名 `chatcms.org`。

---

## 相关项目

| 项目 | 说明 |
|------|------|
| [chatcms](https://github.com/bridgehsu/chatcms) | 桌面端 + 文档站（本仓库） |
| [chatcms-extension](https://github.com/bridgehsu/chatcms-extension) | 浏览器插件（对话 / 导航 / 发布填表） |
| [chatcms-collect](https://github.com/bridgehsu/chatcms-collect) | 可选采集 Worker（FastAPI） |

---

## 推荐 IDE

[VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

---

<p align="center">
  <sub>开源 · 本地优先 · 可私有化</sub><br />
  <a href="https://chatcms.org/">chatcms.org</a>
</p>
