"""
拾光研习 · Scholia — Google Antigravity SDK 本地自主备考伴侣脚本

功能：
  读取从网页端「设置 → 导出 JSON 备份」得到的备考数据，
  自动分析各科掌握度、考试倒计时与错题原因，输出结构化多日冲刺提纲。

运行方式：
  1. 在 https://aistudio.google.com/app/api-keys 获取 Gemini API Key
  2. 设置环境变量：export GEMINI_API_KEY="your-key"
  3. 使用 uv 运行（无需污染系统 Python）：
     uv run --with google-antigravity python3 agent/study_coach.py path/to/backup.json
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

from google.antigravity import Agent, LocalAgentConfig


SYSTEM_INSTRUCTIONS = """你是一位精通中国高校理工与经管课程期末复习策略的学长导师。
请严格基于传入的课程掌握度、距离考试天数与未攻克错题数据，输出：
1. 未来 3 天高收益冲刺时间分配表（精确到上午/下午/晚间时段）；
2. 针对每条高频错因的具体避坑方法；
3. 今日最值得优先刷完的 3 张自测知识点；
语言简洁、真诚、可立即执行，公式使用标准 LaTeX。"""


async def run_coach(backup_path: Path | None) -> None:
    if backup_path and backup_path.exists():
        raw_data = json.loads(backup_path.read_text(encoding="utf-8"))
        summary = {
            "semester": raw_data.get("settings", {}).get("semesterLabel", "期末周"),
            "courses": [
                {
                    "name": c.get("name"),
                    "credits": c.get("credits"),
                    "examDate": c.get("examDate"),
                    "chapters": [
                        {"title": ch.get("title"), "mastery": ch.get("mastery"), "weight": ch.get("weight")}
                        for ch in c.get("chapters", [])
                    ],
                }
                for c in raw_data.get("courses", [])
            ],
            "openMistakes": [
                {"cause": m.get("cause"), "prompt": m.get("prompt"), "correct": m.get("correctAnswer")}
                for m in raw_data.get("mistakes", [])
                if not m.get("resolved")
            ],
        }
        prompt = "请根据以下我的期末备考 JSON 快照生成专属冲刺计划：\n\n" + json.dumps(
            summary, ensure_ascii=False, indent=2
        )
    else:
        prompt = (
            "我尚未传入备份 JSON，请先给出一份通用的「考前 7 天双科交叉复习」黄金时间模板，"
            "包含番茄钟节奏、SM-2 闪卡时段与错题复盘闭环。"
        )

    config = LocalAgentConfig(system_instructions=SYSTEM_INSTRUCTIONS)
    async with Agent(config=config) as agent:
        response = await agent.chat(prompt)
        async for token in response:
            print(token, end="", flush=True)
    print()


if __name__ == "__main__":
    arg_path = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    asyncio.run(run_coach(arg_path))
