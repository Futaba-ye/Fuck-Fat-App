import dayjs from 'dayjs';
import { db } from './index';
import type { MealType } from '@/domain/types';

interface SampleMeal {
  mealType: MealType;
  eatenAt: string;
  name: string;
  kcal: number;
  note?: string;
  aiRaw?: string;
}

const SAMPLE_DAYS: { offset: number; activity: number; meals: SampleMeal[] }[] = [
  {
    offset: 0,
    activity: 600,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:10', name: '全麦吐司配煎蛋牛奶', kcal: 380 },
      { mealType: 'snack', eatenAt: '10:30', name: '冰美式 + 小香蕉', kcal: 110 },
      {
        mealType: 'lunch',
        eatenAt: '12:25',
        name: '照烧鸡腿糙米饭',
        kcal: 620,
        note: '少放了一半酱汁',
        aiRaw: JSON.stringify({
          dishName: '照烧鸡腿糙米饭',
          items: [
            { name: '照烧鸡腿', kcal: 340, portion: '约150g' },
            { name: '糙米饭', kcal: 220, portion: '约180g' },
            { name: '清烫西兰花', kcal: 60, portion: '约100g' },
          ],
          totalKcal: 620,
          confidence: 'high',
        }),
      },
      { mealType: 'snack', eatenAt: '15:40', name: '无糖希腊酸奶', kcal: 130 },
      { mealType: 'dinner', eatenAt: '18:50', name: '蒜蓉西兰花炒鸡胸肉', kcal: 380 },
    ],
  },
  {
    offset: -1,
    activity: 520,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:00', name: '燕麦拿铁 + 水煮蛋', kcal: 340 },
      { mealType: 'lunch', eatenAt: '12:15', name: '番茄牛腩拌饭', kcal: 680 },
      { mealType: 'snack', eatenAt: '15:20', name: '苹果一个', kcal: 95 },
      { mealType: 'dinner', eatenAt: '18:40', name: '虾仁滑蛋配紫薯', kcal: 445 },
    ],
  },
  {
    offset: -2,
    activity: 480,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:30', name: '杂粮煎饼少脆饼', kcal: 420 },
      { mealType: 'lunch', eatenAt: '12:30', name: '日式肥牛饭', kcal: 760 },
      { mealType: 'snack', eatenAt: '16:00', name: '半糖珍珠奶茶', kcal: 360 },
      { mealType: 'dinner', eatenAt: '19:10', name: '凉拌牛肉沙拉', kcal: 540 },
    ],
  },
  {
    offset: -3,
    activity: 580,
    meals: [
      { mealType: 'breakfast', eatenAt: '07:50', name: '豆浆 + 全麦肉松卷', kcal: 350 },
      { mealType: 'lunch', eatenAt: '12:10', name: '香煎巴沙鱼轻食碗', kcal: 590 },
      { mealType: 'snack', eatenAt: '15:30', name: '每日坚果一小包', kcal: 140 },
      { mealType: 'dinner', eatenAt: '18:30', name: '清炒菠菜 + 蒸南瓜 + 鸡蛋', kcal: 440 },
    ],
  },
  {
    offset: -4,
    activity: 650,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:05', name: '黑咖啡 + 牛肉贝果', kcal: 430 },
      { mealType: 'lunch', eatenAt: '12:20', name: '嫩烤鸡腿荞麦面', kcal: 610 },
      { mealType: 'dinner', eatenAt: '18:45', name: '菌菇豆腐汤 + 清炒虾仁', kcal: 550 },
    ],
  },
  {
    offset: -5,
    activity: 450,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:20', name: '紫薯酸奶碗', kcal: 360 },
      { mealType: 'lunch', eatenAt: '12:30', name: '黑椒牛柳意面', kcal: 670 },
      { mealType: 'snack', eatenAt: '15:10', name: '圣女果一盒', kcal: 80 },
      { mealType: 'dinner', eatenAt: '18:55', name: '鸡胸肉玉米卷', kcal: 440 },
    ],
  },
  {
    offset: -6,
    activity: 560,
    meals: [
      { mealType: 'breakfast', eatenAt: '08:00', name: '鲜奶麦片 + 蓝莓', kcal: 350 },
      { mealType: 'lunch', eatenAt: '12:00', name: '清蒸鲈鱼 + 杂粮饭', kcal: 630 },
      { mealType: 'dinner', eatenAt: '18:35', name: '白灼菜心 + 卤鸡腿去皮', kcal: 610 },
    ],
  },
];

/**
 * Seeds 7 realistic days of sample entries & TDEE for previewing the full experience.
 */
export async function seedSampleWeek(): Promise<void> {
  const base = dayjs();
  await db.setBmrEffective('2020-01-01', 1450);

  for (const day of SAMPLE_DAYS) {
    const dateStr = base.add(day.offset, 'day').format('YYYY-MM-DD');
    await db.setDayActivity(dateStr, day.activity);
    const existing = await db.getFoodEntriesByDate(dateStr);
    if (existing.length === 0) {
      for (const m of day.meals) {
        await db.createFoodEntry({
          date: dateStr,
          mealType: m.mealType,
          eatenAt: m.eatenAt,
          name: m.name,
          kcal: m.kcal,
          note: m.note ?? null,
          source: m.aiRaw ? 'ai' : 'manual',
          aiKcal: m.aiRaw ? m.kcal : null,
          aiRaw: m.aiRaw ?? null,
        });
      }
    }
  }

  // Also seed a cached demo AI report so Page 3 showcases the complete card immediately
  await db.saveAiReport({
    rangeType: 'week',
    startDate: base.subtract(6, 'day').format('YYYY-MM-DD'),
    endDate: base.format('YYYY-MM-DD'),
    score: 88,
    content: {
      score: 88,
      items: [
        {
          type: 'good',
          title: '缺口控制优秀',
          content: '本周 6 天保持健康热量差，减脂节奏稳健，小猪为你鼓掌！',
        },
        {
          type: 'warn',
          title: '饮食结构提醒',
          content: '偶发午后含糖饮品带来热量盈余，建议加餐换成无糖酸奶或小份水果。',
        },
        {
          type: 'tip',
          title: '明日行动建议',
          content: '保持当前 1,450 基础代谢与约 500 活动消耗，总摄入控制在 1,600 kcal 左右最佳。',
        },
      ],
    },
  });
}
