# 交接文档 · 热量差日记 App

> 更新时间：2026-12-14 15:50（UTC+8）
> 当前状态：**已暂停**。M0「脚手架和设计系统」做到一半：依赖已经装好，业务代码一行都还没写。

---

## 1. 项目是什么

一款记录每日热量差（**摄入 − 消耗**）的跨平台 App，界面风格是淡黄纸张 + 漫画手绘，另有淡绿主题，动效参考 Telegram，整体要做得可爱一些。

| 文档 | 位置 |
|---|---|
| 实现计划（已批准，**开发以它为准**） | [docs/implementation_plan.md](docs/implementation_plan.md) |
| 页面设计稿（7 张） | [docs/design/](docs/design/) |
| Expo 官方给 AI 助手的说明（SDK 58） | [AGENTS.md](AGENTS.md) |

设计稿对应关系：

| 文件 | 页面 |
|---|---|
| `01-calendar.jpg` | 1 页 热量日历 |
| `02-day-report.jpg` | 单日热量报告（在日历上点日期进入） |
| `03-today-record.jpg` | 2 页 今日记录 |
| `04-add-entry-ai-scan.jpg` | 中间 ＋ 号：记一笔 + AI 拍照识别 |
| `05-ai-report.jpg` | 3 页 AI 热量报告 |
| `06-profile.jpg` | 4 页 我的 / 设置 |
| `07-green-theme.jpg` | 淡绿主题预览 |

---

## 2. 已确认的决策

**用户明确选择的：**
- 平台：React Native + **Expo**（跨平台）。Android 直接装 APK；iPhone 用 Expo Go 或 EAS 云端打包（这台 Windows 电脑不能本地编译 iOS）。
- 存储：**只存在本机的 SQLite**，支持 JSON 导出 / 导入备份。
- AI：**兼容 OpenAI 接口格式**，在设置里填 Base URL、Key 和模型名（视觉模型和文本模型分开填），内置 OpenAI、Gemini、通义、智谱、豆包几家的预设。
- 消耗口径：总消耗 = 当日生效的 BMR + 当日填写的活动消耗（TDEE 增量）。
- 加餐：每条记录都带用餐时间（`HH:mm`），按时间排序，标签统一显示「加餐」。
- MVP 范围：全部功能，包括 AI 和黄 / 绿双主题。
- 动效：Telegram 风格 + 可爱（详见计划第 7 节）。

**用户没有回答、我按建议默认值处理的（用户可能会改，改动时注意）：**
1. BMR 修改**从今天（含今天）开始生效**，通过 `bmr_history` 表实现。
2. 没填活动消耗的那天按 0 计算，并显示「未填 TDEE」标记。
3. 可以在单日报告页补记、修改过去的日期。
4. 一张照片多道菜时，默认合并成一条，同时提供「拆分为多条」。
5. 识别用的照片压缩后保存缩略图。
6. 字体：中文用站酷快乐体 ZCOOL KuaiLe，热量数字用 Baloo 2 ExtraBold。
7. App 名「热量差日记」，包名暂定 `com.calorienote.app`。
8. 小鸭吉祥物先用静态插画加 Reanimated 弹跳 / 摇摆（选项 c），以后再换成 Lottie。
9. 动效强度：默认「可爱弹跳」档，设置里提供「标准 / 减少动效」，并跟随系统的减少动态效果设置。

---

## 3. 已完成的工作

- [x] 7 张设计稿已生成，并复制到 `docs/design/`
- [x] 实现计划已写好并获批，复制到 `docs/implementation_plan.md`
- [x] 用 `create-expo-app`（default 模板，**Expo SDK 58 / RN 0.88.2 / React 19.3 / TS 6.0**）生成脚手架，并移到仓库根目录；git 里有一个初始提交 `17df004 Initial commit`
- [x] `npm install` 完成
- [x] 已用 `npx expo install` 安装：`expo-sqlite`、`expo-image-picker`、`expo-image-manipulator`、`expo-secure-store`、`react-native-svg`、`@expo-google-fonts/zcool-kuaile`、`@expo-google-fonts/baloo-2`、`expo-file-system`、`expo-sharing`、`expo-document-picker`、`expo-notifications`、`expo-haptics`、`@shopify/react-native-skia`、`react-native-view-shot`、`expo-blur`
- [x] 已用 npm 安装：`zustand`、`dayjs`
- [x] 已安装 `jest-expo`、`jest`、`@types/jest`（**但装进了 dependencies，见第 5 节的待修问题**）
- [x] 模板自带：`expo-router`、`react-native-reanimated` 4.7、`react-native-gesture-handler` 3.3、`react-native-worklets`
- [x] `app.json` 里已经自动加上 `expo-sqlite`、`expo-secure-store`、`expo-sharing` 三个插件

