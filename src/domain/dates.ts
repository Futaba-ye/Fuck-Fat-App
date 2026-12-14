import dayjs from 'dayjs';

const WEEKDAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

export function todayStr(now: Date = new Date()): string {
  return dayjs(now).format('YYYY-MM-DD');
}

export function currentTimeStr(now: Date = new Date()): string {
  return dayjs(now).format('HH:mm');
}

export function currentMonthStr(now: Date = new Date()): string {
  return dayjs(now).format('YYYY-MM');
}

export function shiftMonth(yyyyMM: string, delta: number): string {
  return dayjs(`${yyyyMM}-01`).add(delta, 'month').format('YYYY-MM');
}

export function formatMonthTitle(yyyyMM: string): string {
  const d = dayjs(`${yyyyMM}-01`);
  return `${d.year()}年${d.month() + 1}月`;
}

export function formatCnMonthDay(dateStr: string): string {
  const d = dayjs(dateStr);
  return `${d.month() + 1}月${d.date()}日`;
}

export function formatCnDateWithWeekday(dateStr: string): string {
  const d = dayjs(dateStr);
  return `${d.month() + 1}月${d.date()}日 ${WEEKDAYS_CN[d.day()]}`;
}

export function getWeekdayShortCn(dateStr: string): string {
  return WEEKDAYS_CN[dayjs(dateStr).day()];
}

export interface CalendarCell {
  date: string | null; // null for leading/trailing empty cells
  dayNum: number | null;
}

/**
 * Generates a 7-column calendar matrix starting on Sunday (日 一 二 三 四 五 六)
 * matching the approved calendar mockup.
 */
export function buildMonthGrid(yyyyMM: string): CalendarCell[] {
  const firstDay = dayjs(`${yyyyMM}-01`);
  const daysInMonth = firstDay.daysInMonth();
  const startWeekday = firstDay.day(); // 0 = Sunday

  const cells: CalendarCell[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ date: null, dayNum: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const padded = String(day).padStart(2, '0');
    cells.push({
      date: `${yyyyMM}-${padded}`,
      dayNum: day,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: null, dayNum: null });
  }
  return cells;
}

export function getRecentDateStrings(count: number, endDate: string = todayStr()): string[] {
  const end = dayjs(endDate);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(end.subtract(i, 'day').format('YYYY-MM-DD'));
  }
  return out;
}

export function getMonthDateStrings(yyyyMM: string): string[] {
  const firstDay = dayjs(`${yyyyMM}-01`);
  const count = firstDay.daysInMonth();
  return Array.from({ length: count }, (_, idx) => {
    const day = String(idx + 1).padStart(2, '0');
    return `${yyyyMM}-${day}`;
  });
}
