/**
 * dsh-settings-search — browser half.
 *
 * Registered as a DSH client module: the package's `dsh.client` declaration
 * makes the web app load this bundle (`/plugins/@objectivex666/dsh-settings-search/client.js`),
 * where `window.__ModuleLoader__.load({ id, factory })` registers the code
 * and the client kernel adopts the exported `{ apply, inject }` as the
 * plugin's browser half.
 *
 * Behavior:
 * - embeds a live search box at the top of the settings panel's left
 *   navigation (`settings.header`, priority -1);
 * - indexes every settings PAGE (`settings.section`);
 * - deep-indexes specific OPTIONS inside pages from machine-readable inner
 *   slots (`settings.general.item`, the 0.2 inventory tabs
 *   `settings.plugins.tab`, and DSH 0.3's standalone Plugins panel seats
 *   `plugins.tab` / `plugins.item`) — occupants that draw their own labels are
 *   read back from the rendered DOM via their `[data-slot]` anchors;
 * - results show a breadcrumb path (页面 › 选项);
 * - selecting a result really navigates: settings results click the matching
 *   left-nav button (then the matching tab button) and flash the target row;
 *   results on the standalone Plugins panel close the settings modal, select
 *   that panel, open the contributed tab or flash the card, and fall back to a
 *   breadcrumb hint when no DOM target exists.
 *
 * Sections in this single factory closure are marked with banner comments
 * (`Log transport`, `AI configuration`, `Settings index`, …) so the file can
 * be navigated without a build step or module split.
 */
