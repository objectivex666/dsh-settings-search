# dsh-settings-search

> 给 DSH（Cordis）设置面板加一个搜索框，输入关键词就跳到对应的设置页和设置项。

[![npm version](https://img.shields.io/npm/v/@objectivex666/dsh-settings-search)](https://www.npmjs.com/package/@objectivex666/dsh-settings-search)
[![license](https://img.shields.io/npm/l/@objectivex666/dsh-settings-search)](./LICENSE)
[![node](https://img.shields.io/node/v/@objectivex666/dsh-settings-search)](https://nodejs.org)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)
[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/objectivex666/dsh-settings-search)
[![dshbase 实测可装](https://dshbase.com/badges/dsh-settings-search-plugin.svg)](https://dshbase.com/zh/plugins/dsh-settings-search-plugin/)
[![dshfind](https://dshfind.com/api/card/objectivex666/dsh-settings-search?lang=zh)](https://dshfind.com/zh/plugins/objectivex666/dsh-settings-search?ref=badge)

**中文** · [English](./README.en.md)

## 功能特性

DSH 的设置项散落在各个分区和插件页里。想关掉某个开关，常常得先想起它在哪，再一页页翻过去。这个插件做两件事：把面板里每一页、每一行采成一份索引，再在面板上放一个搜索框。

### 搜索

- 搜索框有三种摆法：左侧栏、窗口顶栏、弹出搜索页。选过的样式记在当前浏览器里，换浏览器得重新选。
- 在设置面板里按 `Ctrl+F` 或 `⌘F` 直接聚焦搜索框（v1.10.0）。不需要就在「设置搜索」页关掉，关掉后 `Ctrl+F` 还给浏览器。
- 中文设置项可以用拼音找，首字母 `sz` 或全拼 `shezhi` 都行。`↑`/`↓` 选择，`Enter` 跳转，`Esc` 关闭，命中的字会高亮（v1.5.0）。
- 记不清名字就直接写「太亮了」「字太小」「忘记密码」，结果出现在「猜你想找」里（v1.6.0）。
- 选中结果会替你点开左侧对应的导航项。目标在页内标签里，就继续打开那个标签，再把目标行闪一下；目标在独立的「插件」面板上（0.3 起），会先关掉设置弹窗、切到那个面板，再打开对应标签或闪一下卡片。没有贡献标签的精简 profile 也能直接落到官方插件卡片；跳不过去时给出手动路径。

### 索引

- 索引收页面，也收页面里的选项：通用设置行；0.2 设置面板里插件页的标签（`settings.plugins.tab`）和「会话插件 / 全局插件」两个分组标题；0.3 独立「插件」面板上的标签（`plugins.tab`，例如插件市场、发现、连接器）与官方插件卡片（`plugins.item`）。面板标签和卡片直接按槽位注册项收录，不用先打开插件面板；卡片的说明文字与行号按 Plugin Manager 的 `data-plugin-item` 锚点配对，跳转时整张卡片高亮（v1.2.0 / v1.14.4）。结果带「页面 › 选项」的面包屑。
- 面板结果在路径旁标一个「面板」，选中前就知道这次会离开设置。0.3 起有些设置页（Shell、Agent Loop、子代理、联网搜索）只以插件卡片的形式出现，卡片里的具体字段要打开插件详情才看得到，索引里只有卡片标题。
- 索引存在本机浏览器里，只在首次安装，或者别的插件安装、更新、启用、停用时重建，也能在「设置搜索」页手动重建（v1.12.0）。
- 第一次打开设置面板时，插件自己把各分区走一遍，把分区里的选项读进索引，再回到你原来的分区。期间搜索框下面有提示，读完就消失；那些选项之后不用逐页打开也能搜到（v1.8.0）。
- 设置项新增、删除或改动时，结果列表跟着刷新。

### AI 联想

本地一条都没匹配到时才会走 AI：把搜索词交给配置好的 OpenAI 兼容接口、Anthropic 或本机 Ollama 模型，由它判断你想改什么。功能默认关闭，要先在「设置搜索」页打开，填好地址、模型名和 API Key（Ollama 不用 Key）。

- 「导入 DSH 模型配置」读取当前默认模型的 Base URL 与模型名（v1.9.0）。默认模型走内置 DeepSeek 路由、设置里没有地址时，导入的是 `https://api.deepseek.com/anthropic`。导入内容里没有 API Key，这是有意的。
- Ollama 的请求从浏览器直接发出，超时 120 秒。本地模型第一次加载可能慢，搜索中途取消会中止这次请求（v1.11.0）。

### 设置页

左侧导航多了「设置搜索」一页（v1.4.0）：显示当前版本，一键查 npm 上的最新版。有更新时给一条能直接复制执行的升级命令，命令里带着 profile 名和版本号。

「检查更新」旁边还有「查看更新说明」，拉取 GitHub Release 的内容就地显示，拉不到就打开 Release 页面（v1.7.1）。

### 日志

插件运行、搜索和 AI 请求的关键动作按天写进 `$DSH_HOME/logs/dsh-settings-search/settings-search-YYYY-MM-DD.log`，文件名带日期，一天一个。单个文件写到 100 MB 就同日换编号分片续写（`.1`、`.2`…）；整个日志目录上限 100 MB，超了删最旧的文件，正在写的那个不删。

「设置搜索」页可以查看日志、打开日志文件夹、复制、导出或清空，标题旁的计数是当天文件里的条目数（v1.13.0 / v1.7.0）。API Key 不会进日志。

第一次装好打开设置面板会弹一次引导，讲实时搜索、拼音与意图联想、AI 联想、点击即达、自带设置页和自动导入索引；关掉就不再出现，也没有手动重开的入口（v1.9.0）。

界面内置中英文两套文案，跟着 DSH 的本地化系统走，也可以继续加别的语言；样式全用 CSS 变量，亮暗主题也跟着 DSH。

## 安装（命令行）

它是个标准的 DSH profile bundle：装好就接进设置面板，不用改任何 DSH 配置文件。

下面的命令给命令行 profile 用。桌面端跑的是 `desktop` profile，由桌面应用自己管，命令行改不动；在桌面端装插件要走应用的插件管理页。

### 前置要求

- DSH：`package.json` 的 `engines.dsh` 声明为 `>=0.2.1-rc.2 <0.3.0-0 || ^0.3.0-rc.1`，也就是 `0.2.1-rc.2` 起的 0.2 线，加上 `0.3.0-rc.1` 起的 0.3 线。DSH 用同一个字段判断能不能加载本插件，dsh-market 也用它显示兼容范围；0.1 与 0.2.0 不在范围内，那些宿主会拒绝加载。当前在 **0.3.0-rc.5** 上逐项核对过（`npm run compat`，16/16）。
- Node.js 18 或更高，推荐 LTS。

### 通过 npm 安装（推荐）

```bash
dsh plugin --profile web add @objectivex666/dsh-settings-search
```

### 通过 GitHub 安装

```bash
dsh plugin --profile web add github:objectivex666/dsh-settings-search
```

### 本地源码安装（开发调试）

```bash
dsh plugin --profile web add /path/to/dsh-settings-search
```

装完重启 DSH（`dsh web`），打开设置面板就能看见搜索框。卸载跑 `dsh plugin --profile web remove @objectivex666/dsh-settings-search`。

> profile 不叫 `web` 的话，把命令里的 `--profile web` 换成实际名字。

## 它不做什么

- 索引放在本机浏览器里，换个浏览器要重新采集一遍。
- 导入模型配置不带 API Key，写日志也不记 API Key。
- 关掉搜索快捷键后，`Ctrl+F` 还给浏览器，插件不再拦截。

## 安全边界

日志接口和插件的其他接口一样，只对 DSH 自己的页面开放，不对外站。但页面里跑着所有插件的脚本，所以有两件事要说清楚：

- 这份日志是排查用的，不防篡改。任何同源脚本都能往里追加、或者把它清空，别拿它当审计证据。
- AI 的 API Key 存在当前标签页的 `sessionStorage` 里，刷新还在、关掉标签页就没了。同源脚本读得到它，DSH 插件本来也能执行任意宿主代码，所以这里不是隔离边界。
- 日志文件只对本机当前账户可读（POSIX 下目录 0700、文件 0600，旧安装会在下次写入时收紧）。日志会记录搜索词（截断到 50 字符），搜索框里粘贴的敏感内容也可能落盘；需要时用「清空日志」清掉。
- 日志接口只接受同源请求和 `application/json` 请求体，跨站请求与非 JSON 请求体会被拒绝；「打开日志文件夹」3 秒内只真正拉起一次，失败也不会在冷却期反复拉起。

## 手动接线（不通过命令行安装时）

不想用命令行，就把本包加进 profile 的依赖，声明成一个 bundle 层。`dsh plugin add` 做的就是这两件事。

```yaml
# 你的 profile 的 cordis.patch.yml（或通过 --patch 传入）
- insert:
    - id: settings-search
      name: '@objectivex666/dsh-settings-search'
```

包内自带 `cordis.patch.yml`，内容和上面一样，`dsh plugin add` 会自动应用。

## 本机 Ollama（v1.11.0）

在「设置搜索」页打开「AI 联想搜索」，接口类型选「Ollama（本机）」。要填的东西不多：

- Base URL：默认 `http://127.0.0.1:11434`，端口可以自己改。根地址、`/api`、`/api/chat`、`/v1` 都能识别。
- 模型名：点「获取模型」从服务返回的列表里挑，也可以手敲完整名字（带标签）。`ollama list` 能看本机有哪些。
- API Key：不用填，发往 Ollama 的请求不会带上原来那套云端密钥。

保存后点「测试接口」看看通不通。本地模型第一次加载可能比较慢，请求超时定在 120 秒，搜索中途取消会中止这次请求。

请求从浏览器直接发出，所以「本机」指浏览器所在的那台机器，不是 DSH 服务器。插件不安装、不启动 Ollama，也不下载模型，服务与模型要自己备好。

连不上先核对服务地址。浏览器报跨域时，把当前 DSH 页面的确切来源（例如 `http://127.0.0.1:3080`）加进 Ollama 的 `OLLAMA_ORIGINS`，重启 Ollama 再试，别图省事写通配符来源。Ollama 不在本机时，地址仍然要求 HTTPS。

## 包结构

```
lib/index.js        Host half（日志文件 + `/api/settings-search-log` 路由）
lib/client.js       Browser half（搜索框 UI，__ModuleLoader__ 格式）
icon.svg            插件页图标（导出为 `./icon`，插件行、卡片与详情页都用它）
locale/             插件页标题与简介（`meta.title` / `meta.description`，中英各一份）
cordis.patch.yml    组合补丁：插入 settings-search 插件行
scripts/check.mjs   结构自检（npm test）
scripts/ai.test.mjs AI 接口与设置索引回归测试（模拟请求，不运行模型）
scripts/log.test.mjs 宿主日志文件与路由回归测试（临时目录，不写用户目录）
scripts/version-range.mjs 宿主要求范围的 SemVer 求值（npm test 与 compat 共用）
scripts/range.test.mjs    宿主要求范围的求值回归测试
```

## 开发

```bash
npm test       # 结构检查及 Ollama / OpenAI / Anthropic 模拟接口回归测试
npm run compat # 针对本机已安装的 Harness 核对兼容性（服务名、Remote 描述符、slot 座位、主题令牌、路由、DeepSeek 常量、engines.dsh）
```

`npm run compat` 直接读本机安装包（默认自动查找，也能用 `--asar <app.asar>` 或 `DSH_ASAR=<app.asar>` 指定）。它检查的是插件依赖、但不属于任何 npm API 的那些接口，也会确认 `engines.dsh` 接受当前宿主。Harness 升级后先跑一遍，就知道哪些「非公开契约」变了。

> 历史说明。v1.1 及更早的版本里，仓库还带一个 `dsh-settings-search.js`（会话内 `cordis_define` 动态插件源）。它和正式包长期分头维护，两边越改越不像，v1.4.1 已经删掉。想参考动态插件的写法可以翻 git 历史，tag `v1.4.0` 里还在。

## 反馈与贡献

用着不对劲、想到什么功能，或者只是没搞明白怎么用，都可以开 [GitHub Issues](https://github.com/objectivex666/dsh-settings-search/issues) 说。想直接改代码也欢迎提 [Pull Request](https://github.com/objectivex666/dsh-settings-search/pulls)，动手前先看一眼[贡献指南](./CONTRIBUTING.md)，结构、代码约定、测试和发布流程都写在里面。

提 Issue 时把这些写全，定位和复现都快很多。

- 问题描述：期望发生什么，实际发生了什么。
- 复现步骤：一步步写清楚，包括输入的关键词和当时所在的设置页。
- 日志：「设置搜索」页的「日志」区块点「导出日志」，把最近的搜索与运行日志贴上来。API Key 不会被记录，可以放心发；控制台的报错也一并附上。
- 环境：DSH 版本、Node.js 版本、插件版本（设置页能看到）、系统和浏览器。
- 截图或录屏：界面上的问题，截图比文字描述清楚。

## 更新日志与发布

每次发版要同时更新 GitHub Release 和 git tag，正文双语，写清「新功能」与「修复」。

- 更新 [CHANGELOG.md](./CHANGELOG.md)（中文）和 [CHANGELOG.en.md](./CHANGELOG.en.md)（英文），两边各有「新功能」「修复」两节，英文对应 Features 与 Fixes。
- 把 `package.json` 的 `version` 和 `lib/client.js` 的 `PKG_VERSION` 一起改掉（`npm test` 会校验一致），功能列表里新加的版本标注也补上，然后按 `vX.Y.Z` 打 tag 推送。GitHub Actions 会发 npm（`npm-publish.yml`）并建一个双语 GitHub Release（`release.yml`）。
- 本地预览 release 正文：`node scripts/release.mjs --version <ver>`
- 打 tag 并发布：`node scripts/release.mjs --version <ver> --publish`（需要装好 `gh` CLI 并登录）

> 不带 `--publish` 时，脚本只校验并打印正文，不会创建 tag、推送或发布。
