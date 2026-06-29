# Class OCPet（班级神兽养成系统）交接文档

最后更新：2026-06-16  
当前应用版本：3.0.2  
项目路径：`C:\Users\Lenovo\Desktop\123\班级oc`  
技术栈：Electron + Vite + React + TypeScript + Tailwind CSS + Zustand + sql.js  
目标设备：Windows 10/11 教室一体机，触摸优先，离线本地数据

## 1. 项目一句话

Class OCPet 是一款把“班级积分管理”包装成“全班共养一只班宠”的桌面软件。老师在课堂上快速给学生加减分，学生的正向行为会让班宠获得经验、升级、进化，负向行为会降低健康度；班宠、仪式、音效和 AI 反馈共同构成一个更有温度的班级管理系统。

核心不是“排名惩罚”，而是“共同养成、正向强化、即时反馈、班级荣誉”。

## 2. 当前状态总览

已完成：

- Electron 桌面容器、透明桌宠窗口、系统托盘。
- sql.js 本地数据库、导入导出 JSON 备份、自动迁移。
- Excel 粘贴导入学生名单。
- 39 人左右班级的触摸友好学生网格、多选、整组选择。
- 18 个核心正向品质行为 + 14 个负向提醒行为，可在设置页编辑。
- 加分映射宠物 EXP，减分映射宠物 Health。
- 升级、进化、生病、治愈状态机。
- DeepSeek API 配置、AI 气泡、AI 日记、系统 Prompt 编辑。
- 今日记录、撤销上一步、课堂/课后模式、大屏锁定。
- 任务系统、小组管理、家校沟通摘要、数据健康检查。
- 仪式感场景：升级、奖励、生日、月度之星、今日挑战。
- 内置 6 套班宠预设，每套 3 阶段 x 4 状态，共 72 张状态图。
- 自定义素材拖拽上传，支持 PNG/JPG/GIF/MP4。
- 合成音效与自定义音效替换。
- 首页已改为班宠主舞台，学生、行为、任务按需展开。
- 今日全班挑战完成后使用集体口径仪式，并触发班宠 AI 鼓舞词。

最新打包结果：

- `release/班级神兽养成 Setup 3.0.2.exe`
- `release/win-unpacked/resources/pet-presets` 已包含 6 套预设，每套 12 张状态图。

## 3. v3.0.2 本轮修复和升级

本轮来自用户对首页拥挤、记录遮挡、奖励兑换路径和全班挑战仪式的直接反馈。重点是让班宠成为主视觉，并把课堂工具变成按需展开的工作面板。

### 3.1 首页信息架构重设计

文件：

- `src/components/MainLayout.tsx`
- `src/components/PetDisplay.tsx`
- `src/components/ScorePanel.tsx`
- `src/components/TaskQuickPanel.tsx`

变更：

- 首页主体从常驻三栏改为“班宠主舞台 + 底部工具坞 + 右侧抽屉”。
- 学生名单、行为指令、课堂任务默认收起，点击底部大按钮后展开。
- 班宠舞台更大，右侧保留经验、健康、奖励、大小和轻聊天区。
- `MainLayout` 主动加载学生数据，避免收起学生名单后顶部人数变成 0。

### 3.2 今日记录彻底浮在最上层

文件：

- `src/components/TodayRecordsPanel.tsx`

变更：

- 今日记录面板改用 `createPortal(..., document.body)` 渲染。
- 层级保持 `z-[10020]`，不再受首页抽屉或局部 stacking context 影响。
- 已验证：学生抽屉打开时再展开今日记录，记录面板仍在最上方。

### 3.3 首页直接兑换全班奖励

文件：

- `src/components/PetDisplay.tsx`

变更：

- 班宠状态栏里显示可兑换的全班奖励。
- 点击“兑换奖励”会直接标记奖励已兑换、写入 `reward_claim_logs`、刷新页面数据并播放兑换仪式。
- 兑换备注为 `首页快捷兑换`。

### 3.4 全班挑战仪式不再点个人名

文件：

- `src/components/StudentMotivationBar.tsx`
- `src/components/CeremonyOverlay.tsx`
- `src/components/RitualManager.tsx`

变更：

