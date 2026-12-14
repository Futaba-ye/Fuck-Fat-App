# 每日热量差 App · 实现计划

## 目标

在空工作区 `d:\Code_Projects\Fuck Fat App` 里，用 **React Native + Expo（TypeScript）** 从零做一个跨平台 App，用来记录每天的热量差（**摄入 − 消耗**）。界面按已确认的 7 张设计稿还原：淡黄纸张漫画风为主，同时提供淡绿主题。

已确认的决策：

| 项目 | 决策 |
|---|---|
| 平台 | Expo 跨平台：Android 直接安装 APK；iPhone 用 Expo Go 或 EAS 云端打包 |
| 存储 | 只存在本机（SQLite），离线可用，支持 JSON 导出 / 导入备份 |
| AI | 兼容 OpenAI 接口格式，在设置里自己填 Base URL、API Key 和模型名，内置几家厂商的预设 |
| 消耗口径 | 总消耗 = 当日生效的 BMR + 当日填写的活动消耗（TDEE 增量） |
| 加餐 | 每条记录都带用餐时间，按时间自动排序，标签统一显示「加餐」 |
| MVP 范围 | 4 个 Tab + 单日报告 + ➕ 记录 + AI 识图 + AI 报告 + 黄 / 绿双主题 |

---

## User Review Required

> [!IMPORTANT]
> **BMR 修改「只影响之后、不影响之前」的实现方式：BMR 生效历史表。**
> 不在每天的记录上存 BMR 快照，而是单独维护一张 `bmr_history(effective_date, bmr)` 表。某一天的 BMR = `effective_date ≤ 该日` 的最新一条。
> 这样做的好处：以后**补记**以前某天的数据，也会用到那天当时生效的 BMR，而不是现在的新值。只存快照的话，这种情况会算错。

> [!WARNING]
> **API Key 只存在手机本地**（`expo-secure-store` 加密存储），App 直接从手机调用你配置的大模型接口，没有自建后端。个人使用没问题，但这个安装包不适合公开发给别人用（Key 是你自己的，用量会算在你的账户上）。

> [!NOTE]
> **iPhone 的限制**：Windows 电脑不能在本地编译 iOS。开发阶段可以在 iPhone 上用 **Expo Go** 扫码运行；要正式安装到 iPhone，需要 EAS 云端构建和 Apple 开发者账号（99 美元/年）。Android 可以直接生成 APK 安装。

---

## Open Questions

> [!IMPORTANT]
> 1. **BMR 修改从哪天开始生效？** 建议：**从今天（含今天）开始**，昨天及以前的不变。还是从明天开始？
> 2. **某天没填活动消耗怎么算？** 建议：活动消耗按 0 计算，日历和报告上显示一个「未填 TDEE」的小标记来提醒。
> 3. **能不能补记 / 修改过去的日期？** 建议：可以。在「单日热量报告」页右上角放一个「编辑」按钮，可以增删改那天的记录和活动消耗。
> 4. **一张照片里有多道菜怎么办？** 建议：AI 返回分项明细，默认合并成一条记录（名称如「照烧鸡腿饭 + 西兰花」，热量相加），同时提供「拆分为多条」按钮。
> 5. **识别用的照片要保存吗？** 建议：压缩后保存缩略图（约 100KB），在记录详情里可以查看。也可以识别完就删掉，更省空间。
> 6. **字体**：中文用「站酷快乐体 ZCOOL KuaiLe」（漫画手写感，可免费商用），热量数字用「Baloo 2 ExtraBold」（圆润、饱满），两种都是 OFL 开源授权。安装包会因此增大约 5MB，可以接受吗？
> 7. **App 显示名和包名**：暂定显示名「热量差日记」，包名 `com.yourname.calorienote`。你想用什么名字？
> 8. **吉祥物动画素材从哪来？** Telegram 自己的贴纸**不能直接拿来用**（有版权）。可选：(a) 从 LottieFiles 挑可以免费商用的小鸭子 / 食物动画先用着（我来筛选并核对授权）；(b) 用 Lottie 自己画一只简单的小黄鸭（眨眼、点头、欢呼、思考 4 个动作），形象统一但工作量更大；(c) 先用 Reanimated 给静态的小鸭插画加弹跳、摇摆，以后再换成 Lottie。建议**先选 (c)，等界面定稿后再升级到 (a) 或 (b)**。
> 9. **动效强度**：建议默认「可爱弹跳」档，在设置里提供「标准 / 减少动效」两档，同时自动跟随系统的「减少动态效果」开关。

