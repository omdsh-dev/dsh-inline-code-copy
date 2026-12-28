# 行内代码复制

[English](README.md)

点击助手已完成回复中的行内代码即可复制，并显示短暂的高亮和结果提示。链接与按钮内外的代码、代码块、流式输出中的内容、组合键点击以及非空文字选区保持原有行为。

## 安装

```sh
dsh plugin --profile web add @shellraining/dsh-inline-code-copy
```

`web` 是独立 Web profile。桌面应用请使用应用内插件管理器。安装后刷新现有 DSH 页面，确认插件已加载。

提示优先跟随文档语言：`zh` 或 `zh-*` 使用中文，其余使用英文；文档未声明语言时跟随浏览器语言。插件没有设置项，也不保存偏好。

样式使用 DSH 设计变量，不要求安装 Fluent 主题（与 Fluent 主题同时启用时亦可兼容），不打包 React，也不导入其他插件的内部实现。助手输出通过 `data-chat-flow-kind="assistant-step"` 识别，宿主变更该属性后需要核对兼容性。包在 `engines` 中声明要求 Node `>=24.9.0` 与 DSH `>=0.2.2-rc.1 <0.5.0`（已核对 DSH 0.4.0-rc.1）。

## 开发

使用 Node >=24.9.0 和 pnpm 12.6.0。直接依赖版本固定，由本仓库锁文件管理，不依赖原 monorepo 或相邻目录的 `node_modules`。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm pack
```

`src/`、构建入口和工具均纳入严格 TypeScript 检查。`build.ts` 调用本仓库 `tools/` 中的 Vite 适配，生成 `index.js` 和 `client.js`，不要手改产物。浏览器入口通过 DSH ModuleLoader 注册，不运行独立预览页面。

agent 未经用户明确授权，不得新增或改写测试。仓库没有测试套件，类型检查、构建和压缩包检查不能代替 DSH 页面验证。

## 发布前清单

- 确认目标仓库，并在 `omdsh-dev` 登记主要维护者。包内仓库链接应指向当前独立仓库。
- 核对包名、发布版本、许可证、宿主兼容性和两份 README。不要重复发布 npm 已存在的版本。
- 执行上面的命令，检查压缩包包含宿主与客户端入口、patch、图标、两份语言元数据、许可证和两份 README。
- 在实际 DSH 页面检查中英文成功与失败提示、链接与按钮内外的代码、非空文字选区、代码块与流式输出排除、减少动态效果、明暗主题（及可选 Fluent 主题）、插件启停，以及复制尚未完成就停用插件的情况。未经允许不修改用户 profile。
- 提交的构建产物必须与源码一致。CI 执行类型检查、构建、产物差异检查和压缩包检查。
- 将 npm trusted publisher 重新绑定到 `omdsh-dev/dsh-inline-code-copy` 的 `.github/workflows/release.yml`，保留现有 npm 包名与所有权。仓库迁移后需要重新绑定，不添加 npm token。
- 发布只允许在 `main` 上手动触发 `workflow_dispatch`，必须显式填写与 `package.json` 一致的 `version`，使用 OIDC 和 provenance。推送到 `main` 或创建 tag 都不会自动发布。版本变更与发布需明确授权。

## 许可

MIT，版权归 2026 shellRaining 所有，见 [LICENSE](LICENSE)。
