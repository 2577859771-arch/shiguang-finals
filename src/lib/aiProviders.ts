import { AiProviderId, AppSettings, ProviderConfig } from '../types';

export interface AiProviderSpec {
  id: AiProviderId;
  name: string;
  shortName: string;
  tagline: string;
  protocol: 'gemini' | 'openai-compatible';
  defaultBaseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  modelLabels?: Record<string, string>;
  apiKeyUrl: string;
  apiKeyUrlLabel: string;
  keyPlaceholder: string;
  docsUrl: string;
  accentHex: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export function isStaticOnlyHost(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname.toLowerCase();
  return h.endsWith('.github.io') || h === 'localhost' || h === '127.0.0.1';
}

export const AI_PROVIDERS: AiProviderSpec[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    tagline: '推荐默认 gemini-3.5-flash（实测稳定高速），可选 3.8 Flash、Gemini Helium 与 4 Neon/Carbon 旗舰',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.5-flash',
    suggestedModels: [
      'gemini-3.5-flash',
      'gemini-3.8-flash',
      'gemini-helium',
      'gemini-4-neon',
      'gemini-4-carbon',
      'gemini-3.5-flash-lite',
    ],
    modelLabels: {
      'gemini-3.5-flash': 'gemini-3.5-flash（稳 · 推荐）',
      'gemini-3.8-flash': 'gemini-3.8-flash',
      'gemini-helium': 'gemini-helium',
      'gemini-4-neon': 'gemini-4-neon（旗舰）',
      'gemini-4-carbon': 'gemini-4-carbon（最强推理）',
      'gemini-3.5-flash-lite': 'gemini-3.5-flash-lite',
    },
    apiKeyUrl: 'https://aistudio.google.com/app/api-keys',
    apiKeyUrlLabel: '前往 Google AI Studio 获取 Gemini Key',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    accentHex: '#1A473B',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek 深度求索',
    shortName: 'DeepSeek',
    tagline: '最新 DeepSeek-V4 系列：deepseek-v4-pro（最强数学/编程旗舰）与 deepseek-flash（V4.1 极速），1M 上下文',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-v4-pro',
    suggestedModels: [
      'deepseek-v4-pro',
      'deepseek-flash',
      'deepseek-chat',
      'deepseek-reasoner',
    ],
    modelLabels: {
      'deepseek-v4-pro': 'deepseek-v4-pro（最新旗舰）',
      'deepseek-flash': 'deepseek-flash（V4.1 极速）',
      'deepseek-chat': 'deepseek-chat（兼容别名）',
      'deepseek-reasoner': 'deepseek-reasoner（兼容别名）',
    },
    apiKeyUrl: 'https://platform.deepseek.com/api_keys',
    apiKeyUrlLabel: '前往 DeepSeek 开放平台复制 Key',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://api-docs.deepseek.com/',
    accentHex: '#335068',
  },
  {
    id: 'glm',
    name: '智谱清言 GLM',
    shortName: 'GLM',
    tagline: '最新 GLM-5 旗舰系列：glm-5.4（Loop Transformer 深度推理）、glm-5.3 与 glm-5.3-flash（1M 高性价比多模态）',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-5.4',
    suggestedModels: [
      'glm-5.4',
      'glm-5.3',
      'glm-5.3-flash',
      'glm-5.3-flashx',
      'glm-4.7-flash',
    ],
    modelLabels: {
      'glm-5.4': 'glm-5.4（最新旗舰）',
      'glm-5.3': 'glm-5.3',
      'glm-5.3-flash': 'glm-5.3-flash（高性价比）',
      'glm-5.3-flashx': 'glm-5.3-flashx（极速）',
      'glm-4.7-flash': 'glm-4.7-flash（轻量免费常用）',
    },
    apiKeyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    apiKeyUrlLabel: '前往智谱开放平台复制 API Key',
    keyPlaceholder: 'xxxxxx.xxxxxxxx',
    docsUrl: 'https://open.bigmodel.cn/dev/api',
    accentHex: '#654554',
  },
  {
    id: 'openai',
    name: 'OpenAI GPT',
    shortName: 'GPT',
    tagline: '最新 GPT-6 旗舰家族：gpt-6.3-astra（最强推理与编程）、gpt-6.2-sol（主力均衡）、gpt-6-luna（高速轻量）',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6.2-sol',
    suggestedModels: [
      'gpt-6.3-astra',
      'gpt-6.2-sol',
      'gpt-6-luna',
      'gpt-5.1',
    ],
    modelLabels: {
      'gpt-6.3-astra': 'gpt-6.3-astra（最强旗舰）',
      'gpt-6.2-sol': 'gpt-6.2-sol（均衡主力）',
      'gpt-6-luna': 'gpt-6-luna（高速轻量）',
      'gpt-5.1': 'gpt-5.1（兼容）',
    },
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    apiKeyUrlLabel: '前往 OpenAI Platform 复制 API Key',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/docs/models',
    accentHex: '#2F4858',
  },
  {
    id: 'qwen',
    name: '通义千问 Qwen',
    shortName: 'Qwen',
    tagline: '阿里云百炼最新 Qwen4 / Qwen3.8 系列：qwen4-max（MoE 旗舰）、qwen3.8-max、qwen3.7-plus、qwen3.8-flash',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen4-max',
    suggestedModels: [
      'qwen4-max',
      'qwen3.8-max',
      'qwen3.7-plus',
      'qwen3.8-flash',
    ],
    modelLabels: {
      'qwen4-max': 'qwen4-max（最新旗舰）',
      'qwen3.8-max': 'qwen3.8-max',
      'qwen3.7-plus': 'qwen3.7-plus（均衡推荐）',
      'qwen3.8-flash': 'qwen3.8-flash（百万上下文极速）',
    },
    apiKeyUrl: 'https://bailian.console.aliyun.com/?apiKey=1',
    apiKeyUrlLabel: '前往阿里云百炼获取 Qwen API Key',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://help.aliyun.com/zh/model-studio/',
    accentHex: '#A67E32',
  },
  {
    id: 'custom',
    name: '自定义 OpenAI 兼容接口',
    shortName: '自定义',
    tagline: '适配硅基流动、OpenRouter、Ollama 本地模型或自建中转站，自由填最新模型 ID',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V4-Pro',
    suggestedModels: ['deepseek-ai/DeepSeek-V4-Pro', 'zai-org/GLM-5.3', 'Qwen/Qwen3.8-Max'],
    apiKeyUrl: 'https://cloud.siliconflow.cn/account/ak',
    apiKeyUrlLabel: '打开示例平台（硅基流动）获取 Key',
    keyPlaceholder: 'sk-...（本地 Ollama 可留空）',
    docsUrl: 'https://platform.openai.com/docs/api-reference/chat',
    accentHex: '#B85F30',
  },
];

