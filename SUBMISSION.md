# DSH 插件收录提交材料

> 创建 GitHub 仓库后，将下方的 `<owner>` 替换为仓库所有者名称。

- Issue 标题：`[收录] dsh-mascot`
- 插件名称：`dsh-mascot`
- GitHub 仓库：`https://github.com/<owner>/dsh-mascot`
- npm 包名（可选）：未发布到 npm 时留空；发布后填写 `dsh-mascot`
- 功能描述：为 DSH Web 添加可交互的“珂莱塔”页面玩偶，包含动作反馈、专注与休息计时、独立模型对话、主题化联网搜索开关，以及仅允许 `web_search` 的搜索会话。
- 分类：`UI & Skins（界面与皮肤）`

## 上传前确认

- [ ] GitHub 仓库已创建并设为公开。
- [ ] 仓库名称为 `dsh-mascot`。
- [ ] GitHub 仓库已添加 `dsh-plugin` topic。
- [ ] README 和本文件中的 `<owner>` 已替换。
- [x] `package.json` 已声明 `dsh.bundle.patch`，并包含 `cordis.patch.yml`。
- [x] 仓库包含 MIT `LICENSE`。
- [x] `prepare` 脚本可生成 Host 与浏览器 bundle。
- [x] 已包含构建产物 `lib/client.js`、`lib/index.js` 和类型声明。
- [ ] 已推送当前目录中的全部受版本控制文件。