---

## 整体架构

```mermaid
flowchart TD
    subgraph UI["界面层 · expo-router"]
        T1["日历 Tab"] --> D["单日报告 day/date"]
        T2["记录 Tab"]
        T3["报告 Tab"]
        T4["我的 Tab"]
        P["中间 ＋ 号 → 记一笔弹窗"]
    end
    subgraph Logic["业务层"]
        CAL["calories.ts 热量计算（纯函数）"]
        AIC["ai/client.ts 兼容 OpenAI 的请求"]
        ST["settingsStore（zustand）"]
    end
    subgraph Data["数据层"]
        REPO["repositories/*"]
        DB[("expo-sqlite 本机数据库")]
        SEC[("SecureStore 存 API Key")]
        FS[("FileSystem 存照片缩略图")]
    end
    UI --> Logic --> REPO --> DB
    AIC --> SEC
    P --> AIC
    T3 --> AIC
    AIC -->|HTTPS| LLM["用户配置的大模型 API"]
```

### 技术选型

| 用途 | 库 | 说明 |
|---|---|---|
| 框架 | Expo SDK（用 `create-expo-app` 生成时的最新稳定版）+ TypeScript | |
| 路由 | `expo-router` | 基于文件的路由，底部 Tab 和弹窗页 |
| 数据库 | `expo-sqlite` | 自己写一个轻量的迁移器（`PRAGMA user_version`） |
| 状态 | `zustand` | 管理设置和主题；页面数据直接查库 |
| 日期 | `dayjs` | 日期统一用 `YYYY-MM-DD` 字符串存储，避免时区问题 |
| 相机 / 相册 | `expo-image-picker` + `expo-image-manipulator` | 上传前把图片压到长边 1024px、JPEG 质量 0.7 |
| 加密存储 | `expo-secure-store` | 存 API Key |
| 图形 | `react-native-svg` | 自己画柱状图、手绘边框、纸张横线，不引入大型图表库 |
| 字体 | `expo-font` + `@expo-google-fonts/zcool-kuaile` + `@expo-google-fonts/baloo-2` | |
| 导出 / 导入 | `expo-file-system` + `expo-sharing` + `expo-document-picker` | |
| 每日提醒 | `expo-notifications` | 只用本地通知 |
| 动画 | `react-native-reanimated` + `react-native-gesture-handler` | 弹簧物理动画、手势跟手、列表布局动画（Telegram 动效的基础） |
| 贴纸动画 | `lottie-react-native` | 吉祥物小黄鸭动画贴纸（Telegram 的动态贴纸就是 Lottie 格式） |
| 主题圆形扩散 | `@shopify/react-native-skia` + `react-native-view-shot` | 复刻 Telegram 切换日 / 夜主题时的圆形扩散效果 |
| 底部弹层 | `@gorhom/bottom-sheet` | 跟手拖拽、弹簧回弹的底部面板 |
| 触感反馈 | `expo-haptics` | 点击、保存、达标时的轻微震动 |
| 测试 | `jest-expo` + `@testing-library/react-native` | |

日历格子和柱状图都**自己实现**：现成的日历库很难做出设计稿里那种「每格显示热量差 + 手绘贴纸高亮」的效果。

---

## Proposed Changes

### 目录结构

```
Fuck Fat App/
├─ app/                          # expo-router 页面
│  ├─ _layout.tsx                # 加载字体、初始化数据库、ThemeProvider
│  ├─ (tabs)/
│  │  ├─ _layout.tsx             # 自定义底部 Tab 栏（4 个 Tab + 中间凸起的 ＋）
│  │  ├─ index.tsx               # 1 页 热量日历
│  │  ├─ record.tsx              # 2 页 今日记录
│  │  ├─ report.tsx              # 3 页 AI 热量报告
│  │  └─ profile.tsx             # 4 页 我的
│  ├─ day/[date].tsx             # 单日热量报告
│  ├─ entry/new.tsx              # ＋ 记一笔（modal）
│  ├─ entry/[id].tsx             # 编辑某条记录（复用同一个表单）
│  └─ settings/
│     ├─ bmr.tsx                 # BMR 设置及其历史
│     ├─ ai.tsx                  # AI 厂商、Key、模型配置
│     └─ data.tsx                # 导出 / 导入
├─ src/
│  ├─ db/          client.ts · migrations.ts
│  ├─ repositories/ entries.ts · days.ts · bmr.ts · settings.ts · reports.ts
│  ├─ domain/      calories.ts · meals.ts · dates.ts
│  ├─ ai/          client.ts · providers.ts · prompts.ts · parse.ts
│  ├─ theme/       tokens.ts · ThemeProvider.tsx · fonts.ts
│  ├─ stores/      settingsStore.ts
│  └─ components/  PaperBackground · InkCard · MealTag · EntryRow · KcalText ·
│                  CalendarGrid · DeficitBarChart · PillButton · ChipGroup · TabBar · ...
├─ __tests__/      calories.test.ts · meals.test.ts · bmr.test.ts · aiParse.test.ts
└─ assets/         textures/ · icon.png · splash.png
```

