# 行内代码复制

这是独立的 DSH 插件仓库。开工先读 README.zh-CN.md、package.json、build.ts 和目标源码。

## 开发约束

- 使用 Node 24.9+、pnpm 12.6.0、TypeScript 7.0.2 和 Vite 8.3.5，直接依赖固定版本，提交本仓库 pnpm-lock.yaml。
- 业务源码放在 src/，使用 strict TypeScript。构建入口和 tools/ 也必须纳入严格检查，不通过 any、关闭 strict、allowJs 或 @ts-nocheck 绕过检查。
- 通过官方 profile、bundle patch 和 ModuleLoader 接入，不改宿主源码，不启动替代服务，不跨插件导入内部源码。
- 样式沿用宿主设计变量，Fluent 主题是可选组合，不引入强依赖或额外 UI 运行时。
- 副作用由 ctx.effect 管理，卸载时清理监听、定时器、样式和节点；异步复制完成后不得恢复已卸载的界面。
- 运行时提示优先跟随 document.documentElement.lang，缺省时使用 navigator.language，中文以外回退英文；不为两条提示新建国际化框架。
- agent 不得擅自新增或改写测试，包括临时断言脚本、夹具和快照。需要测试变更时，先说明范围并取得用户明确授权。可以运行现有类型检查、构建和手工页面验证。
- 修改行为、安装或构建方式时同步英文 README.md 和中文 README.zh-CN.md。新增开发说明使用中文，保留现有英文文档与上游署名。
- 不擅自提交、推送、修改版本号、发布或更改用户 profile。发布只有 release.yml 的 workflow_dispatch 入口，禁止添加 main 自动发布。

## 验证

依次运行 pnpm typecheck、pnpm build、pnpm pack，检查归档内容与生成产物。运行时验收复用真实 DSH 页面，确认加载的是本仓库产物；静态检查不能冒充页面验证。收尾报告说明执行过的命令、失败和未验证范围。
