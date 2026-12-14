# 热量差日记（Calorie Note）🐷

一款采用 **樱花粉纸张漫画风 + Google Noto 开源小猪动画** 的跨平台每日热量差记录 App（基于 **React Native + Expo SDK 58 + TypeScript**）。

## 核心功能

- **热量日历（Page 1）**：月度热量差总览（累计热量差、日均热量差、达标天数）、每日缺口/盈余一览、左右滑动切月、点击任意日期跳转当日报告。
- **单日热量报告（Page 1 子页）**：荧光笔高亮当日热量差、摄入/消耗对照（`BMR + 活动 TDEE`）、早/中/晚与加餐按时间顺序自动穿插排布（餐次小标签 < 菜品名 < 饱满大号热量值），支持补记与编辑历史日期。
- **今日热量记录（Page 2）**：今日热量差看板与弹簧进度条、每日 TDEE 快捷手势弹窗、长按单条记录弹出 Telegram 式快捷操作菜单、首次达成目标触发小猪撒花庆祝。
- **➕ 号记一笔 & AI 拍照识别**：QQ 空间发说说式轻量表单，支持拍照/相册选图，调用兼容 OpenAI 的多模态模型自动识别菜品名称与热量（支持多道菜合并或一键拆分），识别后随时手动微调。
- **AI 热量报告（Page 3）**：近 7 日 / 本月热量差手绘柱状图 + 戴眼镜小猪营养师扫描记录并给出结构化建议（本地缓存）。
- **我的与设置（Page 4）**：小猪头像与减脂目标、BMR 生效历史管理（修改仅影响今天及之后，不影响历史报告）、OpenAI 兼容多服务商配置（API Key 加密存于本机 SecureStore）、JSON 备份导出/导入与每日本地提醒。

## 本地运行与验收

```bash
# 安装依赖
npm install

# 启动开发服务器（用手机 Expo Go 扫码运行）
npx expo start

# 浏览器快速预览
npx expo start --web

# 类型检查 / 代码规范 / 单元测试
npx tsc --noEmit
npx expo lint
npx jest
```

## 打包 Android APK（EAS 云端构建）

```bash
npx eas-cli@latest build -p android --profile preview
```

## 文档与设计稿

- 实现计划：[docs/implementation_plan.md](docs/implementation_plan.md)
- 樱花粉小猪设计稿：[docs/design/pink/](docs/design/pink/)