---

### 1. 项目脚手架与设计系统

#### [NEW] `package.json`、`app.json`、`tsconfig.json`
运行 `npx create-expo-app@latest . --template default` 生成，删掉示例页面，再用 `npx expo install` 安装上面列出的依赖，保证版本和 SDK 匹配。

#### [NEW] `src/theme/tokens.ts`
两套主题共用一套 token 名称，切换主题时只替换颜色值：

```ts
export const themes = {
  yellow: {
    paper: '#FDF7E2', paperLine: '#EFE6C8', card: '#FFFBEF',
    accent: '#FFD83B', accentSoft: '#FFF0B3',
    ink: '#2B2620', inkSub: '#7A705F',
    deficit: '#2F7D4F',   // 负值：有热量缺口
    surplus: '#E2674A',   // 正值：热量盈余
  },
  green: {
    paper: '#EDF7EA', paperLine: '#D6EBD0', card: '#F7FCF5',
    accent: '#5FD35F', accentSoft: '#CFF2CF',
    ink: '#1F3322', inkSub: '#5F7563',
    deficit: '#2F7D4F', surplus: '#E2674A',
  },
} as const;

export const fonts = {
  body: 'ZCOOLKuaiLe_400Regular',   // 中文漫画体
  number: 'Baloo2_800ExtraBold',     // 饱满的热量数字
};
// 单行字号层级：餐次标签 11 < 菜名 15 < 热量 17（按设计稿要求）
export const type = { tag: 11, dish: 15, kcal: 17, hero: 44 };
```

#### [NEW] 基础组件 `src/components/*`
- `PaperBackground`：纸张底色，用 SVG 平铺横线或网格。
- `InkCard`：2px 深墨描边，加一个偏移 3px 的实心墨色阴影（用一个错位的底层 View 实现，Android 和 iOS 效果一致）。
- `KcalText`：Baloo 2 字体，自动加千分位，负数显示 `deficit` 色、正数显示 `surplus` 色。
- `MealTag`：小胶囊标签。早餐 / 午餐 / 晚餐用明黄底，加餐用浅色底。
- `EntryRow`：`[MealTag] 菜名 …… 热量 ✎`，日历报告页和记录页共用。
- `TabBar`：自定义底部栏。中间的 ＋ 不是一个 Tab，点击后用 `router.push('/entry/new')` 打开弹窗。

---

### 2. 数据层

#### [NEW] `src/db/migrations.ts`

```sql
-- v1
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE bmr_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  effective_date TEXT NOT NULL UNIQUE,   -- 'YYYY-MM-DD'
  bmr INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE day_logs (                  -- 每天的消耗信息
  date TEXT PRIMARY KEY,                 -- 'YYYY-MM-DD'
  activity_kcal INTEGER,                 -- 当日活动消耗（TDEE 增量），NULL 表示未填
  updated_at TEXT NOT NULL
);

CREATE TABLE food_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  eaten_at TEXT NOT NULL,                -- 'HH:mm'，用来排序
  name TEXT NOT NULL,
  kcal INTEGER NOT NULL,
  note TEXT,
  photo_uri TEXT,
  source TEXT NOT NULL DEFAULT 'manual', -- 'manual' | 'ai' | 'ai_edited'
  ai_kcal INTEGER,                       -- AI 原始估算值，手动修改后保留，便于对比
  ai_raw TEXT,                           -- AI 返回的 JSON（分项明细）
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_entries_date ON food_entries(date, eaten_at);

CREATE TABLE ai_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  range_type TEXT NOT NULL,              -- 'week' | 'month'
  start_date TEXT NOT NULL, end_date TEXT NOT NULL,
  score INTEGER, content TEXT NOT NULL,  -- JSON
  created_at TEXT NOT NULL
);
```