- 今日全班挑战完成时，仪式标题改为 `全班挑战完成`。
- 不再传入今日闪光学生名单。
- `CeremonyOverlay` 增加保护：只要仪式类型是 `challenge`，即使未来误传 `names`，也不会渲染个人名。

### 3.5 新增礼花彩带仪式

文件：

- `src/components/CeremonyOverlay.tsx`
- `src/index.css`
- `src/lib/soundEngine.ts`
- `electron/ipc/database.ts`
- `src/lib/browserPreviewApi.ts`

变更：

- 新增 `confetti` 仪式变体，包含轻量彩带/礼花动效。
- 新增 `ceremony_confetti` 合成音效。
- 今日全班挑战默认仪式从旧版掌声升级为礼花彩带。
- 增加一次性迁移 `challenge_confetti_default_migrated`：旧数据库第一次启动时，会把旧默认 `applause` 升级为 `confetti`；之后老师手动修改不会被反复覆盖。

### 3.6 班宠 AI 鼓舞词与击掌关闭

文件：

- `src/components/PetDisplay.tsx`
- `src/components/StudentMotivationBar.tsx`
- `src/lib/aiService.ts`

变更：

- 全班挑战完成后会派发 `pet-encouragement` 事件。
- 班宠舞台显示 `CLASS HIGH FIVE` 鼓舞气泡。
- 气泡先显示“整理高光”状态，再调用 `getAiResponse('classChallenge', data)`。
- AI Prompt 会带入挑战名称、目标、累计次数、近期高频正向行为和小组亮点，并明确要求不要提及个人姓名。
- 如果未启用 DeepSeek 或 API 不可用，使用本地生成的集体鼓舞文案兜底。
- 鼓舞气泡不会自动消失，必须点击 `🙌 击掌` 按钮后关闭。

### 3.7 版本与验证

- `package.json` 和 `package-lock.json` 更新到 `3.0.2`。
- 导出备份元信息更新到 `3.0.2`。
- 浏览器预览版本更新到 `3.0.2-preview`。
- 已通过 `npx tsc -p tsconfig.json --noEmit`。
- 已通过 `npx vite build`。
- 已通过 production preview 检查首页抽屉、今日记录层级、首页奖励兑换、全班挑战礼花仪式、AI 鼓舞气泡和击掌关闭。
- 已通过 `npm run build` 生成 `release/班级神兽养成 Setup 3.0.2.exe`。

## 4. v3.0.1 历史修复和升级

本轮来自用户对 3.0.0 的直接反馈，重点是视觉成熟度、课堂反馈节奏和预设素材完整性。

### 3.1 今日记录遮挡

文件：

- `src/components/TodayRecordsPanel.tsx`

变更：

- 将今日记录面板位置下移到 `top-[116px]`，避开顶部模式栏和操作栏。
- 层级提升到 `z-[10020]`。
- 监听 `class-data-refresh` 事件，打开时能跟随撤销、任务完成、挑战设置变化刷新。

注意：

- 不要再用低层级浮窗盖在顶部栏下方。
- 如果新增其他右侧浮窗，优先检查与今日记录、排行榜、仪式层的层级关系。

### 3.2 今日全班挑战升级

文件：

- `src/components/StudentMotivationBar.tsx`
- `src/components/RitualManager.tsx`
- `src/components/CeremonyOverlay.tsx`
- `src/lib/soundEngine.ts`
- `electron/ipc/database.ts`
- `src/lib/browserPreviewApi.ts`

变更：

- 挑战标题、目标数、单位、统计行为可自定义。
- 支持统计“所有正向行为”或某个指定正向行为。
- 预设 4 种挑战仪式：掌声、烟花、星雨、鼓点揭晓。
- 仪式含动效和合成声音。
- 达成挑战后可自动播放，也可设置为手动播放。
- `challenge_celebrated_signature` 防止同一天同一挑战重复自动播放。
- 仪式覆盖层提升到 `z-[10050]`，避免被其他浮层遮住。

相关 settings：

```text
challenge_title
challenge_target
challenge_unit
challenge_behavior
challenge_auto_ceremony
challenge_ceremony_variant
challenge_celebrated_signature
```

相关声音事件：

