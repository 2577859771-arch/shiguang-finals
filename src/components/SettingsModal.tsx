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
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  GraduationCap,
} from 'lucide-react';
import { AiProviderId, AppSettings, ProviderConfig } from '../types';
import {
  AI_PROVIDERS,
  AI_PROVIDER_MAP,
  callProviderChat,
  createDefaultProviderConfigs,
  detectProviderFromModel,
  fetchAvailableModels,
  isStaticOnlyHost,
} from '../lib/aiProviders';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}

const GRADE_OPTIONS = ['大一上', '大一下', '大二上', '大二下', '大三上', '大三下', '大四上', '大四下', '研一', '研二', '专升本 / 考研'];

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
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [liveModelsByProvider, setLiveModelsByProvider] = useState<Partial<Record<AiProviderId, string[]>>>({});
  const staticHost = isStaticOnlyHost();

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setTestResult(null);
    }
  }, [open]);

  const activeSpec = AI_PROVIDER_MAP[settings.activeProvider] ?? AI_PROVIDER_MAP.gemini;
  const providerConfigs = settings.providerConfigs ?? createDefaultProviderConfigs();
  const activeCfg: ProviderConfig = providerConfigs[activeSpec.id] ?? {
    apiKey: '',
    model: activeSpec.defaultModel,
    baseUrl: activeSpec.defaultBaseUrl,
  };

  const updateProviderCfg = (providerId: AiProviderId, patch: Partial<ProviderConfig>) => {
    const next = {
      ...providerConfigs,
      [providerId]: {
        ...providerConfigs[providerId],
        ...patch,
      },
    };
    const topPatch: Partial<AppSettings> = { providerConfigs: next };
    if (providerId === 'gemini') {
      if (patch.apiKey !== undefined) topPatch.geminiApiKey = patch.apiKey;
      if (patch.model !== undefined) topPatch.geminiModel = patch.model;
    }
    onUpdateSettings(topPatch);
  };

  const handleModelInput = (val: string) => {
    const guessed = detectProviderFromModel(val);
    if (guessed && guessed !== activeSpec.id && activeSpec.id !== 'custom') {
      // Gently switch provider so the API key link immediately points to the right platform!
      onUpdateSettings({
        activeProvider: guessed,
        providerConfigs: {
          ...providerConfigs,
          [guessed]: {
            ...providerConfigs[guessed],
            model: val,
          },
        },
        ...(guessed === 'gemini' ? { geminiModel: val } : {}),
      });
    } else {
      updateProviderCfg(activeSpec.id, { model: val });
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await callProviderChat(
        activeSpec,
        activeCfg,
        '你是一个连通性测试助手，请只回复 OK。',
        [{ role: 'user', content: 'ping' }],
      );
      const fbMsg = res.fellBackFrom ? `（原模型 ${res.fellBackFrom} 不可用，已自动回退至 ${res.usedModel}）` : '';
      setTestResult({
        ok: true,
        text: `连接成功！${activeSpec.shortName}（${res.usedModel}）响应耗时 ${res.latencyMs}ms ${fbMsg}`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        text: `连接失败：${err instanceof Error ? err.message : '请检查 Key、模型 ID 或跨域 CORS 设置'}`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleFetchModels = async () => {
    setLoadingModels(true);
    setTestResult(null);
    try {
      const list = await fetchAvailableModels(activeSpec, activeCfg);
      setLiveModelsByProvider((prev) => ({ ...prev, [activeSpec.id]: list }));
      setTestResult({
        ok: true,
        text: `已从 ${activeSpec.shortName} 账号拉取到 ${list.length} 个可用模型，点击下方标签即可切换！`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        text: `拉取模型列表失败：${err instanceof Error ? err.message : '请检查 API Key 或跨域设置'}`,
      });
    } finally {
      setLoadingModels(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs no-print"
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
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 md:p-8"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
              <div>
                <div className="eyebrow">PREFERENCES &amp; API HUB</div>
                <h2 id="settings-title" className="display-serif text-2xl font-semibold text-[var(--ink)] mt-1">
                  个人档案、多模型 API 与备份
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  所有档案、文件与 API Key 均仅存于你的本机浏览器；导出备份时会自动剔除所有 API Key。
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                aria-label="关闭设置"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-6 space-y-7">
              {/* Student Profile: School / Major / Grade */}
              <section className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[var(--pine)]" />
                  <h3 className="text-xs font-semibold tracking-wider uppercase text-[var(--ink-subtle)]">
                    个人学籍档案（同步至 AI 助教与智能找资料）
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                    <span className="text-xs text-[var(--ink-muted)]">所在学校</span>
                    <input
                      type="text"
                      placeholder="例：武汉大学"
                      value={settings.school}
                      onChange={(e) => onUpdateSettings({ school: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">专业方向</span>
                    <input
                      type="text"
                      placeholder="例：软件工程"
                      value={settings.major}
                      onChange={(e) => onUpdateSettings({ major: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">年级</span>
                    <select
                      value={settings.grade}
                      onChange={(e) => onUpdateSettings({ grade: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 block">
                    <span className="text-xs text-[var(--ink-muted)]">学期标签</span>
                    <input
                      type="text"
                      value={settings.semesterLabel}
                      onChange={(e) => onUpdateSettings({ semesterLabel: e.target.value })}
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

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs border transition-all cursor-pointer ${
                      settings.theme === 'light'
                        ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/40 font-medium'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    晨光书房（浅色）
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs border transition-all cursor-pointer ${
                      settings.theme === 'dark'
                        ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/40 font-medium'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    深夜自习（深色）
                  </button>
                </div>
              </section>

              {/* Multi-Provider AI Hub */}
              <section className="space-y-4 pt-5 border-t border-[var(--border)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--pine)]" />
                    <h3 className="text-xs font-semibold tracking-wider uppercase text-[var(--ink-subtle)]">
                      多模型 AI 助教接入（支持一键跳转官网复制 API Key）
                    </h3>
                  </div>
                </div>

                {/* Provider switcher pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AI_PROVIDERS.map((p) => {
                    const selected = activeSpec.id === p.id;
                    const hasKey = Boolean(providerConfigs[p.id]?.apiKey?.trim());
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ activeProvider: p.id });
                          setTestResult(null);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--pine)] bg-[var(--pine-soft)]/70 shadow-xs'
                            : 'border-[var(--border)] bg-[var(--bg)]/60 hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-[var(--ink)]">{p.shortName}</span>
                          {hasKey ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--pine)] shrink-0" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-[var(--border-strong)] shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--ink-muted)] mt-1 line-clamp-1 font-mono">
                          {providerConfigs[p.id]?.model || p.defaultModel}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Provider Card with direct API console link */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="display-serif font-semibold text-lg text-[var(--ink)]">
                        {activeSpec.name}
                      </div>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">{activeSpec.tagline}</p>
                    </div>
                    <a
                      href={activeSpec.apiKeyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium hover:opacity-92 transition-opacity shrink-0"
                    >
                      {activeSpec.apiKeyUrlLabel}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs text-[var(--ink-muted)]">
                        API Key（粘贴后自动保存至本机）
                      </span>
                      <input
                        type="password"
                        placeholder={activeSpec.keyPlaceholder}
                        value={activeCfg.apiKey}
                        onChange={(e) => updateProviderCfg(activeSpec.id, { apiKey: e.target.value })}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-[var(--ink-muted)]">
                        想用的模型 ID（输入关键字可自动识别平台）
                      </span>
                      <input
                        type="text"
                        list="suggested-models"
                        value={activeCfg.model}
                        onChange={(e) => handleModelInput(e.target.value)}
                        placeholder={activeSpec.defaultModel}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] font-mono"
                      />
                      <datalist id="suggested-models">
                        {AI_PROVIDERS.flatMap((p) => p.suggestedModels).map((m) => (
                          <option key={m} value={m} />
                        ))}
                      </datalist>
                    </label>
                  </div>

                  {/* Quick model chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[var(--ink-subtle)] mr-1">推荐模型：</span>
                    {(liveModelsByProvider[activeSpec.id]?.length
                      ? Array.from(
                          new Set([
                            ...activeSpec.suggestedModels,
                            ...(liveModelsByProvider[activeSpec.id] ?? []).slice(0, 14),
                          ]),
                        )
                      : activeSpec.suggestedModels
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateProviderCfg(activeSpec.id, { model: m })}
                        className={`text-[11px] font-mono px-2 py-0.5 rounded-lg border cursor-pointer ${
                          activeCfg.model === m
                            ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/40 font-medium'
                            : 'bg-[var(--surface)] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {activeSpec.modelLabels?.[m] ?? m}
                      </button>
                    ))}
                  </div>

                  {activeSpec.id === 'custom' && (
                    <label className="block">
                      <span className="text-xs text-[var(--ink-muted)]">
                        Base URL（OpenAI 兼容，如 https://api.siliconflow.cn/v1）
                      </span>
                      <input
                        type="text"
                        value={activeCfg.baseUrl ?? activeSpec.defaultBaseUrl}
                        onChange={(e) => updateProviderCfg('custom', { baseUrl: e.target.value })}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)] font-mono"
                      />
                    </label>
                  )}

                  {activeSpec.id === 'gemini' && (
                    staticHost ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--pine-soft)]/60 border border-[var(--pine)]/25 text-[11px] text-[var(--pine)]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          当前站点运行在静态托管环境（GitHub Pages / 本地预览），已自动启用<strong>浏览器直连模式</strong>（不会再请求 `/api/tutor` 导致 405）。
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                        <div>
                          <div className="text-xs font-medium text-[var(--ink)]">
                            优先使用 Cloudflare Worker 代理 `/api/tutor`
                          </div>
                          <div className="text-[11px] text-[var(--ink-subtle)]">
                            仅在未填写本机 API Key 且部署到 Cloudflare Workers 时启用
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.useWorkerProxy}
                          onChange={(e) => onUpdateSettings({ useWorkerProxy: e.target.checked })}
                          className="w-4 h-4 accent-[var(--pine)] cursor-pointer"
                        />
                      </div>
                    )
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <a
                      href={activeSpec.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[var(--ink-subtle)] hover:text-[var(--pine)] underline"
                    >
                      查看 {activeSpec.shortName} 官方接口文档
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingModels || (!activeCfg.apiKey.trim() && !(activeSpec.id === 'custom' && (activeCfg.baseUrl ?? '').includes('localhost')))}
                        onClick={handleFetchModels}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer disabled:opacity-45"
                      >
                        {loadingModels && <Loader2 className="w-3 h-3 animate-spin" />}
                        拉取可用模型
                      </button>
                      <button
                        type="button"
                        disabled={testing}
                        onClick={handleTest}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer disabled:opacity-50"
                      >
                        {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        测试连通性
                      </button>
                    </div>
                  </div>

                  {testResult && (
                    <div
                      className={`flex items-start gap-2 text-xs px-3 py-2 rounded-xl ${
                        testResult.ok
                          ? 'bg-[var(--pine-soft)] text-[var(--pine)]'
                          : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                      }`}
                    >
                      {testResult.ok ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{testResult.text}</span>
                    </div>
                  )}
                </div>
              </section>

              {/* Backup & Reset */}
              <section className="space-y-3 pt-5 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold tracking-wider uppercase text-[var(--ink-subtle)]">
                  本地数据备份与重置
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onExport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[var(--pine)] text-[var(--pine-fg)] hover:opacity-92 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    导出 JSON 备份
                  </button>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer">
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
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-[var(--amber)] border border-[var(--amber)]/35 hover:bg-[var(--amber-soft)] cursor-pointer"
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
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#AD3C35] text-white cursor-pointer"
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
