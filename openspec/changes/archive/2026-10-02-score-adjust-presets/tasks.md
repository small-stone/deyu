# Tasks

## 1. Preset catalog and reason check

- [x] 1.1 Replace `reasonTags` in `miniprogram/data/demo-store.js` with `scorePresets.add` and `scorePresets.deduct`. Each item is `{ name, points }` with a positive `points`. Add order: 月内无迟到早退 2, 月内跑操全勤 2, 积极劳动 0.1, 文明宿舍 1. Deduct order: 跑操课间操缺勤 2, 迟到早退 1, 旷课 2, 集体活动缺席 2, 上课睡觉 1, 乱扔垃圾 2, 卫生不合格 1. In `adjustScore`, accept a trimmed reason that exactly matches any preset name; every other reason still needs at least 4 characters. Leave seeded `logs` unchanged. Verify with `node -e` that the two lists match that order and those points, `adjustScore` of 王小明 with reason 旷课 and delta -2 succeeds, reason 迟到 fails, reason 文明宿舍加分 with a positive delta succeeds, an empty reason fails, and log `l1` is still 课堂助人为乐.

## 2. Score form

- [x] 2.1 In `miniprogram/pages/teacher/score/index.wxml`, put the preset block between the add/deduct switch and 分值, then 事由, then the buttons. Label the block 加分事项 or 减分事项 from `mode`. Render only the current mode's presets as `name` plus `+` or `-` and the point text (`0.1` stays `0.1`, whole numbers have no `.0`). Verify the wxml order is switch, presets, 分值, 事由, and that it no longer contains 助人为乐, 值日优秀, 拾金不昧, 迟到, or 课堂违纪.
- [x] 2.2 In `miniprogram/pages/teacher/score/index.js`, load `scorePresets` for the current mode. Open with empty amount, empty reason, and no selected preset. `pickTag` writes the absolute points into amount and the preset name into reason, and a second tap replaces both. `setMode` clears the selection, amount, and reason. Submit still applies a positive amount as-is and a deduct amount as negative. Verify the file no longer assigns the sample reason 课堂助人为乐 or amount `3` on load, and that `pickTag` sets both `amount` and `reason`.
- [x] 2.3 Update S07 in `designs/index.html` and the F-T03 bullet in `docs/德育分数小程序-需求文档.md` to the add-mode layout: presets above 分值, the four add items with their points, empty amount and reason, and a note that a tap fills both fields while deduct mode shows only the deduct items. Verify those two files no longer list 助人为乐 as a score-adjust tag, and that S07 shows 积极劳动 before the amount.

## 3. Integration

- [x] 3.1 In the simulator, open 加减分 for 王小明. Confirm add mode shows the four add items above an empty amount, 减分 shows only the seven deduct items, tapping 积极劳动 fills 0.1 and 积极劳动, tapping 文明宿舍 replaces that with 1 and 文明宿舍, switching to 减分 clears both fields, and tapping 旷课 then confirming applies -2 with reason 旷课 and returns success.
