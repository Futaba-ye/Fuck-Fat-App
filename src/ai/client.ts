import type { AiFoodScanResult, AiReportContent, DaySummary, FoodEntry, MealType } from '@/domain/types';
import {
  buildFoodScanSystemPrompt,
  buildFoodScanUserText,
  buildReportSystemPrompt,
  buildReportUserPayload,
} from './prompts';
import { parseAiReportResponse, parseFoodScanResponse } from './parse';

export interface AiChatConfig {
  baseURL: string;
  apiKey: string;
  model: string;
}

type MessageContent =
  | string
  | (
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string } }
    )[];

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: MessageContent;
}

export class AiClientError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AiClientError';
    this.status = status;
  }
}

async function postChatCompletion(
  cfg: AiChatConfig,
  messages: ChatMessage[],
  useJsonFormat: boolean
): Promise<string> {
  const endpoint = `${cfg.baseURL.replace(/\/+$/, '')}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);

  try {
    const body: Record<string, unknown> = {
      model: cfg.model.trim(),
      messages,
      temperature: 0.3,
    };
    if (useJsonFormat) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new AiClientError(
        `API 请求失败 (${res.status})：${errText.slice(0, 180) || res.statusText}`,
        res.status
      );
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new AiClientError('模型返回内容为空');
    }
    return content;
  } catch (err) {
    if (err instanceof AiClientError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AiClientError('AI 响应超时（45秒），请检查网络或模型配置');
    }
    throw new AiClientError(
      err instanceof Error ? `网络请求异常：${err.message}` : '网络请求异常'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function callChat(
  cfg: AiChatConfig,
  messages: ChatMessage[],
  opts?: { json?: boolean }
): Promise<string> {
  if (!cfg.baseURL.trim()) {
    throw new AiClientError('请先在「我的 → AI 配置」中填写接口 Base URL');
  }
  if (!cfg.apiKey.trim()) {
    throw new AiClientError('请先在「我的 → AI 配置」中填写 API Key');
  }
  if (!cfg.model.trim()) {
    throw new AiClientError('请先在「我的 → AI 配置」中填写模型名称');
  }

  try {
    return await postChatCompletion(cfg, messages, Boolean(opts?.json));
  } catch (err) {
    // Some OpenAI-compatible providers reject response_format with 400; retry cleanly without it
    if (opts?.json && err instanceof AiClientError && err.status === 400) {
      return await postChatCompletion(cfg, messages, false);
    }
    throw err;
  }
}

export async function testAiConnection(cfg: AiChatConfig): Promise<string> {
  const reply = await callChat(cfg, [
    { role: 'user', content: '请只回复「连接成功」四个字。' },
  ]);
  return reply.trim();
}

export async function scanFoodPhoto(
  cfg: AiChatConfig,
  imageDataUri: string,
  mealType: MealType,
  userDishName?: string
): Promise<AiFoodScanResult> {
  const raw = await callChat(
    cfg,
    [
      { role: 'system', content: buildFoodScanSystemPrompt() },
      {
        role: 'user',
        content: [
          { type: 'text', text: buildFoodScanUserText(mealType, userDishName) },
          { type: 'image_url', image_url: { url: imageDataUri } },
        ],
      },
    ],
    { json: true }
  );
  return parseFoodScanResponse(raw);
}

export async function generateAiCalorieReport(
  cfg: AiChatConfig,
  rangeLabel: string,
  dailyTarget: number,
  summaries: DaySummary[],
  entries: FoodEntry[]
): Promise<AiReportContent> {
  const payload = buildReportUserPayload(rangeLabel, dailyTarget, summaries, entries);
  const raw = await callChat(
    cfg,
    [
      { role: 'system', content: buildReportSystemPrompt() },
      {
        role: 'user',
        content: `以下是我「${rangeLabel}」的热量与饮食记录，请扫描分析并严格返回 JSON：\n${payload}`,
      },
    ],
    { json: true }
  );
  return parseAiReportResponse(raw);
}