export const AI_PROVIDER_MAP: Record<AiProviderId, AiProviderSpec> = AI_PROVIDERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AiProviderId, AiProviderSpec>,
);

export function createDefaultProviderConfigs(): Record<AiProviderId, ProviderConfig> {
  return {
    gemini: { apiKey: '', model: 'gemini-3.5-flash', baseUrl: AI_PROVIDER_MAP.gemini.defaultBaseUrl },
    deepseek: { apiKey: '', model: 'deepseek-v4-pro', baseUrl: AI_PROVIDER_MAP.deepseek.defaultBaseUrl },
    glm: { apiKey: '', model: 'glm-5.4', baseUrl: AI_PROVIDER_MAP.glm.defaultBaseUrl },
    openai: { apiKey: '', model: 'gpt-6.2-sol', baseUrl: AI_PROVIDER_MAP.openai.defaultBaseUrl },
    qwen: { apiKey: '', model: 'qwen4-max', baseUrl: AI_PROVIDER_MAP.qwen.defaultBaseUrl },
    custom: { apiKey: '', model: 'deepseek-ai/DeepSeek-V4-Pro', baseUrl: AI_PROVIDER_MAP.custom.defaultBaseUrl },
  };
}

export function getActiveProviderConfig(settings: AppSettings): {
  spec: AiProviderSpec;
  config: ProviderConfig;
} {
  const spec = AI_PROVIDER_MAP[settings.activeProvider] ?? AI_PROVIDER_MAP.gemini;
  const fallback = createDefaultProviderConfigs()[spec.id];
  const raw = settings.providerConfigs?.[spec.id];
  const config: ProviderConfig = {
    apiKey: raw?.apiKey || (spec.id === 'gemini' ? settings.geminiApiKey : '') || '',
    model: raw?.model || (spec.id === 'gemini' && settings.geminiModel ? settings.geminiModel : fallback.model),
    baseUrl: raw?.baseUrl || spec.defaultBaseUrl,
  };
  return { spec, config };
}