```text
ceremony_applause
ceremony_fireworks
ceremony_star_rain
ceremony_drumroll
```

### 3.3 今日挑战/今日闪光刷新不及时

文件：

- `src/components/StudentMotivationBar.tsx`
- `src/components/UndoToast.tsx`
- `src/stores/undoStore.ts`
- `src/components/TaskQuickPanel.tsx`
- `src/components/TodayRecordsPanel.tsx`

变更：

- `StudentMotivationBar` 轮询从 30 秒改为 8 秒。
- 撤销倒计时结束后派发 `class-data-refresh`，立即刷新今日挑战、今日闪光、今日记录。
- 真的点击撤销后也派发同一事件。
- 任务完成、挑战设置保存后也派发同一事件。

约定：

```ts
window.dispatchEvent(new CustomEvent('class-data-refresh', {
  detail: { reason: 'undo-expired' }
}))
```

以后任何会改变学生、积分、任务、宠物状态的入口，都建议派发这个事件。

### 3.4 桌宠拖动越变越大

文件：

- `electron/main.ts`
- `src/components/PetWindow.tsx`

变更：

- 桌宠窗口大小统一由 `getPetWindowSize(scale)` 计算。
- `pet_window_scale`、`pet_window_x`、`pet_window_y` 持久化到 settings。
- 拖动只保存坐标，不触发缩放。
- 拖动动画不再使用 `scale-105`，改成轻微透明反馈，避免视觉上“越拖越大”。
- 桌宠位置会 clamp 到当前屏幕可见范围，避免拖丢。

注意：

- 不要在桌宠拖拽态添加 transform scale。
- 修改桌宠窗口尺寸时，主进程和渲染进程必须使用同一套 scale 语义。

### 3.5 内置预设班宠真正支持阶段/状态

文件：

- `src/lib/petPresets.ts`
- `electron/ipc/files.ts`
- `scripts/generate_pet_preset_variants.py`
- `src/assets/pet-presets/**`

变更：

- 每套预设从单图升级为 12 图：

```text
src/assets/pet-presets/<preset-id>/egg-normal.png
src/assets/pet-presets/<preset-id>/egg-happy.png
src/assets/pet-presets/<preset-id>/egg-sick.png
src/assets/pet-presets/<preset-id>/egg-evolving.png
src/assets/pet-presets/<preset-id>/child-normal.png
...
src/assets/pet-presets/<preset-id>/adult-evolving.png
```

- `files:applyPetPreset` 会逐槽复制到用户数据目录：

```text
pet_preset_<preset-id>_<stage>_<state>.png
```

- 查找顺序：

1. 同阶段同状态。
2. 同阶段 normal。
3. 旧版单图 `<preset-id>.png`。

这样兼容旧预设，也支持新的完整预设包。

### 3.6 新增原创“怪萌潮玩”宠物

新增预设：

- id：`mischief-moon-monster`
- 名称：`月牙捣蛋兽`
- 风格：`怪萌潮玩`

说明：

- 用户希望有类似热门怪萌潮玩 IP 的方向。
- 当前素材是原创角色，使用不一致耳形、明亮拼色、毛绒质感和课堂安全表情，不复刻任何具体角色。
- 源图保存在 `src/assets/pet-presets/sources/mischief-moon-monster-source.png`。
- 12 张状态图由 `scripts/generate_pet_preset_variants.py` 生成。

### 3.7 版本与备份元信息

- `package.json` 和 `package-lock.json` 更新到 `3.0.1`。
- 导出备份元信息更新到 `3.0.1`。
- 浏览器预览版本更新到 `3.0.1-preview`。

## 5. 快速启动与验证

开发：

```powershell
npm run dev
```

仅前端预览：

```powershell
npx vite --host 127.0.0.1
```

类型检查：

```powershell
npx tsc -p tsconfig.json --noEmit
```

打包：

```powershell
npm run build
```

打包配置：

- `electron-builder.yml`
- `signAndEditExecutable: false` 是有意保留的，避免 Windows 环境里 rcedit 被安全软件拦截。
- `extraResources` 已包含 `src/assets/pet-presets`，不要删。

验证建议：

