# CODEX_HANDOFF.md — 拾光研习 · Scholia 代码交接指南

本代码包是 **「拾光研习 · Scholia」** 大学生期末复习工作台的完整前端源码 + Cloudflare Workers 代理源码 + Google Antigravity SDK 本地伴侣脚本 + GitHub Pages 自动部署流。

## 1. 技术栈与目录结构

- **前端框架**：React 19 + TypeScript 5.8 + Vite 6（`base: './'`，兼容根路径与 GitHub Pages 子路径）
- **样式**：Tailwind CSS v4 (`@tailwindcss/vite`) + Archival Cotton Paper 双主题 CSS 变量（`src/index.css`）
- **动效 / 图表 / 公式**：`framer-motion`、`recharts`、`katex`、`lucide-react`
- **本地存储**：
  - 结构化状态：`localStorage`（key: `shiguang-finals-state-v1`，见 `src/lib/storage.ts`）
  - 上传文件与往年真题二进制：`IndexedDB`（DB: `shiguang-file-vault-v1`，见 `src/lib/fileVault.ts`）

```text
├── public/assets/                # 5 张定制书房美学插画（无水印、统一配色）
├── src/
│   ├── App.tsx                   # 全局状态管理、响应式侧边栏/底栏、⌘K 搜索、Toast
│   ├── index.css                 # 视觉 Token、浅色/深色主题、纸张噪点肌理、A4 打印样式
│   ├── types.ts                  # 全站 TypeScript 类型定义
│   ├── data/
│   │   ├── seed.ts               # 5 门预置期末课程、闪卡、真题、错题、公式与默认档案
│   │   └── resources.ts          # 12 个经 GitHub CLI 核验的高星开源学习仓库
│   ├── lib/
│   │   ├── aiProviders.ts        # 多模型注册表（Gemini 3.5/3.8/Helium、DeepSeek、GLM、GPT、Qwen、自定义）、多轮请求、404 自动回退与可用模型拉取
│   │   ├── aiTutor.ts            # 多模型多轮上下文调度、Cloudflare Worker 代理与全库中文检索
│   │   ├── fileVault.ts          # 浏览器 IndexedDB 文件存取（PDF/PPTX/图片/MD/TXT）
│   │   ├── resourceMatcher.ts    # 按考试科目 + 学校/专业智能匹配资料 & 实时 GitHub 检索
│   │   ├── sm2.ts                # SM-2 间隔重复算法实现
│   │   ├── audio.ts              # Web Audio API 离线环境白噪音合成器
│   │   ├── storage.ts            # localStorage 迁移、权重计算、导出自动脱敏所有 API Key
│   │   ├── colors.ts             # 5 套墨色主题色盘与四态掌握度样式
│   │   └── dates.ts              # 日期、星期、倒计时与中文时长格式化
│   ├── components/
│   │   ├── CourseMaterialsPanel.tsx  # 拖拽上传、分类筛选、PDF/图片/文本预览与提取闪卡
│   │   ├── DeskCompanionCard.tsx     # 3D 视差摆件卡片与 .glb 模型登记槽位
│   │   ├── MathText.tsx              # 支持粗体包裹 KaTeX、独立公式、引用与分割线
│   │   ├── ProgressRing.tsx          # SVG 圆形掌握度进度环
│   │   └── SettingsModal.tsx         # 学校/专业/年级档案、多模型 API 跳转与连通性测试、备份
│   └── pages/
│       ├── OverviewPage.tsx      # 驾驶舱：学校档案徽章、实时秒级倒计时、KPI、周图、清单、课程环图
│       ├── CoursesPage.tsx       # 完整科目增删改排序、章节考纲、内嵌文件与真题库、找本科资料入口
│       ├── FlashcardsPage.tsx    # SM-2 3D 翻卡（Space / 1–4 快捷键）、新建与批量文本导入
│       ├── QuizPage.tsx          # 随机组卷、实时解析、答错自动沉淀至错题本
│       ├── FormulasPage.tsx      # 公式检索、LaTeX 复制、A4 双栏速记纸打印（带学生档案抬头）
│       ├── PlannerPage.tsx       # 动态优先级算法、7 天计划、深夜自习白噪音番茄钟
│       ├── ResourcesPage.tsx     # 按科目智能寻源、实时 GitHub 搜索、B站/MOOC/知乎直达、统一文件库、Canva 海报卡
│       └── TutorPage.tsx         # 多平台内联切换、一键跳转获取 Key、离线检索、笔记速转闪卡
├── worker/index.ts               # Cloudflare Workers 静态托管 + /api/tutor Gemini 代理
├── wrangler.jsonc                # Workers 配置（含日志与链路追踪）
├── agent/study_coach.py          # Google Antigravity SDK 本地伴侣脚本
└── .github/workflows/deploy.yml  # GitHub Pages 自动构建发布工作流
```

## 2. 本地开发与构建

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # tsc --noEmit
npm run build      # 输出 ./dist
```

## 3. 设计 Token（供 Codex 继续润色审美时参考）

- 浅色「晨光书房」：纸底 `#f6f2ea`、卡片 `#fffdf9`、墨色 `#1b1915`、松烟墨绿 `#1a473b`、赤陶 `#b85f30`、古铜 `#a67e32`
- 深色「深夜自习」：背景 `#111412`、卡片 `#181c19`、文字 `#f1ece2`、柔松绿 `#72be9f`、暖琥珀 `#e2915c`
- 字体栈：衬线标题 `"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", Georgia, serif`；正文 `"PingFang SC", "Noto Sans SC", ...`；等宽 `"JetBrains Mono", "SF Mono", ...`

## 4. 建议 Codex 优先打磨的方向

1. **视觉精修**：可为浅色/深色模式引入更细腻的页面转场与排版节奏、为 `OverviewPage` 增加考场日程票据/准考证式导出卡片（PNG 下载）。
2. **文件库与 AI 联动**：在浏览器中引入 `pdfjs-dist` 提取上传的 PDF 文本，直接送给当前选中的 AI 模型生成章节提纲、闪卡与模拟题。
3. **CORS 代理增强**：为 `worker/index.ts` 增加通用 `/api/chat` 转发（支持 DeepSeek / GLM / OpenAI / Qwen），避免部分厂商在浏览器直连时的 CORS 限制。
4. **真正的 3D 渲染**：在 `DeskCompanionCard.tsx` 中按需懒加载 `@google/model-viewer` 或 `three.js` GLTFLoader，支持用户上传的 `.glb` 真正交互式旋转缩放。
5. **移动端体验**：优化 `CoursesPage` 移动端的科目切换抽屉、增强 `FlashcardsPage` 左右滑动手势翻卡与评分。
6. **PWA 离线安装**：接入 `vite-plugin-pwa`，让大学生在没有校园网的考场外/自习室也可离线打开使用。
