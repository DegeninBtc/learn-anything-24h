# 箭术与禅心学习网站

一个基于 React、Ant Design、IndexedDB、FSRS、Orama 和 Mermaid 的本地学习系统。

## 已实现

- 桌面侧栏与移动端抽屉导航
- 21 次会话组成的 24 小时执行路线、实际用时与证据联动
- 可刷新的独立模块 URL
- 练习完成状态、模块状态与自动保存学习笔记
- 18 道互动测验、自评、答题历史、评分撤销和 FSRS 间隔复习
- 带筛选、关键词高亮和文档级跳转的中文全文搜索
- 学习记录导出、预览恢复、合并/覆盖与重置
- 基于真实完成记录和测验自评的能力统计
- 可读的学习地图、技能树和常见错误关系图
- 最终成果自动保存、严格完成判定与移动端编辑/预览切换
- 无第三方图表运行时的轻量学习统计图
- Markdown/CSV 内容刷新和结构校验
- HTML/SVG 白名单清洗与基础 CSP
- Vitest、Playwright 和 axe-core 自动化检查
- 图表、搜索与 Mermaid 按需加载

学习记录只保存在当前浏览器的 IndexedDB 中，不包含账户或认证信息。

## 运行

```bash
npm ci
npm run dev
```

浏览器打开终端输出的本地地址。

## 内容维护

根目录中的 Markdown 或 `03_知识数据库/*.csv` 更新后执行：

```bash
npm run data:refresh
npm run data:validate
```

刷新脚本会更新 `src/learningData.js`。页面渲染时仍会对生成 HTML 再做一次白名单清洗。

## 质量检查

```bash
npm run test
npm run test:e2e
npm run build
npm run analyze
```

首次运行端到端测试时，如本机没有 Playwright 浏览器：

```bash
npx playwright install chromium
```

## 部署注意

- 使用 SPA 回退规则，把未知页面路径重写到 `index.html`。
- 生产环境优先通过服务器或 CDN 设置 CSP、`X-Content-Type-Options`、`Referrer-Policy` 和点击劫持防护。
- 不要把 API 密钥放进 `VITE_*` 变量或任何前端文件。
- 当前没有启用 PWA 与 AI 接口；这两项属于后续阶段。