1. 打开主界面，给一个学生加分。
2. 等撤销倒计时结束，确认今日挑战/今日闪光立即刷新。
3. 打开今日记录，确认不遮挡顶部栏。
4. 打开设置页的“仪式”，修改今日挑战，预览 4 种仪式。
5. 打开设置页的“素材”，切换 6 套内置班宠，确认 12 个槽位都变成自定义图片。
6. 打开桌宠，拖动位置，确认不会越拖越大；调整大小后关闭重开，确认位置和大小持久化。
7. 打开浏览器预览检查 UI，不要只依赖代码想象。

## 6. 项目目录

```text
班级oc/
├── electron/
│   ├── main.ts                  主窗口、桌宠窗口、托盘、窗口位置/缩放
│   ├── preload.ts               安全桥接 API
│   └── ipc/
│       ├── database.ts          sql.js 初始化、迁移、种子数据、通用 DB IPC
│       ├── clipboard.ts         Excel 粘贴解析
│       ├── audio.ts             自定义音效保存/预览
│       └── files.ts             数据导入导出、宠物素材保存、预设套用
├── scripts/
│   └── generate_pet_preset_variants.py
├── src/
│   ├── assets/
│   │   └── pet-presets/         内置班宠预设，含完整 3x4 状态图
│   ├── components/              React 组件
│   ├── hooks/                   useSound
│   ├── lib/                     AI、声音、预览 Mock、本地文件工具
│   ├── stores/                  Zustand 状态
│   └── types/                   TS 类型
├── release/                     安装包输出
├── AGENTS.md                    项目目标与 roadmap
├── CLAUDE.md                    旧 agent 说明
├── HANDOVER.md                  当前交接文档
└── AGENT_PROGRESS.md            后续 agent 进度记录
```

## 7. 数据库与设置

数据库文件在用户目录：

```text
app.getPath('userData')/class-ocpet.db
```

注意：虽然实现用的是 sql.js，文件格式仍是 SQLite 数据库导出结果。

主要表：

```text
students
scoring_logs
pet_status
settings
behavior_cards
rewards
reward_claim_logs
asset_mappings
sound_assets
tasks
task_completions
diaries
```

非常重要：

- `students.id` 是内部自增主键。
- `students.student_id` 是学号字符串。
- `scoring_logs.student_id` 引用的是 `students.id`，不是学号。
- 排行榜、统计、今日闪光都应使用 SQL JOIN，不要用 `parseInt(student_id)` 匹配。

`settings` 是大量功能的事实来源。新增可持久化配置时优先走 settings：

```sql
INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)
```

现有数据库启动时会自动补默认 settings，因为 `database.ts` 每次 init 都会跑默认设置插入。

## 8. IPC 与前后端边界

渲染进程通过 `window.electronAPI` 访问主进程能力。类型在：

- `src/types/index.ts`

桥接在：

- `electron/preload.ts`

不要在 React 里直接读写本地文件路径。已有方案：

- 图片/视频：`files:readAsDataUrl` 转 data URL 后显示。
- 宠物素材保存：`files:saveAsset`。
- 内置预设套用：`files:applyPetPreset`。
- 数据库：`db:get`、`db:all`、`db:run`。

不要使用：

- `file://`
- 自定义 `local-file://`

这些在 Electron 安全策略和打包环境里容易不稳定。

## 9. 宠物状态与素材逻辑

阶段：

```text
egg    Lv.1-5
child  Lv.6-15
adult  Lv.16+
```

状态：

```text
normal
happy
sick
evolving
```

素材映射表：

```text
asset_mappings(stage, state, asset_type, asset_path, emoji_fallback)
```

asset_type：

```text
emoji
custom_image
custom_gif
custom_video
```

内置预设生成：

```powershell
python scripts\generate_pet_preset_variants.py
```

这个脚本会读取每套预设母版并重新生成 72 张状态图。新增预设时：

1. 把透明 PNG 母版放到 `src/assets/pet-presets/sources/`，或直接放根目录旧单图。
2. 在 `scripts/generate_pet_preset_variants.py` 的 `PRESETS` 里加 id、source、colors。
3. 跑脚本。
4. 在 `src/lib/petPresets.ts` 添加 import 和元数据。
5. 验证 `AssetSettings` 里能套用，且 12 个槽位不是同一张图。

