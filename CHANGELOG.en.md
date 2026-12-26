# Changelog

The changelog is bilingual; see [CHANGELOG.md](./CHANGELOG.md) for the Chinese version.

## v1.14.4

### Adaptation for Harness 0.3.0-rc.5
- This release is verified against the running **0.3.0-rc.5**. `engines.dsh` stays `>=0.2.1-rc.2 <0.3.0-0 || ^0.3.0-rc.1`: it already admits rc.5 while continuing to cover the declared 0.2 line and 0.3 prereleases. The upgrade guides for rc.1 (retired Computer Use bundle) and rc.2 (Chat-mode tools and the default Computer Use skill) do not touch the settings, Plugins-panel, or log surfaces this plugin uses. `npm run compat` passes **16/16** against rc.5, with new assertions for the `data-plugin-item` card anchor and the `plugins.item.control` seat.
- Official plugin cards are now indexed and flashed through the real card anchor. On rc.5 the `plugins.item` seat renders only the card description: Plugin Manager owns the `li[data-plugin-item="<entry id>"]` card and adds `plugins.item.control`. The old reader treated description nodes as cards, so descriptions could be paired with the wrong ids and the real card was never flashed. Harvesting now pairs title, description text, and row index by `data-plugin-item`; the jump finds the outer card by entry id and flashes the whole card, including the new control.
- Official-card jumps work on a minimal profile with no contributed tabs. rc.5 omits the tab strip when no plugin contributes a tab; the old logic waited for the Installed tab forever, so every card jump failed and kept Settings open. With no strip, list readiness now follows whether the card list has mounted; when a strip exists, the jump still returns to Installed.
- Standalone-panel tabs and cards are indexed straight from their slot registrations, without first opening the Plugins panel. When the initial Settings warm pass runs before that page has rendered, entries such as 子智能体 (Subagent) and 连接器 (Connectors) are still searchable.

### Fixes
- The persisted index schema is now **v5**. A v4 cache could already contain rc.5 card descriptions paired with the wrong card ids, so an upgrade rebuilds automatically and drops the v1–v4 keys on the next write.
- Two rc.5 regression cases cover harvesting when the description slots register in reverse order, and flashing the exact `data-plugin-item` card when there is no tab strip and another card has the same label. `npm test` now runs **95 cases** (94 pass; one POSIX permission case is skipped on Windows).

## v1.14.3

### Features and adaptation for Harness 0.3.0-rc.1
- A Plugins-page icon. The new hand-drawn `icon.svg` (36×36, a magnifier over two setting sliders) is exported as `./icon`, so the plugin row, its card, and the detail header show it instead of the default artwork. The host reads it through `readPluginMeta` (SVG, 1 KB, far under the 256 KiB cap).
- A title and description on the Plugins page. New `locale/en.json` and `locale/zh.json` are exported through `./locale/*.json`, so the page no longer falls back to the package name and the English `description`: a Chinese UI shows 「设置搜索」 with the Chinese introduction, and an English UI shows "Settings search". The copy is one sentence (42 characters in Chinese): what it searches, and how it jumps. The host reads both the text and the icon through `readPluginMeta` without enabling the plugin.
- The Plugins page left Settings and became a standalone panel. 0.3 declares neither `settings.plugins.tab` nor the old inventory section; its page contributes `plugins.tab` (tabs such as Discover and Connectors) and `plugins.item` (official plugin cards) on a main panel. The index and the jump follow: those results carry the panel's sidebar label, and picking one closes the settings modal, selects the Plugins panel, then opens the tab or flashes the card. The 0.2 in-settings tab seat stays indexed, so older hosts keep working.
- The host requirement is declared the way dsh-market reads it. `package.json` gained `engines.dsh`: `>=0.2.1-rc.2 <0.3.0-0 || ^0.3.0-rc.1`. DSH gates loading on that field and dsh-market shows it as the compatibility range (both admit prereleases), so the market card now reads "0.2.1-rc.2 or the 0.3 line from 0.3.0-rc.1" instead of an undeclared host requirement. 0.1 and 0.2.0 fall outside the declaration and refuse to load the plugin; the 0.1-era interface fallbacks are deleted.
- The compatibility audit moved to 0.3.0-rc.1. `npm run compat` now checks the settings seats (`settings.header`, `settings.section`, `settings.section.icon`, `settings.general.item`), the Plugin-page seat generation (0.2's in-settings tabs or 0.3's standalone panel), the DOM hooks a panel jump depends on (`data-shortcut-modal`, `navCell`, the sidebar `aria-label`), and that `engines.dsh` admits the running host. It currently passes **15/15**.

