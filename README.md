# 摸鱼岛 · Payday Island

点顶栏图标设置薪资和工时。支持月薪、日薪和时薪，单位为元。按本机时间估算，切换「隐藏金额」后胶囊和卡片都不显示金额。工资以明文保存在本机插件存储，输入 0 可清除。

- 月薪按当月选择的工作日数平摊，未计算法定节假日、调休、税费、请假或加班。日薪按一天算，时薪按有效小时算。
- 午休从中午 12 点开始，超出班次则自动平移到班内。午休暂停累计。仅支持当天结束的班次。
- 发薪日超过当月天数时取月末。

## 安装

在 DeskGlaze 的插件中心搜索「摸鱼岛」并启用。启用官方灵动岛或兼容提供者后，会在岛上显示活动。管理和输入请用顶栏面板。插件不请求网络或额外权限，数据保存在本机。

也可从 [Releases](https://github.com/perfree/deskglaze-salary-island/releases) 下载 `salary-island-1.0.0.zip`，解压到 `%APPDATA%\DeskGlaze\plugins\salary-island\` 后重新载入插件。需要 DeskGlaze API 10 或更高版本。

![界面设计示意，实际样式取决于宿主和岛提供者](preview.jpg)

## English

Open the top bar to set monthly, daily or hourly pay in CNY. The estimate excludes lunch. It assumes a fixed same-day shift and the selected weekdays without holiday or tax adjustments. Monthly pay is divided by the number of scheduled workdays that month. Hide earnings masks both views. Settings are stored locally as plain text. Enter 0 to clear the amount.

Install from the DeskGlaze plugin store and enable it. Use the top bar panel for editing. An island provider is required for the island view. The preview illustrates the design. Layout varies by provider. Local storage only, no network access.

## 构建与测试 · Build and test

Node.js 22+

```sh
node --test
node tools/package.mjs v1.0.0
```

Windows QuickJS · `node tools/host.mjs path/to/deskglaze.exe`

MIT
