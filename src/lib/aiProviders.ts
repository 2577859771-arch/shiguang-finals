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
  apiKeyUrl: string;
  apiKeyUrlLabel: string;
  keyPlaceholder: string;
  docsUrl: string;
  accentHex: string;
}

export const AI_PROVIDERS: AiProviderSpec[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    tagline: '长文本讲义理解与数学公式推导极强（含 Gemini 4 Hydrogen）',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-4-hydrogen',
    suggestedModels: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-3.5-flash-lite'],
    apiKeyUrl: 'https://aistudio.google.com/app/api-keys',
    apiKeyUrlLabel: '前往 Google AI Studio 获取 Gemini Key',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    accentHex: '#1E4D40',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek 深度求索',
    shortName: 'DeepSeek',
    tagline: '高性价比中文理工推理，DeepSeek-R1 擅长证明题与代码题',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    apiKeyUrl: 'https://platform.deepseek.com/api_keys',
    apiKeyUrlLabel: '前往 DeepSeek 开放平台复制 Key',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://api-docs.deepseek.com/',
    accentHex: '#3D5A73',
  },
  {
    id: 'glm',
    name: '智谱清言 GLM',
    shortName: 'GLM',
    tagline: '国内直连稳定，GLM-4-Flash 免费额度适合日常刷题答疑',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
    suggestedModels: ['glm-4-flash', 'glm-4-plus', 'glm-4-air', 'glm-z1-flash'],
    apiKeyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    apiKeyUrlLabel: '前往智谱开放平台复制 API Key',
    keyPlaceholder: 'xxxxxx.xxxxxxxx',
    docsUrl: 'https://open.bigmodel.cn/dev/api',
    accentHex: '#6D4C5B',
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
    accentHex: '#B0883B',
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
    accentHex: '#C26B3A',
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
    gemini: { apiKey: '', model: 'gemini-4-hydrogen', baseUrl: AI_PROVIDER_MAP.gemini.defaultBaseUrl },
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

export async function callProviderChat(
  spec: AiProviderSpec,
  config: ProviderConfig,
  systemInstruction: string,
  userPrompt: string,
): Promise<{ text: string; latencyMs: number }> {
  const started = performance.now();
  const model = (config.model || spec.defaultModel).trim();
  const baseUrl = (config.baseUrl || spec.defaultBaseUrl).replace(/\/+$/, '');
  const apiKey = config.apiKey.trim();

  if (spec.protocol === 'gemini') {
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
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.45 },
        }),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`${spec.shortName} HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim() || '';
    if (!text) throw new Error(`${spec.shortName} 返回空内容`);
    return { text, latencyMs: Math.round(performance.now() - started) };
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
      model,
      temperature: 0.45,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${spec.shortName} HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
  };
  const msg = data.choices?.[0]?.message;
  const text = (msg?.content ?? '').trim();
  if (!text) throw new Error(`${spec.shortName} 返回空内容`);
  return { text, latencyMs: Math.round(performance.now() - started) };
}