**未提交**：`app.json`、`package.json`、`package-lock.json`、`docs/`、`HANDOFF.md`。

---

## 4. 接下来要做的（按顺序）

### M0 · 收尾脚手架（当前里程碑）
1. **修正依赖位置**：把 `jest`、`jest-expo`、`@types/jest` 从 `dependencies` 移到 `devDependencies`。
2. **改 `package.json`**：`name` 改成 `calorie-note`；加上 `"test": "jest"`，以及 `"jest": { "preset": "jest-expo" }`。
3. **改 `app.json`**：
   - `name: "热量差日记"`、`slug: "calorie-note"`、`scheme: "calorienote"`
   - `userInterfaceStyle: "light"`
   - splash 背景色改成 `#FDF7E2`；Android adaptiveIcon 背景色改成 `#FFD83B`
   - `ios.bundleIdentifier` 和 `android.package` 都设为 `com.calorienote.app`
   - `web.output` 从 `server` 改成 `single`（纯本地 App，用不到服务端渲染）
   - 加上 `expo-image-picker` 插件，写好相机和相册权限的中文说明
   - 加上 `expo-notifications` 插件
4. **删掉模板示例代码**：`src/app/explore.tsx`、`src/components/*` 下的模板组件、`src/constants/theme.ts`、`src/hooks/*`、`src/global.css`、`scripts/reset-project.js`、示例图片。**不要**运行 `npm run reset-project`，它会把文件挪到 `app-example`。
5. **建设计系统**：
   - `src/theme/tokens.ts`：颜色、字体、字号 token，代码见计划第 1 节
   - `src/theme/ThemeProvider.tsx`
   - `src/motion/springs.ts` 和基础动效组件：`Bouncy`、`RollingNumber`、`PopIn`
   - 基础 UI 组件：`PaperBackground`、`InkCard`、`KcalText`、`MealTag`、`EntryRow`、`PillButton`、`ChipGroup`
6. **建路由骨架**：
   - `src/app/_layout.tsx`：Stack，同时挂 `SQLiteProvider`、字体加载和 ThemeProvider
   - `src/app/(tabs)/_layout.tsx`：用 JS Tabs 加自定义 `tabBar`（4 个 Tab + 中间凸起的 ＋）
   - 再建 4 个 Tab 页、`day/[date].tsx`、`entry/new.tsx`（用 modal 方式打开）

### M1–M6
完全按 [docs/implementation_plan.md](docs/implementation_plan.md) 的「开发里程碑」做：

M1 数据库和热量计算 + 单测 → M2 记录页和 ＋ 记一笔 → M3 日历和单日报告 → M4 我的、BMR 历史、主题、备份、提醒 → M5 AI 识图和 AI 报告 → M6 招牌动效、真机验收、打包 APK。

**每完成一个里程碑都要停下来给用户看截图。**

---

## 5. 已核实的 SDK 58 API 要点（避免按旧版本的记忆写代码）

> [!IMPORTANT]
> AGENTS.md 明确要求：**不要相信训练数据里的 Expo 知识**，写代码前先查 SDK 58 的文档。在任意 docs.expo.dev 页面地址后面加 `.md` 就能拿到 Markdown 版本；也可以运行 `npx @expo/agent-cli docs:sync` 把文档同步到本地。