首次启动时写入默认值：`bmr_history` 一条（默认 BMR，例如 1450），以及 `settings` 中的 `theme=yellow`、`daily_target=-400` 等。

#### [NEW] `src/repositories/*`
每个表一个模块，只放 SQL，返回带类型的对象。关键查询：
- `getBmrForDate(date)`：`SELECT bmr FROM bmr_history WHERE effective_date <= ? ORDER BY effective_date DESC LIMIT 1`
- `getMonthSummaries(yyyyMM)`：一条 SQL 按天汇总当月的摄入，再在 JS 里和 BMR、活动消耗合并（日历页用）。

---

### 3. 业务逻辑（纯函数，全部写单测）

#### [NEW] `src/domain/calories.ts`

```ts
export interface DaySummary {
  date: string; intake: number; bmr: number;
  activity: number | null; burn: number; diff: number | null;
  activityMissing: boolean;
}

export function summarizeDay(date: string, entries: {kcal: number}[],
                             bmr: number, activity: number | null): DaySummary {
  const intake = entries.reduce((s, e) => s + e.kcal, 0);
  const burn = bmr + (activity ?? 0);
  return {
    date, intake, bmr, activity, burn,
    diff: entries.length === 0 && activity == null ? null : intake - burn, // 完全没记录的天不计算热量差
    activityMissing: activity == null,
  };
}

/** 达标：热量差 ≤ 目标（目标为负数，例如 -400） */
export const isOnTarget = (diff: number | null, target: number) =>
  diff != null && diff <= target;
```

月度统计（累计热量差、日均热量差、达标天数）**只统计有记录的天**，空白日期在日历上显示「–」。

#### [NEW] `src/domain/meals.ts`
- `sortEntries`：按 `eaten_at` 升序排；时间相同时按餐次顺序（早 → 午 → 晚 → 加餐）排。
- `defaultMealByTime(now)`：打开 ＋ 弹窗时按当前时间预选餐次（5–10 点早餐，10–14 点午餐，17–21 点晚餐，其余时段加餐）。
- `defaultTimeForMeal(meal)`：补记时的默认时间（早餐 08:00、午餐 12:00、晚餐 18:30、加餐取当前时间）。

---

### 4. 页面实现（按设计稿还原）

| 页面 | 关键实现点 |
|---|---|
| **1 页 热量日历** `(tabs)/index.tsx` | 顶部月份切换胶囊；三栏月度统计卡；7 列 `CalendarGrid`，每格显示热量差（负值绿色、正值橙色），今天加明黄贴纸；选中某天后底部显示预览条，点击日期或「查看报告 >」跳转到 `/day/2026-12-14` |
| **单日热量报告** `day/[date].tsx` | 热量差大数字（背后加明黄荧光笔效果）；总摄入 / 总消耗两栏，附 BMR + 活动消耗的拆解；「今日摄入明细」用 `EntryRow` 按时间排序；「当日消耗构成」两行；右上角「编辑」按钮（待 Open Question 3 确认） |
| **2 页 今日记录** `(tabs)/record.tsx` | 热量差看板和摄入 / 消耗对比进度条；BMR 一行只读，显示「可在设置修改」；今日 TDEE 用明黄可编辑胶囊，点击弹出数字键盘；摄入列表点击某条进入 `/entry/[id]` 编辑，左滑可删除 |
| **＋ 记一笔** `entry/new.tsx` | 顶部切换「记摄入 / 记消耗」；餐次 Chip；菜名（选填）；热量输入框；「拍照识别 / 相册选图」两个按钮；识别完成后自动填入菜名（仅在用户没填时）和热量，热量可以手动微调；还有时间选择和备注。「记消耗」模式下只填今天的活动消耗 |
| **3 页 AI 报告** `(tabs)/report.tsx` | 「本周 / 本月」切换；`DeficitBarChart` 以 0 线为基准画柱状图；展示最近一次缓存的 AI 诊断（评分 + 三类建议卡）；底部按钮「重新扫描记录，生成最新 AI 建议」 |
| **4 页 我的** `(tabs)/profile.tsx` | 头像、昵称、记录天数、体重和目标；BMR 设置（注明「修改后仅影响之后的记录」）；每日目标；主题切换卡（黄 / 绿，实时切换并保存）；每日提醒开关；AI 设置入口；导出 / 导入数据入口 |