### Fixes
- Plugin-page entries were unsearchable on 0.3. After the rename the old index held only settings pages and general rows; the panel's tabs and official plugin cards are indexed again, with a 「插件 › …」 breadcrumb.
- The panel jump now prepares its destination first. It selects the Plugins panel and opens the tab or flashes the card while the settings modal still covers the page (programmatic clicks reach it), and dismisses Settings only after the destination is ready; a failed jump leaves Settings open so the search panel can show the manual path. It prefers the host's `pluginNavigation.openList()`, which returns an already-open plugin detail page to the list so the tab strip and cards render; `layout` and the sidebar entry are the fallback. The close control is taken from the modal header, so a section's own same-suffix button is never clicked.
- Panel results carry a "Panel" tag beside their path, so it is clear before picking one that Settings will close.
- The persisted index schema is now **v4**: older caches carry no panel entries, so an upgrade rebuilds automatically and drops the v1–v3 keys.
- Host-requirement evaluation is covered by tests. New `scripts/version-range.mjs` and `scripts/range.test.mjs` cover `||`, `^`, `~`, prerelease precedence, and malformed ranges; the new cases cover panel-seat indexing, the cross-panel jump, a failed jump keeping Settings open, and the `pluginNavigation`-first path.

### Security
- Tighter log permissions. On POSIX the log folder is created 0700 and files 0600, and an older install (or a loose umask) is tightened with a one-time `chmod` on first write; the log holds search text and paths, so other local accounts must not be able to read it.
- A narrower log route. It accepts `GET` / `POST` only (405 otherwise), rejects `sec-fetch-site: cross-site` (403), and requires an `application/json` body for `POST` (415) — a cross-site form can send `text/plain` but cannot send JSON without a preflight. Responses name the log file and no longer include the absolute folder.
- The "open log folder" cooldown now covers failures. A launcher that cannot open a window used to be respawned on every request; both outcomes now count against the 3 second window and the previous result is returned inside it.
- No command injection through the Windows launcher. A folder path carrying cmd metacharacters (`&`, `|`, `%`, `!`, …) now goes through `explorer.exe` with one argument instead of `cmd /c start`, which parses its command line a second time; ordinary paths keep the original foreground launcher.
- Client network and input hardening. The npm registry and GitHub release JSON reads are capped at 1 MiB (the stream is cancelled past it), and the search box is limited to 200 characters so a long paste cannot drive the whole-index filter loop.
- New regression tests cover the host permissions, rejected requests (cross-site / non-JSON / unsupported method), the failure cooldown, and the client response ceiling.

### Cleanup
- Removed the 0.1-era dead code: the `settings.plugin.item` / `web-ui.plugin.item` card seats and their in-page option branch, the `connection.api` model-interface fallback, the old `pluginManager` client-service listener, two rebuild events nobody listened to, and the now-unused `connection` entry in `exports.inject`. None of those paths sits inside the declared `engines.dsh` range.
- Merged duplicated implementations: `readAiJson` and `readJsonLimited` now share one byte-capped streaming JSON parser, with the AI side keeping only its own error kind.
- Removed a dead style and made the file navigable: dropped the unreferenced `.sss-wl-skip` rules and added section banners to the 3900-line factory (log transport, AI configuration, styles, index, navigation, UI, entry point), so edits no longer start with a scroll hunt.
- Tests: dropped the one case that covered the deleted interface; `npm test` now runs **93 cases** (92 pass + 1 POSIX permission case skipped on Windows).

