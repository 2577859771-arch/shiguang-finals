# 拾光研习 · Scholia

专为大学生期末备考打造的精美观感、科学高效、全面实用的复习工作台。

## 核心功能

- **总览驾驶舱**：首考倒计时、加权总掌握度、SM-2 到期闪卡数、近 7 天专注节奏图、今日冲刺清单与 3D 书桌摆件槽位。
- **课程与考纲管理**：内置高数、线代、数据结构、概率论、大学物理 5 门真实期末示例课程（支持新增/删除课程、章节四态掌握度、考权与自动保存批注）。
- **智能闪卡（SM-2 间隔重复）**：真实 SM-2 遗忘曲线调度（忘记/模糊/记得/秒杀）、3D 翻卡动画、KaTeX 公式、键盘快捷键（`Space` 翻面、`1-4` 评分）及文本笔记批量导入。
- **全真自测与智能错题本**：随机组卷（单选 + 简答）、实时解析、答错自动收录至错题本，按错因分类复盘并标记「已攻克」。
- **公式与考点速查库**：全局搜索（`⌘K`）、一键复制 LaTeX、易错警示与记忆口诀、钉选后一键打印「A4 双栏考前浓缩速记纸」。
- **复习计划与沉浸番茄钟**：按 `学分 × (100 - 掌握度) ÷ 距考试天数` 自动排序优先级；内置 Web Audio API 离线环境白噪音（图书馆/窗外微雨/暖炉低吟）与沉浸全屏模式。
- **AI 助教工坊**：支持 **Google Gemini**（默认 `gemini-3.5-flash`，可选 `gemini-3.8-flash` / `gemini-helium` / `gemini-3.5-flash-lite`）、**DeepSeek**、**智谱 GLM**、**OpenAI GPT**、**通义千问 Qwen** 及自定义 OpenAI 兼容接口；支持多轮上下文追问、拉取账号可用 Gemini 模型列表、自动 404 回退至 `gemini-3.5-flash`，以及未填 Key 时的本地知识库检索。

## 本地运行

```bash
npm install
npm run dev
```

构建生产包：

```bash
npm run build
```

## 生态集成说明

| 生态能力 | 状态与用法 |
| --- | --- |
| **Cloudflare Workers** | 含 `wrangler.jsonc` 与 `worker/index.ts`（含日志/链路追踪与 `/api/tutor` 代理）；设置密钥 `wrangler secret put GEMINI_API_KEY` 后执行 `npm run cf:deploy` 部署。 |
| **Gemini API** | 可在网页「设置」中填入本地 Key 试用，或生产环境走 Worker 代理避免泄露密钥。 |
| **Google Antigravity SDK** | 内置 `agent/study_coach.py`，运行 `uv run --with google-antigravity python3 agent/study_coach.py backup.json` 生成多日冲刺报告。 |
| **GitHub** | 已配置 `.gitignore`，可直接创建仓库并推送版本控制。 |
| **Tripo 3D** | 总览「砂漏猫头鹰」卡片支持上传登记 `.glb/.gltf` 模型槽位。 |
| **Canva** | 可搭配 Canva 设计期末课表海报、分享卡片与主题封面。 |

## 注意

- 浏览器本地数据默认存于 `localStorage`，建议考前定期在「设置 → 导出 JSON 备份」保存副本（导出会自动剔除 `geminiApiKey`）。
