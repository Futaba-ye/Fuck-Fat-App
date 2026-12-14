import { parseAiReportResponse, parseFoodScanResponse } from '@/ai/parse';

describe('parseFoodScanResponse', () => {
  it('parses fenced markdown JSON cleanly with multiple items', () => {
    const raw = '```json\n{"dish_name":"照烧鸡腿糙米饭","items":[{"name":"照烧鸡腿","kcal":340,"portion":"150g"},{"name":"糙米饭","kcal":220},{"name":"西兰花","kcal":60}],"total_kcal":620,"confidence":"high"}\n```';
    const res = parseFoodScanResponse(raw);
    expect(res.dishName).toBe('照烧鸡腿糙米饭');
    expect(res.totalKcal).toBe(620);
    expect(res.items).toHaveLength(3);
    expect(res.confidence).toBe('high');
  });

  it('falls back to summing items when total_kcal is missing', () => {
    const raw = '{"items":[{"name":"拿铁","kcal":180},{"name":"全麦吐司","kcal":210}]}';
    const res = parseFoodScanResponse(raw);
    expect(res.dishName).toBe('拿铁 + 全麦吐司');
    expect(res.totalKcal).toBe(390);
  });

  it('rejects out-of-range calories and non-JSON responses', () => {
    expect(() => parseFoodScanResponse('{"dish_name":"大餐","total_kcal":99999}')).toThrow();
    expect(() => parseFoodScanResponse('这不是JSON文本')).toThrow();
  });
});

describe('parseAiReportResponse', () => {
  it('parses score and clamped advice items', () => {
    const raw =
      '{"score":105,"items":[{"type":"good","title":"缺口稳定","content":"本周 6 天达标"},{"type":"warn","title":"奶茶提醒","content":"周四盈余"},{"type":"tip","title":"明日建议","content":"控制 1600 kcal"}]}';
    const res = parseAiReportResponse(raw);
    expect(res.score).toBe(100);
    expect(res.items).toHaveLength(3);
    expect(res.items[0].type).toBe('good');
  });

  it('throws when no advice items exist', () => {
    expect(() => parseAiReportResponse('{"score":80,"items":[]}')).toThrow();
  });
});