## v1.14.2

### Features
- Settings nav icon. The Settings Search row in the settings dialog drops the shell's default gear for the plugin's own magnifier: it registers `settings.section.icon` under the same id as its settings page (`settings-search`). A mismatched id is never rendered, and the shell silently falls back to the gear.
- Failing index rebuilds report on the page. A failure used to land only in the log; the panel now shows the reason (new `indexFailed` copy, `role="alert"`), and starting another rebuild clears the previous error.

### Fixes
- A manual index rebuild failed with `model.readSections is not a function`. The plugin settings page (`UpdatePanel`) keeps a `model` state for the AI model name, and it shadowed the index model object, so the rebuild received a string. The model is now bound as `indexModel` and every entry point uses that object, so rebuilding works again.
- Index model validation. `warmAllSections` raises a readable `settings index model is unavailable` when it is handed anything else, and both warm-up call sites in the search panel now catch it, so that case no longer surfaces as an uncaught exception in the console.
- Close buttons follow the interface language. The welcome, confirm, popup search, and log viewer buttons hardcoded `Close`, so screen readers read English in a Chinese UI; they now use a new `close` key, and the visible `✕` is unchanged.
- Self-checks gained two assertion groups: the index model must be bound as `indexModel` and `warmAllSections` must not receive the component's `model`, and `settings.section.icon` must use the same id as `settings.section`. Four regression tests now cover the rebuild entry, the readable error, the log route's response headers and internal errors, and the folder-launch cooldown.
- Security hardening. Log responses now carry `cache-control: no-store`, `x-content-type-options: nosniff`, and `charset=utf-8`, so the tail cannot be cached; internal failures return a stable `internal` reason instead of the host exception text, with the detail written to the log and `open` failures truncated to 200 characters; and "Open log folder" has a 3 second cooldown, so repeated clicks or a script loop cannot start a row of OS processes.
- Copy and docs. In-plugin strings, the README, and the contributing guides were rewritten to drop decorative bold, em dashes, and inflated claims, and the per-feature emoji are gone from the README. The README gained a "Security boundaries" section noting that the log is not tamper-evident and that the API key is readable by same-origin scripts; the test count in the contributing guide is corrected to 77.

## v1.14.1

### Adapted to Harness 0.2.2-rc.3
An item-by-item audit found no breaking change in the surfaces this plugin relies on: the `connection` and `remote.<ns>` services, `settings.describe` (no arguments; `namespaces[].ns/value`), `llm.listConfigurableProviders` (`settingsNs`/`settingsPath`), the `pluginManager` inventory fields, the host Fetch route registry and path validation, all four settings slot seats, all 18 `--dsw-*` theme tokens, the Plugins-page group hooks, the DeepSeek adapter constants, and the `__ModuleLoader__` hand-off format are unchanged. The 0.2.2 breaking changes land on UI interfaces this plugin does not use — context menus (`ContextMenuTarget`, CSS-anchored menus), file actions, custom-overlay drag regions, and subscription-shaped tools — so the plugin keeps working without changes. The settings search page and the header search box were also confirmed mounted and active in the running 0.2.2-rc.3 desktop build.