## 10. UI/UX 风格原则

用户场景是老师站在一体机前，课堂正在进行。设计要帮助老师快、稳、少出错。

保留的风格方向：

- 温暖、明亮、低压力，有儿童友好感，但不要幼稚廉价。
- 使用清晰层级：主操作在第一屏，设置和统计收进课后模式。
- 大触控目标，按钮高度尽量不低于 44-48px。
- 避免 tiny cursor UI、密集小字、悬停才可发现的功能。
- 一体机上信息要可远距离扫描：标题短、状态条明显、反馈即时。
- 正向行为比负向行为更显眼。
- 减分语言要温和，尽量是“提醒”和“修复”。

布局注意：

- 不要把页面做成营销落地页，第一屏必须是可用工作台。
- 不要卡片套卡片。
- 浮层要检查 z-index：今日记录 `10020`，仪式 `10050`。
- 文本不要被按钮容器挤压，尤其是设置页预设卡。
- 修改 UI 后必须用真实浏览器预览，不要只看代码。

颜色与圆角：

- Tailwind token 在 `tailwind.config.ts`。
- 现有卡片圆角多为 8px。
- 避免全页面单一紫蓝/深蓝/米色/咖啡色主题。

## 11. 关键组件速查

```text
src/components/MainLayout.tsx            主界面
src/components/ModeLockBar.tsx           课堂/课后模式与大屏锁定
src/components/StudentMotivationBar.tsx  今日挑战/今日闪光/小组能量
src/components/PetDisplay.tsx            主界面班宠
src/components/PetWindow.tsx             透明桌宠窗口
src/components/StudentGrid.tsx           学生网格
src/components/ScorePanel.tsx            行为加减分
src/components/UndoToast.tsx             撤销倒计时
src/components/TodayRecordsPanel.tsx     今日记录
src/components/RitualManager.tsx         仪式设置和预览
src/components/CeremonyOverlay.tsx       全屏仪式
src/components/AssetSettings.tsx         素材管理
src/components/SoundSettings.tsx         音效管理
src/components/SettingsPage.tsx          设置页入口
```

## 12. 常见坑

### 11.1 sql.js API 不同于 better-sqlite3

不要写：

```ts
db.prepare(sql).all()
```

应使用：

```ts
const stmt = database.prepare(sql)
stmt.bind(params)
while (stmt.step()) {
  results.push(stmt.getAsObject())
}
stmt.free()
```

### 11.2 修改数据库后要保存

在主进程直接操作 DB 后必须调用：

```ts
saveDatabase()
```

否则重启后丢失。

### 11.3 中文输入框不要实时写 settings

实时 `onChange -> setSetting -> Zustand -> rerender` 曾导致中文输入法乱码。长文本或设置项应使用本地 state，点击保存后再写库。

### 11.4 桌宠窗口不要混用尺寸常量

桌宠大小必须统一走 `getPetWindowSize(scale)`。不要在 renderer 和 main 里各自写一个 base size。

### 11.5 撤销和刷新

任何改变积分/任务/今日统计的动作，完成后派发：

```ts
window.dispatchEvent(new CustomEvent('class-data-refresh', {
  detail: { reason: 'your-reason' }
}))
```

### 11.6 内置资源打包

新增内置资源后检查 `electron-builder.yml` 的 `extraResources`。当前宠物预设依赖：

```yaml
- from: src/assets/pet-presets
  to: pet-presets
```

## 13. 后续开发建议

高优先级：

- 用真实一体机或至少大屏浏览器做触摸验证。
- DeepSeek 真实 API 联调：确认 Base URL、模型名、错误提示和离线 fallback。
- 继续打磨素材质量，尤其是动效资产和音效资产。
- 给仪式增加“持续时间/是否显示学生名/是否全屏”的细粒度设置。
- 为数据导入导出增加备份恢复前预览，避免老师误覆盖。

中优先级：

- 增加班级周报 PDF/图片导出。
- 增加行为趋势图，但不要让课堂模式变复杂。
- 给预设班宠添加轻量动效，比如 CSS 呼吸、开心跳动、生病低头。
- 为挑战增加“连续天数”和“小组挑战”。
- 增加多班级配置，但必须先设计数据迁移。