export function detectProviderFromModel(modelName: string): AiProviderId | null {
  const m = modelName.trim().toLowerCase();
  if (!m) return null;
  if (m.includes('gemini') || m.includes('gemma')) return 'gemini';
  if (m.includes('deepseek')) return 'deepseek';
  if (m.includes('glm') || m.includes('chatglm')) return 'glm';
  if (m.startsWith('gpt-') || m.startsWith('o1') || m.startsWith('o3') || m.startsWith('o4')) return 'openai';
  if (m.includes('qwen') || m.includes('qwq')) return 'qwen';
  return null;
}

/**
 * Fetches live available chat models for ANY provider using the user's own API key.
 */
export async function fetchAvailableModels(
  spec: AiProviderSpec,
  config: ProviderConfig,
): Promise<string[]> {
  const key = config.apiKey.trim();
  const baseUrl = (config.baseUrl || spec.defaultBaseUrl).replace(/\/+$/, '');
  if (!key && !baseUrl.includes('localhost')) {
    throw new Error(`请先填入 ${spec.shortName} API Key`);
  }

  if (spec.protocol === 'gemini') {
    const res = await fetch(`${baseUrl}/models?pageSize=100`, {
      headers: { 'x-goog-api-key': key },
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const ids = (data.models ?? [])
      .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter((id) => id.startsWith('gemini') && !id.includes('embedding') && !id.includes('imagen'));
    return Array.from(new Set(ids)).sort((a, b) => b.localeCompare(a));
  }

  const headers: Record<string, string> = {};
  if (key) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${baseUrl}/models`, { headers });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }
  const data = (await res.json()) as { data?: Array<{ id?: string }> };
  const ids = (data.data ?? [])
    .map((m) => m.id ?? '')
    .filter((id) => id && !id.includes('embedding') && !id.includes('tts') && !id.includes('whisper'));
  return Array.from(new Set(ids)).sort((a, b) => b.localeCompare(a));
}

async function callGeminiOnce(
  baseUrl: string,
  model: string,
  apiKey: string,
  systemInstruction: string,
  history: ChatTurn[],
): Promise<string> {
  const res = await fetch(
    `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
        generationConfig: { temperature: 0.55 },
      }),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`Gemini (${model}) HTTP ${res.status}: ${errText.slice(0, 220)}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim() || '';
  if (!text) throw new Error(`Gemini (${model}) 返回了空内容`);
  return text;
}

export async function callProviderChat(
  spec: AiProviderSpec,
  config: ProviderConfig,
  systemInstruction: string,
  history: ChatTurn[],
): Promise<{ text: string; latencyMs: number; usedModel: string; fellBackFrom?: string }> {
  const started = performance.now();
  const requestedModel = (config.model || spec.defaultModel).trim();
  const baseUrl = (config.baseUrl || spec.defaultBaseUrl).replace(/\/+$/, '');
  const apiKey = config.apiKey.trim();
  const turns = history.length > 0 ? history : [{ role: 'user' as const, content: 'ping' }];

  if (spec.protocol === 'gemini') {
    try {
      const text = await callGeminiOnce(baseUrl, requestedModel, apiKey, systemInstruction, turns);
      return { text, latencyMs: Math.round(performance.now() - started), usedModel: requestedModel };
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if ((status === 404 || status === 400) && requestedModel !== 'gemini-3.5-flash') {
        const text = await callGeminiOnce(baseUrl, 'gemini-3.5-flash', apiKey, systemInstruction, turns);
        return {
          text,
          latencyMs: Math.round(performance.now() - started),
          usedModel: 'gemini-3.5-flash',
          fellBackFrom: requestedModel,
        };
      }
      throw err;
    }
  }

  // OpenAI-compatible protocol (DeepSeek / GLM / OpenAI / Qwen / Custom)
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: requestedModel,
      temperature: 0.55,
      messages: [
        { role: 'system', content: systemInstruction },
        ...turns.map((t) => ({ role: t.role, content: t.content })),
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${spec.shortName} (${requestedModel}) HTTP ${res.status}: ${errText.slice(0, 220)}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  };
  const msg = data.choices?.[0]?.message;
  const content = (msg?.content ?? '').trim();
  const reasoning = (msg?.reasoning_content ?? '').trim();
  const text = content || reasoning;
  if (!text) throw new Error(`${spec.shortName} (${requestedModel}) 返回了空内容`);
  return { text, latencyMs: Math.round(performance.now() - started), usedModel: requestedModel };
}
