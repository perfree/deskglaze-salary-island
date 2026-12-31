# 摸鱼岛 · Payday Island

在「设置 → 插件 → 摸鱼岛」中填写月薪、日薪或时薪，设置上下班时间、午休分钟数、工作日和发薪日。也可以点击顶栏的「设置薪资和工时」直接前往。输入时间如 `08:30` 或 `1730`，用回车确认。每日工时由上下班时间扣除午休自动计算。时间或金额有误时，面板会提示修正。

金额单位为元。薪资以明文保存在本机设置中，输入 0 或留空可清除。「隐藏金额」仅遮住面板和灵动岛中的收入，设置页中仍能看到原值。首次升级会迁移旧设置。

- 月薪按当月选择的工作日数平摊，未计算法定节假日、调休、税费、请假或加班。日薪按一天算，时薪按有效小时算。
- 午休从中午 12 点开始，超出班次则自动平移到班内。午休暂停累计。仅支持当天结束的班次。
- 发薪日超过当月天数时取月末。

## 安装

本版暂时下架，等待宿主新增的展开页支持。支持 `island_expanded` 的宿主中，启用灵动岛后仅在展开时显示摘要和进入设置的按钮。DeskGlaze 0.3.0 及更早版本从顶栏打开。最低支持插件 API 10。

本地测试可把构建的 `salary-island-1.0.1.zip` 解压到 `%APPDATA%\DeskGlaze\plugins\salary-island\` 后重新载入。

![界面设计示意，实际样式取决于宿主和岛提供者](preview.jpg)

## English

Go to Settings → Plugins → Payday Island to set monthly, daily or hourly pay in CNY. The estimate excludes lunch. It assumes a fixed same-day shift and the selected weekdays without holiday or tax adjustments. Monthly pay is divided by the number of scheduled workdays that month. Hide earnings masks both views. Settings are stored locally as plain text. Enter 0 to clear the amount.

Distribution is paused pending expanded-only support. The top bar shortcut opens the settings page. The island page requires a newer host than DeskGlaze 0.3.0. An island provider is required for the island view. The preview illustrates the design. Layout varies by provider. Local storage only, no network access.

## 构建与测试 · Build and test

Node.js 22+

```sh
node --test
node tools/package.mjs v1.0.1
```

Windows QuickJS · `node tools/host.mjs path/to/deskglaze.exe`

MIT