低优先级：

- TTS 语音播报。
- 更多主题皮肤。
- 局域网备份目录自动同步。

## 14. 后续 AI Agent 工作规则

下一位 agent 开始前请先读：

1. `AGENTS.md`
2. `CLAUDE.md`
3. `HANDOVER.md`
4. `AGENT_PROGRESS.md`

每次改动前：

- 用 `rg` 找相关文件，不要凭记忆改。
- 不要删除用户本地数据、release 历史包、手工素材。
- 不要 `git reset --hard`。
- 如果工作树有未知改动，视为用户改动，先理解再协作。

每次完成后：

- 更新 `AGENT_PROGRESS.md`。
- 写清楚改了什么、验证了什么、还有什么风险。
- 若修改 roadmap，也同步更新 `AGENTS.md` 或 `CLAUDE.md` 的进度。
- 至少跑 `npx tsc -p tsconfig.json --noEmit`。
- UI 改动要跑浏览器预览或 Electron 实际验证。

## 15. 当前验证记录

2026-06-16 v3.0.2：

- 已通过 `npx tsc -p tsconfig.json --noEmit`。
- 已通过 `npx vite build`。
- 已在 production preview 中检查首页学生/行为/任务抽屉、今日记录层级、首页奖励兑换。
- 已在 production preview 中检查全班挑战完成仪式：覆盖层显示 `全班挑战完成`，出现礼花彩带，不显示个人姓名。
- 已在 production preview 中检查班宠 `CLASS HIGH FIVE` 鼓舞气泡：文案包含近期正向行为摘要，等待后不自动消失，点击 `击掌` 后关闭。
- 已通过 `npm run build` 生成 `release/班级神兽养成 Setup 3.0.2.exe`。

2026-06-16 v3.0.1：

- 已通过 `npx tsc -p tsconfig.json --noEmit`。
- 已抽查 `mischief-moon-monster` 和 `soft-cloud-fox` 的 3 阶段 x 4 状态拼图。
- 已通过 `npx vite build`。
- 已在 production preview 中检查主界面、今日记录、挑战仪式弹层、素材页预设卡布局。
- 已通过 `npm run build` 生成 `release/班级神兽养成 Setup 3.0.1.exe`。
- 已确认打包后的 `release/win-unpacked/resources/pet-presets` 内置资源完整。

## 16. 当前文件变更重点

本轮新增或重点修改：

```text
electron/ipc/database.ts
electron/ipc/files.ts
src/components/CeremonyOverlay.tsx
src/components/MainLayout.tsx
src/components/PetDisplay.tsx
src/components/RitualManager.tsx
src/components/ScorePanel.tsx
src/components/StudentMotivationBar.tsx
src/components/TodayRecordsPanel.tsx
src/index.css
src/lib/aiService.ts
src/lib/browserPreviewApi.ts
src/lib/soundEngine.ts
package.json
package-lock.json
AGENTS.md
CLAUDE.md
claude.md
AGENT_PROGRESS.md
HANDOVER.md
```

v3.0.1 历史新增或重点修改：

```text
electron/main.ts
electron/ipc/database.ts
electron/ipc/files.ts
src/components/CeremonyOverlay.tsx
src/components/PetWindow.tsx
src/components/RitualManager.tsx
src/components/StudentMotivationBar.tsx
src/components/TaskQuickPanel.tsx
src/components/TodayRecordsPanel.tsx
src/components/UndoToast.tsx
src/components/AssetSettings.tsx
src/lib/browserPreviewApi.ts
src/lib/petPresets.ts
src/lib/soundEngine.ts
src/stores/undoStore.ts
scripts/generate_pet_preset_variants.py
src/assets/pet-presets/**
package.json
package-lock.json
```

## 17. 交接结论

项目已经从“可用课堂积分工具”进入“有产品感的课堂养成系统”阶段。后续开发要继续围绕三个原则：

1. 老师课堂操作必须更快、更不容易误触。
2. 学生看到的反馈必须更温暖、更有参与感。
3. 本地离线和数据可恢复必须优先于炫技功能。
