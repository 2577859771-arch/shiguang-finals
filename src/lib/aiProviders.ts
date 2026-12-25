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

export const AI_PROVIDERS: AiProviderSpec[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    tagline: '推荐默认使用 gemini-3.5-flash（稳定高速）；亦支持 3.8 Flash 与 Gemini Helium，长讲义推导强',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.5-flash',
    suggestedModels: [
      'gemini-3.5-flash',
      'gemini-3.8-flash',
      'gemini-helium',
      'gemini-3.5-flash-lite',
      'gemini-4-hydrogen',
    ],
    modelLabels: {
      'gemini-3.5-flash': 'gemini-3.5-flash（推荐）',
      'gemini-3.8-flash': 'gemini-3.8-flash',
      'gemini-helium': 'gemini-helium',
      'gemini-3.5-flash-lite': 'gemini-3.5-flash-lite',
      'gemini-4-hydrogen': 'gemini-4-hydrogen',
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
    tagline: '高性价比中文理工推理，deepseek-reasoner 擅长证明题与代码题',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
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
    tagline: '国内直连稳定，glm-4-flash 提供免费额度，适合日常任意学科答疑',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
    suggestedModels: ['glm-4-flash', 'glm-4-plus', 'glm-4-air', 'glm-z1-flash'],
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
    tagline: '英文文献写作、跨学科综合与结构化出题表现均衡',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1-mini',
    suggestedModels: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o', 'gpt-4o-mini', 'o3-mini'],
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    apiKeyUrlLabel: '前往 OpenAI Platform 复制 API Key',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/docs',
    accentHex: '#2F4858',
  },
  {
    id: 'qwen',
    name: '通义千问 Qwen',
    shortName: 'Qwen',
    tagline: '阿里云百炼直连，中文课件总结与通识课主观题润色出色',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    suggestedModels: ['qwen-plus', 'qwen-max', 'qwen-turbo', 'qwq-plus'],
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
    tagline: '适配硅基流动、OpenRouter、Ollama 本地模型或自建反代',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct', 'llama3.2'],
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
    deepseek: { apiKey: '', model: 'deepseek-chat', baseUrl: AI_PROVIDER_MAP.deepseek.defaultBaseUrl },
    glm: { apiKey: '', model: 'glm-4-flash', baseUrl: AI_PROVIDER_MAP.glm.defaultBaseUrl },
    openai: { apiKey: '', model: 'gpt-4.1-mini', baseUrl: AI_PROVIDER_MAP.openai.defaultBaseUrl },
    qwen: { apiKey: '', model: 'qwen-plus', baseUrl: AI_PROVIDER_MAP.qwen.defaultBaseUrl },
    custom: { apiKey: '', model: 'deepseek-ai/DeepSeek-V3', baseUrl: AI_PROVIDER_MAP.custom.defaultBaseUrl },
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
 * Queries Gemini /v1beta/models using the user's own API key so they can pick
 * exact models available on their account/tier (e.g. 3.5-flash, 3.8-flash, helium).
 */
export async function fetchAvailableGeminiModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key) throw new Error('请先填入 Gemini API Key');
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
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
      // Graceful auto-fallback if the selected Gemini model ID is unavailable (404/400)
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