window.__ModuleLoader__.load({
  id: '@objectivex666/dsh-settings-search',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')

    const NS = 'settings-search-v5'
    /** Single source of truth is package.json — scripts/check.mjs asserts this matches. */
    const PKG_VERSION = '1.14.4'
    const NPM_NAME = '@objectivex666/dsh-settings-search'
    const REPO_URL = 'https://github.com/objectivex666/dsh-settings-search'
    const ISSUES_URL = 'https://github.com/objectivex666/dsh-settings-search/issues/new/choose'
    const zh = {
      title: '设置',
      placeholder: '搜索设置…',
      searchBtn: '搜索',
      close: '关闭',
      styleTitle: '搜索框样式',
      styleHint: '选择搜索入口的展示方式，选好的会记在本机浏览器里。',
      styleClassic: '经典侧栏',
      styleTop: '窗口顶栏',
      stylePage: '弹出搜索页',
      openSearch: '打开搜索',
      shortcutTitle: 'Ctrl+F / ⌘F 快捷键',
      shortcutHint: '在设置面板内按 Ctrl+F 或 ⌘F，焦点落到搜索框；关掉以后 Ctrl+F 还是浏览器自己的查找。',
      indexTitle: '设置索引',
      indexDesc: '索引保存在本机浏览器；只在首次安装或更新其它插件后重建，也可以手动重建。',
      indexRebuild: '手动重建索引',
      indexRebuilding: '正在重建索引…',
      indexDone: '索引已重建 ✓',
      indexFailed: '重建索引失败：{reason}',
      warming: '正在导入各分区选项…',
      empty: '没有匹配的设置',
      pages: '设置页',
      options: '选项',
      guess: '猜你想找',
      page: '页面',
      option: '选项',
      panelTag: '面板',
      pageSearchTitle: '搜索结果',
      jumpFail: '未能自动跳转，请手动打开：{path}',
      updn: '设置搜索',
      updDesc: '设置面板顶部的搜索框由本插件提供。这里可以查版本、看有没有更新。',
      updCurrent: '当前版本',
      updLatestKnown: 'npm 最新版',
      updCheck: '检查更新',
      updChecking: '正在检查…',
      updNewest: '已是最新版本 ✓',
      updFound: '发现新版本 {ver}，可执行以下命令更新后重启 DSH：',
      updErr: '检查失败（网络或注册表不可达），请稍后重试。',
      updCopy: '复制命令',
      updCopied: '已复制 ✓',
      updCopyFail: '复制失败，请长按上方命令手动复制。',
      updCLI: 'DSH CLI',
      updNpx: 'npx',
      updRelease: '查看 release notes',
      updReleaseNotes: '查看更新说明',
      updRepo: 'GitHub 仓库',
      updFetchingNotes: '正在获取…',
      updRestart: '更新完成后重启 DSH，新版本才会生效。',
      aiSearch: 'AI 联想搜索',
      aiDesc: '没有直接匹配时，把搜索词交给你配置的模型（OpenAI 兼容、Anthropic 或本机 Ollama），让它猜你想找哪个设置。',
      aiPrivacy: 'AI 请求会发送到你配置的模型服务；API Key 仅保存在本机浏览器。',
      aiOn: '已开启',
      aiOff: '已关闭',
      aiThinking: '正在用 AI 理解搜索意图…',
      aiUnavailable: 'AI 联想暂不可用',
      aiNeedConfig: '请先在「设置搜索」页配置 Base URL、模型名与 API Key（Ollama 无需密钥）。',
      aiProvider: '接口类型',
      aiOpenAI: 'OpenAI 兼容',
      aiAnthropic: 'Anthropic',
      aiOllama: 'Ollama（本机）',
      aiBaseUrl: 'Base URL',
      aiBaseUrlHint: '仅支持 http(s) 地址；非本机地址必须使用 https，以免泄露 API Key。',
      aiModel: '模型名',
      aiModelHint: '从接口返回的模型中选择，或手动输入完整模型名。',
      aiModelsLoad: '获取模型',
      aiModelsLoading: '获取中…',
      aiModelsLoaded: '已获取 {count} 个模型，可直接选择。',
      aiModelsEmpty: '服务未返回模型，可手动输入。',
      aiModelsFail: '获取模型失败：{hint}{detail}',
      aiModelsNeedConfig: '先填写有效接口地址；云端接口还需 API Key。',
      aiApiKey: 'API Key',
      aiDshImport: '导入 DSH 模型配置',
      aiDshImporting: '正在导入…',
      aiDshImportOk: '已导入 Base URL 与模型名；API Key 未改动 ✓',
      aiDshImportFail: '导入失败：{reason}',
      aiDshImportEmpty: '未找到 DSH 当前默认模型配置',
      aiDshImportBuiltin: '已导入 DeepSeek 内置地址与模型名；API Key 未改动，插件内使用需填写自己的 DeepSeek API Key',
      aiDshImportApi: '当前 DSH 版本未提供模型配置接口（remote.settings）',
      aiDshImportNoBaseUrl: '默认模型「{model}」在 DSH 设置中没有可导入的 Base URL',
      aiConfigSave: '保存配置',
      aiConfigSaved: '已保存 ✓',
      aiClear: '清除配置',
      aiClearTitle: '清除 API 配置',
      aiClearConfirm: '确定要清除 Base URL、模型名与 API Key 吗？此操作不可撤销。',
      aiClearYes: '确认清除',
      aiTest: '测试接口',
      aiTesting: '测试中…',
      aiTestOk: '连接成功 ✓',
      aiTestFail: '连接失败',
      aiTestErrAuth: '认证失败，请检查 API Key 是否正确',
      aiTestErrForbidden: '无权限，请检查 API Key 是否被允许使用该模型',
      aiTestErrNotFound: '接口地址或模型名不存在，请检查 Base URL 与模型名',
      aiTestErrRateLimit: '请求过于频繁或额度不足，请稍后重试或检查套餐',
      aiTestErrBadRequest: '请求参数错误，请检查模型名与接口类型是否匹配',
      aiTestErrServer: '服务端错误，请稍后重试或检查服务状态',
      aiTestErrTimeout: '连接超时，请检查网络与 Base URL 是否可达',
      aiTestErrNetwork: '无法连接，请检查网络或 Base URL',
      aiTestErrBadResponse: '响应格式异常，请确认接口类型与服务兼容',
      aiTestErrHttp: '请求失败（HTTP 状态码错误），请检查地址与配置',
      aiTestErrUnsafeUrl: '接口地址不安全：仅支持 http(s)，非本机必须为 https，且不可包含账号密码',
      aiOllamaErrNetwork: '无法连接 Ollama，请确认本机服务已启动、地址可达，且 OLLAMA_ORIGINS 允许当前 DSH 页面来源',
      aiOllamaErrForbidden: 'Ollama 拒绝访问，请检查 OLLAMA_ORIGINS 是否允许当前 DSH 页面来源',
      aiOllamaErrTimeout: 'Ollama 响应超时，请检查本机服务及模型加载状态',
      logTitle: '日志',
      logCountHint: '磁盘日志文件中的条目数',
      logDesc: '记录插件运行、搜索与 AI 请求的关键动作，排查问题时用得到；日志按天写进 DSH 的日志文件夹，文件名带日期。',
      logEmpty: '暂无日志',
      logExport: '导出日志',
      logView: '查看日志',
      logOpenDir: '打开日志文件夹',
      logOpenOk: '已在文件管理器中打开日志文件夹 ✓',
      logOpenFail: '打开日志文件夹失败',
      logIssues: '反馈问题',
      logCopy: '复制日志',
      logCopied: '已复制 ✓',
      logCopyFail: '复制失败，请稍后重试。',
      logClear: '清空日志',
      logCleared: '已清空',
      logConfirmTitle: '清空日志',
      logConfirm: '确定要清空全部日志吗？磁盘上的日志文件也会一并清空。',
      logConfirmYes: '确认清空',
      logConfirmCancel: '取消',
      logExportFail: '导出失败，请重试。',
      logViewerTitle: '运行日志',
      logViewerRefresh: '刷新',
      logViewerLoading: '正在读取…',
      logViewerCopy: '复制',
      logViewerCopied: '已复制 ✓',
      logViewerClose: '关闭',
      logViewerEmpty: '暂无日志。',
      logViewerFile: '文件：{file}',
      logViewerMemory: '宿主日志通道不可用，这里显示本次会话的记录，重启后不再保留。',
      logViewerTruncated: '仅显示文件末尾部分，更早的内容请打开日志文件夹查看。',
      wlTitle: '欢迎使用设置搜索',
      wlSubtitle: '在 DSH 设置面板里直接搜设置：输入关键词，跳到对应的页面和选项。',
      wlFeature1Title: '实时搜索',
      wlFeature1Desc: '支持经典侧栏、窗口顶栏与弹出搜索页；输入关键词即可过滤设置。',
      wlFeature2Title: '拼音与意图联想',
      wlFeature2Desc: '输入拼音首字母（如 sz）或直接描述需求（如「太亮」），也能联想设置项。',
      wlFeature3Title: 'AI 联想（可选）',
      wlFeature3Desc: '没有本地匹配时，可用你配置的模型理解意图并推荐设置项。',
      wlFeature4Title: '点击即达',
      wlFeature4Desc: '选中结果会自动跳到对应设置页；目标在「插件」面板上时先关掉设置再切过去，并高亮闪烁目标选项。',
      wlFeature5Title: '自带设置页',
      wlFeature5Desc: '左侧导航的「设置搜索」页可检查更新、查看说明与导出日志。',
      wlStart: '开始使用',
      wlOpenPanel: '打开设置搜索页',
      wlFeature6Title: '自动导入索引',
      wlFeature6Desc: '首次打开时自动走一遍各设置分区，把分区里的选项一起收进索引，不用逐页打开也能搜到。',
    }
    const en = {
      title: 'Settings',
      placeholder: 'Search settings…',
      searchBtn: 'Search',
      close: 'Close',
      styleTitle: 'Search style',
      styleHint: 'Choose how the search entry is displayed; the choice is kept in this browser.',
      styleClassic: 'Classic sidebar',
      styleTop: 'Top bar',
      stylePage: 'Popup page',
      openSearch: 'Open search',
      shortcutTitle: 'Ctrl+F / ⌘F shortcut',
      shortcutHint: 'Focus the search box with Ctrl+F or ⌘F inside the settings panel. Turn it off and Ctrl+F goes back to the browser\'s own find.',
      warming: 'Importing section options…',
      indexTitle: 'Settings index',
      indexDesc: 'The index is stored locally; it rebuilds only after another plugin is installed or updated. You can also rebuild it manually.',
      indexRebuild: 'Rebuild index',
      indexRebuilding: 'Rebuilding…',
      indexDone: 'Index rebuilt ✓',
      indexFailed: 'Index rebuild failed: {reason}',
      empty: 'No matching settings',
      pages: 'Settings pages',
      options: 'Options',
      guess: 'You may want',
      page: 'Page',
      option: 'Option',
      panelTag: 'Panel',
      pageSearchTitle: 'Search results',
      jumpFail: 'Could not navigate automatically. Open it here: {path}',
      updn: 'Settings Search',
      updDesc: "The search box at the top of the settings panel comes from this plugin. Check the version and any update here.",
      updCurrent: 'Current version',
      updLatestKnown: 'npm latest',
      updCheck: 'Check for updates',
      updChecking: 'Checking…',
      updNewest: 'You are on the latest version ✓',
      updFound: 'Version {ver} available. Run the command below, then restart DSH:',
      updErr: 'Check failed (network or registry unreachable). Try again later.',
      updCopy: 'Copy command',
      updCopied: 'Copied ✓',
      updCopyFail: 'Copy failed. Long-press the command above.',
      updCLI: 'DSH CLI',
      updNpx: 'npx',
      updRelease: 'View release notes',
      updReleaseNotes: 'View changelog',
      updRepo: 'GitHub repository',
      updFetchingNotes: 'Fetching…',
      updRestart: 'Restart DSH after updating for the new version to take effect.',
      aiSearch: 'AI-assisted search',
      aiDesc: 'When no direct match exists, your own model (OpenAI-compatible, Anthropic, or local Ollama) understands your goal and suggests settings.',
      aiPrivacy: 'AI requests are sent to the model service you configure; the API key stays only in your browser.',
      aiOn: 'On',
      aiOff: 'Off',
      aiThinking: 'Understanding your intent with AI…',
      aiUnavailable: 'AI suggestions are unavailable',
      aiNeedConfig: 'Configure Base URL, model, and API key in the Settings Search panel first (Ollama needs no key).',
      aiProvider: 'API type',
      aiOpenAI: 'OpenAI-compatible',
      aiAnthropic: 'Anthropic',
      aiOllama: 'Ollama (local)',
      aiBaseUrl: 'Base URL',
      aiBaseUrlHint: 'Only http(s) URLs are allowed; remote hosts must use https to avoid exposing your API key.',
      aiModel: 'Model',
      aiModelHint: 'Choose a model returned by the API, or enter a complete model name.',
      aiModelsLoad: 'Get models',
      aiModelsLoading: 'Loading…',
      aiModelsLoaded: 'Loaded {count} models; choose one below.',
      aiModelsEmpty: 'The service returned no models; enter one manually.',
      aiModelsFail: 'Failed to load models: {hint}{detail}',
      aiModelsNeedConfig: 'Enter a valid base URL first; cloud APIs also need an API key.',
      aiApiKey: 'API Key',
      aiDshImport: 'Import DSH model config',
      aiDshImporting: 'Importing…',
      aiDshImportOk: 'Imported Base URL and model; API key unchanged ✓',
      aiDshImportFail: 'Import failed: {reason}',
      aiDshImportEmpty: 'No current DSH default model config found',
      aiDshImportBuiltin: 'Imported the built-in DeepSeek address and model; the API key is unchanged, so fill in your own DeepSeek key to use it here',
      aiDshImportApi: 'This DSH build exposes no model config API (remote.settings)',
      aiDshImportNoBaseUrl: 'The default model "{model}" has no Base URL in DSH settings to import',
      aiConfigSave: 'Save config',
      aiConfigSaved: 'Saved ✓',
      aiClear: 'Clear config',
      aiClearTitle: 'Clear API config',
      aiClearConfirm: 'Clear Base URL, model, and API key? This cannot be undone.',
      aiClearYes: 'Clear config',
      aiTest: 'Test API',
      aiTesting: 'Testing…',
      aiTestOk: 'Connection OK ✓',
      aiTestFail: 'Connection failed',
      aiTestErrAuth: 'Auth failed: check that your API key is correct',
      aiTestErrForbidden: 'Forbidden: check that the API key is allowed to use this model',
      aiTestErrNotFound: 'Not found: check the Base URL and model name',
      aiTestErrRateLimit: 'Rate limited or quota exceeded: try again later or check your plan',
      aiTestErrBadRequest: 'Bad request: check the model name and API type',
      aiTestErrServer: 'Server error: try again later or check the service status',
      aiTestErrTimeout: 'Timed out: check the network and whether the Base URL is reachable',
      aiTestErrNetwork: 'Cannot connect: check the network or Base URL',
      aiTestErrBadResponse: 'Unexpected response: confirm the API type matches the service',
      aiTestErrHttp: 'Request failed (HTTP status error): check the URL and config',
      aiTestErrUnsafeUrl: 'Unsafe URL: only http(s) is allowed, remote hosts must use https, and embedded credentials are not permitted',
      aiOllamaErrNetwork: 'Cannot connect to Ollama. Check that the local service is running, the URL is reachable, and OLLAMA_ORIGINS allows this DSH page origin',
      aiOllamaErrForbidden: 'Ollama denied access. Check that OLLAMA_ORIGINS allows this DSH page origin',
      aiOllamaErrTimeout: 'Ollama timed out. Check the local service and model loading status',
      logTitle: 'Logs',
      logCountHint: 'Entries in the log file on disk',
      logDesc: 'Records key plugin actions, searches, and AI requests for troubleshooting: one dated file per day lands in DSH\u2019s log folder.',
      logEmpty: 'No logs yet',
      logExport: 'Export logs',
      logView: 'View logs',
      logOpenDir: 'Open log folder',
      logOpenOk: 'Log folder opened in your file manager ✓',
      logOpenFail: 'Could not open the log folder',
      logIssues: 'Report issue',
      logCopy: 'Copy logs',
      logCopied: 'Copied ✓',
      logCopyFail: 'Copy failed. Please try again.',
      logClear: 'Clear logs',
      logCleared: 'Cleared',
      logConfirmTitle: 'Clear logs',
      logConfirm: 'Clear all logs? The log file on disk is truncated as well.',
      logConfirmYes: 'Clear logs',
      logConfirmCancel: 'Cancel',
      logExportFail: 'Export failed. Please try again.',
      logViewerTitle: 'Run log',
      logViewerRefresh: 'Refresh',
      logViewerLoading: 'Loading…',
      logViewerCopy: 'Copy',
      logViewerCopied: 'Copied ✓',
      logViewerClose: 'Close',
      logViewerEmpty: 'No logs yet.',
      logViewerFile: 'File: {file}',
      logViewerMemory: 'The host log channel is unavailable, so this shows the current session only; it is not kept after a reload.',
      logViewerTruncated: 'Showing the end of the file only. Open the log folder for earlier lines.',
      wlTitle: 'Welcome to Settings Search',
      wlSubtitle: 'Search the DSH settings panel: type a keyword and jump to the matching page or option.',
      wlFeature1Title: 'Instant search',
      wlFeature1Desc: 'Choose classic sidebar, top bar, or popup search page; typing filters settings.',
      wlFeature2Title: 'Pinyin & intent hints',
      wlFeature2Desc: 'Type pinyin initials (e.g. sz) or describe what you want to do to find settings.',
      wlFeature3Title: 'AI hints (optional)',
      wlFeature3Desc: 'When no local match exists, your own model can understand the intent and suggest settings.',
      wlFeature4Title: 'Click to navigate',
      wlFeature4Desc: 'A result opens its settings page, or closes Settings and switches to the Plugins panel, then flashes the target option.',
      wlFeature5Title: 'Built-in panel',
      wlFeature5Desc: 'The Settings Search page in the sidebar checks updates, shows notes, and exports logs.',
      wlStart: 'Get started',
      wlOpenPanel: 'Open Settings Search panel',
      wlFeature6Title: 'Auto-index',
      wlFeature6Desc: 'On first open it walks every settings section once and adds the options it finds, so they are searchable without opening each page.',
    }

    /**
     * Inner-row slots that represent specific options inside one page.
     *
     * `parent` seats live inside a settings page and are reached by the
     * settings navigation. `panel` seats live on a standalone main panel that
     * DSH 0.3 moved the Plugins page to (`plugins.tab` contributed tabs such as
     * Discover, `plugins.item` official plugin cards), so their breadcrumb is
     * the panel's sidebar label and reaching them closes the settings modal
     * first.
     *
     * DSH 0.2 kept an inventory section inside Settings whose tabs were the
     * `settings.plugins.tab` seat; 0.3 removed that section, so that seat
     * simply stays empty there.
     */
    const DEEP_SLOTS = [
      { slot: 'settings.general.item', parent: 'general' },
      { slot: 'settings.plugins.tab', parent: 'plugins' },
      { slot: 'plugins.tab', panel: 'plugins', tab: true },
      { slot: 'plugins.item', panel: 'plugins' },
    ]

    /**
     * Compact zh→pinyin table (tone-less) for association search. Covers
     * characters common in settings UI labels; anything outside the table
     * simply falls back to plain substring matching. Entries: 字pinyin.
     */
    const PINYIN_TABLE = `
      设she 置zhi 通tong 用yong 插cha 件jian 搜sou 索suo 外wai 观guan 语yu 言yan
      声sheng 音yin 知zhi 账zhang 户hu 安an 全quan 网wang 络luo 存cun 储chu 关guan
      于yu 主zhu 题ti 字zi 体ti 显xian 示shi 隐yin 私si 帮bang 助zhu 反fan 馈kui
      更geng 新xin 版ban 本ben 深shen 度du 思si 考kao 模mo 式shi 对dui 话hua 上shang
      下xia 文wen 记ji 忆yi 提ti 词ci 快kuai 捷jie 键jian 界jie 面mian 颜yan 色se
      背bei 景jing 号hao 密mi 数shu 据ju 同tong 步bu 备bei 份fen 导dao 出chu 入ru
      重chong 清qing 除chu 登deng 录lu 销xiao 码ma 邮you 箱xiang 手shou 机ji 绑bang
      定ding 验yan 证zheng 会hui 员yuan 订ding 阅yue 支zhi 付fu 单dan 发fa 票piao
      应ying 权quan 限xian 推tui 荐jian 个ge 性xing 化hua 高gao 级ji 基ji 选xuan
      项xiang 开kai 启qi 禁jin 自zi 动dong 默mo 认ren 义yi 夹jia 径jing 载zai 传chuan
      享xiang 制zhi 粘nian 贴tie 剪jian 切qie 撤che 复fu 保bao 打da 加jia 编bian 辑ji
      查cha 看kan 排pai 序xu 筛shai 刷shua 速su 质zhi 量liang 大da 小xiao 位wei 时shi
      间jian 日ri 期qi 区qu 格ge 符fu 换huan 行hang 缩suo 进jin 空kong 电dian 池chi
      亮liang 滚gun 桌zhuo 免mian 扰rao 屏ping 幕mu 源yuan 节jie 眠mian 器qi 目mu
      标biao 签qian 窗chuang 口kou 工gong 具ju 栏lan 菜cai 群qun 频pin 道dao 乐yue
      图tu 片pian 相xiang 册ce 拍pai 照zhao 头tou 麦mai 克ke 风feng 蓝lan 牙ya 连lian
      接jie 印yin 扫sao 描miao 感gan 智zhi 能neng 家jia 居ju 灯deng 光guang 温wen
      湿shi 门men 锁suo 帘lian 场chang 情qing 人ren 朋peng 友you 客ke 厅ting 房fang
      厨chu 卫wei 生sheng 书shu 阳yang 台tai 车che 库ku 园yuan 院yuan 坪ping 树shu
      木mu 草cao 增zeng 删shan 改gai 移yi 停ting 运yun 行xing 测ce 境jing 渠qu 官guan
      方fang 正zheng 内nei 公gong 有you 效xiao 失shi 败bai 成cheng 功gong 完wan 毕bi
      中zhong 英ying 韩han 法fa 德de 西xi 俄e 翻fan 译yi 简jian 繁fan 历li 史shi 聊liao
      天tian 消xiao 息xi 醒xing 静jing 震zhen 红hong 点dian 角jiao 未wei 读du 部bu
      为wei 已yi 好 hao 坏huai 多duo 少shao
      太tai 刺ci 眼yan 夜ye 暗an 护hu 不bu 调tiao 吵chao 没mei 勿wu 想xiang 被bei 忘wang
      资zi 料liao 解jie 垃la 圾ji 占zhan 缓huan 卡ka 顿dun 慢man 断duan 代dai 理li 别bie
      闭bi 省sheng 耗hao 耐nai 注zhu 退tui 款kuan 到dao 取qu 回hui 送song 按an 短duan
      长chang 收shou 我wo 了le 足zu 烦fan 像xiang 住zhu
    `
    const PINYIN = new Map(
      PINYIN_TABLE.split(/\s+/).filter(Boolean).map((pair) => [pair[0], pair.slice(1)])
    )
    const CJK_RE = /[\u4e00-\u9fff]/
    const ALNUM_RE = /[a-zA-Z0-9]/
    const PINYIN_UNKNOWN = '\u0000'

    /**
     * Transliterate a label into full-pinyin and initial-letter keys for
     * association search. Characters outside the compact table become segment
     * boundaries, so one unknown character does not disable every known pinyin
     * segment in the same label.
     *
     * Results are memoized: the same labels and intent keywords are
     * re-transliterated on every keystroke's re-filter, and this CJK loop
     * is the hottest code in search. Cached objects are shared — callers
     * must treat them as read-only.
     */
    const PINYIN_KEY_CACHE = new Map()
    const pinyinKeys = (text) => {
      const cached = PINYIN_KEY_CACHE.get(text)
      if (cached !== undefined) return cached
      let full = ''
      let initials = ''
      for (const ch of text) {
        if (CJK_RE.test(ch)) {
          const py = PINYIN.get(ch)
          if (py === undefined) {
            full += PINYIN_UNKNOWN
            initials += PINYIN_UNKNOWN
            continue
          }
          full += py
          initials += py[0]
        } else if (ALNUM_RE.test(ch)) {
          const lower = ch.toLowerCase()
          full += lower
          initials += lower
        }
      }
      const segments = full.split(PINYIN_UNKNOWN).filter(Boolean)
      const initialSegments = initials.split(PINYIN_UNKNOWN).filter(Boolean)
      const keys = segments.length === 0
        ? null
        : { full, initials, segments, initialSegments }
      PINYIN_KEY_CACHE.set(text, keys)
      return keys
    }

    /** Match one query token: raw substring, full pinyin, or initial letters. */
    const tokenMatch = (haystackLower, keys, token) => {
      if (haystackLower.includes(token)) return 'text'
      if (keys !== null) {
        if (keys.full.includes(token)) return 'pinyin'
        if (keys.initialSegments.some((segment) => segment.startsWith(token))) return 'initials'
      }
      return null
    }

    /** Cache the \b-wrapped keyword regexes used by related-keyword matching. */
    const WORD_BOUNDARY_CACHE = new Map()
    const wordBoundaryRegex = (kw) => {
      let re = WORD_BOUNDARY_CACHE.get(kw)
      if (re === undefined) {
        re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
        WORD_BOUNDARY_CACHE.set(kw, re)
      }
      return re
    }

    /** Character count of the label consumed by a full-pinyin prefix. */
    const pinyinPrefixChars = (label, pinyinLength) => {
      let consumed = 0
      let acc = 0
      for (const ch of label) {
        const py = CJK_RE.test(ch) ? PINYIN.get(ch) : (/[a-zA-Z0-9]/.test(ch) ? ch.toLowerCase() : '')
        if (py === undefined || py === '') continue
        acc += py.length
        consumed += 1
        if (acc >= pinyinLength) break
      }
      return consumed
    }

    /**
     * Intent table for "describe the goal" search: users who know what they
     * want to change but not which option does it. Format: 描述>联想词,逗号分隔.
     * A query token matching a phrase (text or pinyin) additionally matches
     * every listed keyword; expanded-only hits surface in the guess group.
     */
    const INTENT_TABLE = `
      太亮>深色,主题,亮度,护眼 太暗>亮度,主题,显示 刺眼>深色,主题,亮度 夜间>深色,主题,护眼
      护眼>深色,主题,亮度 看不清>字体,大小,缩放 字太小>字体,大小,缩放 字太大>字体,大小
      调字体>字体,大小 太吵>声音,提示音,静音,音量 没声音>声音,音量,提示音 静音>声音,提示音,音量
      声音太>声音,音量,提示音 提示音>声音,通知 免打扰>通知,免打扰,提醒 勿扰>通知,免打扰
      不想被打扰>通知,免打扰,提醒 提醒>通知,消息 忘记密码>密码,安全,验证,账户 改密码>密码,安全,账户
      密码忘了>密码,安全,验证 换头像>头像,账户,资料 换手机号>手机,绑定,账户 换邮箱>邮箱,绑定,账户
      解绑>绑定,账户 清垃圾>缓存,清除,存储 占空间>缓存,存储,清除 空间不足>存储,缓存,清除
      太卡>缓存,速度,网络 卡顿>缓存,速度 加载慢>网络,速度 太慢>速度,网络
      断网>网络,连接 连不上>网络,连接,代理 换语言>语言 英文界面>语言,英文
      中文界面>语言,中文 切换语言>语言 换设备>同步,备份,账户 新手机>同步,备份,账户
      备份数据>备份,导出,数据 导出聊天>聊天,导出,备份,历史 聊天记录>聊天,历史,备份 不想被推荐>推荐,个性化,隐私
      推荐太烦>推荐,个性化 隐私保护>隐私,安全 别人看到>隐私,安全 自动更新>更新,自动
      关闭更新>更新,自动 省电>电池,节能,省电 耗电>电池,节能 电池不耐用>电池,节能
      注销账号>注销,账户,删除 删除账号>注销,删除,账户 退出登录>登录,注销,账户 退款>支付,退款
      会员到期>会员,订阅,支付 取消订阅>订阅,会员,支付 回车发送>发送,回车,enter,输入,快捷键 按回车>回车,enter,发送,输入
      打字>输入,回车,发送 换行>换行,输入 没有记忆>记忆,上下文,对话 记不住>记忆,上下文
      上下文太短>上下文,记忆,长度 消息不提醒>通知,消息,提醒,声音 收不到通知>通知,提醒,消息 看不到消息>消息,通知,提醒
      主题>外观,皮肤,颜色,深色 换肤>皮肤,外观 颜色>皮肤,外观,主题
      看不懂>语言,中文,英文 翻译>语言,中文,英文 乱改文件>权限,确认 权限太松>权限,确认
      发图片>视觉,识图,自动,图片 看图>视觉,识图,图片 聊天记录>归档,会话,历史,聊天 删会话>会话,删除,归档
    `
    const INTENTS = INTENT_TABLE.split(/\s+/).filter(Boolean).map((entry) => {
      const at = entry.indexOf('>')
      const phrase = entry.slice(0, at)
      return { phrase, keywords: entry.slice(at + 1).split(','), keys: pinyinKeys(phrase) }
    })

    /**
     * Keywords a query token should additionally search after an intent hit.
     * Memoized per token — tokens repeat on every keystroke's re-filter.
     */
    const INTENT_KEYWORD_CACHE = new Map()
    const intentKeywords = (tok) => {
      const cached = INTENT_KEYWORD_CACHE.get(tok)
      if (cached !== undefined) return cached
      const hits = []
      for (const intent of INTENTS) {
        const phraseHit = intent.phrase === tok ||
          (tok.length >= 2 && (intent.phrase.startsWith(tok) || tok.includes(intent.phrase))) ||
          (intent.keys !== null &&
            (intent.keys.initials === tok ||
              (tok.length >= 2 && intent.keys.full.startsWith(tok))))
        if (phraseHit) {
          for (const kw of intent.keywords) {
            if (!hits.includes(kw)) hits.push(kw)
          }
        }
      }
      INTENT_KEYWORD_CACHE.set(tok, hits)
      return hits
    }

    /** Match every whitespace-separated query token against one setting. */
    const directMatch = (item, haystackLower, tokens) =>
      tokens.every((tok) => tokenMatch(haystackLower, item.keys, tok) !== null)

    const kwMatch = (_item, haystackLower, kw) => {
      if (/^[\x00-\x7f]+$/.test(kw)) {
        if (wordBoundaryRegex(kw).test(haystackLower)) return true
      } else if (haystackLower.includes(kw)) return true
      return false
    }

    /**
     * Local intent expansion keeps the same AND semantics as direct search:
     * every query token must match literally or through that token's own intent
     * keywords. This stops an unrelated extra token from being ignored.
     */
    const localRelatedKeyword = (item, haystackLower, tokens, expandedKeywords) => {
      if (directMatch(item, haystackLower, tokens)) return null
      let via = null
      for (const tok of tokens) {
        if (tokenMatch(haystackLower, item.keys, tok) !== null) continue
        let tokenVia = null
        for (const kw of expandedKeywords.get(tok) ?? []) {
          if (kwMatch(item, haystackLower, kw)) {
            tokenVia = kw
            break
          }
        }
        if (tokenVia === null) return null
        if (via === null) via = tokenVia
      }
      return via
    }

    const aiRelatedKeyword = (item, haystackLower, aiKeywords) => {
      for (const kw of aiKeywords) {
        if (kwMatch(item, haystackLower, kw)) return `AI · ${kw}`
      }
      return null
    }

    const AI_TOGGLE_EVENT = 'dsh-settings-search:ai-toggle'
    const AI_CONFIG_EVENT = 'dsh-settings-search:ai-config'
    /**
     * Log recording has two sinks: the in-memory ring that feeds the panel
     * instantly, and the host log file the panel can view and open. Every entry
     * is formatted once ({@link logLine}), so the file, the viewer, and the
     * exported text all read the same. Lines are handed to the host in small
     * batches — a settings panel produces bursts, and one request per line
     * would be wasteful — and the transport stays deliberately silent about its
     * own failures so a broken channel can never log about itself.
     */
    const LOG_EVENT = 'dsh-settings-search:log'
    /** Fires when the on-disk entry count changes, so the panel's badge follows it. */
    const LOG_COUNT_EVENT = 'dsh-settings-search:log-count'
    const LOG_MAX = 500
    const LOG_LINE_MAX = 800
    const LOG_BATCH_MAX = 40
    const LOG_FLUSH_MS = 1200
    /** Document-relative form of the host half's `/api/settings-search-log`. */
    const LOG_ROUTE = 'api/settings-search-log'
    /** Per page-load run id, so one file can tell concurrent runs apart. */
    const LOG_RUN = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0')
    const LOGS = []
    let logSeq = 0

    const safeJson = (value) => {
      try {
        const text = JSON.stringify(value)
        return typeof text === 'string' ? text : ''
      } catch {
        return '"<unserializable>"'
      }
    }

    /** One line per entry: `time [level] [run:seq] message {meta}`. */
    const logLine = (entry) => {
      const meta = entry.meta === undefined ? '' : ` ${safeJson(entry.meta)}`
      const seq = Number.isFinite(entry.seq) ? entry.seq : 0
      return `${entry.time} [${entry.level}] [${LOG_RUN}:${seq}] ${entry.msg}${meta}`.slice(0, LOG_LINE_MAX)
    }

    /* ---------- Log transport: batched lines to the host route ---------- */

    /** Host-log transport state: pending lines, its timer, and the last outcome. */
    const logTransport = { pending: [], timer: null, state: 'idle', dir: '', file: '', detail: '', count: null }

    const setLogOutcome = (failed, payload, detail) => {
      logTransport.state = failed ? 'fail' : 'ok'
      logTransport.detail = failed ? detail : ''
      if (typeof payload?.dir === 'string') logTransport.dir = payload.dir
      if (typeof payload?.file === 'string') logTransport.file = payload.file
      // The host answers the on-disk entry count on every call, so the panel's
      // badge reflects the log that exists rather than this page's ring.
      if (Number.isFinite(payload?.count) && payload.count !== logTransport.count) {
        logTransport.count = payload.count
        try { window.dispatchEvent(new CustomEvent(LOG_COUNT_EVENT)) } catch {}
      }
    }

    /** One request to the host log route; never throws, never logs. */
    const postLog = async (body) => {
      try {
        const response = await fetch(LOG_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const payload = await response.json().catch(() => null)
        if (!response.ok || payload?.ok !== true) {
          setLogOutcome(true, null, String(payload?.detail ?? payload?.reason ?? `HTTP ${response.status}`))
          return null
        }
        setLogOutcome(false, payload, '')
        return payload
      } catch (error) {
        setLogOutcome(true, null, String(error?.message ?? error))
        return null
      }
    }

    /** Ship the queued lines now; the host stops serving once its batch is full. */
    const flushLogs = () => {
      if (logTransport.timer !== null) {
        clearTimeout(logTransport.timer)
        logTransport.timer = null
      }
      if (logTransport.pending.length === 0) return
      const lines = logTransport.pending.splice(0, logTransport.pending.length)
      void postLog({ action: 'append', lines })
    }

    /** Drop queued lines without shipping them (used by 清空日志). */
    const discardPendingLogs = () => {
      if (logTransport.timer !== null) {
        clearTimeout(logTransport.timer)
        logTransport.timer = null
      }
      logTransport.pending.length = 0
    }

    const queueLogLine = (line) => {
      logTransport.pending.push(line)
      if (logTransport.pending.length >= LOG_BATCH_MAX) {
        flushLogs()
        return
      }
      if (logTransport.timer === null) logTransport.timer = setTimeout(flushLogs, LOG_FLUSH_MS)
    }

    /** Read the host log tail (viewer, and the folder path the panel offers). */
    const readLogFile = async () => {
      try {
        const response = await fetch(LOG_ROUTE, { method: 'GET' })
        const payload = await response.json().catch(() => null)
        if (!response.ok || payload?.ok !== true) {
          setLogOutcome(true, null, String(payload?.detail ?? payload?.reason ?? `HTTP ${response.status}`))
          return null
        }
        setLogOutcome(false, payload, '')
        return {
          text: String(payload.text ?? ''),
          size: Number(payload.size ?? 0),
          truncated: payload.truncated === true,
        }
      } catch (error) {
        setLogOutcome(true, null, String(error?.message ?? error))
        return null
      }
    }

    /**
     * Refresh the on-disk entry count without transferring the file tail.
     * @returns the count, or null when the host channel is unavailable.
     */
    const readLogCount = async () => {
      try {
        const response = await fetch(`${LOG_ROUTE}?count=1`, { method: 'GET' })
        const payload = await response.json().catch(() => null)
        if (!response.ok || payload?.ok !== true) {
          setLogOutcome(true, null, String(payload?.detail ?? payload?.reason ?? `HTTP ${response.status}`))
          return null
        }
        setLogOutcome(false, payload, '')
        return Number.isFinite(payload.count) ? payload.count : null
      } catch (error) {
        setLogOutcome(true, null, String(error?.message ?? error))
        return null
      }
    }

    /** Open the log folder in the OS file manager. */
    const openLogFolder = async () => {
      const payload = await postLog({ action: 'open' })
      return { ok: payload !== null, dir: logTransport.dir, file: logTransport.file, detail: logTransport.detail }
    }

    /** Truncate the on-disk log. */
    const clearLogFile = async () => { await postLog({ action: 'clear' }) }

    /** Current host-log target and last transport outcome, for the panel. */
    const logTarget = () => ({
      dir: logTransport.dir,
      file: logTransport.file,
      state: logTransport.state,
      detail: logTransport.detail,
      count: logTransport.count,
    })

    /** This session's entries in the same one-line format the file uses. */
    const sessionLogText = () => LOGS.map(logLine).join('\n')

    const log = (level, msg, meta) => {
      if (typeof window === 'undefined') return
      const entry = { time: new Date().toISOString(), level, msg: String(msg), meta, seq: ++logSeq }
      LOGS.push(entry)
      if (LOGS.length > LOG_MAX) LOGS.splice(0, LOGS.length - LOG_MAX)
      queueLogLine(logLine(entry))
      try { window.dispatchEvent(new CustomEvent(LOG_EVENT, { detail: LOGS.length })) } catch {}
    }

    if (typeof window !== 'undefined') {
      // A page leaving the document is the last chance to ship queued lines.
      try { window.addEventListener('pagehide', flushLogs) } catch {}
      try {
        window.addEventListener('visibilitychange', () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') flushLogs()
        })
      } catch {}
    }

    const formatLogs = (logs) => {
      const lines = [
        'dsh-settings-search log',
        `version: ${PKG_VERSION}`,
        `exported: ${new Date().toISOString()}`,
        `count: ${logs.length}`,
        '',
      ]
      for (const entry of logs) lines.push(logLine(entry))
      return lines.join('\n')
    }
    const AI_CACHE = new Map()
    /** Bound untrusted provider bodies before decoding/parsing them. */
    const AI_RESPONSE_MAX_BYTES = 1024 * 1024
    /** Ceiling for the non-AI JSON reads (registry and GitHub release APIs). */
    const JSON_RESPONSE_MAX_BYTES = 1024 * 1024
    const AI_STORAGE_KEY = 'dsh-settings-search:ai-enabled'
    /* ---------- AI configuration and model requests ---------- */

    const AI_PROVIDER_KEY = 'dsh-settings-search:ai-provider'
    const AI_BASE_URL_KEY = 'dsh-settings-search:ai-base-url'
    const AI_MODEL_KEY = 'dsh-settings-search:ai-model'
    const AI_API_KEY_KEY = 'dsh-settings-search:ai-api-key'
    const OLLAMA_BASE_URL = 'http://127.0.0.1:11434'
    const normalizeAiConfig = (cfg) => {
      const provider = ['anthropic', 'ollama'].includes(cfg.provider) ? cfg.provider : 'openai'
      return {
        provider,
        baseUrl: String(cfg.baseUrl ?? '').trim() || (provider === 'ollama' ? OLLAMA_BASE_URL : ''),
        model: String(cfg.model ?? '').trim(),
        apiKey: String(cfg.apiKey ?? '').trim(),
      }
    }
    const aiConfigReady = (cfg) => {
      const { provider, baseUrl, model, apiKey } = normalizeAiConfig(cfg)
      return Boolean(baseUrl && model && (provider === 'ollama' || apiKey))
    }
    const aiBadResponse = (message) => {
      const error = new Error(message)
      error.name = 'AI_BAD_RESPONSE'
      return error
    }
    const parseJson = (text, fail) => {
      try { return JSON.parse(text) } catch {
        throw fail('invalid JSON response')
      }
    }
    /**
     * Parse one JSON response under a byte ceiling.
     *
     * Every network peer is untrusted — the configured model service, the npm
     * registry, the GitHub release API — so a large or endless body becomes a
     * rejected response instead of an unbounded browser allocation. `fail`
     * wraps each problem in the caller's error kind.
     *
     * @param response - the fetch response.
     * @param maxBytes - ceiling for the body.
     * @param fail - message → Error factory.
     * @returns the parsed JSON value.
     */
    const readJsonUnderLimit = async (response, maxBytes, fail) => {
      const declared = Number(response.headers?.get?.('content-length'))
      if (Number.isFinite(declared) && declared > maxBytes) {
        try { await response.body?.cancel?.() } catch {}
        throw fail('response too large')
      }
      if (response.body !== null && typeof response.body?.getReader === 'function') {
        const reader = response.body.getReader()
        const chunks = []
        let bytes = 0
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            if (!ArrayBuffer.isView(value) || value.BYTES_PER_ELEMENT !== 1) {
              throw fail('invalid response body')
            }
            bytes += value.byteLength
            if (bytes > maxBytes) {
              try { await reader.cancel() } catch {}
              throw fail('response too large')
            }
            chunks.push(value)
          }
        } finally {
          try { reader.releaseLock() } catch {}
        }
        const merged = new Uint8Array(bytes)
        let offset = 0
        for (const chunk of chunks) {
          merged.set(chunk, offset)
          offset += chunk.byteLength
        }
        return parseJson(new TextDecoder().decode(merged), fail)
      }
      if (typeof response.text !== 'function') throw fail('invalid response body')
      const text = await response.text()
      if (new TextEncoder().encode(text).byteLength > maxBytes) throw fail('response too large')
      return parseJson(text, fail)
    }
    /** Parse a model-service response; its errors stay `AI_BAD_RESPONSE`. */
    const readAiJson = (response) => readJsonUnderLimit(response, AI_RESPONSE_MAX_BYTES, aiBadResponse)
    /** Parse a registry or release response under the shared JSON ceiling. */
    const readJsonLimited = (response, maxBytes = JSON_RESPONSE_MAX_BYTES) =>
      readJsonUnderLimit(response, maxBytes, (message) => new Error(message))
    /** Session-only API key storage avoids durable browser storage exposure. */
    const readApiKey = () => {
      const legacy = typeof localStorage !== 'undefined' ? (localStorage.getItem(AI_API_KEY_KEY) ?? '').trim() : ''
      if (legacy !== '') {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(AI_API_KEY_KEY, legacy)
        if (typeof localStorage !== 'undefined') localStorage.removeItem(AI_API_KEY_KEY)
        return legacy
      }
      return typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem(AI_API_KEY_KEY) ?? '').trim() : ''
    }
    const writeApiKey = (value) => {
      const apiKey = String(value ?? '').trim()
      if (typeof sessionStorage !== 'undefined') {
        if (apiKey === '') sessionStorage.removeItem(AI_API_KEY_KEY)
        else sessionStorage.setItem(AI_API_KEY_KEY, apiKey)
      }
      if (typeof localStorage !== 'undefined') localStorage.removeItem(AI_API_KEY_KEY)
    }
    const aiSearchEnabled = () => {
      if (typeof localStorage === 'undefined') return false
      return localStorage.getItem(AI_STORAGE_KEY) === '1'
    }
    const setAiSearchEnabled = (enabled) => {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(AI_STORAGE_KEY, enabled ? '1' : '0')
      window.dispatchEvent(new CustomEvent(AI_TOGGLE_EVENT, { detail: enabled }))
    }
    const aiConfig = () => {
      const storage = typeof localStorage === 'undefined' ? null : localStorage
      return normalizeAiConfig({
        provider: (storage?.getItem(AI_PROVIDER_KEY) ?? 'openai').trim(),
        baseUrl: storage?.getItem(AI_BASE_URL_KEY),
        model: storage?.getItem(AI_MODEL_KEY),
        apiKey: readApiKey(),
      })
    }
    const setAiConfig = (cfg) => {
      AI_CACHE.clear()
      if (typeof localStorage === 'undefined' && typeof sessionStorage === 'undefined') return
      const normalized = normalizeAiConfig(cfg)
      writeApiKey(normalized.apiKey)
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(AI_PROVIDER_KEY, normalized.provider)
      localStorage.setItem(AI_BASE_URL_KEY, normalized.baseUrl)
      localStorage.setItem(AI_MODEL_KEY, normalized.model)
      window.dispatchEvent(new CustomEvent(AI_CONFIG_EVENT))
    }
    /** First-run onboarding: remembered via localStorage so it shows once. */
    const ONBOARD_KEY = 'dsh-settings-search:onboarded'
    const WELCOME_EVENT = 'dsh-settings-search:welcome'
    const SEARCH_STYLE_KEY = 'dsh-settings-search:style'
    const SEARCH_STYLE_EVENT = 'dsh-settings-search:style-change'
    const SEARCH_SHORTCUT_KEY = 'dsh-settings-search:shortcut-enabled'
    const SEARCH_SHORTCUT_EVENT = 'dsh-settings-search:shortcut-change'
    /**
     * Persisted index schema. Bumped whenever the harvest gains entries an old
     * cache cannot contain or an old record shape can no longer be trusted.
     * v5: DSH 0.3.0-rc.5 renders the `plugins.item` slot inside the official
     * card's description and adds `plugins.item.control`; v4 could have paired
     * those description nodes with card ids, so an upgrade rebuilds from the
     * real `data-plugin-item` anchors instead of serving those records.
     */
    const INDEX_STORAGE_VERSION = 5
    const INDEX_STORAGE_KEY = 'dsh-settings-search:index:v5'
    /** Older schema keys, removed when the index is written again. */
    const LEGACY_INDEX_STORAGE_KEYS = [
      'dsh-settings-search:index:v4',
      'dsh-settings-search:index:v3',
      'dsh-settings-search:index:v2',
      'dsh-settings-search:index:v1',
    ]
    const INDEX_INVALID_EVENT = 'dsh-settings-search:index-invalid'
    const SEARCH_STYLES = ['sidebar', 'top', 'page']
    const readSearchStyle = () => {
      if (typeof localStorage === 'undefined') return 'sidebar'
      const style = localStorage.getItem(SEARCH_STYLE_KEY)
      return SEARCH_STYLES.includes(style) ? style : 'sidebar'
    }
    const setStoredSearchStyle = (style) => {
      if (typeof localStorage === 'undefined' || !SEARCH_STYLES.includes(style)) return
      localStorage.setItem(SEARCH_STYLE_KEY, style)
      window.dispatchEvent(new CustomEvent(SEARCH_STYLE_EVENT, { detail: style }))
    }
    const searchShortcutEnabled = () => {
      if (typeof localStorage === 'undefined') return true
      return localStorage.getItem(SEARCH_SHORTCUT_KEY) !== '0'
    }
    const setSearchShortcutEnabled = (enabled) => {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(SEARCH_SHORTCUT_KEY, enabled ? '1' : '0')
      window.dispatchEvent(new CustomEvent(SEARCH_SHORTCUT_EVENT, { detail: enabled }))
    }
    const welcomed = () => {
      if (typeof localStorage === 'undefined') return true
      return localStorage.getItem(ONBOARD_KEY) === '1'
    }
    const setWelcomed = () => {
      if (typeof localStorage === 'undefined') return
      localStorage.setItem(ONBOARD_KEY, '1')
      window.dispatchEvent(new CustomEvent(WELCOME_EVENT, { detail: false }))
    }
    const extractAiKeywords = (raw) => {
      const text = String(raw ?? '').replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start === -1 || end <= start) return []
      const parsed = JSON.parse(text.slice(start, end + 1))
      const values = Array.isArray(parsed) ? parsed : parsed?.keywords
      if (!Array.isArray(values)) return []
      return [...new Set(values
        .filter((value) => typeof value === 'string')
        .map((value) => value.trim().slice(0, 24))
        .filter(Boolean))]
        .slice(0, 6)
    }
    const AI_PROMPT = '你是设置搜索助手。只输出 JSON 对象，格式为 {"keywords":["..."]}。keywords 最多 6 个，每个最多 12 个字符，只能从用户提供的设置索引中选择或提取核心词，不要解释。'
    const loopbackHost = (hostname) => {
      const h = String(hostname || '').replace(/^\[|\]$/g, '').toLowerCase()
      return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '0.0.0.0'
    }
    /**
     * Normalize and validate an AI service base URL. Prevents the API key
     * from being sent to a dangerous scheme (javascript:, data:, …), to a URL
     * with embedded credentials, or over cleartext HTTP to a non-loopback
     * host. Returns a normalized origin+path (no trailing slash) or ''.
     */
    const safeBaseUrl = (baseUrl) => {
      const value = String(baseUrl ?? '').trim()
      if (!value) return ''
      const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
      let url
      try { url = new URL(candidate) } catch { return '' }
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
      if (url.username || url.password) return ''
      const isHttp = url.protocol === 'http:'
      if (!url.hostname) return ''
      if (isHttp && !loopbackHost(url.hostname)) return ''
      const path = url.pathname === '/' ? '' : url.pathname
      return url.origin + path.replace(/\/+$/, '')
    }
    const chatCompletionsUrl = (baseUrl) => {
      // safeBaseUrl already strips trailing slashes
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      return /\/chat\/completions$/i.test(safe) ? safe : `${safe}/chat/completions`
    }
    const anthropicMessagesUrl = (baseUrl) => {
      // safeBaseUrl already strips trailing slashes
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      if (/\/v1\/messages$/i.test(safe)) return safe
      return /\/v1$/i.test(safe) ? `${safe}/messages` : `${safe}/v1/messages`
    }
    const ollamaChatUrl = (baseUrl) => {
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      if (/\/api\/chat$/i.test(safe)) return safe
      if (/\/api$/i.test(safe)) return `${safe}/chat`
      // Accept the base URL used by Ollama's OpenAI-compatible endpoint too.
      return `${safe.replace(/\/v1(?:\/chat\/completions)?$/i, '')}/api/chat`
    }
    const ollamaModelsUrl = (baseUrl) => {
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      const root = safe.replace(/\/v1(?:\/models|\/chat\/completions)?$/i, '').replace(/\/api(?:\/tags|\/chat)?$/i, '')
      return `${root}/api/tags`
    }
    const chatModelsUrl = (baseUrl) => {
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      const root = safe.replace(/\/(?:models|chat\/completions)$/i, '')
      return /\/v1$/i.test(root) ? `${root}/models` : `${root}/v1/models`
    }
    const anthropicModelsUrl = (baseUrl) => {
      const safe = safeBaseUrl(baseUrl)
      if (!safe) return ''
      const root = safe.replace(/\/v1\/(?:models|messages)$/i, '')
      return `${root}/v1/models`
    }
    const modelsUrl = (provider, baseUrl) => provider === 'ollama'
      ? ollamaModelsUrl(baseUrl)
      : provider === 'anthropic' ? anthropicModelsUrl(baseUrl) : chatModelsUrl(baseUrl)
    const extractAiModels = (provider, data) => {
      const rows = provider === 'ollama'
        ? (Array.isArray(data?.models) ? data.models : [])
        : (Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [])
      return [...new Set(rows
        .map((row) => typeof row === 'string' ? row : row?.id ?? row?.name ?? row?.model)
        .filter((value) => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean))].slice(0, 500)
    }
    const fetchAiModels = async (cfg, signal) => {
      cfg = normalizeAiConfig(cfg)
      const { provider, baseUrl, apiKey } = cfg
      const url = modelsUrl(provider, baseUrl)
      if (!url) return { ok: false, code: 'unsafe-url', models: [], detail: '' }
      if (provider !== 'ollama' && !apiKey) return { ok: false, code: 'need-config', models: [], detail: '' }
      const headers = provider === 'anthropic'
        ? {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          }
        : provider === 'openai' ? { authorization: `Bearer ${apiKey}` } : {}
      const controller = new AbortController()
      const abort = () => controller.abort()
      if (signal?.aborted) abort()
      else signal?.addEventListener('abort', abort, { once: true })
      let timer
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error('AI model list timed out')
          error.name = 'AI_TIMEOUT'
          reject(error)
          controller.abort()
        }, 12000)
      })
      try {
        const models = await Promise.race([
          (async () => {
            const response = await fetch(url, {
              method: 'GET',
              headers,
              signal: controller.signal,
              redirect: 'error',
            })
            if (!response.ok) {
              const error = new Error(`HTTP ${response.status}`)
              error.status = response.status
              throw error
            }
            const data = await readAiJson(response)
            if (data?.error) {
              const error = new Error('Unexpected model list response')
              error.name = 'AI_BAD_RESPONSE'
              throw error
            }
            return extractAiModels(provider, data)
          })(),
          deadline,
        ])
        return { ok: true, models, code: models.length === 0 ? 'empty' : 'ok', detail: '' }
      } catch (error) {
        if (error.name === 'AbortError') return { ok: false, code: 'cancelled', models: [], detail: '' }
        if (error.name === 'AI_TIMEOUT') return { ok: false, code: 'timeout', models: [], detail: '' }
        const code = error.status ? testHttpCode(error.status) : error.name === 'AI_BAD_RESPONSE' ? 'bad-response' : 'network'
        return { ok: false, code, models: [], detail: String(error?.message ?? error).slice(0, 160) }
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
      }
    }
    const aiRequest = (cfg, userContent, testing = false) => {
      const { provider, baseUrl, model, apiKey } = normalizeAiConfig(cfg)
      const messages = [{ role: 'user', content: userContent }]
      const headers = { 'content-type': 'application/json' }
      if (provider === 'anthropic') {
        return {
          url: anthropicMessagesUrl(baseUrl),
          headers: { ...headers, 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: { model, messages, max_tokens: testing ? 1 : 1024, ...(testing ? {} : { system: AI_PROMPT, temperature: 0 }) },
        }
      }
      if (!testing) messages.unshift({ role: 'system', content: AI_PROMPT })
      if (provider === 'ollama') {
        return {
          url: ollamaChatUrl(baseUrl),
          headers,
          body: {
            model,
            messages,
            stream: false,
            ...(testing ? {} : { format: 'json' }),
            options: { temperature: 0, num_predict: testing ? 1 : 1024 },
          },
        }
      }
      return {
        url: chatCompletionsUrl(baseUrl),
        headers: { ...headers, authorization: `Bearer ${apiKey}` },
        body: { model, messages, temperature: 0, ...(testing ? { max_tokens: 1 } : {}) },
      }
    }
    const aiResponseContent = (provider, data) => {
      if (provider === 'ollama') return data?.message?.content
      if (provider === 'anthropic') {
        if (!Array.isArray(data?.content) || data.content.length === 0) return undefined
        return data.content.filter((block) => block?.type === 'text').map((block) => block.text).join('')
      }
      return data?.choices?.[0]?.message?.content
    }
    const fetchAiData = async (request, provider, signal) => {
      const controller = new AbortController()
      const abort = () => controller.abort()
      if (signal?.aborted) abort()
      else signal?.addEventListener('abort', abort, { once: true })
      let timer
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error('AI request timed out')
          error.name = 'AI_TIMEOUT'
          reject(error)
          controller.abort()
        }, provider === 'ollama' ? 120000 : 12000)
      })
      const work = (async () => {
        const response = await fetch(request.url, {
          method: 'POST',
          headers: request.headers,
          signal: controller.signal,
          redirect: 'error',
          body: JSON.stringify(request.body),
        })
        if (!response.ok) {
          const error = new Error(`HTTP ${response.status}`)
          error.status = response.status
          throw error
        }
        const data = await readAiJson(response)
        if (data?.error || typeof aiResponseContent(provider, data) !== 'string') {
          const error = new Error('Unexpected AI response')
          error.name = 'AI_BAD_RESPONSE'
          throw error
        }
        return data
      })()
      try {
        return await Promise.race([work, deadline])
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
      }
    }
    const requestUserAi = async (query, labels, signal) => {
      const cfg = aiConfig()
      if (!aiConfigReady(cfg)) return []
      const { provider, model } = cfg
      const request = aiRequest(cfg, `用户目标：${query}\n设置索引：\n${labels}`)
      if (!request.url) return []
      const startedAt = Date.now()
      log('info', 'AI 请求', { provider, model, query: String(query).slice(0, 50) })
      try {
        const data = await fetchAiData(request, provider, signal)
        const keywords = extractAiKeywords(aiResponseContent(provider, data))
        log('info', 'AI 结果', { count: keywords.length, duration: Date.now() - startedAt })
        return keywords
      } catch (error) {
        if (error.name === 'AbortError') {
          log('warn', 'AI 请求取消', { duration: Date.now() - startedAt })
          throw error
        }
        log('error', 'AI 请求失败', { message: String(error?.message ?? error).slice(0, 160), duration: Date.now() - startedAt })
        throw error
      }
    }
    const requestAiKeywords = async (query, labels, signal) => {
      const { provider, baseUrl, model } = aiConfig()
      const cacheKey = JSON.stringify([provider, baseUrl, model, query.toLowerCase(), labels])
      if (AI_CACHE.has(cacheKey)) return AI_CACHE.get(cacheKey)
      const keywords = await requestUserAi(query, labels, signal)
      if (!signal?.aborted && keywords.length > 0) {
        // bound the cache so a long session cannot grow it without limit
        if (AI_CACHE.size >= 100) AI_CACHE.clear()
        AI_CACHE.set(cacheKey, keywords)
      }
      return keywords
    }

    /**
     * Lightweight connectivity test for the configured model service. Sends a
     * minimal chat request and reports whether the endpoint/auth/model work.
     * Returns { ok, code, detail } where code is a stable error kind used to
     * look up a localized hint in the UI.
     */
    const HTTP_TEST_CODES = {
      400: 'bad-request',
      401: 'auth',
      403: 'forbidden',
      404: 'not-found',
      408: 'timeout',
      429: 'rate-limit',
    }
    const testHttpCode = (status) => {
      const code = Number(status)
      return HTTP_TEST_CODES[code] ?? (code >= 500 && code <= 599 ? 'server' : 'http')
    }
    const testAiService = async (cfg, signal) => {
      cfg = normalizeAiConfig(cfg)
      const { provider, model } = cfg
      if (!aiConfigReady(cfg)) return { ok: false, code: 'need-config', detail: '' }
      const request = aiRequest(cfg, 'ping', true)
      if (!request.url) return { ok: false, code: 'unsafe-url', detail: '' }
      const startedAt = Date.now()
      log('info', '测试 API 服务', { provider, model })
      try {
        await fetchAiData(request, provider, signal)
        log('info', '测试 API 成功', { duration: Date.now() - startedAt })
        return { ok: true }
      } catch (error) {
        if (error.name === 'AbortError') {
          log('warn', '测试 API 取消', { duration: Date.now() - startedAt })
          return { ok: false, code: 'cancelled', detail: '' }
        }
        if (error.name === 'AI_TIMEOUT') {
          log('error', '测试 API 超时', { duration: Date.now() - startedAt })
          return { ok: false, code: 'timeout', detail: '' }
        }
        const code = error.status ? testHttpCode(error.status) : error.name === 'AI_BAD_RESPONSE' ? 'bad-response' : 'network'
        const reason = String(error?.message ?? error).slice(0, 160)
        log('error', '测试 API 失败', { detail: reason, duration: Date.now() - startedAt })
        return { ok: false, code, detail: reason }
      }
    }

    /* ---------- Styles: theme-token CSS injected once ---------- */

    const CSS = `
      .sss-wrap { position: relative; display: flex; flex-direction: column; gap: 8px; }
      .sss-title { font-size: 16px; font-weight: 600; line-height: 24px; color: var(--dsw-alias-label-primary); }
      .sss-box { display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box; height: 32px; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
      .sss-icon { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; color: var(--dsw-alias-label-tertiary); }
      .sss-input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
      .sss-input::placeholder { color: var(--dsw-alias-label-dimmed); }
      .sss-clear { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border: none; border-radius: 4px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1; cursor: pointer; }
      .sss-clear:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-icon-btn { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border: none; border-radius: 4px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
      .sss-icon-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-icon-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
      .sss-warm-note { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
      .sss-pop { position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 20; background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; box-shadow: var(--dsw-shadow-lv3); padding: 6px; max-height: 320px; overflow: auto; }
      .sss-groups { display: flex; flex-direction: column; gap: 8px; }
      .sss-group-title { font-size: 11px; color: var(--dsw-alias-label-secondary); letter-spacing: .05em; padding: 2px 6px; }
      .sss-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
      .sss-item { display: flex; align-items: center; gap: 8px; padding: 7px 8px; border-radius: 7px; cursor: pointer; }
      .sss-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .sss-item.is-active { background: var(--dsw-alias-interactive-bg-hover); }
      .sss-item-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .sss-item-label { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 18px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
      .sss-item-label mark { background: transparent; color: inherit; font-weight: 600; }
      .sss-item-path { font-size: 10px; line-height: 14px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sss-item-tag { margin-left: 6px; padding: 0 4px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 4px; font-size: 9px; line-height: 12px; display: inline-block; vertical-align: 1px; }
      .sss-item-kind { flex-shrink: 0; font-size: 10px; color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; padding: 1px 5px; }
      .sss-item-kind.sss-via { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-ai-note { margin: 0; padding: 6px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .sss-empty { margin: 0; padding: 10px 8px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .sss-guide { padding: 7px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; }
      .sss-wrap.sss-top { position: absolute; top: 20px; left: 198px; right: 152px; z-index: 950; width: auto; height: 28px; gap: 8px; }
      .sss-top .sss-title { display: none; }
      .sss-top .sss-box { height: 28px; padding: 0 8px; border-radius: 8px; border-color: var(--dsw-alias-border-l1); box-shadow: var(--dsw-shadow-lv2); }
      .sss-top .sss-input { font-size: 15px; }
      .sss-top .sss-top-trigger { height: 28px; padding: 0 8px; border-color: var(--dsw-alias-border-l1); box-shadow: var(--dsw-shadow-lv2); font-size: 15px; }
      .sss-trigger { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box; height: 32px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-dimmed); font: inherit; font-size: 14px; line-height: 22px; cursor: pointer; text-align: left; }
      .sss-trigger:hover { border-color: var(--dsw-alias-label-dimmed); color: var(--dsw-alias-label-secondary); }
      .sss-trigger:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
      .sss-page-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-start; justify-content: center; padding: 72px 20px 32px; background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 36%)); }
      .sss-page { display: flex; flex-direction: column; width: min(760px, 100%); max-height: min(680px, calc(100vh - 104px)); overflow: hidden; background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; box-shadow: var(--dsw-shadow-lv3); }
      .sss-page-head { flex: none; display: flex; align-items: center; gap: 8px; height: 52px; padding: 0 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .sss-page-input { flex: 1; min-width: 0; height: 38px; padding: 0 6px; border: none; outline: none; background: transparent; font-size: 16px; line-height: 24px; color: var(--dsw-alias-label-primary); }
      .sss-page-input::placeholder { color: var(--dsw-alias-label-dimmed); }
      .sss-page-close { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: none; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
      .sss-page-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-page-results { flex: 1; min-height: 0; overflow: auto; padding: 8px; }
      .sss-page-results .sss-group { padding: 2px; }
      .sss-page-results .sss-item { padding: 10px 8px; border-radius: 8px; }
      @keyframes sssFlashBg { 0% { background-color: var(--dsw-alias-interactive-bg-hover); } 100% { background-color: transparent; } }
      .sss-flash { animation: sssFlashBg 1.8s ease-out; border-radius: 8px; }
      .sss-vr { list-style: none; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); border-radius: 12px; max-width: 780px; width: 100%; box-sizing: border-box; transition: border-color .16s, background .16s; }
      .sss-vr:hover { border-color: var(--dsw-alias-label-dimmed); }
      .sss-vr-open { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-label-dimmed); }
      .sss-vr-header { appearance: none; width: 100%; font: inherit; color: inherit; text-align: left; cursor: pointer; background: 0 0; border: 0; border-radius: 12px; align-items: center; gap: 12px; padding: 14px 16px; display: flex; }
      .sss-vr-header:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
      .sss-vr-headText { flex-direction: column; flex: 1; gap: 4px; min-width: 0; display: flex; }
      .sss-vr-name { color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 1.4; }
      .sss-vr-desc { color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 1.5; }
      .sss-vr-chevron { color: var(--dsw-alias-label-tertiary); flex: none; transition: transform .16s; font-size: 12px; line-height: 1; }
      .sss-vr-chevron-open { transform: rotate(180deg); }
      .sss-vr-body { border-top: 1px solid var(--dsw-alias-border-l2); margin: 0 16px; padding-bottom: 8px; }
      .sss-vr-field { content-visibility: auto; contain-intrinsic-size: auto 96px; flex-direction: column; gap: 6px; padding: 12px 0; display: flex; }
      .sss-vr-field + .sss-vr-field { border-top: 1px solid var(--dsw-alias-border-l2); }
      .sss-vr-form { gap: 6px; }
      .sss-vr-field-head { align-items: center; gap: 8px; display: flex; }
      .sss-vr-label { min-width: 0; color: var(--dsw-alias-label-primary); flex: 1; font-size: 13px; font-weight: 500; line-height: 1.5; }
      .sss-vr-hint { color: var(--dsw-alias-label-tertiary); margin: 0; font-size: 12px; line-height: 1.5; }
      .sss-vr-value { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; line-height: 1.5; }
      .sss-vr-input { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); min-height: 34px; font: inherit; color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 12px; font-size: 13px; line-height: 1.5; width: 100%; box-sizing: border-box; }
      .sss-vr-input:focus-visible { border-color: var(--dsw-alias-brand-primary); outline: none; }
      .sss-vr-input::placeholder { color: var(--dsw-alias-label-dimmed); }
      .sss-vr-input.sss-vr-mask { -webkit-text-security: disc; }
      .sss-vr-select { cursor: pointer; }
      .sss-vr-check { width: 16px; height: 16px; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; margin: 0; }
      .sss-vr-btn { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 5px 14px; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: 0 0; }
      .sss-vr-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-dimmed); }
      .sss-vr-btn:disabled { opacity: .4; cursor: default; }
      .sss-vr-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .sss-vr-segment { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .sss-vr-seg { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 6px 10px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); background: 0 0; }
      .sss-vr-seg:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-dimmed); }
      .sss-vr-seg.is-active { color: var(--dsw-alias-bg-layer-3); background: var(--dsw-alias-label-primary); border-color: transparent; }
      .sss-vr-primary { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3); border-color: transparent; }
      .sss-vr-primary:hover:not(:disabled) { color: var(--dsw-alias-bg-layer-3); border-color: transparent; }
      .sss-vr-badge { white-space: nowrap; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); border-radius: 999px; padding: 1px 8px; font-size: 11px; font-weight: 500; line-height: 17px; }
      .sss-vr-code { user-select: all; display: block; width: 100%; box-sizing: border-box; overflow-x: auto; white-space: pre; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; line-height: 1.55; }
      .sss-vr-note { color: var(--dsw-alias-label-tertiary); margin: 0; font-size: 12px; line-height: 1.5; }
      .sss-vr-row { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 20px; flex-wrap: wrap; }
      .sss-vr-rowname { color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 1.5; }
      .sss-vr-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 1px; }
      .sss-vr-update { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-module-platform); padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; margin-top: 6px; }
      .sss-vr-update-title { font-size: 13px; font-weight: 650; color: var(--dsw-alias-label-primary); line-height: 1.5; }
      .sss-vr-update-command { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .sss-vr-update-command-label { font-size: 11px; font-weight: 500; color: var(--dsw-alias-label-tertiary); line-height: 1.4; }
      .sss-vr-update-note { margin: 0; padding: 7px 9px; border-left: 2px solid var(--dsw-alias-label-dimmed); background: var(--dsw-alias-bg-layer-3); border-radius: 0 7px 7px 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.55; }
      .sss-vr-update-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 1px; }
      .sss-vr-link { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 5px 14px; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: 0 0; text-decoration: none; display: inline-flex; align-items: center; }
      .sss-vr-link:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-dimmed); }
      .sss-vr-notes { box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); padding: 10px 12px; font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; max-height: 240px; overflow-y: auto; margin-top: 8px; }
      .sss-wl-overlay { position: fixed; inset: 0; z-index: 999; display: flex; align-items: center; justify-content: center; padding: 20px; background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 36%)); box-sizing: border-box; }
      .sss-wl { width: 100%; max-width: 520px; max-height: min(88vh, 720px); overflow: auto; box-sizing: border-box; background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; box-shadow: var(--dsw-shadow-lv3); padding: 22px 24px 20px; }
      .sss-wl-header { display: flex; align-items: flex-start; gap: 12px; }
      .sss-wl-headText { flex: 1; min-width: 0; }
      .sss-wl-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 19px; font-weight: 650; line-height: 1.4; }
      .sss-wl-subtitle { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
      .sss-wl-close { flex: none; appearance: none; cursor: pointer; width: 28px; height: 28px; padding: 0; border: none; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 15px; line-height: 1; }
      .sss-wl-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-wl-features { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
      .sss-wl-feature { display: flex; gap: 12px; align-items: flex-start; padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
      .sss-wl-feature-icon { flex: none; width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); font-size: 15px; line-height: 1; }
      .sss-wl-feature-body { flex: 1; min-width: 0; }
      .sss-wl-feature-title { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 1.5; }
      .sss-wl-feature-desc { margin: 2px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.6; }
      .sss-wl-footer { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 20px; }
      .sss-wl-btn { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; padding: 7px 16px; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: 0 0; }
      .sss-wl-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-dimmed); }
      .sss-wl-primary { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3); border-color: transparent; }
      .sss-wl-primary:hover { color: var(--dsw-alias-bg-layer-3); border-color: transparent; }
      .sss-cf-overlay { position: fixed; inset: 0; z-index: 999; display: flex; align-items: center; justify-content: center; padding: 20px; background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 36%)); box-sizing: border-box; }
      .sss-cf { width: 100%; max-width: 400px; box-sizing: border-box; background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; box-shadow: var(--dsw-shadow-lv3); padding: 20px 22px 18px; }
      .sss-cf-header { display: flex; align-items: flex-start; gap: 12px; }
      .sss-cf-headText { flex: 1; min-width: 0; }
      .sss-cf-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 650; line-height: 1.4; }
      .sss-cf-desc { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
      .sss-cf-close { flex: none; appearance: none; cursor: pointer; width: 28px; height: 28px; padding: 0; border: none; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 15px; line-height: 1; }
      .sss-cf-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-cf-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
      .sss-cf-btn { appearance: none; font: inherit; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; padding: 7px 16px; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-secondary); background: 0 0; }
      .sss-cf-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-dimmed); }
      .sss-lv-overlay { position: fixed; inset: 0; z-index: 1002; display: flex; align-items: center; justify-content: center; padding: 20px; background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 36%)); box-sizing: border-box; }
      .sss-lv { display: flex; flex-direction: column; width: min(880px, 100%); max-height: min(760px, calc(100vh - 40px)); box-sizing: border-box; background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; box-shadow: var(--dsw-shadow-lv3); padding: 16px 18px 14px; }
      .sss-lv-header { flex: none; display: flex; align-items: center; gap: 10px; }
      .sss-lv-title { flex: 1; min-width: 0; margin: 0; color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 650; line-height: 1.4; }
      .sss-lv-close { flex: none; appearance: none; cursor: pointer; width: 28px; height: 28px; padding: 0; border: none; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 15px; line-height: 1; }
      .sss-lv-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .sss-lv-meta { flex: none; margin: 6px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.5; word-break: break-all; }
      .sss-lv-body { flex: 1; min-height: 120px; overflow: auto; margin: 10px 0 0; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
      .sss-lv-actions { flex: none; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
      .sss-cf-danger { background: #c0392b; color: #fff; border-color: transparent; }
      .sss-cf-danger:hover { background: #a93226; color: #fff; border-color: transparent; }
    `
    let stylesInstalled = false
    function installStyles() {
      if (stylesInstalled || typeof document === 'undefined') return undefined
      stylesInstalled = true
      const tag = document.createElement('style')
      tag.dataset.plugin = '@objectivex666/dsh-settings-search'
      tag.dataset.pluginCss = '@objectivex666/dsh-settings-search/panel'
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => {
        tag.remove()
        stylesInstalled = false
      }
    }

    const callSafe = (fn) => {
      try { return fn() } catch { return undefined }
    }

    /** Resolve a registrant-provided label option (string or thunk). */
    const optionLabel = (raw) => {
      const value = typeof raw === 'function' ? callSafe(raw) : raw
      return typeof value === 'string' ? value : ''
    }

    const serializeHarvest = (harvest) => {
      const raw = {}
      for (const [slot, map] of harvest) {
        if (!(map instanceof Map) || map.size === 0) continue
        raw[slot] = Object.fromEntries([...map].filter(([, record]) => record && typeof record.title === 'string' && record.title !== ''))
      }
      return raw
    }
    const deserializeHarvest = (raw) => {
      const harvest = new Map()
      if (!raw || typeof raw !== 'object') return harvest
      for (const [slot, slotValue] of Object.entries(raw)) {
        if (!slotValue || typeof slotValue !== 'object') continue
        const map = new Map()
        for (const [key, record] of Object.entries(slotValue)) {
          if (!record || typeof record !== 'object' || typeof record.title !== 'string' || record.title === '') continue
          const inner = Array.isArray(record.inner)
            ? record.inner.filter((op) => op && typeof op.label === 'string').map((op) => ({ label: op.label, text: typeof op.text === 'string' ? op.text : '' }))
            : []
          map.set(key, {
            title: record.title,
            idx: Number.isFinite(record.idx) ? record.idx : 0,
            text: typeof record.text === 'string' ? record.text : '',
            inner,
          })
        }
        if (map.size > 0) harvest.set(slot, map)
      }
      return harvest
    }

    const readIndexCache = () => {
      if (typeof localStorage === 'undefined') return null
      try {
        const raw = JSON.parse(localStorage.getItem(INDEX_STORAGE_KEY) ?? 'null')
        if (!raw || raw.version !== INDEX_STORAGE_VERSION || typeof raw.fingerprint !== 'string' || raw.fingerprint === '') return null
        return {
          fingerprint: typeof raw.fingerprint === 'string' ? raw.fingerprint : null,
          harvest: deserializeHarvest(raw.harvest),
        }
      } catch {
        return null
      }
    }

    const otherPluginFingerprint = (plugins) => {
      const rows = Array.isArray(plugins) ? plugins : []
      const isSelf = (row) => [
        row?.id, row?.name, row?.npm, row?.package, row?.packageName,
      ].some((value) => typeof value === 'string' && value.includes(NPM_NAME))
      return JSON.stringify(rows.filter((row) => row && !isSelf(row)).map((row) => [
        String(row.id ?? row.name ?? ''),
        String(row.npm ?? row.package ?? row.packageName ?? ''),
        String(row.version ?? ''),
        row.enabled === undefined ? '' : String(row.enabled),
      ].sort()).sort())
    }

    /* ---------- Settings index: cache, harvest, fingerprint ---------- */

    function createModel(ctx) {
      const initialCache = readIndexCache()
      const cachedFingerprint = initialCache?.fingerprint ?? null
      /** id → harvested visible title, per slot. */
      const harvest = initialCache?.harvest ?? new Map()
      let fingerprint = cachedFingerprint

      const entriesOf = (slot) => {
        try { return ctx.slots.entries(slot) ?? [] } catch { return [] }
      }
      const sortEntries = (list) => list.slice().sort((a, b) => ((a.options?.order ?? 0) - (b.options?.order ?? 0)))

      /** Best-effort static label from occupant options/locale namespace. */
      const staticLabel = (entry, slotConfig) => {
        const o = entry.options ?? {}
        const explicit = optionLabel(o.label)
        if (explicit !== '') return explicit
        if (typeof o.locale === 'string') {
          const t = callSafe(() => ctx.locale.bind(o.locale))
          if (typeof t === 'function') {
            for (const key of ['tab', 'title', 'card.title', 'name', 'nav']) {
              const value = callSafe(() => t(key))
              if (typeof value === 'string' && value !== '' && value !== key) return value
            }
          }
        }
        void slotConfig
        return ''
      }

      /**
       * Read visible titles for self-drawing occupants out of the live DOM.
       * Two shell shapes exist for `[data-slot="<name>"]`:
       * - per-occupant anchors: one element each, count === regs → pair ids;
       * - a single WRAPPER around all rows (e.g. settings.general.item's
       *   stacked section): harvest each direct child as one row, keyed by
       *   render order ("#i") since id pairing is impossible.
       */
      /** Strip a trailing description (e.g. "关闭后恢复…") from a row label. */
      const trimDescription = (text) => {
        const t = (text ?? '').replace(/\s+/g, ' ').trim()
        if (t === '') return ''
        const re = /(?:[\s，,。；;])?(关闭后|开启后|启用后|禁用后|创建后|使用时|点击后|勾选后|开启时|关闭时|完成后|启用时|禁用时|开始后|停止后)/
        const m = re.exec(t)
        if (m) {
          const head = t.slice(0, m.index).trim()
          if (head.length >= 2 && head.length <= 60) return head
        }
        const p = t.indexOf('。')
        if (p > 0) {
          const head = t.slice(0, p).trim()
          if (head.length >= 2 && head.length <= 40 && head.length < t.length - p) return head
        }
        return t
      }

      const mineInnerOptions = (node) => {
        try {
          const seen = new Set()
          const out = []
          const textOf = (el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim()
          const titleOf = (el) => {
            const t = textOf(el)
            return t.length >= 2 && t.length <= 120 ? t : ''
          }
          const bestTitle = (row) => {
            let best = ''
            let bestLen = 1e9
            // Class matching is case-insensitive (`i`): dsh's CSS-module hashes
            // keep the source camelCase (`RotMhW_groupTitle`), so a lower-case
            // substring test would miss every one of them.
            const sels = ['h1,h2,h3,h4,h5', '[class*="title" i]', '[class*="heading" i]', '[class*="name" i]', '[class*="label" i]', 'label', 'strong', 'b']
            for (const sel of sels) {
              for (const el of row.querySelectorAll(sel)) {
                if (el === row) continue
                const t = titleOf(el)
                if (t === '') continue
                if (t.length < bestLen) { best = t; bestLen = t.length }
              }
            }
            if (best !== '') return best
            const raw = textOf(row)
            const part = raw.split('·')[0].trim()
            return part.length >= 2 && part.length <= 120 ? part : raw.slice(0, 120)
          }
          const push = (label, el) => {
            const clean = trimDescription(label)
            const text = textOf(el)
            if (clean.length < 2 || el === node || seen.has(clean)) return
            seen.add(clean)
            out.push({ label: clean, text })
          }
          /**
           * A page-level filter box is not a setting: the Plugins page renders
           * its own search input inside a `<label>`, whose text would otherwise
           * be indexed as an in-page option named after the box.
           */
          const isPageFilter = (el) => String(el.tagName ?? '').toUpperCase() === 'LABEL'
            && el.querySelector('input[type="search"]') !== null
          const depthOf = (el) => {
            let depth = 0
            for (let cur = el; cur && cur !== node; cur = cur.parentElement) depth += 1
            return depth
          }
          // Structural headings go first: the Plugins page can render dozens
          // of card titles before its next group title, and `out` is capped
          // below. Shallower matches are the page/group headings.
          const heads = [...node.querySelectorAll('h1,h2,h3,h4,h5,label,li,[role="listitem"],[class*="title" i],[class*="heading" i],[class*="label" i]')]
            .filter((el) => !isPageFilter(el))
            .sort((a, b) => depthOf(a) - depthOf(b))
          for (const h of heads) {
            push(bestTitle(h) || titleOf(h), h)
          }
          const ctrls = node.querySelectorAll('input[type="checkbox"], input[type="radio"], [role="switch"], [role="checkbox"], [role="radio"], button[aria-pressed], button[aria-checked]')
          for (const ctl of ctrls) {
            let row = ctl
            for (let d = 0; d < 6 && row.parentElement; d += 1) {
              row = row.parentElement
              if (row === node) break
              const t = textOf(row)
              if (t.length >= 2 && t.length <= 220) break
            }
            push(bestTitle(row), row)
          }
          for (const h of node.querySelectorAll('[class*="name" i]')) push(bestTitle(h) || titleOf(h), h)
          return out.slice(0, 64)
        } catch {
          return []
        }
      }

      /**
       * Keep options discovered while visiting other tabs/cards and merge any
       * controls revealed by a later DOM pass. Replacing the list would either
       * forget previously visited tabs or fail to add a freshly expanded card.
       */
      const mergeInnerOptions = (previous, incoming) => {
        const merged = []
        const seen = new Set()
        for (const option of [...(Array.isArray(incoming) ? incoming : []), ...(Array.isArray(previous) ? previous : [])]) {
          if (!option || typeof option.label !== 'string' || option.label === '' || seen.has(option.label)) continue
          seen.add(option.label)
          merged.push(option)
        }
        return merged
      }


      const runHarvest = () => {
        let grew = false
        if (typeof document === 'undefined') return false
        let map
        for (const cfg of DEEP_SLOTS) {
          // DSH 0.3's `plugins.item` occupants render the card DESCRIPTION, not
          // the card itself: Plugin Manager owns the `li`, paints the title,
          // icon and its new `plugins.item.control`, and wraps the summary in
          // this slot. The real card anchor is `data-plugin-item="<entry id>"`.
          // Reading the slot nodes as rows would pair descriptions with card
          // ids and flash a description instead of the card. Harvest anchored
          // cards so their title, description text and row index stay correct.
          if (cfg.slot === 'plugins.item') {
            let cards = []
            try { cards = [...document.querySelectorAll('[data-plugin-item]')] } catch { continue }
            if (cards.length === 0) continue
            map = harvest.get(cfg.slot)
            if (map === undefined) { map = new Map(); harvest.set(cfg.slot, map) }
            const regs = sortEntries(entriesOf(cfg.slot))
            cards.forEach((card, i) => {
              const id = String(card.getAttribute?.('data-plugin-item') ?? '')
              if (id === '' || map.has(id)) return
              const entry = regs.find((reg) => String(reg.options?.id ?? reg.options?.key ?? '') === id)
              const title = staticLabel(entry ?? {}, cfg) || titleFromNode(card)
              if (title === '') return
              const text = (card.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 500)
              map.set(id, { title, idx: i, text, inner: mineInnerOptions(card) })
              grew = true
            })
            continue
          }
          let containers = []
          try { containers = [...document.querySelectorAll(`[data-slot="${cfg.slot}"]`)] } catch { continue }
          const regs = sortEntries(entriesOf(cfg.slot))
          if (regs.length === 0) continue
          let nodes = []
          if (containers.length === 1 && containers[0].childElementCount > 0) {
            nodes = [...containers[0].children]
          } else {
            nodes = containers
          }
          if (nodes.length === 0) continue
          map = harvest.get(cfg.slot)
          if (map === undefined) { map = new Map(); harvest.set(cfg.slot, map) }
          if (nodes.length !== regs.length) {
            // wrapper shape: index-keyed loose harvest of every rendered row
            nodes.forEach((node, i) => {
              const key = '#' + i
              if (map.has(key)) return
              const title = titleFromNode(node)
              if (title === '') return
              const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 500)
              const record = { title, idx: i, text, inner: mineInnerOptions(node) }
              map.set(key, record); grew = true
            })
            continue
          }
          regs.forEach((entry, i) => {
            const id = String(entry.options?.id ?? entry.options?.key ?? i)
            if (map.has(id)) return
            const title = titleFromNode(nodes[i])
            if (title === '') return
            const text = (nodes[i].textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 500)
            const record = { title, idx: i, text, inner: mineInnerOptions(nodes[i]) }
            map.set(id, record); map.set('#' + i, record); grew = true
          })
        }
        // Mine the active first-level section's own inline controls
        // (e.g. 创意工坊 → 启用创意工坊卡片), which live outside DEEP_SLOTS.
        try {
          const sections = readSections()
          const activeLabel = activeSectionLabel()
          const active = activeLabel === '' ? undefined : sections.find((s) => s.label === activeLabel)
          if (active && active.id !== '') {
            const containers = [...document.querySelectorAll('[data-slot="settings.section"]')]
            const node = containers.length === 1 && containers[0].childElementCount > 0
              ? containers[0].children[0] ?? null
              : containers[0] ?? null
            if (node) {
              const inner = mineInnerOptions(node)
              const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 500)
              if (inner.length > 0 || text !== '') {
                let map = harvest.get('settings.section')
                if (map === undefined) { map = new Map(); harvest.set('settings.section', map) }
                const rec = map.get(active.id)
                if (!rec) {
                  map.set(active.id, { title: active.label, idx: 0, text, inner })
                  grew = true
                } else {
                  const mergedInner = mergeInnerOptions(rec.inner, inner)
                  const nextText = text.length > (rec.text?.length ?? 0) ? text : rec.text
                  if (JSON.stringify(mergedInner) !== JSON.stringify(rec.inner ?? []) ||
                    nextText !== rec.text ||
                    rec.title !== active.label) {
                    rec.title = active.label
                    rec.inner = mergedInner
                    rec.text = nextText
                    grew = true
                  }
                }
              }
            }
          }
        } catch { /* section mining is best-effort */ }
        return grew
      }

      const titleFromNode = (node) => {
        const pick = (el) => {
          const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
          if (text === '' || text.length > 200) return ''
          return trimDescription(text)
        }
        for (const sel of ['h1,h2,h3,h4,h5', '[class*="title" i]', '[class*="heading" i]', 'label', 'p']) {
          const hit = node.querySelector(sel)
          if (hit) { const text = pick(hit); if (text !== '') return text }
        }
        const first = node.firstElementChild
        if (first) {
          for (const child of first.children) { const text = pick(child); if (text !== '') return text }
        }
        return trimDescription(pick(node).split('·')[0].trim())
      }

      const readSections = () => sortEntries(entriesOf('settings.section'))
        .map((e) => ({
          kind: 'page',
          id: String(e.options?.id ?? ''),
          order: e.options?.order ?? 0,
          label: optionLabel(e.options?.label),
        }))
        .filter((e) => e.id !== '' && e.label !== '')

      /**
       * Sidebar label of a standalone main panel, e.g. the Plugins page
       * (`plugins`). Its `sidebar.panellist` registrant owns the label, so the
       * breadcrumb this plugin shows is the one the sidebar renders.
       */
      const panelLabel = (panelId) => {
        const entry = sortEntries(entriesOf('sidebar.panellist'))
          .find((candidate) => String(candidate.options?.id ?? '') === panelId)
        return optionLabel(entry?.options?.label)
      }

      const readDeep = () => {
        const sections = readSections()
        const parentLabel = (parentId) =>
          sections.find((s) => s.id === parentId)?.label ?? parentId
        const out = []
        // Set-based dedup: keys and "parentLabel\u0000label" pairs replace the
        // former out.some(...) scans, which were O(n²) on every keystroke.
        const seenKeys = new Set()
        const seenPairs = new Set()
        for (const cfg of DEEP_SLOTS) {
          // A panel seat has no settings page above it: its breadcrumb is the
          // panel's own label, and a panel that is not registered (disabled
          // Plugins page) contributes nothing rather than a blank path.
          const pageLabel = cfg.panel === undefined ? parentLabel(cfg.parent) : panelLabel(cfg.panel)
          if (pageLabel === '') continue
          const mapped = harvest.get(cfg.slot)
          sortEntries(entriesOf(cfg.slot)).forEach((entry, i) => {
            const id = String(entry.options?.id ?? entry.options?.key ?? '')
            if (id === '') return
            // static label first, then id-paired harvest, then loose index-keyed harvest
            const hitId = mapped?.get(id)
            const hitIdx = mapped?.get('#' + i)
            const hitObj = typeof hitId === 'object' ? hitId : (typeof hitIdx === 'object' ? hitIdx : undefined)
            const label = staticLabel(entry, cfg) || hitObj?.title || ''
            if (label === '') return // unmapped, unharvested — invisible until it renders once
            const key = cfg.slot + '#' + id
            if (seenKeys.has(key)) return
            seenKeys.add(key)
            seenPairs.add(pageLabel + '\u0000' + label)
            out.push({
              kind: 'option',
              key,
              slot: cfg.slot,
              id,
              order: entry.options?.order ?? 0,
              label,
              hay: label + ' ' + (hitObj?.text ?? ''),
              rowIndex: hitObj?.idx ?? i,
              parentId: cfg.parent,
              parentLabel: pageLabel,
              // Present only on standalone-panel seats: the navigator switches
              // panels instead of walking the settings navigation.
              ...(cfg.panel === undefined ? {} : { panelId: cfg.panel, tab: cfg.tab === true }),
            })
          })
        }
        // Expose inline options mined from active first-level sections.
        {
          const mapped = harvest.get('settings.section')
          if (mapped) {
            sections.forEach((sec) => {
              const id = sec.id
              if (id === '') return
              const rec = mapped.get(id)
              if (!rec || !Array.isArray(rec.inner)) return
              const label = sec.label
              if (label === '') return
              rec.inner.forEach((op, oi) => {
                if (op.label === '' || op.label === label) return
                const innerKey = 'settings.section#' + id + '#o' + oi
                if (seenKeys.has(innerKey)) return
                const pair = label + '\u0000' + op.label
                if (seenPairs.has(pair)) return
                seenKeys.add(innerKey)
                seenPairs.add(pair)
                out.push({
                  kind: 'option',
                  key: innerKey,
                  slot: 'settings.section',
                  id: id + '#o' + oi,
                  order: sec.order + oi / 1000,
                  label: op.label,
                  hay: `${op.text} ${label}`.toLowerCase(),
                  rowIndex: rec.idx ?? 0,
                  parentId: id,
                  parentLabel: label,
                  pageLabel: label,
                  inner: true,
                  cardLabel: label,
                })
              })
            })
          }
        }
        return out.sort((a, b) => a.parentLabel !== b.parentLabel
          ? a.parentLabel.localeCompare(b.parentLabel)
          : a.order - b.order)
      }

      /**
       * Fingerprint of the seats the index is built from: every settings page
       * plus each in-page seat this build declares. It is the change signal for
       * compositions that expose no plugin inventory at all (see
       * hasPluginInventory), so pages and rows appearing or disappearing still
       * invalidate a stored index.
       */
      const slotsFingerprint = () => {
        const rows = []
        for (const slot of ['settings.section', ...DEEP_SLOTS.map((config) => config.slot)]) {
          for (const entry of sortEntries(entriesOf(slot))) {
            rows.push([
              slot,
              String(entry.options?.id ?? entry.options?.key ?? ''),
              optionLabel(entry.options?.label),
            ])
          }
        }
        return JSON.stringify(rows.sort())
      }

      const resetHarvest = () => { harvest.clear(); warmed = false }

      const persistIndex = (nextFingerprint = fingerprint) => {
        if (typeof nextFingerprint !== 'string' || nextFingerprint === '' || harvest.size === 0) return false
        fingerprint = nextFingerprint
        if (typeof localStorage === 'undefined') return false
        try {
          localStorage.setItem(INDEX_STORAGE_KEY, JSON.stringify({
            version: INDEX_STORAGE_VERSION,
            fingerprint,
            updatedAt: Date.now(),
            harvest: serializeHarvest(harvest),
          }))
          for (const key of LEGACY_INDEX_STORAGE_KEYS) {
            try { localStorage.removeItem(key) } catch {}
          }
          return true
        } catch {
          return false
        }
      }

      const indexFingerprintReady = () => typeof fingerprint === 'string' && fingerprint !== ''

      const applyIndexFingerprint = (nextFingerprint) => {
        if (typeof nextFingerprint !== 'string' || nextFingerprint === '') return false
        if (nextFingerprint === fingerprint) {
          if (nextFingerprint === cachedFingerprint) warmed = true
          return false
        }
        const wasPopulated = harvest.size > 0
        fingerprint = nextFingerprint
        resetHarvest()
        return wasPopulated
      }

      return { readSections, readDeep, runHarvest, persistIndex, applyIndexFingerprint, resetHarvest, slotsFingerprint, indexFingerprintReady }
    }

    /* ---------- DOM-level navigation into the settings shell ---------- */

    /**
     * Root element that hosts the settings panel's nav buttons. Derived from
     * the plugin's own mounted UI so an unrelated or plugin-owned dialog can
     * never become the click root; the first-dialog fallback only applies
     * when the plugin's anchors are not mounted.
     */
    const panelRoot = () => {
      if (typeof document === 'undefined') return null
      const anchor = document.querySelector('.sss-wrap, .sss-vr')
      if (anchor) return anchor.closest('[role="dialog"]') ?? document.body
      return document.querySelector('[role="dialog"]') ?? document.body
    }
    const panelButtons = () => {
      const root = panelRoot()
      return root === null ? [] : [...root.querySelectorAll('button')]
    }
    const clickNavButton = (wantText) => {
      const want = String(wantText ?? '').trim()
      if (want === '') return false
      const buttons = panelButtons().filter((b) => /_navCell/.test(String(b.className || '')))
      const textOf = (b) => (b.textContent ?? '').trim()
      const hit = buttons.find((b) => textOf(b) === want)
      if (!hit) return false
      hit.click()
      return true
    }
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const settingSectionRoot = () => {
      const root = panelRoot()
      if (root === null) return null
      return root.querySelector('[data-slot="settings.section"]')
    }
    /**
     * DSH plugin settings are often rendered inside collapsed disclosure cards.
     * Their controls do not exist in the DOM until the card is expanded, so the
     * indexer must reveal them before harvesting.
     */
    const collapsedSettingCards = () => {
      const section = settingSectionRoot()
      if (section === null) return []
      return [...section.querySelectorAll('button[aria-expanded="false"]')].filter((button) => {
        const label = `${button.getAttribute?.('aria-label') ?? ''} ${button.textContent ?? ''}`
        return /展开|expand/i.test(label)
      })
    }
    const expandSettingCards = async () => {
      const buttons = collapsedSettingCards()
      for (const button of buttons) {
        button.click()
        await delay(90)
      }
      return buttons
    }
    const restoreSettingCards = async (buttons) => {
      for (const button of [...buttons].reverse()) {
        if (button?.isConnected !== false && button?.getAttribute?.('aria-expanded') === 'true') {
          button.click()
          await delay(60)
        }
      }
    }
    /** Label of the currently-active first-level settings nav item. */
    const activeSectionLabel = () => {
      const root = panelRoot()
      if (root === null) return ''
      const isTab = (b) => b.getAttribute('role') === 'tab'
      const buttons = [...root.querySelectorAll('button')].filter((b) => !isTab(b))
      const byCurrent = buttons.find((b) => b.getAttribute('aria-current') === 'true')
      const byClass = buttons.find((b) => /_navCell/.test(b.className || '') && /_active/.test(b.className || ''))
      const hit = byCurrent ?? byClass
      return (hit?.textContent ?? '').replace(/\s+/g, ' ').trim()
    }

    let warmed = false
    /**
     * One-shot background pass: visit every first-level settings section once,
     * let each mount, harvest its options, then restore the previously-active one.
     */
    const warmAllSections = async (model, onStart, onDone) => {
      // Fail with a readable reason instead of a bare TypeError: a caller that
      // hands over something else (e.g. a component's `model` id string) would
      // otherwise abort the rebuild with no message the UI can show.
      if (typeof model?.readSections !== 'function' || typeof model?.runHarvest !== 'function') {
        throw new Error('settings index model is unavailable')
      }
      if (warmed || typeof document === 'undefined') return true
      const sections = model.readSections()
      if (sections.length === 0) return false
      const original = activeSectionLabel()
      if (original === '') return false // settings panel not open yet; retry on next mount
      warmed = true
      if (typeof onStart === 'function') onStart()
      let visited = 0
      try {
        for (const sec of sections.slice(0, 40)) {
          if (!clickNavButton(sec.label)) continue
          await delay(180)
          const expanded = await expandSettingCards()
          model.runHarvest()
          await restoreSettingCards(expanded)
          visited += 1
        }
        if (clickNavButton(original)) {
          await delay(160)
          model.runHarvest()
        }
      } finally {
        if (typeof onDone === 'function') onDone()
      }
      if (visited === 0) return false
      model.persistIndex()
      log('info', '预载设置索引', { total: sections.length, visited })
      return true
    }

    function createNavigator(ctx) {
      const waitForActiveSection = async (label) => {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          if (activeSectionLabel() === label) return true
          await delay(80)
        }
        return false
      }
      /** Whether one class token of an element ends with `suffix` (CSS modules hash the prefix). */
      const classEndsWith = (element, suffix) => String(element?.className ?? '')
        .split(/\s+/)
        .some((token) => token !== '' && token.endsWith(suffix))
      /** The settings modal, or null while it is closed. */
      const settingsModal = () => {
        if (typeof document === 'undefined') return null
        return document.querySelector('[data-shortcut-modal="settings"]') ?? null
      }
      /**
       * Dismiss the settings modal once its destination is prepared. Only the
       * header's icon button is considered: the same CSS-module suffix can
       * appear on a section's own dismiss control.
       */
      const closeSettingsModal = () => {
        const modal = settingsModal()
        if (modal === null) return false
        const inHeader = [...modal.querySelectorAll('[class*="_header"]')]
          .map((header) => [...header.querySelectorAll('button')]
            .find((button) => classEndsWith(button, '_close')))
          .find((button) => button !== undefined)
        const close = inHeader ?? [...modal.querySelectorAll('button')]
          .find((button) => classEndsWith(button, '_close')) ?? null
        if (close === null) return false
        close.click()
        return true
      }
      /**
       * Select a main panel: the 0.3 `layout` client service first (it owns
       * panel navigation), the sidebar entry button as the DOM fallback for
       * builds without that service.
       */
      const selectMainPanel = (panelId, label) => {
        const layout = callSafe(() => ctx.get('layout'))
        if (typeof layout?.selectPanel === 'function') {
          const selected = callSafe(() => { layout.selectPanel(panelId); return true })
          if (selected === true) return true
        }
        const want = String(label ?? '').trim()
        if (want === '') return false
        const button = [...document.querySelectorAll('button[aria-label]')]
          .find((candidate) => String(candidate.getAttribute?.('aria-label') ?? '').trim() === want) ?? null
        if (button === null) return false
        button.click()
        return true
      }
      /** Click one contributed tab of the Plugins page (Installed / Discover / …). */
      const clickContributedTab = (label) => {
        const want = String(label ?? '').trim()
        if (want === '') return false
        const scopes = [...document.querySelectorAll('[data-plugin-header-part="tabs"]')]
        const roots = scopes.length > 0 ? scopes : [document]
        for (const root of roots) {
          const tab = [...root.querySelectorAll('[role="tab"]')]
            .find((candidate) => (candidate.textContent ?? '').replace(/\s+/g, ' ').trim() === want) ?? null
          if (tab !== null) {
            tab.click()
            return true
          }
        }
        return false
      }
      /**
       * The official plugin cards live on the page's own Installed tab, which
       * is the first tab of the strip and is not a contributed entry. Selecting
       * it first keeps a card reachable after the page was left on another tab.
       */
      const selectInstalledTab = () => {
        const strip = document.querySelector('[data-plugin-header-part="tabs"]')
        if (strip === null) return false
        const [first] = [...strip.querySelectorAll('[role="tab"]')]
        if (first === undefined) return false
        first.click()
        return true
      }
      /**
       * Whether the Plugins page is already showing its card list. DSH
       * 0.3.0-rc.5 renders no tab strip at all when no plugin contributes a
       * tab; in that case there is nothing to switch back to and the card
       * anchors are the only reliable signal that the list has mounted.
       */
      const pluginListReady = () => selectInstalledTab()
        || (document.querySelector('[data-plugin-header-part="tabs"]') === null
          && document.querySelector('[data-plugin-item]') !== null)
      /**
       * Put the Plugins page into its list view before a result is reached.
       *
       * DSH 0.2.1+ publishes `pluginNavigation` for exactly this: `openList`
       * selects the panel, returns to the Installed tab, and closes any bundle
       * or official-plugin detail page — without which the tab strip (and the
       * cards) are not rendered at all. Builds without it fall back to the
       * `layout` service and the page's first tab.
       */
      const openPluginList = async (panelId, label) => {
        const navigation = callSafe(() => ctx.get('pluginNavigation'))
        if (typeof navigation?.openList === 'function') {
          const opened = callSafe(() => { navigation.openList(); return true })
          if (opened === true) {
            for (let attempt = 0; attempt < 6; attempt += 1) {
              if (pluginListReady()) return true
              await delay(90)
            }
            return false
          }
        }
        if (!selectMainPanel(panelId, label)) return false
        for (let attempt = 0; attempt < 8; attempt += 1) {
          if (pluginListReady()) return true
          await delay(90)
        }
        return false
      }
      /** Jump to a page result; falls back to showing a manual hint. */
      const jumpToPage = async (item) => {
        if (!clickNavButton(item.label)) return false
        return waitForActiveSection(String(item.label ?? '').trim())
      }
      /** Jump to an in-page option: open its page, select its tab, flash its row. */
      const jumpToOption = async (item) => {
        if (item?.panelId !== undefined) return jumpToPanelOption(item)
        const pageLabel = String(item.pageLabel ?? item.parentLabel ?? '').trim()
        if (!clickNavButton(pageLabel)) return false
        if (!await waitForActiveSection(pageLabel)) return false
        const label = item.label
        const buttons = panelButtons()
        const tab = buttons.find((b) =>
          b.getAttribute('role') === 'tab' && (b.textContent ?? '').trim() === label)
        if (tab) { tab.click(); await delay(120) }
        const waitForRow = async () => {
          for (let attempt = 0; attempt < 4; attempt += 1) {
            if (flashOptionRow(item)) return true
            await delay(80)
          }
          return false
        }
        if (await waitForRow()) return true
        // Plugin settings can live inside a collapsed disclosure card. Reveal
        // cards one at a time until the indexed row exists, then flash it.
        for (const button of collapsedSettingCards()) {
          button.click()
          await delay(110)
          if (await waitForRow()) return true
        }
        return false
      }
      /** Highlight the rendered row card for one indexed option. */
      const flashOptionRow = (item) => {
        try {
          let target = null
          let card = null
          if (item.slot === 'plugins.item') {
            // The slot sits in the card's description; the clickable card is
            // Plugin Manager's own `li[data-plugin-item="<id>"]`. Prefer that
            // anchor (DSH 0.3, including rc.5's added control slot), then fall
            // back to visible text for builds that only expose slot wrappers.
            const cards = [...document.querySelectorAll('[data-plugin-item]')]
            card = cards.find((node) => String(node.getAttribute?.('data-plugin-item') ?? '') === String(item.id ?? '')) ?? null
            if (card === null) card = cards.find((node) => (node.textContent ?? '').includes(item.label)) ?? null
          } else if (typeof item.rowIndex === 'number') {
            const container = document.querySelector(`[data-slot="${item.slot}"]`)
            card = container?.children?.[item.rowIndex] ?? null
            if (card && !(card.textContent ?? '').includes(item.label)) card = null
          }
          if (!card) {
            const nodes = [...document.querySelectorAll(`[data-slot="${item.slot}"]`)]
            const rows = nodes.length === 1 && nodes[0].childElementCount > 0
              ? [...nodes[0].children]
              : nodes
            card = rows.find((n) => (n.textContent ?? '').includes(item.label)) ?? null
          }
          if (card) {
            if (item.inner) {
              let best = null
              let bestLen = Infinity
              for (const el of card.querySelectorAll('*')) {
                const t = (el.textContent ?? '')
                if (t.includes(item.label) && t.length < bestLen) {
                  best = el
                  bestLen = t.length
                }
              }
              target = best ?? card
            } else {
              target = card
            }
          }
          if (!target) return false
          target.scrollIntoView({ block: 'nearest' })
          target.classList.remove('sss-flash')
          void target.offsetWidth // restart animation if re-flashed
          target.classList.add('sss-flash')
          setTimeout(() => target.classList.remove('sss-flash'), 1900)
          return true
        } catch {
          return false
        }
      }
      /**
       * Jump to a result that lives on a standalone panel (DSH 0.3's Plugins
       * page). The destination is prepared while Settings still covers it:
       * programmatic clicks reach the panel beneath the modal, and a failure
       * can still report inside the search panel. Only a prepared destination
       * dismisses the modal, so the user never sees Settings vanish into
       * nothing. A tab needs no flash — selecting it is the destination.
       */
      const jumpToPanelOption = async (item) => {
        const panelId = String(item?.panelId ?? '').trim()
        if (panelId === '') return false
        if (!await openPluginList(panelId, item.parentLabel)) return false
        if (item.tab === true) {
          let opened = false
          for (let attempt = 0; attempt < 6 && !opened; attempt += 1) {
            opened = clickContributedTab(item.label)
            if (!opened) await delay(90)
          }
          if (!opened) return false
        } else {
          let flashed = false
          for (let attempt = 0; attempt < 6 && !flashed; attempt += 1) {
            flashed = flashOptionRow(item)
            if (!flashed) await delay(90)
          }
          if (!flashed) return false
        }
        closeSettingsModal()
        if (settingsModal() !== null) {
          await delay(120)
          if (!closeSettingsModal()) log('warn', '设置面板未能自动关闭', { panel: panelId })
        }
        return true
      }
      return { jumpToPage, jumpToOption }
    }

    /**
     * Resolve the running DSH build's settings/LLM read faces.
     *
     * DSH 0.2 (the official desktop and `dsh web` release) and later expose
     * host capabilities as Typert Remote namespaces: `remote.settings.describe()`
     * and `remote.llm.listConfigurableProviders()` each resolve to
     * `{ ok: true, value } | { ok: false, error }`.
     *
     * @param ctx - the client plugin context.
     * @returns the read face, or null when this build exposes no settings Remote.
     */
    const resolveDshModelFace = (ctx) => {
      const remoteSettings = ctx.get('remote.settings')
      if (remoteSettings === undefined || remoteSettings === null) return null
      const remoteLlm = ctx.get('remote.llm')
      return {
        describe: async () => {
          const response = await remoteSettings.describe()
          if (!response?.ok) throw new Error(response?.error?.message || 'settings.describe failed')
          return response.value
        },
        configuredProviders: async () => {
          if (typeof remoteLlm?.listConfigurableProviders !== 'function') return null
          const response = await remoteLlm.listConfigurableProviders().catch(() => null)
          return response?.ok ? response.value : null
        },
      }
    }

    /** DSH's built-in DeepSeek routes and the namespaces that own them. */
    const DEEPSEEK_PROVIDERS = new Set(['deepseek-official', 'deepseek-account'])
    const DEEPSEEK_SETTINGS = new Set(['llm-deepseek', 'llm-deepseek-api-key', 'llm-deepseek-account'])
    /** The endpoint the shipped DeepSeek adapter falls back to (`PUBLIC_BASE_URL`). */
    const DEEPSEEK_PUBLIC_BASE_URL = 'https://api.deepseek.com/anthropic'
    /**
     * Whether one provider route is a built-in DeepSeek one.
     * @param providerId - the route's provider id.
     * @param settingsNs - the settings namespace the route reads, when known.
     * @returns true for the shipped DeepSeek routes.
     */
    const isBuiltInDeepseekRoute = (providerId, settingsNs) =>
      DEEPSEEK_PROVIDERS.has(String(providerId ?? '')) || DEEPSEEK_SETTINGS.has(String(settingsNs ?? ''))

    /**
     * Read the model fields of DSH's current default model; credentials are
     * never requested. `agent-default-model` names the provider and the model,
     * the provider's own settings namespace carries the Base URL, and the model
     * profile inside that namespace may override the wire protocol.
     *
     * A built-in DeepSeek route keeps its endpoint in the adapter rather than in
     * settings, so nothing is importable from the namespace there. Those routes
     * fall back to the endpoint DSH itself calls — the adapter resolves
     * `config.baseURL ?? $DEEPSEEK_BASE_URL ?? https://api.deepseek.com/anthropic`,
     * and only the last of those is visible to a browser — so importing the
     * default DeepSeek model still yields a usable address.
     *
     * @param ctx - the client plugin context.
     * @param t - translate function for the failure messages.
     * @returns `{ provider, baseUrl, model, builtin? }`, or null when DSH has no default model.
     * @throws when this build exposes no settings API, or the default model has no Base URL.
     */
    const readDshModelConfig = async (ctx, t) => {
      const face = resolveDshModelFace(ctx)
      if (face === null) throw new Error(t('aiDshImportApi'))
      const described = await face.describe()
      const namespaces = new Map((described?.namespaces ?? []).map((view) => [view.ns, view]))
      const defaultModel = namespaces.get('agent-default-model')?.value ?? {}
      const providerId = String(defaultModel.provider ?? '').trim()
      const modelId = String(defaultModel.model ?? '').trim()
      if (!modelId) return null
      const readPath = (value, path) => (path ?? []).reduce((current, key) => current?.[key], value)
      const providers = await face.configuredProviders()
      const providerRow = Array.isArray(providers) ? providers.find((entry) => entry.provider === providerId) : undefined
      const modelNamespace = namespaces.get(providerRow?.settingsNs || 'llm-pi-ai')
      const providerProfile = providerRow
        ? readPath(modelNamespace?.value, providerRow.settingsPath) ?? {}
        : modelNamespace?.value?.providers?.[providerId] ?? {}
      const configuredModels = Array.isArray(providerProfile.models) ? providerProfile.models : []
      const modelProfile = configuredModels.find((entry) => entry?.id === modelId) ?? {}
      // The built-in DeepSeek routes fix their protocol in the adapter: whatever
      // address they use, they speak Messages.
      const deepseekRoute = isBuiltInDeepseekRoute(providerId, providerRow?.settingsNs)
      let protocol = String(modelProfile.api ?? providerProfile.api ?? '').trim()
      let baseUrl = String(providerProfile.baseURL ?? '').trim()
      if (deepseekRoute && protocol === '') protocol = 'anthropic-messages'
      let builtin = false
      if (baseUrl === '' && deepseekRoute) {
        // Nothing is importable from settings, so mirror the endpoint the
        // adapter itself falls back to (`PUBLIC_BASE_URL`).
        baseUrl = DEEPSEEK_PUBLIC_BASE_URL
        builtin = true
      }
      if (!baseUrl) throw new Error(t('aiDshImportNoBaseUrl').replace('{model}', modelId))
      return {
        provider: providerId.toLowerCase() === 'ollama' || protocol === 'ollama'
          ? 'ollama'
          : protocol === 'anthropic-messages' ? 'anthropic' : 'openai',
        baseUrl,
        model: modelId,
        ...builtin ? { builtin: true } : {},
      }
    }

    /* ---------- Plugin entry: inventory, UI components, slot registration ---------- */

    function apply(ctx) {
      log('info', '应用装载', { version: PKG_VERSION })
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'settings-search: dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.effect(() => {
        const remove = installStyles()
        return () => { if (typeof remove === 'function') remove() }
      }, 'settings-search: styles')

      // Named `indexModel`, not `model`: UI components keep their own `model`
      // state (the AI model id), which would shadow this object and turn
      // `model.readSections` into a string property lookup.
      const indexModel = createModel(ctx)
      const indexControls = { resetHarvest: indexModel.resetHarvest, persistIndex: indexModel.persistIndex }
      const navigator = createNavigator(ctx)
      let pluginInventoryToken = 0

      /** Apply one plugin inventory as the index fingerprint, invalidating on change. */
      const applyPluginFingerprint = (rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return
        if (indexModel.applyIndexFingerprint('manager:' + otherPluginFingerprint(rows))) {
          window.dispatchEvent(new CustomEvent(INDEX_INVALID_EVENT))
          log('info', '检测到其它插件变化，将重建设置索引', {})
        }
      }

      /**
       * Read the installed plugin inventory from DSH 0.2's `remote.pluginManager`
       * namespace. Both calls answer `{ ok, value }`: bundles carry `name` and
       * `version`, plugin rows carry `entryId`/`moduleName` and a fiber phase.
       *
       * @param face - the `remote.pluginManager` service.
       * @returns inventory rows for otherPluginFingerprint().
       */
      const readRemotePluginInventory = async (face) => {
        const [bundles, plugins] = await Promise.all([
          typeof face?.listBundles === 'function' ? face.listBundles().catch(() => null) : null,
          typeof face?.listPlugins === 'function' ? face.listPlugins().catch(() => null) : null,
        ])
        const rows = []
        if (bundles?.ok === true) {
          for (const row of bundles.value ?? []) rows.push({ id: row?.name, npm: row?.name, version: row?.version, enabled: row?.enabled })
        }
        if (plugins?.ok === true) {
          for (const row of plugins.value ?? []) rows.push({ id: row?.entryId, npm: row?.moduleName, enabled: row?.enabled })
        }
        return rows
      }

      const syncRemotePluginInventory = async (face) => {
        const token = ++pluginInventoryToken
        try {
          const rows = await readRemotePluginInventory(face)
          if (token !== pluginInventoryToken) return
          applyPluginFingerprint(rows)
        } catch {
          // Keep the last trusted fingerprint when the inventory read fails.
        }
      }

      /**
       * Whether this build exposes a plugin inventory to watch. Without one the
       * seat fingerprint is the only change signal.
       */
      const hasPluginInventory = () => {
        const remote = ctx.get('remote.pluginManager')
        return remote !== undefined && remote !== null
      }

      /**
       * Re-check the DSH 0.2 inventory. The Remote namespace has no change event,
       * so the check runs when the namespace arrives and whenever the settings
       * panel mounts (installs and updates land between the two).
       */
      const refreshPluginInventory = () => {
        const face = ctx.get('remote.pluginManager')
        if (face !== undefined && face !== null) void syncRemotePluginInventory(face)
      }

      ctx.inject(['remote.pluginManager'], (inner) => {
        void syncRemotePluginInventory(inner.get('remote.pluginManager'))
        return () => { pluginInventoryToken += 1 }
      }, 'settings-search: remote plugin inventory fingerprint')

      /* ---------- UI components ---------- */

      const SearchIcon = React.createElement('svg', {
        className: 'sss-icon',
        viewBox: '0 0 16.5 16.5',
        width: 16,
        height: 16,
        xmlns: 'http://www.w3.org/2000/svg',
        'aria-hidden': 'true',
      }, [
        React.createElement('path', {
          d: 'M11.894845 6.647401C11.894845 3.725463 9.534486 1.356779 6.623219 1.35657C3.711786 1.35657 1.351635 3.725338 1.351635 6.647401C1.351843 9.569296 3.711911 11.938273 6.623219 11.938273C9.534361 11.938064 11.894637 9.569171 11.894845 6.647401ZM13.245462 6.647401C13.245254 10.317935 10.280401 13.293613 6.623219 13.293821C2.965871 13.293821 0.000204 10.31806 0 6.647401C0 2.976574 2.965746 0 6.623219 0C10.280526 0.000205 13.245462 2.9767 13.245462 6.647401Z',
          fill: 'currentColor',
        }),
        React.createElement('path', {
          d: 'M16.000417 15.041079L15.044449 16.000433L11.530434 12.473588L12.486298 11.514234L16.000417 15.041079Z',
          fill: 'currentColor',
        }),
      ])

      /**
       * The settings navigation row's glyph.
       *
       * The shell paints a fallback gear for every section id it does not know
       * (`navIcon()` in dsh-client-ui-settings-general), so a section that wants
       * its own mark registers `settings.section.icon` under the same id as its
       * `settings.section`; a mismatched id is never rendered. The shell owns the
       * button, the label, and the active-state color — this component only draws
       * the mark at the requested pixel size in `currentColor`.
       *
       * One magnifier, drawn as an outline in `currentColor` so it follows the
       * row's text color. 16px is the size the shell asks for; nothing inside the
       * lens survives that small a canvas, so the lens stays empty and only its
       * proportions carry the mark.
       */
      function SettingsSectionIcon({ size = 16 } = {}) {
        return React.createElement('svg', {
          className: 'sss-nav-icon',
          viewBox: '0 0 16 16',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          xmlns: 'http://www.w3.org/2000/svg',
          focusable: 'false',
          'aria-hidden': 'true',
        }, [
          React.createElement('circle', { key: 'lens', cx: 6.5, cy: 6.4, r: 4.4 }),
          React.createElement('path', { key: 'handle', d: 'M9.85 9.8L13.9 13.9' }),
        ])
      }

      /** Feature cards shown in the first-run welcome modal. */
      const WELCOME_FEATURES = [
        { icon: '🔍', titleKey: 'wlFeature1Title', descKey: 'wlFeature1Desc' },
        { icon: '🔤', titleKey: 'wlFeature2Title', descKey: 'wlFeature2Desc' },
        { icon: '🤖', titleKey: 'wlFeature3Title', descKey: 'wlFeature3Desc' },
        { icon: '🧭', titleKey: 'wlFeature4Title', descKey: 'wlFeature4Desc' },
        { icon: '🧾', titleKey: 'wlFeature5Title', descKey: 'wlFeature5Desc' },
        { icon: '⚡', titleKey: 'wlFeature6Title', descKey: 'wlFeature6Desc' },
      ]

      /** First-run onboarding modal rendered as a fixed overlay. */
      function Welcome({ t, onClose, onOpenPanel }) {
        return React.createElement('div', {
          className: 'sss-wl-overlay',
          onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
        }, [
          React.createElement('div', { className: 'sss-wl', role: 'dialog', 'aria-modal': 'true' }, [
            React.createElement('div', { className: 'sss-wl-header' }, [
              React.createElement('div', { className: 'sss-wl-headText' }, [
                React.createElement('h2', { className: 'sss-wl-title' }, t('wlTitle')),
                React.createElement('p', { className: 'sss-wl-subtitle' }, t('wlSubtitle')),
              ]),
              React.createElement('button', { className: 'sss-wl-close', type: 'button', 'aria-label': t('close'), onClick: onClose }, '✕'),
            ]),
            React.createElement('ul', { className: 'sss-wl-features' },
              WELCOME_FEATURES.map((f) => React.createElement('li', { className: 'sss-wl-feature', key: f.titleKey }, [
                React.createElement('span', { className: 'sss-wl-feature-icon', 'aria-hidden': 'true' }, f.icon),
                React.createElement('span', { className: 'sss-wl-feature-body' }, [
                  React.createElement('span', { className: 'sss-wl-feature-title' }, t(f.titleKey)),
                  React.createElement('p', { className: 'sss-wl-feature-desc' }, t(f.descKey)),
                ]),
              ]))),
            React.createElement('div', { className: 'sss-wl-footer' }, [
              React.createElement('button', { className: 'sss-wl-btn sss-wl-primary', type: 'button', onClick: onClose }, t('wlStart')),
              React.createElement('button', { className: 'sss-wl-btn', type: 'button', onClick: onOpenPanel }, t('wlOpenPanel')),
            ]),
          ]),
        ])
      }

      /** Destructive-action confirmation modal (danger-styled confirm button). */
      function ConfirmModal({ t, title, desc, confirmLabel, cancelLabel, onConfirm, onCancel }) {
        return React.createElement('div', {
          className: 'sss-cf-overlay',
          onMouseDown: (event) => { if (event.target === event.currentTarget) onCancel() },
        }, [
          React.createElement('div', { className: 'sss-cf', role: 'dialog', 'aria-modal': 'true' }, [
            React.createElement('div', { className: 'sss-cf-header' }, [
              React.createElement('div', { className: 'sss-cf-headText' }, [
                React.createElement('h2', { className: 'sss-cf-title' }, title),
                React.createElement('p', { className: 'sss-cf-desc' }, desc),
              ]),
              React.createElement('button', { className: 'sss-cf-close', type: 'button', 'aria-label': t('close'), onClick: onCancel }, '✕'),
            ]),
            React.createElement('div', { className: 'sss-cf-actions' }, [
              React.createElement('button', { className: 'sss-cf-btn sss-cf-danger', type: 'button', onClick: onConfirm }, confirmLabel),
              React.createElement('button', { className: 'sss-cf-btn', type: 'button', onClick: onCancel }, cancelLabel),
            ]),
          ]),
        ])
      }

      /**
       * Read-only log viewer. Shows the host log tail when the host answered and
       * the current session's ring otherwise, with the file path (or the reason
       * the file is unavailable) spelled out above the text.
       */
      function LogViewer({ t, view }) {
        return React.createElement('div', {
          className: 'sss-lv-overlay',
          onMouseDown: (event) => { if (event.target === event.currentTarget) view.onClose() },
        }, [
          React.createElement('div', { className: 'sss-lv', role: 'dialog', 'aria-modal': 'true' }, [
            React.createElement('div', { className: 'sss-lv-header' }, [
              React.createElement('span', { className: 'sss-lv-title' }, t('logViewerTitle')),
              React.createElement('button', { className: 'sss-lv-close', type: 'button', 'aria-label': t('close'), onClick: () => view.onClose() }, '✕'),
            ]),
            React.createElement('p', { className: 'sss-lv-meta' }, view.metaText),
            view.truncated ? React.createElement('p', { className: 'sss-lv-meta' }, t('logViewerTruncated')) : null,
            React.createElement('pre', { className: 'sss-lv-body' }, view.text === '' ? t('logViewerEmpty') : view.text),
            React.createElement('div', { className: 'sss-lv-actions' }, [
              React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: view.loading, onClick: () => view.onRefresh() },
                view.loading ? t('logViewerLoading') : t('logViewerRefresh')),
              React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => view.onOpenFolder() }, t('logOpenDir')),
              React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => view.onCopy() },
                view.copied ? t('logViewerCopied') : t('logViewerCopy')),
              React.createElement('button', { className: 'sss-vr-btn sss-vr-primary', type: 'button', onClick: () => view.onClose() }, t('logViewerClose')),
            ]),
          ]),
        ])
      }

      function SettingsHeaderSearch() {
        const [query, setQuery] = React.useState('')
        const [open, setOpen] = React.useState(false)
        const [searchStyle, setSearchStyleState] = React.useState(readSearchStyle)
        const [pageOpen, setPageOpen] = React.useState(false)
        const [shortcutEnabled, setShortcutEnabled] = React.useState(searchShortcutEnabled)
        const [showWelcome, setShowWelcome] = React.useState(() => !welcomed())
        const [tick, setTick] = React.useState(0)
        const [warming, setWarming] = React.useState(false)
        const [, forceTick] = React.useReducer((x) => x + 1, 0)
        void tick
        const [aiEnabled, setAiEnabled] = React.useState(aiSearchEnabled)
        const [aiKeywords, setAiKeywords] = React.useState([])
        const [aiStatus, setAiStatus] = React.useState('idle')
        const aiAbortRef = React.useRef(null)

        React.useEffect(() => {
          const watched = ['settings.section', ...DEEP_SLOTS.map((c) => c.slot)]
          const offs = [
            ...watched.map((slot) => ctx.slots.subscribe(slot, forceTick)),
            ctx.locale.subscribe(forceTick),
          ]
          // Grow the index whenever the panel body re-renders (visits new pages).
          // DOM mutations arrive in bursts (animations, list mounts), so the
          // harvest pass runs at most once per throttle window (trailing edge).
          let warmAlive = true
          let warmAttempts = 0
          let mutatorAlive = true
          let throttleTimer = null
          const onMutate = () => {
            if (!mutatorAlive) return
            if (indexModel.runHarvest()) setTick((x) => x + 1)
            if (!warmed && activeSectionLabel() !== '') {
              void warmAllSections(indexModel, () => setWarming(true), () => setWarming(false)).then((done) => {
                if (!warmAlive) return
                if (done) setTick((x) => x + 1)
              }).catch(() => {})
            }
          }
          const observer = typeof MutationObserver === 'function'
            ? new MutationObserver(() => {
                if (throttleTimer !== null) return
                throttleTimer = setTimeout(() => {
                  throttleTimer = null
                  onMutate()
                }, 120)
              })
            : null
          observer?.observe(document.body, { childList: true, subtree: true })
          const tryWarm = () => {
            void warmAllSections(indexModel, () => setWarming(true), () => setWarming(false)).then((done) => {
              if (!warmAlive) return
              if (done) { setTick((x) => x + 1); return }
              warmAttempts += 1
              if (warmAttempts < 4) setTimeout(tryWarm, 700)
            }).catch(() => {})
          }
          const warm = setTimeout(() => {
            indexModel.runHarvest()
            setTick((x) => x + 1)
            tryWarm()
          }, 800)
          return () => {
            warmAlive = false
            mutatorAlive = false
            for (const off of offs) off()
            observer?.disconnect()
            clearTimeout(warm)
            if (throttleTimer !== null) clearTimeout(throttleTimer)
          }
        }, [])

        React.useEffect(() => {
          // DSH 0.2 answers the plugin inventory through `remote.pluginManager`
          // with no change event, so re-check it every time the panel mounts.
          refreshPluginInventory()
          // Without any plugin inventory, the seats the index was built from are
          // the only available change signal: re-apply them on every mount, so a
          // page or row that appeared since the last visit invalidates the index.
          const fallback = setTimeout(() => {
            if (hasPluginInventory()) return
            if (indexModel.applyIndexFingerprint(indexModel.slotsFingerprint())) {
              window.dispatchEvent(new CustomEvent(INDEX_INVALID_EVENT))
            }
          }, 3000)
          const onInvalid = () => { setWarming(false); setTick((value) => value + 1) }
          window.addEventListener(INDEX_INVALID_EVENT, onInvalid)
          return () => {
            clearTimeout(fallback)
            window.removeEventListener(INDEX_INVALID_EVENT, onInvalid)
          }
        }, [])

        React.useEffect(() => {
          const onWelcome = (event) => { if (event?.detail === true) setShowWelcome(true) }
          window.addEventListener(WELCOME_EVENT, onWelcome)
          return () => window.removeEventListener(WELCOME_EVENT, onWelcome)
        }, [])

        React.useEffect(() => {
          const sync = () => setSearchStyleState(readSearchStyle())
          window.addEventListener(SEARCH_STYLE_EVENT, sync)
          return () => window.removeEventListener(SEARCH_STYLE_EVENT, sync)
        }, [])

        // A style switch must not carry an open popup from the previous layout
        // into the new one. The host can keep this component mounted while the
        // settings choice changes, so reset transient view state explicitly.
        React.useEffect(() => {
          setOpen(false)
          setPageOpen(false)
          setHint(null)
        }, [searchStyle])

        React.useEffect(() => {
          const sync = () => setShortcutEnabled(searchShortcutEnabled())
          window.addEventListener(SEARCH_SHORTCUT_EVENT, sync)
          return () => window.removeEventListener(SEARCH_SHORTCUT_EVENT, sync)
        }, [])

        React.useEffect(() => {
          const sync = () => setAiEnabled(aiSearchEnabled())
          const onConfig = () => forceTick()
          window.addEventListener(AI_TOGGLE_EVENT, sync)
          window.addEventListener(AI_CONFIG_EVENT, onConfig)
          return () => {
            window.removeEventListener(AI_TOGGLE_EVENT, sync)
            window.removeEventListener(AI_CONFIG_EVENT, onConfig)
            aiAbortRef.current?.abort()
          }
        }, [])

        const q = query.trim().toLowerCase()
        const tokens = q.split(/\s+/).filter(Boolean)

        const sections = indexModel.readSections()
        const deeps = q !== '' ? indexModel.readDeep() : []
        const expandedKeywords = new Map(tokens.map((tok) => [tok, intentKeywords(tok)]))
        const mappedSections = q === '' ? [] : sections.map((s) => ({
          ...s,
          keys: pinyinKeys(s.label),
          hay: `${s.label} ${s.id}`.toLowerCase(),
        }))
        const mappedOptions = q === '' ? [] : deeps.map((o) => ({
          ...o,
          keys: pinyinKeys(`${o.label} ${o.parentLabel}`),
          hay: `${o.hay} ${o.parentLabel} ${o.id} ${o.slot}`.toLowerCase(),
        }))
        const shownPages = mappedSections.filter((s) => directMatch(s, s.hay, tokens))
        const shownOptions = mappedOptions.filter((o) => directMatch(o, o.hay, tokens))
        const intentRelated = [
          ...mappedSections
            .map((s) => ({ item: s, kind: 'page', via: localRelatedKeyword(s, s.hay, tokens, expandedKeywords) }))
            .filter((r) => r.via !== null),
          ...mappedOptions
            .map((o) => ({ item: o, kind: 'option', via: localRelatedKeyword(o, o.hay, tokens, expandedKeywords) }))
            .filter((r) => r.via !== null),
        ]
        const localResultsEmpty = shownPages.length === 0 && shownOptions.length === 0 && intentRelated.length === 0
        const aiRelated = localResultsEmpty
          ? [
              ...mappedSections
                .map((s) => ({ item: s, kind: 'page', via: aiRelatedKeyword(s, s.hay, aiKeywords) }))
                .filter((r) => r.via !== null),
              ...mappedOptions
                .map((o) => ({ item: o, kind: 'option', via: aiRelatedKeyword(o, o.hay, aiKeywords) }))
                .filter((r) => r.via !== null),
            ]
          : []
        const related = [...intentRelated, ...aiRelated].slice(0, 8)
        const none = q !== '' && shownPages.length === 0 && shownOptions.length === 0 && related.length === 0
        const results = [...shownPages, ...shownOptions, ...related.map((r) => r.item)]

        const cfg = aiConfig()
        const aiConfigured = aiConfigReady(cfg)
        const aiReady = aiEnabled && aiConfigured && q.length >= 2 && localResultsEmpty
        React.useEffect(() => {
          setAiKeywords([])
          setAiStatus('idle')
          if (!aiReady) return
          let alive = true
          const controller = new AbortController()
          const timer = setTimeout(() => {
            aiAbortRef.current?.abort()
            aiAbortRef.current = controller
            setAiStatus('loading')
            const labels = [...new Set([
              ...sections.map((item) => item.label),
              ...deeps.map((item) => `${item.parentLabel} ${item.label}`),
            ].map((label) => label.trim()).filter(Boolean))].slice(0, 48).join('\n')
            requestAiKeywords(q, labels, controller.signal).then((keywords) => {
              if (!alive) return
              setAiKeywords(keywords)
              setAiStatus(keywords.length > 0 ? 'ready' : 'idle')
            }).catch((error) => {
              if (!alive || error.name === 'AbortError') return
              setAiKeywords([])
              setAiStatus('error')
            }).finally(() => {
              if (aiAbortRef.current === controller) aiAbortRef.current = null
            })
          }, 700)
          return () => {
            alive = false
            clearTimeout(timer)
            controller.abort()
          }
        }, [aiReady, aiEnabled, q, cfg.provider, cfg.baseUrl, cfg.model, cfg.apiKey])

        const loggedQueryRef = React.useRef('')
        React.useEffect(() => {
          if (q === '') return
          if (loggedQueryRef.current === q) return
          loggedQueryRef.current = q
          log('info', '搜索', { query: query.slice(0, 50), pages: shownPages.length, options: shownOptions.length, related: related.length })
        }, [q, shownPages.length, shownOptions.length, related.length])

        const [hint, setHint] = React.useState(null)
        const [active, setActive] = React.useState(0)
        const popRef = React.useRef(null)
        const inputRef = React.useRef(null)
        const pageMode = searchStyle === 'page'
        const topMode = searchStyle === 'top'
        const activeIndex = Math.min(active, Math.max(results.length - 1, 0))

        React.useEffect(() => { setActive(0) }, [query])
        React.useEffect(() => {
          if (!pageMode || !pageOpen) return
          const timer = setTimeout(() => inputRef.current?.focus(), 0)
          return () => clearTimeout(timer)
        }, [pageMode, pageOpen])
        React.useEffect(() => {
          if (!shortcutEnabled) return
          const onKeyDown = (event) => {
            if (!event.ctrlKey && !event.metaKey) return
            if (event.altKey || event.shiftKey || event.key !== 'f' && event.key !== 'F') return
            event.preventDefault()
            if (pageMode) {
              setPageOpen(true)
              return
            }
            setHint(null)
            setOpen(true)
            inputRef.current?.focus()
          }
          window.addEventListener('keydown', onKeyDown)
          return () => window.removeEventListener('keydown', onKeyDown)
        }, [pageMode, shortcutEnabled])
        React.useEffect(() => {
          const el = popRef.current?.querySelector('.sss-item.is-active')
          el?.scrollIntoView?.({ block: 'nearest' })
        }, [activeIndex, q])
        const pick = (item) => {
          setOpen(false)
          setPageOpen(false)
          log('info', '打开设置', { kind: item.kind, id: item.id || item.key || '', label: String(item.label).slice(0, 60) })
          const jumped = item.kind === 'page'
            ? navigator.jumpToPage(item)
            : navigator.jumpToOption(item)
          Promise.resolve(jumped).then((ok) => {
            if (ok !== false) return
            log('warn', '跳转失败', { kind: item.kind, slot: item.slot ?? '', panel: item.panelId ?? '' })
            setHint(item.kind === 'page' ? item.label : `${item.parentLabel} › ${item.label}`)
          })
        }

        const dismissWelcome = () => {
          setWelcomed()
          setShowWelcome(false)
        }
        const openPanelFromWelcome = () => {
          dismissWelcome()
          clickNavButton(t('updn'))
        }

        const mark = (text) => React.createElement('mark', { className: 'sss-hit' }, text)

        /** Highlight the matched substring, or the pinyin-covered prefix. */
        const highlightLabel = (item) => {
          const label = item.label
          const lower = label.toLowerCase()
          let bestStart = -1
          let bestLen = 0
          for (const tok of tokens) {
            const at = lower.indexOf(tok)
            if (at !== -1 && (bestStart === -1 || at < bestStart)) {
              bestStart = at
              bestLen = tok.length
            }
          }
          if (bestStart !== -1) {
            return [
              label.slice(0, bestStart),
              mark(label.slice(bestStart, bestStart + bestLen)),
              label.slice(bestStart + bestLen),
            ]
          }
          const keys = item.keys
          if (keys !== null && tokens.length > 0) {
            const tok = tokens[0]
            const consumed = keys.initials.startsWith(tok)
              ? tok.length
              : keys.full.startsWith(tok) ? pinyinPrefixChars(label, tok.length) : 0
            if (consumed > 0) {
              const cut = Math.min(consumed, label.length)
              return [mark(label.slice(0, cut)), label.slice(cut)]
            }
          }
          return [label]
        }

        const kindBadge = (via, fallback) => React.createElement('span', {
          className: 'sss-item-kind' + (via ? ' sss-via' : ''),
        }, via ?? fallback)

        const renderPage = (item, flatIndex, via) => React.createElement('li', {
          key: 'page:' + item.id,
          className: 'sss-item' + (flatIndex === activeIndex ? ' is-active' : ''),
          onMouseDown: () => pick(item),
          onMouseEnter: () => setActive(flatIndex),
        }, [
          React.createElement('span', { className: 'sss-item-label' }, highlightLabel(item)),
          kindBadge(via, t('page')),
        ])
        const renderOption = (item, flatIndex, via) => React.createElement('li', {
          key: item.key,
          className: 'sss-item' + (flatIndex === activeIndex ? ' is-active' : ''),
          onMouseDown: () => pick(item),
          onMouseEnter: () => setActive(flatIndex),
        }, [
          React.createElement('span', { className: 'sss-item-col' }, [
            React.createElement('span', { className: 'sss-item-label' }, highlightLabel(item)),
            React.createElement('span', { className: 'sss-item-path' }, [
              item.parentLabel,
              item.panelId === undefined
                ? null
                : React.createElement('span', { className: 'sss-item-tag' }, t('panelTag')),
            ]),
          ]),
          kindBadge(via, t('option')),
        ])

        const resultsNode = none
          ? (aiStatus === 'loading'
              ? React.createElement('p', { className: 'sss-ai-note' }, t('aiThinking'))
              : aiStatus === 'error'
                ? React.createElement('p', { className: 'sss-ai-note' }, t('aiUnavailable'))
                : (aiEnabled && !aiConfigured)
                  ? React.createElement('p', { className: 'sss-ai-note' }, t('aiNeedConfig'))
                  : React.createElement('p', { className: 'sss-empty' }, t('empty')))
          : React.createElement('div', { className: 'sss-groups' }, [
              shownPages.length > 0 ? React.createElement('div', { className: 'sss-group' }, [
                React.createElement('div', { className: 'sss-group-title' }, t('pages')),
                React.createElement('ul', { className: 'sss-list' },
                  shownPages.map((item, i) => renderPage(item, i))),
              ]) : null,
              shownOptions.length > 0 ? React.createElement('div', { className: 'sss-group' }, [
                React.createElement('div', { className: 'sss-group-title' }, t('options')),
                React.createElement('ul', { className: 'sss-list' },
                  shownOptions.map((item, i) => renderOption(item, shownPages.length + i))),
              ]) : null,
              related.length > 0 ? React.createElement('div', { className: 'sss-group' }, [
                React.createElement('div', { className: 'sss-group-title' }, t('guess')),
                React.createElement('ul', { className: 'sss-list' },
                  related.map((r, i) => r.kind === 'page'
                    ? renderPage(r.item, shownPages.length + shownOptions.length + i, r.via)
                    : renderOption(r.item, shownPages.length + shownOptions.length + i, r.via))),
              ]) : null,
            ])

        const searchInput = React.createElement('input', {
          className: pageMode ? 'sss-input sss-page-input' : 'sss-input',
          value: query,
          placeholder: t('placeholder'),
          spellCheck: false,
          // Every keystroke re-filters the whole index: a pasted novel must not
          // become a long-running loop in the settings panel.
          maxLength: 200,
          ref: inputRef,
          onKeyDown: (e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              if (results.length > 0) setActive(Math.min(activeIndex + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive(Math.max(activeIndex - 1, 0))
            } else if (e.key === 'Enter') {
              const item = results[activeIndex]
              if (item) { e.preventDefault(); pick(item) }
            } else if (e.key === 'Escape') {
              if (pageMode) setPageOpen(false)
              else setOpen(false)
            }
          },
          onChange: (e) => { setQuery(e.target.value); setHint(null); setOpen(true) },
          onFocus: () => setOpen(true),
          onBlur: () => setOpen(false),
        })
        const clearButton = query !== '' ? React.createElement('button', {
          className: 'sss-clear',
          type: 'button',
          onClick: () => { setQuery(''); setHint(null); setOpen(false) },
        }, '✕') : null
        const pageTriggerButton = React.createElement('button', {
          className: 'sss-trigger sss-top-trigger',
          type: 'button',
          onClick: () => setPageOpen(true),
        }, [SearchIcon, t('openSearch')])

        if (pageMode && pageOpen) {
          return React.createElement(React.Fragment, null, [
            React.createElement('div', { className: 'sss-wrap' }, [
              React.createElement('div', { className: 'sss-title' }, t('title')),
              showWelcome
                ? React.createElement(Welcome, { t, onClose: dismissWelcome, onOpenPanel: openPanelFromWelcome })
                : null,
            ]),
            React.createElement('div', {
              className: 'sss-page-overlay',
              onMouseDown: (event) => { if (event.target === event.currentTarget) setPageOpen(false) },
            }, [
              React.createElement('div', {
                className: 'sss-page',
                role: 'dialog',
                'aria-modal': true,
                'aria-label': t('placeholder'),
              }, [
                React.createElement('div', { className: 'sss-page-head' }, [
                  React.createElement('button', {
                    className: 'sss-icon-btn',
                    type: 'button',
                    'aria-label': t('searchBtn'),
                    title: t('searchBtn'),
                    onClick: () => inputRef.current?.focus(),
                  }, [SearchIcon]),
                  searchInput,
                  clearButton,
                  React.createElement('button', {
                    className: 'sss-page-close',
                    type: 'button',
                    'aria-label': t('close'),
                    onClick: () => setPageOpen(false),
                  }, '✕'),
                ]),
                React.createElement('div', { className: 'sss-page-results' }, [
                  warming ? React.createElement('p', { className: 'sss-warm-note' }, t('warming')) : null,
                  q !== '' ? resultsNode : null,
                  hint !== null
                    ? React.createElement('div', { className: 'sss-guide' }, t('jumpFail').replace('{path}', hint))
                    : null,
                ]),
              ]),
            ]),
          ])
        }

        if (pageMode) {
          return React.createElement(React.Fragment, null, [
            React.createElement('div', { className: 'sss-wrap' }, [
              React.createElement('div', { className: 'sss-title' }, t('title')),
              showWelcome
                ? React.createElement(Welcome, { t, onClose: dismissWelcome, onOpenPanel: openPanelFromWelcome })
                : null,
            ]),
            React.createElement('div', { className: 'sss-wrap sss-top' }, [pageTriggerButton]),
          ])
        }

        if (topMode) {
          return React.createElement(React.Fragment, null, [
            React.createElement('div', { className: 'sss-wrap' }, [
              React.createElement('div', { className: 'sss-title' }, t('title')),
              showWelcome
                ? React.createElement(Welcome, { t, onClose: dismissWelcome, onOpenPanel: openPanelFromWelcome })
                : null,
            ]),
            React.createElement('div', { className: 'sss-wrap sss-top' }, [
              React.createElement('div', { className: 'sss-box' }, [
                React.createElement('button', {
                  className: 'sss-icon-btn',
                  type: 'button',
                  'aria-label': t('searchBtn'),
                  title: t('searchBtn'),
                  onClick: () => inputRef.current?.focus(),
                }, [SearchIcon]),
                searchInput,
                clearButton,
              ]),
              warming ? React.createElement('p', { className: 'sss-warm-note' }, t('warming')) : null,
              open && q !== '' ? React.createElement('div', { className: 'sss-pop', ref: popRef }, [resultsNode]) : null,
              hint !== null
                ? React.createElement('div', { className: 'sss-guide' }, t('jumpFail').replace('{path}', hint))
                : null,
            ]),
          ])
        }

        return React.createElement('div', { className: 'sss-wrap' }, [
          React.createElement('div', { className: 'sss-title' }, t('title')),
          React.createElement('div', { className: 'sss-box' }, [
            React.createElement('button', {
              className: 'sss-icon-btn',
              type: 'button',
              'aria-label': t('searchBtn'),
              title: t('searchBtn'),
              onClick: () => inputRef.current?.focus(),
            }, [SearchIcon]),
            searchInput,
            clearButton,
          ]),
          warming ? React.createElement('p', { className: 'sss-warm-note' }, t('warming')) : null,
          open && q !== '' ? React.createElement('div', { className: 'sss-pop', ref: popRef }, [resultsNode]) : null,
          hint !== null
            ? React.createElement('div', { className: 'sss-guide' }, t('jumpFail').replace('{path}', hint))
            : null,
          showWelcome
            ? React.createElement(Welcome, { t, onClose: dismissWelcome, onOpenPanel: openPanelFromWelcome })
            : null,
        ])
      }

      const compareSemver = (a, b) => {
        const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0)
        const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0)
        for (let i = 0; i < 3; i += 1) {
          if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0)
        }
        return 0
      }

      /** Auto-clear a transient confirmation flag (copied ✓, cleared…) after ms. */
      const useAutoReset = (active, reset, ms = 1600) => {
        React.useEffect(() => {
          if (!active) return
          const off = setTimeout(reset, ms)
          return () => clearTimeout(off)
        }, [active])
      }

      function UpdatePanel() {
        const [open, setOpen] = React.useState(true)
        const [searchStyle, setSearchStyleState] = React.useState(readSearchStyle)
        const [shortcutOn, setShortcutOn] = React.useState(searchShortcutEnabled)
        const [state, setState] = React.useState('idle') // idle | loading | newest | outdated | error
        const [latest, setLatest] = React.useState('')
        const [copied, setCopied] = React.useState(false)
        const [copyFailed, setCopyFailed] = React.useState(false)
        const [notesState, setNotesState] = React.useState('idle') // idle | loading | loaded
        const [notesBody, setNotesBody] = React.useState('')
        const [aiOn, setAiOn] = React.useState(aiSearchEnabled)
        const cfg = aiConfig()
        const [provider, setProvider] = React.useState(cfg.provider)
        const [baseUrl, setBaseUrl] = React.useState(cfg.baseUrl)
        const [model, setModel] = React.useState(cfg.model)
        const [apiKey, setApiKey] = React.useState(cfg.apiKey)
        const providerDrafts = React.useRef({})
        const testAbortRef = React.useRef(null)
        const modelsAbortRef = React.useRef(null)
        const [aiSaved, setAiSaved] = React.useState(false)
        const [testState, setTestState] = React.useState('idle') // idle | loading | ok | fail
        const [testMsg, setTestMsg] = React.useState('')
        const [aiModels, setAiModels] = React.useState([])
        const [modelsState, setModelsState] = React.useState('idle') // idle | loading | ready | fail
        const [modelsMsg, setModelsMsg] = React.useState('')
        const [dshImportState, setDshImportState] = React.useState('idle') // idle | loading | ok | fail
        const [dshImportMsg, setDshImportMsg] = React.useState('')
        const [, setLogVersion] = React.useState(0)
        const [logCopied, setLogCopied] = React.useState(false)
        const [logCopyFail, setLogCopyFail] = React.useState(false)
        const [logExportFail, setLogExportFail] = React.useState(false)
        const [logCleared, setLogCleared] = React.useState(false)
        const [logViewer, setLogViewer] = React.useState(false)
        const [logViewerState, setLogViewerState] = React.useState({ status: 'idle', text: '', size: 0, truncated: false })
        const [logViewerCopied, setLogViewerCopied] = React.useState(false)
        const [logFolderMsg, setLogFolderMsg] = React.useState('')
        const [indexState, setIndexState] = React.useState('idle')
        const [indexError, setIndexError] = React.useState('')
        const [warming, setWarming] = React.useState(false)
        const [confirmClear, setConfirmClear] = React.useState(false)
        const [confirmClearAi, setConfirmClearAi] = React.useState(false)

        React.useEffect(() => {
          const sync = () => setAiOn(aiSearchEnabled())
          window.addEventListener(AI_TOGGLE_EVENT, sync)
          return () => window.removeEventListener(AI_TOGGLE_EVENT, sync)
        }, [])

        React.useEffect(() => {
          const sync = () => setSearchStyleState(readSearchStyle())
          window.addEventListener(SEARCH_STYLE_EVENT, sync)
          return () => window.removeEventListener(SEARCH_STYLE_EVENT, sync)
        }, [])

        React.useEffect(() => {
          const sync = () => setShortcutOn(searchShortcutEnabled())
          window.addEventListener(SEARCH_SHORTCUT_EVENT, sync)
          return () => window.removeEventListener(SEARCH_SHORTCUT_EVENT, sync)
        }, [])

        useAutoReset(copied, () => { setCopied(false); setCopyFailed(false) })
        useAutoReset(aiSaved, () => setAiSaved(false))

        React.useEffect(() => {
          setTestState('idle')
          setTestMsg('')
          setAiSaved(false)
          return () => testAbortRef.current?.abort()
        }, [provider, baseUrl, model, apiKey])

        React.useEffect(() => () => modelsAbortRef.current?.abort(), [provider, baseUrl, apiKey])

        React.useEffect(() => {
          const sync = () => setLogVersion((v) => v + 1)
          window.addEventListener(LOG_EVENT, sync)
          window.addEventListener(LOG_COUNT_EVENT, sync)
          // The badge counts what exists on disk, including earlier runs.
          void readLogCount()
          return () => {
            window.removeEventListener(LOG_EVENT, sync)
            window.removeEventListener(LOG_COUNT_EVENT, sync)
          }
        }, [])

        useAutoReset(logCopied, () => setLogCopied(false))
        useAutoReset(logCleared, () => setLogCleared(false))
        useAutoReset(logExportFail, () => setLogExportFail(false))
        useAutoReset(logViewerCopied, () => setLogViewerCopied(false))

        const changeProvider = (next) => {
          providerDrafts.current[provider] = { baseUrl, model }
          const draft = providerDrafts.current[next]
          setProvider(next)
          setBaseUrl(draft?.baseUrl ?? (next === 'ollama' ? OLLAMA_BASE_URL : ''))
          setModel(draft?.model ?? '')
          resetModelList()
        }

        const resetModelList = () => {
          modelsAbortRef.current?.abort()
          setAiModels([])
          setModelsState('idle')
          setModelsMsg('')
        }

        const modelsErrorHint = (code) => {
          if (code === 'need-config') return t('aiModelsNeedConfig')
          const cloudKeys = {
            auth: 'aiTestErrAuth',
            forbidden: 'aiTestErrForbidden',
            'not-found': 'aiTestErrNotFound',
            'rate-limit': 'aiTestErrRateLimit',
            'bad-request': 'aiTestErrBadRequest',
            server: 'aiTestErrServer',
            timeout: 'aiTestErrTimeout',
            network: 'aiTestErrNetwork',
            'bad-response': 'aiTestErrBadResponse',
            'unsafe-url': 'aiTestErrUnsafeUrl',
          }
          const ollamaKeys = { ...cloudKeys, network: 'aiOllamaErrNetwork', forbidden: 'aiOllamaErrForbidden', timeout: 'aiOllamaErrTimeout' }
          return t((provider === 'ollama' ? ollamaKeys : cloudKeys)[code] ?? 'aiTestErrHttp')
        }

        const loadModels = async () => {
          if (modelsState === 'loading') return
          const source = normalizeAiConfig({ provider, baseUrl, model, apiKey })
          if (!modelsUrl(source.provider, source.baseUrl) || (source.provider !== 'ollama' && !source.apiKey)) {
            setModelsState('fail')
            setModelsMsg(t('aiModelsFail').replace('{hint}', t('aiModelsNeedConfig')).replace('{detail}', ''))
            return
          }
          const controller = new AbortController()
          modelsAbortRef.current?.abort()
          modelsAbortRef.current = controller
          setModelsState('loading')
          setModelsMsg('')
          const startedAt = Date.now()
          log('info', '获取 AI 模型列表', { provider: source.provider })
          const result = await fetchAiModels(source, controller.signal)
          if (controller.signal.aborted) return
          if (modelsAbortRef.current !== controller) return
          modelsAbortRef.current = null
          if (result.ok) {
            setAiModels(result.models)
            setModelsState('ready')
            setModelsMsg(result.models.length === 0
              ? t('aiModelsEmpty')
              : t('aiModelsLoaded').replace('{count}', String(result.models.length)))
            log('info', '获取 AI 模型列表成功', { count: result.models.length, duration: Date.now() - startedAt })
          } else {
            setAiModels([])
            setModelsState('fail')
            const hint = modelsErrorHint(result.code)
            const detail = result.detail ? `（${result.detail}）` : ''
            setModelsMsg(t('aiModelsFail').replace('{hint}', hint).replace('{detail}', detail))
            log('error', '获取 AI 模型列表失败', { code: result.code, detail: result.detail, duration: Date.now() - startedAt })
          }
        }

        const saveAi = () => {
          const next = normalizeAiConfig({
            provider,
            baseUrl,
            model,
            apiKey,
          })
          setAiConfig(next)
          setAiSaved(true)
          log('info', '保存 AI 配置', { provider, model: model.trim() })
        }

        const importDshModelConfig = async () => {
          if (dshImportState === 'loading') return
          setDshImportState('loading')
          setDshImportMsg('')
          try {
            const imported = await readDshModelConfig(ctx, t)
            if (!imported) throw new Error(t('aiDshImportEmpty'))
            const { builtin, ...config } = imported
            providerDrafts.current[provider] = { baseUrl, model }
            setAiConfig({ ...config, apiKey })
            setProvider(config.provider)
            setBaseUrl(config.baseUrl)
            setModel(config.model)
            resetModelList()
            setDshImportState('ok')
            // A built-in DeepSeek route has no stored address and no API key of
            // its own, so the note says where the address came from.
            setDshImportMsg(builtin === true ? t('aiDshImportBuiltin') : t('aiDshImportOk'))
            log('info', '导入 DSH 模型配置', { provider: config.provider, model: config.model, builtin: builtin === true })
          } catch (error) {
            const reason = String(error?.message ?? error).slice(0, 160)
            setDshImportState('fail')
            setDshImportMsg(t('aiDshImportFail').replace('{reason}', reason))
            log('error', '导入 DSH 模型配置失败', { detail: reason })
          }
        }

        const updateSearchStyle = (style) => {
          setStoredSearchStyle(style)
          setSearchStyleState(style)
        }

        const rebuildIndex = async () => {
          if (indexState === 'loading' || warming) return
          setIndexState('loading')
          setWarming(true)
          setIndexError('')
          indexControls.resetHarvest()
          try {
            const done = await warmAllSections(indexModel, () => setWarming(true), () => setWarming(false))
            if (!done) throw new Error('index rebuild did not visit any sections')
            indexControls.persistIndex()
            setIndexState('done')
            setTimeout(() => setIndexState((state) => state === 'done' ? 'idle' : state), 2400)
          } catch (error) {
            const reason = String(error?.message ?? error).slice(0, 160)
            setIndexState('idle')
            setWarming(false)
            setIndexError(reason)
            log('error', '手动重建设置索引失败', { detail: reason })
          }
        }

        const updateShortcutEnabled = (enabled) => {
          setSearchShortcutEnabled(enabled)
          setShortcutOn(enabled)
          log('info', enabled ? '启用搜索快捷键' : '禁用搜索快捷键', {})
        }

        const requestClearAi = () => setConfirmClearAi(true)
        const cancelClearAi = () => setConfirmClearAi(false)
        const clearAiConfig = () => {
          setConfirmClearAi(false)
          setAiConfig({ provider: 'openai', baseUrl: '', model: '', apiKey: '' })
          setProvider('openai')
          setBaseUrl('')
          setModel('')
          setApiKey('')
          providerDrafts.current = {}
          resetModelList()
          setAiSaved(false)
          log('info', '清除 API 配置', {})
        }

        const testService = async () => {
          if (testState === 'loading') return
          if (!aiConfigReady({ provider, baseUrl, model, apiKey })) {
            setTestState('fail')
            setTestMsg(t('aiNeedConfig'))
            return
          }
          setTestState('loading')
          setTestMsg('')
          const controller = new AbortController()
          testAbortRef.current?.abort()
          testAbortRef.current = controller
          const result = await testAiService({ provider, baseUrl, model, apiKey }, controller.signal)
          if (controller.signal.aborted) return
          if (testAbortRef.current === controller) testAbortRef.current = null
          if (result.ok) {
            setTestState('ok')
            setTestMsg(t('aiTestOk'))
          } else {
            setTestState('fail')
            const ollamaHintKey = provider === 'ollama' ? {
              network: 'aiOllamaErrNetwork',
              forbidden: 'aiOllamaErrForbidden',
              timeout: 'aiOllamaErrTimeout',
            }[result.code] : null
            const hintKey = ollamaHintKey ?? {
              auth: 'aiTestErrAuth',
              forbidden: 'aiTestErrForbidden',
              'not-found': 'aiTestErrNotFound',
              'rate-limit': 'aiTestErrRateLimit',
              'bad-request': 'aiTestErrBadRequest',
              server: 'aiTestErrServer',
              timeout: 'aiTestErrTimeout',
              network: 'aiTestErrNetwork',
              'bad-response': 'aiTestErrBadResponse',
              'unsafe-url': 'aiTestErrUnsafeUrl',
            }[result.code] ?? 'aiTestErrHttp'
            const hint = t(hintKey)
            const detail = result.detail ? `（${result.detail}）` : ''
            setTestMsg(`${t('aiTestFail')}：${hint}${detail}`)
          }
        }

        const exportLogs = () => {
          setLogExportFail(false)
          try {
            const blob = new Blob([formatLogs(LOGS)], { type: 'text/plain;charset=utf-8' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `dsh-settings-search-${Date.now()}.log`
            document.body.appendChild(a)
            a.click()
            a.remove()
            URL.revokeObjectURL(url)
          } catch {
            setLogExportFail(true)
          }
        }

        const copyLogs = async () => {
          try {
            await navigator.clipboard.writeText(formatLogs(LOGS))
            setLogCopied(true)
            setLogCopyFail(false)
          } catch {
            setLogCopyFail(true)
          }
        }

        const requestClear = () => setConfirmClear(true)
        const cancelClear = () => setConfirmClear(false)
        const clearLogs = () => {
          setConfirmClear(false)
          LOGS.length = 0
          // Drop queued lines too: a late flush would resurrect what was cleared.
          discardPendingLogs()
          setLogVersion((v) => v + 1)
          setLogCleared(true)
          void clearLogFile()
        }

        /** Read the on-disk tail for the viewer; fall back to this session's ring. */
        const refreshLogView = async () => {
          setLogViewerState((current) => ({ ...current, status: 'loading' }))
          const read = await readLogFile()
          if (read === null) {
            setLogViewerState({ status: 'fail', text: sessionLogText(), size: 0, truncated: false })
            return
          }
          setLogViewerState({ status: 'ok', text: read.text, size: read.size, truncated: read.truncated })
        }

        const openLogViewer = () => {
          flushLogs()
          setLogViewer(true)
          void refreshLogView()
        }

        const copyLogView = async () => {
          try {
            await navigator.clipboard.writeText(logViewerState.text)
            setLogViewerCopied(true)
          } catch {
            setLogCopyFail(true)
          }
        }

        /** Open the on-disk log folder through the host half. */
        const openLogDir = async () => {
          flushLogs()
          setLogFolderMsg('')
          const result = await openLogFolder()
          setLogFolderMsg(result.ok
            ? t('logOpenOk')
            : `${t('logOpenFail')}${result.detail === '' ? '' : `（${result.detail}）`}`)
        }

        /** Badge value: entries that exist on disk, or this session's ring when the host is unavailable. */
        const logBadgeCount = logTarget().count ?? LOGS.length

        const logView = {
          text: logViewerState.text,
          truncated: logViewerState.truncated,
          loading: logViewerState.status === 'loading',
          copied: logViewerCopied,
          metaText: logViewerState.status === 'fail' || logTarget().file === ''
            ? t('logViewerMemory')
            : t('logViewerFile').replace('{file}', logTarget().file),
          onClose: () => setLogViewer(false),
          onRefresh: () => { void refreshLogView() },
          onOpenFolder: () => { void openLogDir() },
          onCopy: () => { void copyLogView() },
        }

        const check = async () => {
          setState('loading')
          setCopied(false)
          setCopyFailed(false)
          try {
            const res = await fetch(`https://registry.npmjs.org/${NPM_NAME}/latest?t=${Date.now()}`)
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data = await readJsonLimited(res)
            const ver = typeof data?.version === 'string' ? data.version : ''
            if (ver === '') throw new Error('no version in registry response')
            // Only accept a plain semver string so it can never be interpreted
            // as shell syntax or injected into a URL opened via location.href.
            if (!/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(ver)) {
              throw new Error('invalid semver in registry response')
            }
            setLatest(ver)
            const newer = compareSemver(ver, PKG_VERSION) > 0
            setState(newer ? 'outdated' : 'newest')
            log('info', '检查更新', { result: newer ? 'outdated' : 'newest', latest: ver })
          } catch {
            setState('error')
            log('error', '检查更新失败', {})
          }
        }

        const updateCommand = latest ? `dsh plugin --profile web add ${NPM_NAME}@${latest}` : ''
        const npxUpdateCommand = latest ? `npx @deepseek-ai/dsh plugin --profile web add ${NPM_NAME}@${latest}` : ''
        const releasesUrl = latest
          ? `https://github.com/objectivex666/dsh-settings-search/releases/tag/v${latest}`
          : 'https://github.com/objectivex666/dsh-settings-search/releases/latest'
        const fetchNotes = async () => {
          setNotesState('loading')
          setNotesBody('')
          try {
            const res = await fetch('https://api.github.com/repos/objectivex666/dsh-settings-search/releases/latest', {
              headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'dsh-settings-search' },
            })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const data = await readJsonLimited(res)
            const body = typeof data?.body === 'string' ? data.body.trim() : ''
            if (body === '') throw new Error('empty release body')
            setNotesBody(body)
            setNotesState('loaded')
            log('info', '查看更新说明', { ok: true, tag: typeof data?.tag_name === 'string' ? data.tag_name : '' })
          } catch {
            setNotesState('idle')
            setNotesBody('')
            log('error', '查看更新说明失败（跳转 release）', {})
            const opened = window.open(releasesUrl, '_blank', 'noopener,noreferrer')
            if (!opened) window.location.href = releasesUrl
          }
        }
        const commandBlock = (label, command) => React.createElement('div', { className: 'sss-vr-update-command', key: command }, [
          React.createElement('div', { className: 'sss-vr-update-command-label' }, label),
          React.createElement('code', { className: 'sss-vr-code' }, command),
        ])
        const copyCmd = async () => {
          try { await navigator.clipboard.writeText(updateCommand); setCopied(true); setCopyFailed(false) } catch { setCopyFailed(true) }
        }

        // Mirror Vision Router: check for updates automatically when the panel opens.
        React.useEffect(() => {
          if (state === 'idle') void check()
        }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

        return React.createElement('div', { className: 'sss-vr' + (open ? ' sss-vr-open' : '') }, [
          React.createElement('button', {
            type: 'button',
            className: 'sss-vr-header',
            'aria-expanded': open,
            onClick: () => setOpen(!open),
          }, [
            React.createElement('span', { className: 'sss-vr-headText' }, [
              React.createElement('span', { className: 'sss-vr-name' }, t('updn')),
              React.createElement('span', { className: 'sss-vr-desc' }, t('updDesc')),
            ]),
            React.createElement('span', { className: 'sss-vr-chevron' + (open ? ' sss-vr-chevron-open' : '') }, '▾'),
          ]),
          open ? React.createElement('div', { className: 'sss-vr-body' }, [
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('span', { className: 'sss-vr-label' }, t('styleTitle')),
              ]),
              React.createElement('p', { className: 'sss-vr-hint' }, t('styleHint')),
              React.createElement('div', { className: 'sss-vr-segment' }, [
                React.createElement('button', {
                  className: 'sss-vr-seg' + (searchStyle === 'sidebar' ? ' is-active' : ''),
                  type: 'button',
                  onClick: () => updateSearchStyle('sidebar'),
                }, t('styleClassic')),
                React.createElement('button', {
                  className: 'sss-vr-seg' + (searchStyle === 'top' ? ' is-active' : ''),
                  type: 'button',
                  onClick: () => updateSearchStyle('top'),
                }, t('styleTop')),
                React.createElement('button', {
                  className: 'sss-vr-seg' + (searchStyle === 'page' ? ' is-active' : ''),
                  type: 'button',
                  onClick: () => updateSearchStyle('page'),
                }, t('stylePage')),
              ]),
            ]),
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('span', { className: 'sss-vr-label' }, t('aiSearch')),
                React.createElement('input', {
                  className: 'sss-vr-check',
                  type: 'checkbox',
                  checked: aiOn,
                  onChange: (event) => {
                    const next = event.target.checked
                    setAiSearchEnabled(next)
                    setAiOn(next)
                  },
                }),
              ]),
              React.createElement('p', { className: 'sss-vr-hint' }, t('aiDesc')),
              React.createElement('p', { className: 'sss-vr-hint' }, t('aiPrivacy')),
            ]),
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('span', { className: 'sss-vr-label' }, t('shortcutTitle')),
                React.createElement('input', {
                  className: 'sss-vr-check',
                  type: 'checkbox',
                  checked: shortcutOn,
                  onChange: (event) => updateShortcutEnabled(event.target.checked),
                }),
              ]),
              React.createElement('p', { className: 'sss-vr-hint' }, t('shortcutHint')),
            ]),
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('span', { className: 'sss-vr-label' }, t('indexTitle')),
              ]),
              React.createElement('p', { className: 'sss-vr-hint' }, t('indexDesc')),
              React.createElement('div', { className: 'sss-vr-actions' }, [
                React.createElement('button', {
                  className: 'sss-vr-btn',
                  type: 'button',
                  disabled: indexState === 'loading' || warming,
                  onClick: () => { void rebuildIndex() },
                }, indexState === 'loading' || warming ? t('indexRebuilding') : t('indexRebuild')),
              ]),
              indexState === 'done'
                ? React.createElement('p', { className: 'sss-vr-note', style: { color: 'var(--dsw-alias-state-success-primary)' } }, t('indexDone'))
                : null,
              indexError !== ''
                ? React.createElement('p', { className: 'sss-vr-note', role: 'alert', style: { color: 'var(--dsw-alias-state-error-primary)' } },
                    t('indexFailed').replace('{reason}', indexError))
                : null,
            ]),
            React.createElement('div', { className: 'sss-vr-field sss-vr-form' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('label', { className: 'sss-vr-label' }, t('aiProvider')),
              ]),
              React.createElement('select', {
                className: 'sss-vr-input sss-vr-select',
                name: 'dsh-settings-search-provider',
                'aria-label': t('aiProvider'),
                value: provider,
                autoComplete: 'off',
                'data-lpignore': 'true',
                'data-form-type': 'other',
                onChange: (event) => changeProvider(event.target.value),
              }, [
                React.createElement('option', { value: 'openai' }, t('aiOpenAI')),
                React.createElement('option', { value: 'anthropic' }, t('aiAnthropic')),
                React.createElement('option', { value: 'ollama' }, t('aiOllama')),
              ]),
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('label', { className: 'sss-vr-label' }, t('aiBaseUrl')),
              ]),
              React.createElement('input', {
                className: 'sss-vr-input',
                type: 'url',
                name: 'dsh-settings-search-base-url',
                'aria-label': t('aiBaseUrl'),
                value: baseUrl,
                placeholder: provider === 'ollama' ? OLLAMA_BASE_URL
                  : provider === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1',
                spellCheck: false,
                autoComplete: 'off',
                'data-lpignore': 'true',
                'data-1p-ignore': 'true',
                'data-form-type': 'other',
                 onChange: (event) => { setBaseUrl(event.target.value); resetModelList() },
               }),
               React.createElement('p', { className: 'sss-vr-hint' }, t('aiBaseUrlHint')),
               React.createElement('div', { className: 'sss-vr-field-head' }, [
                 React.createElement('label', { className: 'sss-vr-label' }, t('aiModel')),
                 React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: modelsState === 'loading', onClick: () => { void loadModels() } },
                   modelsState === 'loading' ? t('aiModelsLoading') : t('aiModelsLoad')),
               ]),
               React.createElement('p', { className: 'sss-vr-hint' }, t('aiModelHint')),
               React.createElement('input', {
                 className: 'sss-vr-input',
                 type: 'text',
                 name: 'dsh-settings-search-model',
                 'aria-label': t('aiModel'),
                 value: model,
                 list: 'dsh-settings-search-model-options',
                 placeholder: provider === 'ollama' ? 'qwen3:8b'
                   : provider === 'anthropic' ? 'claude-sonnet-4-20250514' : 'gpt-4o-mini',
                 spellCheck: false,
                 autoComplete: 'off',
                 'data-lpignore': 'true',
                 'data-1p-ignore': 'true',
                 'data-form-type': 'other',
                  onChange: (event) => setModel(event.target.value),
                }),
                React.createElement('datalist', { id: 'dsh-settings-search-model-options' },
                  aiModels.map((item) => React.createElement('option', { key: item, value: item }, item))),
                modelsMsg
                  ? React.createElement('p', {
                      className: modelsState === 'fail' ? 'sss-vr-note' : 'sss-vr-hint',
                      style: modelsState === 'fail' ? { color: 'var(--dsw-alias-state-error-primary)' } : undefined,
                    }, modelsMsg)
                  : null,
                provider !== 'ollama' ? React.createElement('div', { className: 'sss-vr-field-head' }, [
                 React.createElement('label', { className: 'sss-vr-label' }, t('aiApiKey')),
               ]) : null,
               provider !== 'ollama' ? React.createElement('input', {
                 className: 'sss-vr-input sss-vr-mask',
                 type: 'text',
                 name: 'dsh-settings-search-api-key',
                 'aria-label': t('aiApiKey'),
                 value: apiKey,
                 placeholder: 'sk-…',
                 spellCheck: false,
                 autoComplete: 'off',
                 'data-lpignore': 'true',
                 'data-1p-ignore': 'true',
                 'data-form-type': 'other',
                 onChange: (event) => { setApiKey(event.target.value); resetModelList() },
               }) : null,
              React.createElement('div', { className: 'sss-vr-actions' }, [
                React.createElement('button', { className: 'sss-vr-btn sss-vr-primary', type: 'button', onClick: () => { void saveAi() } },
                  aiSaved ? t('aiConfigSaved') : t('aiConfigSave')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: testState === 'loading', onClick: () => { void testService() } },
                  testState === 'loading' ? t('aiTesting') : t('aiTest')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: dshImportState === 'loading', onClick: () => { void importDshModelConfig() } },
                  dshImportState === 'loading' ? t('aiDshImporting') : t('aiDshImport')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => requestClearAi() }, t('aiClear')),
              ]),
              dshImportMsg
                ? React.createElement('p', { className: 'sss-vr-note', style: { color: dshImportState === 'ok' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)' } }, dshImportMsg)
                : null,
              testMsg
                ? React.createElement('p', { className: 'sss-vr-note', style: { color: testState === 'ok' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)' } }, testMsg)
                : null,
            ]),
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-row' }, [
                React.createElement('span', { className: 'sss-vr-rowname' }, t('updCurrent')),
                React.createElement('span', { className: 'sss-vr-value' }, PKG_VERSION),
                state === 'newest' ? React.createElement('span', { className: 'sss-vr-badge' }, 'npm ✓') : null,
              ]),
              state === 'loading'
                ? React.createElement('p', { className: 'sss-vr-note' }, t('updChecking'))
                : null,
              state === 'error'
                ? React.createElement('p', { className: 'sss-vr-note' }, t('updErr'))
                : null,
              state === 'outdated'
                ? React.createElement('div', { className: 'sss-vr-update' }, [
                    React.createElement('div', { className: 'sss-vr-update-title' }, t('updFound').replace('{ver}', `v${latest}`)),
                    commandBlock(t('updCLI'), updateCommand),
                    commandBlock(t('updNpx'), npxUpdateCommand),
                    React.createElement('p', { className: 'sss-vr-update-note' }, t('updRestart')),
                    React.createElement('div', { className: 'sss-vr-update-actions' }, [
                      React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => { void copyCmd() } },
                        copied ? t('updCopied') : t('updCopy')),
                      React.createElement('a', { className: 'sss-vr-link', href: releasesUrl, target: '_blank', rel: 'noopener noreferrer' }, t('updRelease')),
                    ]),
                    copyFailed ? React.createElement('p', { className: 'sss-vr-note', style: { color: 'var(--dsw-alias-state-error-primary)' } }, t('updCopyFail')) : null,
                  ])
                : null,
              React.createElement('div', { className: 'sss-vr-actions' }, [
                React.createElement('button', { className: 'sss-vr-btn sss-vr-primary', type: 'button', disabled: state === 'loading', onClick: () => { void check() } },
                  state === 'loading' ? t('updChecking') : t('updCheck')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: notesState === 'loading', onClick: () => { void fetchNotes() } },
                  notesState === 'loading' ? t('updFetchingNotes') : t('updReleaseNotes')),
                React.createElement('a', { className: 'sss-vr-link', href: REPO_URL, target: '_blank', rel: 'noopener noreferrer' },
                  t('updRepo')),
              ]),
              notesState === 'loaded'
                ? React.createElement('div', { className: 'sss-vr-notes' }, notesBody)
                : null,
            ]),
            React.createElement('div', { className: 'sss-vr-field' }, [
              React.createElement('div', { className: 'sss-vr-field-head' }, [
                React.createElement('span', { className: 'sss-vr-label' }, t('logTitle')),
                logBadgeCount > 0
                  ? React.createElement('span', { className: 'sss-vr-badge', title: t('logCountHint') }, String(logBadgeCount))
                  : null,
              ]),
              React.createElement('p', { className: 'sss-vr-hint' }, t('logDesc')),
              LOGS.length === 0 && logBadgeCount === 0
                ? React.createElement('p', { className: 'sss-vr-note' }, t('logEmpty'))
                : null,
              React.createElement('div', { className: 'sss-vr-actions' }, [
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => openLogViewer() }, t('logView')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => { void openLogDir() } }, t('logOpenDir')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => { void exportLogs() } }, t('logExport')),
                React.createElement('a', { className: 'sss-vr-link', href: ISSUES_URL, target: '_blank', rel: 'noopener noreferrer' },
                  t('logIssues')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', onClick: () => { void copyLogs() } },
                  logCopied ? t('logCopied') : t('logCopy')),
                React.createElement('button', { className: 'sss-vr-btn', type: 'button', disabled: logBadgeCount === 0, onClick: () => requestClear() },
                  logCleared ? t('logCleared') : t('logClear')),
              ]),
              logFolderMsg ? React.createElement('p', { className: 'sss-vr-note' }, logFolderMsg) : null,
              logCopyFail ? React.createElement('p', { className: 'sss-vr-note', style: { color: 'var(--dsw-alias-state-error-primary)' } }, t('logCopyFail')) : null,
              logExportFail ? React.createElement('p', { className: 'sss-vr-note', style: { color: 'var(--dsw-alias-state-error-primary)' } }, t('logExportFail')) : null,
            ]),
          ]) : null,
          confirmClear
            ? React.createElement(ConfirmModal, {
                t,
                title: t('logConfirmTitle'),
                desc: t('logConfirm'),
                confirmLabel: t('logConfirmYes'),
                cancelLabel: t('logConfirmCancel'),
                onConfirm: () => { void clearLogs() },
                onCancel: () => cancelClear(),
              })
            : null,
          logViewer
            ? React.createElement(LogViewer, { t, view: logView })
            : null,
          confirmClearAi
            ? React.createElement(ConfirmModal, {
                t,
                title: t('aiClearTitle'),
                desc: t('aiClearConfirm'),
                confirmLabel: t('aiClearYes'),
                cancelLabel: t('logConfirmCancel'),
                onConfirm: () => { void clearAiConfig() },
                onCancel: () => cancelClearAi(),
              })
            : null,
        ])
      }

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'settings-search',
        order: 1600,
        locale: NS,
        label: () => t('updn'),
      }, UpdatePanel))

      // The nav-row mark for the page above. Both seats share the id
      // `settings-search`: the shell matches the icon registration to the
      // section's id and keeps its default gear for any other id.
      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon',
        id: 'settings-search',
        locale: NS,
      }, SettingsSectionIcon))

      ctx.slots.inject('settings.header', () => ctx.slots.register({
        name: 'settings.header',
        priority: -1,
        locale: NS,
      }, SettingsHeaderSearch))
    }

    exports.apply = apply
    exports.inject = ['slots', 'locale']
    return module.exports
  },
})
