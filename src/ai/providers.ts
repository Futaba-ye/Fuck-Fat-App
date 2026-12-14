export interface AiProviderPreset {
  id: string;
  name: string;
  baseURL: string;
  defaultVisionModel: string;
  defaultTextModel: string;
  hint: string;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultVisionModel: 'gemini-2.5-flash',
    defaultTextModel: 'gemini-2.5-flash',
    hint: '识图精准、速度快，性价比高',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    defaultVisionModel: 'gpt-4o-mini',
    defaultTextModel: 'gpt-4o-mini',
    hint: '通用 OpenAI 官方接口',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseURL: 'https://api.deepseek.com/v1',
    defaultVisionModel: 'deepseek-chat',
    defaultTextModel: 'deepseek-chat',
    hint: 'DeepSeek 官方接口（deepseek-chat / deepseek-reasoner），报告诊断极高性价比；注：官方接口以文本为主，拍照识图需视所选模型/中转是否支持视觉',
  },
  {
    id: 'qwen',
    name: '通义千问 (DashScope)',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultVisionModel: 'qwen-vl-max',
    defaultTextModel: 'qwen-plus',
    hint: '国内网络直连稳定，中餐识别强',
  },
  {
    id: 'zhipu',
    name: '智谱 GLM',
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
    defaultVisionModel: 'glm-4v-flash',
    defaultTextModel: 'glm-4-flash',
    hint: '国内直连，轻量模型额度友好',
  },
  {
    id: 'doubao',
    name: '豆包 (火山方舟)',
    baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
    defaultVisionModel: 'doubao-1-5-vision-pro-32k',
    defaultTextModel: 'doubao-1-5-pro-32k',
    hint: '填写你的火山方舟推理接入点或模型 ID',
  },
  {
    id: 'custom',
    name: '自定义兼容接口',
    baseURL: '',
    defaultVisionModel: '',
    defaultTextModel: '',
    hint: '支持任意 OpenAI /chat/completions 兼容代理或本地模型',
  },
];