### Fixes
- **Resource-boundary hardening (security)**: the host log route now reads request bodies as a stream and stops at 256 KB; persisted log counting scans in 64 KB chunks instead of loading a file of up to 100 MB at once; AI model/chat responses are capped at 1 MB before decoding, checking both `Content-Length` and streamed byte counts so an untrusted service or unbounded request cannot exhaust host or browser resources.
- **False compatibility failure**: after the 0.2.2-rc.3 repack, the client bundles spell the service names in `ctx.provide()` and `super(ctx, ...)` with backtick template literals, while the two `npm run compat` assertions only matched double-quoted strings — so "the service still exists" was reported as "the service is gone". They now match the code rather than the quoting (single, double, and template literals are all accepted). Currently **12/12 pass** against 0.2.2-rc.3.
- **Plugin and self settings are searchable**: the `settings-search` section is no longer excluded. `.sss-vr-label` controls such as Search style, AI-assisted search, Settings index, API type, and Logs now enter the index and navigate back to the plugin page.
- **Collapsed plugin settings are harvested**: the warm-up pass temporarily expands plugin setting cards within each top-level section, harvests them, and restores their prior state. Plugin rows rendered as unlabelled `li` / `role="listitem"` elements are indexed separately, and controls revealed after an earlier non-empty harvest are merged into the existing page record instead of being ignored.
- **Stricter search semantics**: direct and local intent results both require every query token to match the same setting. AI fallback runs only when there is no local result. Intent expansion no longer treats arbitrary one-character or internal substrings as phrases, and no longer introduces unrelated pinyin-initial collisions.
- **Safer pinyin fallback**: when a compact pinyin-table entry is missing, that character becomes a segment boundary instead of disabling pinyin matching for the entire label.
- **Navigation verification**: selecting a result now verifies that the target section switched and that the row exists. Targets inside collapsed plugin cards are revealed before being highlighted; unresolved targets fall back to the manual path hint.
- **Index cache schema**: the persisted index moved to **v3**. Old caches are discarded and rebuilt automatically, and writing v3 removes v2/v1.

## v1.14.0

### Adapted to Harness 0.2.1-rc.2
An item-by-item audit found no breaking change in the surfaces this plugin relies on: the `connection` and `remote.<ns>` services, `settings.describe` (no arguments; `namespaces[].ns/value`), `llm.listConfigurableProviders` (`settingsNs`/`settingsPath`), the `pluginManager` inventory fields, the host Fetch route registry and path validation, all four settings slot seats, all 18 `--dsw-*` theme tokens, the Plugins-page group hooks, the DeepSeek adapter constants, and the `__ModuleLoader__` hand-off format are unchanged. What 0.2.1 added is the plugin market, `api-remote-access` (method-level gating for non-owner peers, irrelevant here), and platform-suffixed client bundle filenames — the plugin keeps working without changes.

### Features
- **Compatibility audit** (`npm run compat`): reads the Harness installed on this machine (the desktop `app.asar`, auto-detected or given through `--asar` / `DSH_ASAR`) and asserts every surface listed above, printing PASS/FAIL per item. Run it first after a Harness upgrade — the failing lines are what needs adapting. It needs a local install, so it does not run in CI. Currently **12/12 pass** against 0.2.1-rc.2.

### Fixes
- **Plugins-page groups are searchable**: the **Session Plugins / Global Plugins** group titles on the settings page were not indexed. DSH's CSS-module class names keep their camelCase (`RotMhW_groupTitle`), while the in-page miner matched classes case-sensitively (`[class*="title"]`). Matching is now case-insensitive and shallow page/group headings are harvested before card titles, so dozens of plugin cards can no longer consume the 24-entry cap before the next group is seen.
- **Index cache schema**: the persisted index moved to **v2**, so an old cache is discarded and rebuilt automatically — no manual "rebuild index" needed — and upgrading immediately includes the newly harvested entries; writing v2 also removes the old v1 cache key.
- **A page's own search box is no longer indexed as a setting**: the Plugins page renders its own filter input inside a `<label>`, which the in-page miner mistook for a setting (hence a "插件 › 搜索插件" result). Labels wrapping `input[type="search"]` are now skipped; ordinary text inputs in settings rows are unaffected.

## v1.13.1

