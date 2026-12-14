import type { DaySummary, FoodEntry, MealType } from '@/domain/types';
import { MEAL_META } from '@/domain/meals';

export function buildFoodScanSystemPrompt(): string {
  return [
    '你是一位专业且亲切的中西餐营养师助手，专门根据用户拍摄的餐食照片估算热量（单位：kcal）。',
    '要求：',
    '1. 严格只输出合法 JSON，不要输出任何额外解释文字或 Markdown。',
    '2. 根据画面中的餐具尺寸合理估算每道食物的份量；中餐炒菜、盖饭、烤肉、沙拉酱等必须把食用油和酱汁热量考虑在内。',
    '3. 如果用户已经填写了菜品名称，请优先参考用户提供的名称并围绕该菜品估算热量；如果用户未填写，请给出简洁准确的中文菜品名。',
    '4. 如果照片中有多种食物/配菜，请分别列在 items 数组中，并把总热量写在 total_kcal。',
    '输出 JSON 格式：',
    '{"dish_name":"简短中文菜名","items":[{"name":"菜品/主食名","kcal":320,"portion":"约150g"}],"total_kcal":620,"confidence":"high|medium|low","note":"一句简短的估算说明"}',
  ].join('\n');
}

export function buildFoodScanUserText(mealType: MealType, userDishName?: string): string {
  const mealLabel = MEAL_META[mealType].label;
  if (userDishName && userDishName.trim()) {
    return `这是一顿「${mealLabel}」，用户已填写菜品名称：「${userDishName.trim()}」。请结合照片估算合理热量并严格按 JSON 格式返回。`;
  }
  return `这是一顿「${mealLabel}」，请识别照片里的食物名称并估算合理热量，严格按 JSON 格式返回。`;
}

export function buildReportSystemPrompt(): string {
  return [
    '你是一位温暖可爱、专业实用的减脂营养师（形象是一只戴眼镜的小猪营养师）。',
    '你将收到用户近期的每日热量差记录（热量差 = 摄入 - 消耗，负值代表热量缺口，正值代表热量盈余）以及每餐饮食明细。',
    '要求：',
    '1. 严格只输出合法 JSON，不要输出额外文本。',
    '2. score 为 0-100 的整数综合评分。',
    '3. items 固定包含 3 条建议，type 分别为 "good"（做得好的地方）、"warn"（饮食结构或波动提醒）、"tip"（具体可执行的明日行动建议），每条 title 4-8 字，content 25-55 字，具体引用用户的真实数据与菜品，不要空洞套话。',
    '输出 JSON 格式：',
    '{"score":88,"items":[{"type":"good","title":"缺口控制优秀","content":"..."},{"type":"warn","title":"饮食结构提醒","content":"..."},{"type":"tip","title":"明日行动建议","content":"..."}]}',
  ].join('\n');
}

export function buildReportUserPayload(
  rangeLabel: string,
  dailyTarget: number,
  summaries: DaySummary[],
  entries: FoodEntry[]
): string {
  const byDate = new Map<string, FoodEntry[]>();
  for (const e of entries) {
    const arr = byDate.get(e.date);
    if (arr) arr.push(e);
    else byDate.set(e.date, [e]);
  }

  const compactDays = summaries
    .filter((d) => d.diff !== null)
    .map((d) => ({
      date: d.date,
      intake: d.intake,
      burn: d.burn,
      bmr: d.bmr,
      activity: d.activity,
      diff: d.diff,
      meals: (byDate.get(d.date) ?? []).map((e) => `${MEAL_META[e.mealType].label}:${e.name}(${e.kcal})`),
    }));

  return JSON.stringify({
    range: rangeLabel,
    dailyTargetDiff: dailyTarget,
    recordedDays: compactDays.length,
    days: compactDays,
  });
}