---

### 5. AI 模块

#### [NEW] `src/ai/providers.ts`
内置几家厂商的预设，用户也可以完全自定义：

```ts
export const PRESETS = [
  { id: 'openai',   name: 'OpenAI',        baseURL: 'https://api.openai.com/v1' },
  { id: 'gemini',   name: 'Google Gemini', baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { id: 'qwen',     name: '通义千问',       baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { id: 'zhipu',    name: '智谱 GLM',       baseURL: 'https://open.bigmodel.cn/api/paas/v4' },
  { id: 'doubao',   name: '豆包 火山方舟',   baseURL: 'https://ark.cn-beijing.volces.com/api/v3' },
  { id: 'custom',   name: '自定义',         baseURL: '' },
];
// 用户分别填写：视觉模型名（识图用）、文本模型名（报告用），以及 API Key
```

设置页提供一个「测试连接」按钮，发一个最小请求来验证 Key 和模型名是否可用。

#### [NEW] `src/ai/client.ts`

```ts
export async function chat(cfg: AiConfig, messages: ChatMessage[], opts?: {json?: boolean}) {
  const res = await fetch(`${cfg.baseURL.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model, messages, temperature: 0.3,
      ...(opts?.json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new AiError(res.status, await res.text());
  return (await res.json()).choices[0].message.content as string;
}
```

有些厂商不支持 `response_format`，遇到 400 错误时自动去掉这个参数重试一次。

#### 识图流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 记一笔表单
    participant IP as ImagePicker
    participant AI as 视觉模型
    U->>F: 点「拍照识别」或「相册选图」
    F->>IP: 打开相机或相册
    IP-->>F: 图片 URI
    F->>F: 压缩到 1024px，转成 base64
    F->>AI: 系统提示词 + 图片（data URI）+ 用户已填的餐次和菜名
    AI-->>F: JSON {dish_name, items[], total_kcal, confidence}
    F->>F: parse.ts 校验（kcal 在 0–5000 之间、字段齐全）
    F-->>U: 自动填入菜名（未填时）和热量，显示「AI 识别完成」，可手动修改
```

`prompts.ts` 中的识图提示词要点：只输出 JSON；份量按图片估计；中餐常见菜要考虑油和酱汁；用户填了菜名时以用户填的为准、只估算热量。`parse.ts` 负责去掉 \`\`\`json 代码块包裹并做字段校验，解析失败时提示「识别失败，请手动填写」，**不影响手动保存**。

#### AI 报告
把所选范围内每天的数据（日期、摄入、消耗、热量差、按餐次分组的菜名和热量）整理成精简的 JSON 发给文本模型，要求返回：

```json
{ "score": 88,
  "items": [ {"type": "good", "title": "缺口控制优秀", "content": "..."},
             {"type": "warn", "title": "饮食结构提醒", "content": "..."},
             {"type": "tip",  "title": "明日行动建议", "content": "..."} ] }
```

结果存进 `ai_reports` 表，下次打开报告页直接显示缓存，不重复花费 API 调用。

---

### 6. 设置、主题、备份、提醒
- **主题**：`settingsStore.theme` 保存在 `settings` 表；`ThemeProvider` 通过 Context 下发 token，所有组件只读 token，**不写死颜色**。
- **BMR 设置页**：修改时 upsert 一条 `bmr_history(effective_date = 今天)`（或明天，待 Open Question 1 确认），页面下方列出历史变更记录。
- **导出**：把所有表导出成 `calorie-backup-YYYYMMDD.json`，通过系统分享面板保存。**导入**：校验版本号后覆盖导入，导入前先自动备份一份当前数据。
- **每日提醒**：用 `expo-notifications` 设置每天固定时间的本地通知（例如 21:00「今天的热量记了吗？」），时间可调。

---

### 7. 动画与交互（Telegram 风格 + 可爱）

**原则**：参考 Telegram 的三个特点——**全部用弹簧物理、手势全程跟手可以中途打断、数字和列表变化都有过渡**，再加上「可爱」的部分：Q 弹的挤压回弹、小鸭吉祥物、星星迸发等小惊喜。所有动画都在 UI 线程运行（Reanimated worklet），目标 60fps。

#### [NEW] `src/motion/springs.ts`：统一的弹簧参数

```ts
export const springs = {
  snappy: { damping: 20, stiffness: 300, mass: 0.8 }, // 页面、面板（干脆、不拖泥带水）
  bouncy: { damping: 11, stiffness: 220, mass: 0.9 }, // 按钮、贴纸（明显回弹，更可爱）
  gentle: { damping: 18, stiffness: 140, mass: 1 },   // 数字、图表
} as const;
// 「减少动效」模式：所有弹簧都换成 150ms 的 timing，并关掉粒子和贴纸动画
```

#### [NEW] `src/motion/*` 可复用动效组件

| 组件 | 效果 |
|---|---|
| `Bouncy` | 包裹所有可点击元素：按下时缩到 0.92，松手后弹回并略微超过原尺寸（1.04 → 1），同时轻触震动 |
| `RollingNumber` | 数字滚动：每一位数字像里程表一样上下滚到新值，正负号变化时颜色渐变（参考 Telegram 计数器的数字切换） |
| `PopIn` | 弹出出场：从 0.6 倍缩放加透明，弹到 1，支持依次延迟出场 |
| `SparkleBurst` | 星星迸发：6–8 颗小星星 / 小爱心从一个点向外散开再淡出（参考 Telegram 表情回应的特效） |
| `Wiggle` | 轻轻左右摇摆，用于提醒、空状态 |
| `CircularReveal` | Telegram 式主题切换圆形扩散（详见下文） |
| `MascotDuck` | 小黄鸭吉祥物，支持 `idle`（呼吸、眨眼）/ `think` / `cheer` / `sleep` 几种状态 |

#### 逐个场景的动效设计

| 场景 | 动效 | Telegram 参考 |
|---|---|---|
| **底部 Tab 栏** | 切换时明黄高亮胶囊用弹簧**滑到**新的 Tab；图标先压扁再弹起（0.8 → 1.15 → 1），带一点旋转晃动 | 新版 Telegram 的底部 Tab 切换 |
| **中间 ＋ 按钮** | 按下时缩小；打开弹窗时 ＋ 旋转 45° 变成 ×；记一笔面板从底部弹簧升起，背景变暗并模糊；面板里的餐次 Chip、拍照和相册按钮依次弹出 | Telegram 聊天里的附件菜单 |
| **页面切换** | 新页面从右侧推入，旧页面向左轻微视差位移并变暗；**Android 和 iOS 都支持从屏幕左边缘右滑返回**，手势全程跟手 | Telegram 的跟手滑动返回 |
| **日历** | 左右滑动切换月份，带弹簧翻页；点击日期时格子先压扁再回弹，明黄贴纸「啪」一下贴上（带回弹）；日期格子展开过渡到单日报告页（从格子位置放大）| Telegram 打开对话时的展开过渡 |
| **热量数字** | 热量差、总摄入、总消耗变化时用 `RollingNumber` 滚动；进度条用弹簧伸缩 | Telegram 的数字计数动画 |
| **记录列表** | 新增的记录从上方弹入，下面的条目平滑让位；左滑露出红色删除按钮，删除后这一行收起；**长按某条**时背景模糊，记录卡片浮起放大，弹出「编辑 / 复制 / 删除」菜单 | Telegram 聊天列表的左滑和长按预览 |
| **今日 TDEE 编辑** | 点击胶囊后，底部弹出跟手的数字面板，可以下拉关闭，带弹簧回弹 | Telegram 的底部弹层 |
| **AI 识图中** | 照片上的四个取景角呼吸式缩放，一条明黄扫描线来回扫动，小鸭切换成「思考」状态（歪头、头上冒问号）| — |
| **AI 识图完成** | 结果徽章弹出 + `SparkleBurst` 星星迸发；热量数字从 0 滚动到估算值；菜名逐字打出 | Telegram 的表情回应特效 |
| **保存成功** | 弹窗收起回到列表，新记录弹入并短暂高亮闪烁一下，同时成功震动 | — |
| **当日达标** | 热量差首次达到目标时，小鸭跳出来欢呼，并撒下小星星、小爱心（每天只触发一次）| Telegram Premium 贴纸的全屏特效 |
| **AI 报告** | 柱状图的柱子从 0 线依次弹出生长；建议卡片依次弹入；生成过程中显示小鸭的思考动画和打字机式的「AI 正在翻你的饭碗…」| — |
| **主题切换（黄 ↔ 绿）** | **复刻 Telegram 的圆形扩散**：截图当前界面盖在最上层，切换主题后，以点击位置为圆心向外扩散露出新主题 | Telegram 日 / 夜模式切换 |
| **空状态** | 当天没有记录时，小鸭打瞌睡或者轻轻摇摆，下面一行字「今天还没开饭吗？」| Telegram 空聊天页的贴纸 |

#### Telegram 式圆形扩散的实现思路

```ts
// CircularReveal.tsx（示意）
async function switchTheme(next: ThemeName, origin: {x: number; y: number}) {
  const snapshot = await captureScreen({ format: 'png', result: 'tmpfile' }); // react-native-view-shot
  showOverlay(snapshot);            // 用 Skia <Image> 把旧主题截图盖在最上层
  setTheme(next);                   // 下层立即渲染新主题
  // Skia 用一个圆形把旧截图「挖空」，圆的半径从 0 用弹簧扩大到能盖住整个屏幕
  radius.value = withSpring(maxRadius(origin), springs.snappy, () => hideOverlay());
}
```

> [!NOTE]
> **日历格子展开到单日报告页**的效果依赖 Reanimated 的共享元素转场（目前还是实验功能）。如果在 Android 上表现不稳定，就退回成「从点击位置放大打开」的方案，看起来差不多，但更稳定。

---

## 开发里程碑

```mermaid
flowchart LR
    M0["M0 脚手架、设计系统和基础动效组件"] --> M1["M1 数据库和热量计算 + 单测"]
    M1 --> M2["M2 记录页和＋记一笔（手动）"]
    M2 --> M3["M3 日历和单日报告"]
    M3 --> M4["M4 我的、BMR 历史、主题、备份、提醒"]
    M4 --> M5["M5 AI 识图和 AI 报告"]
    M5 --> M6["M6 招牌动效（圆形扩散、展开转场、小鸭欢呼）、真机验收、打包 APK"]
```

每完成一个里程碑都能实际运行看到效果，我会在每个节点停下来给你看截图。基础动效（`Bouncy`、`RollingNumber`、`PopIn`、Tab 栏、页面切换）在 M0–M3 做页面时就直接用上；最复杂的几个招牌动效放到 M6 集中打磨。

---

## Verification Plan

### Automated Tests
```powershell
npx tsc --noEmit          # 类型检查
npx expo lint             # ESLint
npx jest                  # 单元测试
```
单测覆盖：
- `calories.test.ts`：热量差计算、未填 TDEE 的情况、没有记录的天返回 null、达标判断、月度统计只算有记录的天
- `bmr.test.ts`：BMR 生效日期的查找（修改前后、补记以前的日期都取对应时期的 BMR）
- `meals.test.ts`：加餐按时间插入到正确位置、同一时间的排序、按时间预选餐次
- `aiParse.test.ts`：带代码块包裹的 JSON、缺少字段、热量越界、非 JSON 内容

### Manual Verification
1. `npx expo start`，用 Android 手机或 iPhone 上的 **Expo Go** 扫码运行（也可以用 `--web` 在浏览器里快速检查布局）。
2. 和设计稿逐页对照：纸张底纹、墨线描边、字号层级（标签 < 菜名 < 热量）、底部 ＋ 按钮、黄 / 绿主题切换。
3. 流程验收：
   - 记一条早餐 → 加一条 10:30 的加餐 → 记午餐，检查加餐出现在早餐和午餐之间
   - 填写今日 TDEE → 热量差实时更新 → 日历当天的格子同步更新
   - 修改 BMR → 今天及以后变为新值，昨天的报告不变
   - 拍照或选图 → AI 自动填入菜名和热量 → 手动改热量 → 保存后列表显示修改后的值
   - 生成 AI 报告 → 退出再进入报告页，显示缓存的结果
   - 导出备份 → 清空数据 → 导入 → 数据完整恢复
   - 动效验收（在真机上检查，模拟器的动画帧率不可靠）：Tab 切换和 ＋ 按钮回弹、左边缘右滑返回全程跟手、长按记录弹出预览菜单、数字滚动、黄 ↔ 绿圆形扩散、达标时小鸭欢呼；打开系统的「减少动态效果」后，以上动效都正确降级
   - 性能：在一台中低端 Android 手机上快速滑动列表、切换月份，用 Expo 开发菜单里的性能监视器确认 UI 线程保持在 55fps 以上
4. 最后用 `eas build -p android --profile preview` 打包 APK 安装到真机验收（需要一个免费的 Expo 账号）。
