# Repository Guidelines

## 回复约定
- 默认使用中文回复，除非用户明确要求使用其他语言。
- 优先直接执行可确定的改动；只有在需求不清、风险较高或会影响现有行为时再回问。
- 回答应简洁、具体、可执行，避免空泛描述。

## 仓库定位
- 本项目是基于 Vue 3 + Vite 的单页工具站。
- UI 组件库统一使用 Element Plus。
- 现有代码以 JavaScript 和 `.vue` 单文件组件为主，不默认引入 TypeScript 改造。

## 项目结构
- `src/main.js`：应用入口。
- `src/App.vue`：根组件。
- `src/router/index.js`：路由注册与页面挂载入口。
- `src/layout/`：全局布局。
- `src/config/tool-categories.js`：工具分类、元数据和展示配置。
- `src/composables/`：通用组合式逻辑。
- `src/utils/`：纯工具函数。
- `src/views/`：各工具页面，按功能目录隔离。
- `src/assets/`：全局样式与静态资源引用。
- `public/`：无需构建处理的静态资源。

## 开发命令
- Node.js 版本要求：`^20.19.0 || >=22.12.0`
- 安装依赖：`npm install`
- 本地开发：`npm run dev`
- 生产构建：`npm run build`
- 预览构建产物：`npm run preview`
- 预览模式构建：`npm run build:preview`
- 代码检查并自动修复：`npm run lint`
- 代码格式化：`npm run format`

## 编码规则
- 代码格式统一遵循项目 Prettier 配置（`.prettierrc`），缩进、引号、分号、换行等以配置为准；现有代码格式与配置不一致时，以配置为准，仅调整本次修改涉及的内容，避免无关格式化。
- 新增 Vue 组件优先使用 `<script setup>` 与 Composition API；修改现有组件时保持其 API 风格，格式统一遵循项目 Prettier 配置。
- Vue 单文件组件的区块统一按 `<template>`、`<script>`、`<style>` 的顺序编写，使用 `<script setup>` 时同样遵循此顺序。
- 视图目录使用 kebab-case，例如 `json-tools`、`password-generator`。
- 路由名称使用 camelCase。
- 配置项、常量命名要语义明确，避免缩写不清。
- 项目已引入 `big.js`；涉及金额、小数或其他需要精确计算的数字场景，优先使用 `big.js`，避免原生 `Number` 运算造成精度损失。精确数值优先以字符串传入，计算过程中保持 `big.js` 对象，避免先转为 `Number` 或在中间步骤转回 `Number`；除法精度、舍入方式及最终输出格式按业务要求明确设置。
- 除非确有必要，不要顺手做大规模重构、目录搬迁或命名清洗。

## Vue 与 Element Plus 约束
- 优先复用 Element Plus 组件，不要重复造基础 UI。
- 本仓库已启用 Vue、Vue Router、VueUse、Element Plus 的自动导入。
- 如果自动导入已覆盖，不要添加冗余的手动 `import`。
- 页面布局优先使用 Element Plus 容器与 24 栅格系统。
- 响应式布局优先用 `el-row`、`el-col` 及其断点属性：
  - `xs < 768px`
  - `sm >= 768px`
  - `md >= 992px`
  - `lg >= 1200px`
  - `xl >= 1920px`
- 不需要默认把任务扩展成“专门做移动端适配”，但必须保证常见宽度下布局不破。

## 页面与功能开发约定
- 新工具页应放在 `src/views/<tool-name>/` 下，保持单一职责。
- 如果工具包含较复杂的局部逻辑，优先拆分为同目录下的 `components/`、`composables/`、数据文件等。
- 涉及分类、导航、首页展示的新增功能，通常需要同步检查：
  - `src/router/index.js`
  - `src/config/tool-categories.js`
  - 对应页面入口或首页聚合逻辑
- 公共逻辑优先沉淀到 `src/composables/` 或 `src/utils/`，不要在多个页面复制粘贴。

## 修改原则
- 只改和当前任务直接相关的内容，避免顺带修 unrelated 问题。
- 不要覆盖或回退用户已有改动，除非用户明确要求。
- 新增或删除文件后，按情况同步本地 Git 跟踪状态：应纳入版本管理的新增文件使用 `git add -- <路径>`，已跟踪文件的删除使用 `git add -u -- <路径>`；仅操作当前任务涉及的明确路径，遵守忽略规则，不强制添加被忽略文件，不暂存无关改动。提交或推送仍需用户明确要求。
- 修改前先理解目标文件在当前结构中的职责，避免“能跑但破坏一致性”的改动。
- 对于 UI 调整，优先保持现有视觉语言和交互模式一致。
- 新增注释应少而精，只解释不直观的约束或复杂逻辑。

## 验证要求
- 除非用户明确要求测试和验证，否则不生成测试用例、不执行测试或额外功能验证；默认仅按情况对当前任务修改的文件进行 ESLint 检查和格式化检查。
- 所有修改都应复查本次 diff，确认无无关改动、明显语法问题或遗漏。
- 仅修改文档、注释、文案或简单样式时，默认只做内容与 diff 检查，按需检查本次修改文件的格式。
- 修改 JavaScript/Vue 逻辑、模板结构或新增组件时，优先使用本地 ESLint 检查本次修改的相关文件，例如 `npm exec --no -- eslint src/views/example/index.vue`；默认不加 `--fix`，避免自动修改无关内容。
- 格式化检查仅针对本次修改的文件，例如 `npm exec --no -- prettier --check src/views/example/index.vue`；不默认执行全项目格式化命令。
- 除非用户明确要求，否则不得执行全项目 ESLint 检查或自动修复，包括 `npm exec --no -- eslint .`、`npm run lint` 及全项目 `--fix`；修改 ESLint 配置或全局规则也不构成例外。
- 除非用户明确要求编译或打包，否则不得自动执行 `npm run build` 或其他直接、间接触发构建的命令；修改构建配置、依赖或排查构建问题也不构成例外。
- 用户明确要求测试或功能验证时，仅执行与当前任务直接相关的项目，不擅自扩大到全项目 ESLint、自动修复或构建。
- 汇报实际执行的检查及结果；按上述规则跳过测试、额外功能验证、全量 lint/build 属于正常选择，无需单独征求确认。用户明确要求的验证因环境、时间或权限限制未执行时，说明未验证项和风险。

## 提交与 PR 约定
- 提交信息遵循 Conventional Commits，推荐带 scope。
- 示例：`feat(router): add tool route`、`fix(json-tools): handle invalid input`
- 单次提交尽量聚焦单一变更，避免混入无关格式化。
- PR 说明建议包含：
  - 变更摘要
  - 影响的页面或路由
  - 验证步骤
  - 涉及 UI 时附截图或 GIF
  - 新增配置或构建影响说明

## 代理执行建议
- 开发过程中可使用 CodeGraph 和 Context7 MCP 辅助开发：CodeGraph 用于定位代码、分析符号关系与调用链，优先使用仓库已有索引，并以当前源码复核结论，不擅自创建索引；Context7 MCP 用于查询库、框架和 API 的最新文档，先解析库 ID，再查询具体问题。工具不可用时使用常规搜索或官方文档继续处理。
- 开始改动前，先确认相关目录、入口文件和配置文件是否都需要同步修改。
- 搜索代码时优先使用快速全文检索，避免凭猜测修改。
- 编辑文件时保持最小改动面，优先修正根因，不做表层绕过。
- 在回答结果时，说明改了什么、为什么这样改、是否完成验证。
