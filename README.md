# 德育通

微信小程序：学生德育分数管理（云开发）。

## 文档与设计

| 内容 | 路径 |
|------|------|
| 产品需求文档（PRD） | [docs/德育分数小程序-需求文档.md](docs/德育分数小程序-需求文档.md) |
| 高保真设计稿（**唯一设计源**） | [designs/index.html](designs/index.html) |
| 静态设计图（由 HTML 截图导出） | [designs/mockups/](designs/mockups/) |

> `mockups/` 与 HTML 应对齐。改完 `designs/index.html` 后运行：`node designs/capture-mockups.js` 重新导出截图。

### 角色一览

- **管理员**：全校数据与排名看板
- **班主任**：上传花名册、加减分（必填事由）、本班看板
- **家长**：姓名+身份证绑定孩子（可多孩），查看分数与变动时间线

学生初始德育分 **60**。

## 微信登录

小程序通过 `deyuIdentity` 云函数识别当前微信账号，在云端保存最近选用的身份。首次登录选择身份，之后直接进入对应页面。可在「我的」或「设置」中切换身份。

1. 将 [envList.js](miniprogram/envList.js) 中的 `cloudEnvId` 设为小程序已关联的微信云开发环境。
2. 在云数据库中创建 `deyu_users` 集合，权限选择「仅管理端可读写」。部署 [deyuIdentity](cloudfunctions/deyuIdentity) 时选择云端安装依赖，通过小程序的 `wx.cloud.callFunction` 调用。
3. 家长身份默认开放。为账号开通班主任或管理员时，先让对方进入小程序，再核对对应的 `appid` 和 `openid`，在该账号记录的 `roles` 数组中添加 `teacher` 或 `admin`。移除授权后，该身份在下次登录或切换时失效。

学生、花名册和分数仍使用本地演示数据。 [微信小程序云开发接入文档](https://docs.cloudbase.net/quick-start/frameworks/wechat-miniprogram)
