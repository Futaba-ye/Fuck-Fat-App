import type { AiAdviceItem, AiFoodScanResult, AiReportContent, AiScanItem } from '@/domain/types';

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  // Strip ```json ... ``` or ``` ... ``` markdown wrappers if model returned them
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    // Attempt to locate outermost { ... }
    const first = candidate.indexOf('{');
    const last = candidate.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(candidate.slice(first, last + 1));
    }
    throw new Error('模型返回的内容不是有效的 JSON 格式');
  }
}

export function parseFoodScanResponse(raw: string): AiFoodScanResult {
  const parsed = extractJsonObject(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('识别结果格式异常');
  }
  const obj = parsed as Record<string, unknown>;

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: AiScanItem[] = rawItems
    .map((it): AiScanItem | null => {
      if (!it || typeof it !== 'object') return null;
      const itemObj = it as Record<string, unknown>;
      const name = typeof itemObj.name === 'string' ? itemObj.name.trim() : '';
      const kcal = Number(itemObj.kcal);
      if (!name || !Number.isFinite(kcal) || kcal < 0 || kcal > 5000) return null;
      return {
        name,
        kcal: Math.round(kcal),
        portion: typeof itemObj.portion === 'string' ? itemObj.portion.trim() : undefined,
      };
    })
    .filter((x): x is AiScanItem => x !== null);

  let totalKcal = Number(obj.total_kcal ?? obj.totalKcal ?? obj.kcal);
  if (!Number.isFinite(totalKcal) || totalKcal <= 0) {
    totalKcal = items.reduce((sum, i) => sum + i.kcal, 0);
  }
  if (!Number.isFinite(totalKcal) || totalKcal < 0 || totalKcal > 5000) {
    throw new Error('AI 估算的热量值超出合理范围（0–5000 kcal）');
  }

  let dishName =
    typeof obj.dish_name === 'string'
      ? obj.dish_name.trim()
      : typeof obj.dishName === 'string'
        ? obj.dishName.trim()
        : '';

  if (!dishName && items.length > 0) {
    dishName = items.map((i) => i.name).join(' + ');
  }
  if (!dishName) {
    throw new Error('AI 未能识别出菜品名称');
  }

  const confRaw = String(obj.confidence ?? 'medium').toLowerCase();
  const confidence: 'high' | 'medium' | 'low' =
    confRaw === 'high' || confRaw === 'low' ? confRaw : 'medium';

  return {
    dishName,
    items:
      items.length > 0
        ? items
        : [{ name: dishName, kcal: Math.round(totalKcal) }],
    totalKcal: Math.round(totalKcal),
    confidence,
    note: typeof obj.note === 'string' ? obj.note.trim() : undefined,
  };
}

export function parseAiReportResponse(raw: string): AiReportContent {
  const parsed = extractJsonObject(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('AI 报告格式异常');
  }
  const obj = parsed as Record<string, unknown>;
  const scoreNum = Number(obj.score);
  const score = Number.isFinite(scoreNum)
    ? Math.max(0, Math.min(100, Math.round(scoreNum)))
    : 80;

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: AiAdviceItem[] = rawItems
    .map((it): AiAdviceItem | null => {
      if (!it || typeof it !== 'object') return null;
      const itemObj = it as Record<string, unknown>;
      const typeRaw = String(itemObj.type ?? 'tip');
      const type: 'good' | 'warn' | 'tip' =
        typeRaw === 'good' || typeRaw === 'warn' || typeRaw === 'tip' ? typeRaw : 'tip';
      const title = typeof itemObj.title === 'string' ? itemObj.title.trim() : '';
      const content = typeof itemObj.content === 'string' ? itemObj.content.trim() : '';
      if (!content) return null;
      return {
        type,
        title: title || (type === 'good' ? '表现不错' : type === 'warn' ? '注意事项' : '行动建议'),
        content,
      };
    })
    .filter((x): x is AiAdviceItem => x !== null);

  if (items.length === 0) {
    throw new Error('AI 未返回有效建议条目');
  }

  return {
    score,
    summary: typeof obj.summary === 'string' ? obj.summary.trim() : undefined,
    items: items.slice(0, 5),
  };
}
