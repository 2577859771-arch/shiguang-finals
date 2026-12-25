import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Download,
  Upload,
  RotateCcw,
  Sun,
  Moon,
  Sparkles,
  Cloud,
  Github,
  Box,
  Palette,
  Bot,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onExport,
  onImport,
  onReset,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) setConfirmReset(false);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 md:p-7"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
              <div>
                <h2 id="settings-title" className="font-serif text-xl font-semibold text-[var(--ink)]">
                  工作台设置与生态连接
                </h2>
                <p className="text-sm text-[var(--ink-muted)] mt-1">
                  数据默认保存在浏览器本地；可随时导出备份，或连接 Gemini API 与 Cloudflare Worker。
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] transition-colors cursor-pointer"
                aria-label="关闭设置"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Profile & Appearance */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
                  个人偏好与外观
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">称呼</span>
                    <input
                      type="text"
                      value={settings.studentName}
                      onChange={(e) => onUpdateSettings({ studentName: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">每日专注目标（分钟）</span>
                    <input
                      type="number"
                      min={30}
                      max={720}
                      step={15}
                      value={settings.dailyGoalMinutes}
                      onChange={(e) =>
                        onUpdateSettings({ dailyGoalMinutes: Math.max(30, Number(e.target.value) || 240) })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] tabular-nums"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">学期标签</span>
                  <input
                    type="text"
                    value={settings.semesterLabel}
                    onChange={(e) => onUpdateSettings({ semesterLabel: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm border transition-all cursor-pointer ${
                      settings.theme === 'light'
                        ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/40 font-medium'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    晨光书房（浅色）
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm border transition-all cursor-pointer ${
                      settings.theme === 'dark'
                        ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/40 font-medium'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    深夜自习（深色）
                  </button>
                </div>
              </section>

              {/* Gemini API Settings */}
              <section className="space-y-3 pt-4 border-t border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--pine)]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
                    Gemini API 实时 AI 助教配置
                  </h3>
                </div>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  生产环境推荐部署到 Cloudflare Workers 并使用{' '}
                  <code className="px-1 py-0.5 rounded bg-[var(--bg-soft)] font-mono">
                    wrangler secret put GEMINI_API_KEY
                  </code>{' '}
                  代理密钥；本地试用也可直接粘贴你的 Gemini API Key（仅存本机浏览器，导出备份会自动脱敏）。
                </p>
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <div>
                    <div className="text-sm font-medium text-[var(--ink)]">优先使用 Cloudflare Worker 代理</div>
                    <div className="text-xs text-[var(--ink-muted)]">调用同源 /api/tutor，不在浏览器暴露密钥</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.useWorkerProxy}
                    onChange={(e) => onUpdateSettings({ useWorkerProxy: e.target.checked })}
                    className="w-4 h-4 accent-[var(--pine)] cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 block">
                    <span className="text-xs text-[var(--ink-muted)]">Gemini API Key（仅本地使用）</span>
                    <input
                      type="password"
                      placeholder="AIza...（留空则使用离线智能检索）"
                      value={settings.geminiApiKey}
                      onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">模型 ID</span>
                    <input
                      type="text"
                      value={settings.geminiModel}
                      onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] font-mono"
                    />
                  </label>
                </div>
              </section>

              {/* Ecosystem readiness */}
              <section className="space-y-3 pt-4 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
                  已集成工程生态状态
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      icon: Github,
                      name: 'GitHub 仓库',
                      desc: '本地已初始化 Git，可随时推送至你的账号',
                      ready: true,
                    },
                    {
                      icon: Cloud,
                      name: 'Cloudflare Workers',
                      desc: '已含 wrangler.jsonc 与 /api/tutor 代理源码',
                      ready: true,
                    },
                    {
                      icon: Bot,
                      name: 'Antigravity SDK',
                      desc: '已附 agent/study_coach.py 自主备考脚本',
                      ready: true,
                    },
                    {
                      icon: Sparkles,
                      name: 'Gemini API',
                      desc: settings.geminiApiKey || settings.useWorkerProxy ? '已配置实时模式' : '未填 Key（离线检索可用）',
                      ready: Boolean(settings.geminiApiKey || settings.useWorkerProxy),
                    },
                    {
                      icon: Box,
                      name: 'Tripo 3D 摆件',
                      desc: '支持在总览上传自定义 .glb 模型展示',
                      ready: false,
                    },
                    {
                      icon: Palette,
                      name: 'Canva 视觉物料',
                      desc: '已生成「期末冲刺指南」可编辑竖版海报',
                      ready: true,
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60"
                    >
                      <item.icon className="w-4 h-4 mt-0.5 text-[var(--pine)] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--ink)]">{item.name}</span>
                          {item.ready ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--pine)] shrink-0" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5 text-[var(--brass)] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Backup */}
              <section className="space-y-3 pt-4 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
                  本地数据备份与重置
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onExport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[var(--pine)] text-[var(--pine-fg)] hover:opacity-92 transition-opacity cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    导出 JSON 备份
                  </button>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--bg-soft)] transition-colors cursor-pointer">
                    <Upload className="w-4 h-4" />
                    导入备份恢复
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImport(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-[var(--amber)] border border-[var(--amber)]/35 hover:bg-[var(--amber-soft)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      恢复示例数据
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onReset();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#B4423B] text-white cursor-pointer"
                    >
                      确认覆盖重置
                    </button>
                  )}
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