### Fixes
- **Import DSH model config (built-in DeepSeek route)**: when the default model is one of DSH's built-in DeepSeek routes (`deepseek-official` / `deepseek-account`, whose address lives in the adapter rather than in settings) the import used to report that there was no Base URL to import. It now imports DeepSeek's own endpoint, `https://api.deepseek.com/anthropic`, together with the model name, and maps it to the Anthropic interface through the adapter's fixed Messages protocol (a `baseURL` configured in settings still wins). Those routes carry no API key the plugin could use, and the success notice says so; other providers without a Base URL still get the model-naming message.

## v1.13.0

### Features
- **Logs on disk and a log folder**: logs are written per local day as `$DSH_HOME/logs/dsh-settings-search/settings-search-YYYY-MM-DD.log` (one dated file per day, beside the other plugins' logs). A single file is capped at 100 MB — the day then continues in numbered parts (`.1`, `.2`, …) — and the whole folder is held at 100 MB by deleting the oldest files by time, **never the file being written**. The pre-daily undated `settings-search.log` is folded into the current day on first run instead of lingering. The log section gained **Open log folder**, which reveals that directory in your file manager.
- **View logs**: a **View logs** button opens a read-only log window with the end of the on-disk log (open the folder for earlier lines), offering refresh, copy, and open-folder; when the host channel is unavailable it falls back to this session's entries and says so.
- **DSH 0.2 stable support**: the stable release moved the client plugin inventory onto the `remote.pluginManager` namespace. The plugin now reads it through `listBundles` / `listPlugins` and re-checks on every settings-panel mount, so installing, updating, or toggling another plugin still rebuilds the settings index. Earlier builds keep using the original `pluginManager` client service.

### Fixes
- **Log recording**: the ring buffer now writes through in batches — one line per entry, `time [level] [run:seq] message {context}`, shipped every 1.2 s or 40 lines and flushed once more when the page hides or unloads. The same line format feeds the file, the viewer, and the exported text. A failing write-through never logs about itself, and clearing logs drops the pending queue and truncates the file.
- **Host route authorization**: the log channel registers an exact Fetch route on the DSH connection service's authenticated `/api` channel (the carrier the shipped session-log export uses), so the browser only ever calls a document-relative path and never handles a token.
- **Log tail read**: reading a log larger than the tail budget now decodes only the bytes actually read, so a concurrent truncation or short read can never expose uninitialized memory as log text.
- **Open log folder (Windows)**: launches through the shell's own open verb (`cmd /c start`) instead of spawning `explorer.exe` directly — with `windowsHide` (CREATE_NO_WINDOW) Explorer creates a window that never becomes visible (measured: `IsWindowVisible() === false`), which is exactly "clicking does nothing". The shell verb shows the window and brings it to the foreground, and the host records the launcher it used (`[host] 打开日志文件夹 ok (cmd.exe)`) so the next attempt is diagnosable from the log itself.
- **Log counter**: the badge beside the log title counts the entries of **today's log file** (returned by the host and refreshed on every read, write, and clear) instead of only this session's ring buffer; earlier days are visible in the log folder, and the session count is used only when the host channel is unavailable. A hover explains which number is shown. Clearing logs also removes this plugin's older log files.
- **Import DSH model config**: the stable release moved the client API onto `remote.*` namespaces while the plugin still read through the legacy `connection.api`, so "Import DSH model config" failed with `Cannot read properties of undefined (reading 'settings')`. The reader now picks the face the running DSH offers: `remote.settings` / `remote.llm` on 0.2, `connection.api` on earlier builds.
- **Explain an impossible import**: when the default model has no importable Base URL in DSH settings (for example a model served by the built-in DSH account), the message now names that model instead of the generic "No current DSH default model config found".
- **Client load dependencies**: `@deepseek-ai/dsh-client-runtime`, absent from 0.2, is replaced in `dsh.client.inject` by that release's `@deepseek-ai/dsh-api-gateway` and `@deepseek-ai/dsh-api-remotes`.
- **Plugin-card indexing follows the stable layout**: 0.2 moved plugin management to a standalone sidebar Plugins panel (`plugins.item`) and left only tabs inside the Settings → Plugins section, while search and navigation stay inside the settings dialog. Those cards are therefore no longer indexed on 0.2, so no result can dead-end there; the pre-0.2 seats (`settings.plugin.item`, `web-ui.plugin.item`) stay indexed for older builds.
- **Rebuild signals**: both original signals were dead on 0.2 — the `pluginManager` client service does not exist, and the fallback fingerprint only counted the two pre-0.2 card seats, so it was permanently empty (`[]`) and an installed plugin never rebuilt the index. Besides moving to `remote.pluginManager`, the fallback now counts every settings page and in-page seat, so a composition without a plugin inventory also invalidates its stored index on the next panel open.
- **Theme colours align with the stable release**: failure notices now use the stable token `--dsw-alias-state-error-primary`, success notices use `--dsw-alias-state-success-primary`, and dialog masks use `--dsw-alias-bg-mask-1`. The previous `--dsw-alias-label-danger` does not exist in the 0.2 theme, so error text never turned red.

## v1.12.0

### Features
- **Persistent settings index**: the harvested index is stored in the local browser and rebuilds only on first install, when another plugin is installed or updated, or on demand from the "Settings search" page.
- **Model picker**: the AI configuration gained "Fetch models", offering the models returned by Ollama, OpenAI-compatible, and Anthropic endpoints while manual entry stays available.
- **Shortcuts**: the "Settings search" page links to the GitHub repository and the issue tracker.

### Fixes
- **Popup search stacking**: the popup search overlay moved to z-index 1000 so the host UI can no longer cover it.
- **Model list reliability**: model list requests are capped at 12 seconds, refuse redirects, and are cancelled (with the stale list cleared) when the configuration changes.

## v1.11.0

### Features
- **Local Ollama**: AI-assisted search now offers an "Ollama (local)" API type, defaulting to `http://127.0.0.1:11434`. Uses the native chat API without an API key and never sends an existing cloud API key.
- **Ollama configuration and testing**: save a model name and custom URL, import DSH's Ollama configuration, and check connectivity with "Test API". Requests allow 120 seconds and report local-service and cross-origin errors. The plugin does not start Ollama or download models.

### Fixes
- **Switching AI configuration**: cache entries are scoped by API type, URL, model, and settings index; configuration changes clear old results. Switching API types within the settings page preserves URL and model drafts.
- **Cancellation and timeouts**: timed-out and cancelled searches abort the underlying request. Editing configuration or leaving the settings page cancels the connectivity test so stale results cannot overwrite the current configuration.

## v1.10.0

### ✨ Features
- **Search shortcut** — focus the search box with `Ctrl+F` or `⌘F` inside the settings panel; the popup-page style opens that page directly. You can enable or disable it from the "Settings Search" page, and disabling keeps the browser's default find behavior.

### 🐛 Fixes
- **Remove mixed search style** — removed the “top bar + popup page” mode and its duplicate-window rendering path, leaving three stable layouts: classic sidebar, top bar, and popup search page.

## v1.9.0

### ✨ Features
- **Import DSH model config** — the AI API section can import the Base URL and model name from DSH's current default model and map it to OpenAI-compatible or Anthropic. It never reads, imports, or stores an API key.
- **Updated onboarding** — the guide now covers all four search styles. The “Don't show again” button and manual onboarding button were removed; the guide appears automatically only on first use after installation.
- **API-key storage hardening** — the AI API key now uses sessionStorage, and any legacy localStorage copy is removed automatically; the key only persists for the current browser session.

### 🐛 Fixes
- **Skin Center option labels** — searching for “启用皮肤中心” no longer merges conditional text such as “关闭后停用试穿、应用与背景控件，重新打开即恢复。” into the title. The description is stripped even when no punctuation precedes it.
- **Release pipeline hardening** — the release helper now validates strict semantic versions; GitHub Actions checkout no longer persists Git credentials, and npm publish uses `--ignore-scripts`.

## v1.8.0

### ✨ Features
- **First-run onboarding guide** — the first time the settings panel opens, a welcome modal introduces core features: instant search, pinyin & intent hints, AI hints, click-to-navigate, auto-index, and the built-in settings page. It can open the "Settings Search" page directly and be dismissed with "Don't show again". It only appears automatically once, after which you can reopen it from the "Settings Search" page's "Onboarding" button.
- **Clear-logs confirmation** — the "Clear logs" button now asks you to confirm before clearing, so logs are never wiped accidentally.
- **Clear API config** — a "Clear config" button in the AI section clears the Base URL, model, and API key after confirmation, so you can reset quickly. The API-key input also no longer triggers the browser's save-password prompt.
- **Test API service** — a "Test API" button in the AI section sends a minimal request to verify the Base URL, model, and API key, showing success or the failure reason inline; on failure it shows a readable hint based on the HTTP status / error type (auth failed, forbidden, endpoint not found, rate limited, server error, timeout, etc.).
- **In-page options are searchable** — options inside sections such as "Enable Workshop card" under Workshop can now be searched and clicked to jump, with the matching option highlighted.
- **Auto-index on startup** — the first time the settings panel opens, the plugin automatically visits every settings section, silently reads in-page options (e.g. "Enable Workshop card") into the search index, then restores your current section, so all section options are searchable without having to open each page manually. A short "Importing section options…" hint appears under the search box and disappears when it finishes.

### 🐛 Fixes
- **Truncated result names** — long setting names in search results are no longer cut off on a single line with an ellipsis; they now wrap to show the full name. In-page option label extraction now prefers the option's own name and strips trailing in-row description sentences (e.g. a "When disabled…" note), so results show just the setting name.
- **Hardened the AI endpoint URL** — the AI service Base URL is now validated: only http(s) is allowed, remote hosts must use https (so the API key is not sent in cleartext), and URLs with embedded credentials or dangerous schemes (e.g. `javascript:`, `data:`) are rejected. Unsafe URLs show a clear hint in "Test API" and are skipped by AI suggestions.

## v1.7.2

### ✨ Features
- **Issue submission guide** — the README's "Feedback & contributions" section now asks reporters to include a problem description, reproduction steps, logs (exportable from the "Settings Search" page), environment details, and screenshots/recordings so issues are easier to locate and reproduce.

### 🐛 Fixes
- Documentation only; no functional fixes.

## v1.7.1

### ✨ Features
- **View release notes** — a new button next to “Check for updates” fetches the GitHub release notes and shows them inline; if fetching fails it opens the release page automatically.
- **Issues welcome** — README now has a “Feedback & contributions” section inviting bug reports, feature ideas, and pull requests.

### 🐛 Fixes
- Unified the “Check for updates” button color with the “Save config” button for a consistent look.
- Ran a Codex Security review of the working tree: no reportable vulnerabilities found; no security regressions.

---

## v1.7.0

### ✨ Features
- **AI-assisted search** — when nothing matches locally, your own model (OpenAI-compatible / Anthropic) understands your intent and suggests settings. Off by default; configure it on the “Settings Search” page.
- **Logging & export** — records key plugin actions, searches, and AI requests; export a `.log`, copy, or clear them from the settings page. API keys are never logged.
- **Settings page restyle** — Vision Router-style card, the header no longer shows the version, and the panel collapses to a single row.
- **Vision Router-like update flow** — after checking, show a pinned-version install command plus an npx variant, with a “View release notes” link.

### 🐛 Fixes
- Fixed the update command to include `--profile` and the exact target version, so the plugin cannot be updated to the wrong release.
- Removed the redundant version from the settings header and fixed the card layout; the panel is now collapsible.

---

_Keep this file bilingual going forward; update CHANGELOG.md with the Chinese text as well._
