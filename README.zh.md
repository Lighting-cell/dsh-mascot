# dsh-mascot

[English](README.md) | 中文

交互式陪伴角色“珂莱塔”的独立 DSH Web 插件。它通过全局框架 overlay 提供小玩偶、效率助手和模型对话，无需修改 Web 布局。

## 功能

- 跟随指针的动画玩偶，支持点击动作、紧凑尺寸、左右切换和安静模式。
- 25 分钟专注与 5 分钟休息计时，支持暂停、继续、重置和刷新恢复。
- 双击打开聊天框，通过部署中的普通模型和持久化 Session 运行时进行对话。
- 使用独立的 `mascot-chat-` Session，固定采用“珂莱塔”角色，且不继承工作智能体工具。
- 可选联网模式使用隔离的 `mascot-chat-search-` Session，并且只公开 `web_search`。
- 胶囊式 ON/OFF 开关会跟随浅色、深色和个性化主题。
- 搜索工具调用属于中间输出；聊天框会继续等待最终文本回答。

## 安装

从 GitHub 安装（将 `<owner>` 替换为仓库所有者）：

```sh
dsh plugin --profile web add github:<owner>/dsh-mascot
```

使用 pnpm 10 或更高版本时，首次从 GitHub 安装可能会要求在 Web profile 的 `pnpm-workspace.yaml` 中允许本包执行 `prepare`。按 CLI 提示操作后，再次运行安装命令即可。

从本地 checkout 安装：

```sh
dsh plugin --profile web add link:D:/dsh/plugins/dsh-mascot
```

安装后重启 Web 应用。不要同时启用此独立插件和内置版小玩偶，因为两者会注册相同的 `shell.overlay` 条目 id。

聊天功能要求 DSH Web 运行时支持后台创建 Session 和打开事件窗口；当前 DeepSeek Harness checkout 已包含这组运行时接口。

## 开发

```sh
npm install
npm run build
npm run typecheck
```

`npm run build` 会生成 DSH 浏览器交接文件 `lib/client.js`，以及宿主入口 `lib/index.js` 和 `lib/invariant.js`。

发布前，请把本 README 和 `SUBMISSION.md` 中的 `<owner>` 替换为拥有该仓库的 GitHub 用户名或组织名。

## 存储

小玩偶偏好和最近 40 条界面消息保存在浏览器的 `dsh.ui.mascot.v3` 中。模型对话属于普通的持久化 DSH Session，使用部署中的 Session 存储配置。
