---
name: frontend-components
description: >-
  ChatCMS 前端面向组件编程：拆分页面、归属 components/utils、避免巨型 JSX。
  在新建/改写 views 页面、抽取 UI、整理 scripts 等模块，或用户提到
  「面向组件 / 拆组件 / EditPage / components」时使用。
---

# ChatCMS 前端 · 面向组件编程

配合 `.cursor/rules/chatcms-ui.mdc`（目录与 ES6 约定）。本 skill 强调：**页面编排，组件呈现**。

## 原则（强制）

1. **页面是编排层**：`views/<页>/index.tsx` 与 `pages/*Page.tsx` 负责路由参数、状态、invoke、确认框；**不要**堆大段可独立的 JSX 区块。
2. **一块 UI 一个组件**：侧栏头、表单区、文件列表、编辑工具栏、空态/加载态等，各自成文件。
3. **props 向下、事件向上**：子组件尽量无业务 invoke；通过 `onXxx` 把动作交回页面。
4. **先拆 UI，再抽 hook**：UI 边界清晰后再考虑 `hooks/useXxx.ts` 收状态机；不要为拆而拆把所有 state 塞进一个巨型 hook。

## 放哪里

| 内容 | 路径 |
|------|------|
| 仅本模块用的 UI | `views/<页>/components/Xxx.tsx` |
| 同模块子路由页 | `views/<页>/pages/XxxPage.tsx` |
| ≥2 个模块共用的 UI | `src/components/`（如 `ScriptCodeEditor`、`NotesClip`） |
| 无 UI 的纯函数 | `src/utils/` |
| 跨页 hooks | `src/hooks/` |

```text
✅ pages/EditPage.tsx 组合 SideHeader + MetaForm + EditorPane
✅ components/FilePanel.tsx 只接收 files / onSelect
❌ EditPage.tsx 内联 400 行侧栏 + 编辑区 JSX
❌ 把页私有侧栏丢进 src/components/
```

## 何时必须拆

满足任一即拆：

- 页面文件 **> ~350 行**，且含多块独立 UI
- 同一 JSX 区块在文件中可起清晰名字（Header / Form / List / Pane）
- 区块有独立 props 边界，不依赖半个页面的闭包变量（可显式传入）
- 用户明确要求「面向组件 / 提取组件」

## 推荐结构（以插件脚本为例）

```text
views/scripts/
├── index.tsx                 # 列表：CabinX 编排
├── pages/
│   └── EditPage.tsx          # 编辑：状态 + 组合组件
└── components/
    ├── SideHeader.tsx
    ├── ContractPanel.tsx
    ├── MetaForm.tsx
    ├── FilePanel.tsx
    ├── EditorPane.tsx
    ├── EditStatus.tsx
    └── FileModals.tsx
```

`EditPage` 典型形态：

```tsx
if (loading) return <EditStatus kind="loading" />;
if (!detail) return <EditStatus kind="missing" error={error} />;

return (
  <PageShell>
    <aside>
      <SideHeader ... />
      <ContractPanel />
      <MetaForm ... />
      <FilePanel ... />
    </aside>
    <EditorPane ... />
    <NewFileModal ... />
  </PageShell>
);
```

## 与 CabinX

- **列表 CRUD**：优先 `CabinX` 的 `api` + `columns.editor`，不要另写 CreateModal。
- **复杂编辑页**（多文件、编辑器、侧栏）：不用 CabinX Editor，用本 skill 的组件拆分。

## 改结构后

- 同一任务内更新 `.cursor/rules/project-structure.mdc`（见 skill `update-project-structure`）。
- 涉及目录约定时同步 `chatcms-ui.mdc`「目标目录 / 组件放哪里」。

## 反模式

```text
❌ 一个 Page 文件又管列表又管深度编辑又内联三种 Modal
❌ 为「显得拆了」把单行 Button 拆成无复用组件
❌ 子组件内直接 invoke + message，页面无法统一 dirty / 错误态
❌ 共享组件带死业务文案路径（硬编码只服务一个页面却放 src/components）
```
