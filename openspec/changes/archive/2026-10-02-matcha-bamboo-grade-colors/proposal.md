# Proposal

## Why

分数五档现在是酒红、珊瑚、天蓝、品牌绿、紫色拼在一起，饱和度不齐，优秀的紫色也和页面的青绿品牌跳。设计稿里已选定「抹茶 · 优秀用青竹」这一套，但只画在配色对照上，手机稿和小程序里的档次色还是旧的。

## What Changes

- **BREAKING** 学期档次的涂色改为设计稿「抹茶 · 优秀用青竹」：极差 `#C17C74`，不及格 `#D0A56A`，及格 `#6E98A0`，良好 `#4E947C`，优秀 `#7C9A48`。分布柱、个人分数条、分数数字、学生头像使用同一套实色；头像底用对应的浅色。
- 档次边界、档次名称、柱下区间、人数和演示数据不变。
- 品牌绿 `#0E8F7A` 继续用于按钮、选中标签、底栏和分数环，不因「良好」改成抹茶而被换掉。班级均分「40 分以下橙色」也不改。
- 设计稿 `designs/index.html` 里各屏的五档柱和档次涂色跟着换；配色对照板保留，方便和另外几套方案区分。

## Capabilities

### New Capabilities

- `score-grade`: 五档学期分数在分布图、个人条、数字和头像上使用同一套抹茶青竹配色。

### Modified Capabilities

- `teacher-portal`: 班级看板的个人分数色从「40 分以下橙色、否则绿色」改为五档抹茶青竹色，并与分布柱一致。
- `admin-portal`: 全校个人排行的分数色与班级看板使用同一套五档色，不再把 90 分以上和 40 分以上都涂成同一种绿。

## Impact

- 设计稿 `designs/index.html` 的档次柱和档次涂色。
- 小程序档次色：`miniprogram/app.wxss`、`miniprogram/styles/ui.wxss`，以及 `pages/parent/main`、`pages/teacher/main`、`pages/admin/main` 里复制的色板。`--brand`、`--coral` 仍被非档次界面使用，良好不能直接改 `--brand`。
- 未归档的 `score-grade-bands` 仍把优秀写成 violet、良好写成品牌绿。本变更只替换颜色，不改档次边界；归档时以本变更为准。