- **路由目录在 `src/app/`**，不是 `app/`。路径别名：`@/*` 对应 `./src/*`，`@/assets/*` 对应 `./assets/*`。
- **JS Tabs**：从 `expo-router/js-tabs` 导入，写法是 `import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'`（直接从 `expo-router` 导入 `Tabs` 已经废弃）。`Tabs` 支持 `tabBar={(props) => <MyTabBar {...props} />}`，屏幕选项里也有 `animation`。模板默认用的是 `NativeTabs`，这里要**换掉**，因为原生 Tab 栏做不出中间凸起的 ＋ 按钮和手绘风格。
- **expo-sqlite**：`<SQLiteProvider databaseName="calorie.db" onInit={migrate}>` 配合 `useSQLiteContext()`；常用方法 `execAsync`、`runAsync(sql, ...params)`、`getFirstAsync<T>`、`getAllAsync<T>`。迁移用 `PRAGMA user_version` 判断版本，官方文档就是这么写的。
- **expo-file-system**：新版是面向对象的 API，`import { File, Directory, Paths } from 'expo-file-system'`，例如 `new File(Paths.document, 'x.json')`、`file.write()`、`file.textSync()`。旧的 `FileSystem.writeAsStringAsync` 不要再用。
- **expo-image-manipulator**：`ImageManipulator.manipulate(uri).resize({ width: 1024 })`，然后 `.renderAsync()` 得到图片，再 `.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true })`。返回值里的 `base64` 可以直接拼成 data URI 发给视觉模型。
- **expo-image-picker**：`launchCameraAsync` 和 `launchImageLibraryAsync`，参数 `mediaTypes: ['images']`；用相机前先调用 `requestCameraPermissionsAsync()`。
- **Expo Go**：上面装的库都包含在 Expo Go 里（Skia、view-shot、sqlite 等），**不需要开发构建**。以后如果加了 Expo Go 不带的原生库（比如某些 Lottie 方案以外的库），就要改用 `npx expo run:android` 或 EAS 开发构建。
- 模板默认开启了 `experiments.reactCompiler` 和 `typedRoutes`，保留即可。
- **最终放弃 `@gorhom/bottom-sheet`**：不确定它和 Reanimated 4 / RN 0.88 是否兼容。底部弹层改用 Reanimated + Gesture Handler 自己写一个 `Sheet` 组件。计划里还写着这个库，以本文档为准。
- **Lottie 暂不安装**（吉祥物先走选项 c）。

下载好的文档缓存（只是本机临时文件，不在仓库里）：
`C:\Users\32600\.gemini\antigravity\brain\77c3c620-7ad4-4184-b524-610f9c79f5b5\scratch\docs\`
包含 sqlite、tabs、customtabs、stack、modals、fonts、jest、imagepicker、imagemanip、filesystem、securestore、notifications 这几页。

---

## 6. 环境

- Windows，PowerShell 5.1（不支持 `&&`，要用 `;`）
- Node v24.14.0、npm 11.9.0、Git 2.53、Java 25
- **没有** Flutter、Android Studio / Android 模拟器（没检测到），也没有 Xcode
- 推荐的验证方式：
  - 在手机上用 **Expo Go** 扫 `npx expo start` 的二维码
  - 或者用 `npx expo start --web` 在浏览器里看布局（expo-sqlite 在 web 上需要额外配置，见 sqlite 文档的 Web setup 一节）

### 常用命令
```powershell
npx expo install <pkg>   # 安装依赖一律用这个，会自动选和 SDK 兼容的版本
npx expo start           # 启动开发服务器
npx tsc --noEmit         # 类型检查
npx expo lint            # 代码检查
npx jest                 # 单元测试（需要先完成 M0 第 2 步的配置）
npx expo-doctor          # 诊断依赖和配置问题
```
AGENTS.md 要求：**每个任务完成前都必须跑过 lint 和类型检查**。

---

## 7. 已知风险和注意事项

- **共享元素转场**（日历格子展开成单日报告页）用的是 Reanimated 的实验功能。Android 上不稳定的话，就退回成「从点击位置放大打开」。
- **圆形扩散切换主题**需要 `captureScreen` 截图，再用 Skia 圆形遮罩做动画，务必在真机上测性能。
- **API Key** 只存在 SecureStore 里，**不能写进代码、日志或导出的备份文件**。
- **中文字体** ZCOOL KuaiLe 会让安装包增大几 MB。首屏要等字体加载完再隐藏启动页（`SplashScreen.preventAutoHideAsync()`，模板里已经有）。
- **日期**一律用本地日期字符串 `YYYY-MM-DD`，不要存 UTC 时间戳，否则跨零点的记录会算到错误的日期。
