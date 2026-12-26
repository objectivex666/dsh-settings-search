# dsh-settings-search

> Instant search for the DSH (Cordis) settings panel: type a keyword and jump to the matching page or setting.

[![npm version](https://img.shields.io/npm/v/@objectivex666/dsh-settings-search)](https://www.npmjs.com/package/@objectivex666/dsh-settings-search)
[![license](https://img.shields.io/npm/l/@objectivex666/dsh-settings-search)](./LICENSE)
[![node](https://img.shields.io/node/v/@objectivex666/dsh-settings-search)](https://nodejs.org)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)
[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/objectivex666/dsh-settings-search)
[![dshbase 实测可装](https://dshbase.com/badges/dsh-settings-search-plugin.svg)](https://dshbase.com/zh/plugins/dsh-settings-search-plugin/)
[![dshfind](https://dshfind.com/api/card/objectivex666/dsh-settings-search?lang=zh)](https://dshfind.com/zh/plugins/objectivex666/dsh-settings-search?ref=badge)

**English** · [中文](./README.md)

## Features

DSH spreads its settings across sections and plugin pages. To turn off one switch you usually have to remember where it lives, then page through screens until you find it. This plugin does two things: it harvests every page and every row in the panel into an index, and it puts a search box on the panel.

### Search

- Three places for the box: the left sidebar, the window top bar, or a popup search page. The choice is kept in the current browser, so another browser means choosing again.
- `Ctrl+F` or `⌘F` inside the settings panel focuses the box (v1.10.0). Turn it off on the Settings Search page and `Ctrl+F` goes back to the browser.
- Pinyin works on Chinese settings: initials like `sz` or full pinyin like `shezhi`. Move with `↑`/`↓`, confirm with `Enter`, dismiss with `Esc`; matched characters are highlighted (v1.5.0).
- If you do not remember the name, write 「太亮了」 ("too bright") or 「字太小」 ("text too small"); the guesses land under "You may want" (v1.6.0).
- Picking a result clicks the matching left-nav entry for you. If the target sits in an in-page tab, that tab opens too and the row flashes; a target on the standalone Plugins panel (0.3 and later) closes Settings first, switches to that panel, then opens the tab or flashes the card. A minimal profile with no contributed tabs still lands on the official plugin card; when navigation is not possible, the panel shows the path to open by hand.

### Index

- The index holds pages and the options inside them: general settings rows; the 0.2 Plugins section tabs (`settings.plugins.tab`) and its 会话插件 / 全局插件 group titles; and the 0.3 standalone Plugins panel's tabs (`plugins.tab`, e.g. plugin market, discover, connectors) and official plugin cards (`plugins.item`). Panel tabs and cards come straight from their slot registrations, so opening the Plugins panel first is not required; a card's description text and row index pair with Plugin Manager's `data-plugin-item` anchor, and the whole card flashes on jump (v1.2.0 / v1.14.4). Results carry a "page › option" breadcrumb.
- Panel results carry a "Panel" tag beside their path, so it is clear before picking one that Settings will close. Since 0.3 some settings pages (Shell, Agent Loop, Subagent, web search) exist only as plugin cards; their fields live behind the plugin detail page, so the index holds the card title only.
- It lives in the local browser. It rebuilds on first install, or when another plugin is installed, updated, enabled, or disabled, and can be rebuilt by hand from the Settings Search page (v1.12.0).
- The first time the panel opens, the plugin walks every section, reads its options into the index, then returns you to the section you were on. A hint under the search box shows while it runs; afterwards those options are searchable without opening each page (v1.8.0).
- Settings entries being added, removed, or changed refresh the result list.

### AI hints

AI is used only when nothing matches locally: the search text goes to the OpenAI-compatible, Anthropic, or local Ollama model you configured, which decides what you probably meant. Off by default; enable it on the Settings Search page and fill in the URL, model, and API key (Ollama needs no key).

- "Import DSH model config" reads the Base URL and model name of DSH's current default model (v1.9.0). When that default is a built-in DeepSeek route with no URL in settings, the import uses `https://api.deepseek.com/anthropic`. The API key is never imported, on purpose.
- Ollama requests leave from the browser with a 120 second timeout. A local model can be slow to load the first time; cancelling a search aborts that request (v1.11.0).

### Settings page

The left navigation gains a Settings Search page (v1.4.0) showing the current version and checking npm for a newer release on demand. When one exists you get a copy-ready upgrade command carrying the profile name and the version.

Next to "Check for updates", "View changelog" fetches the GitHub release notes and shows them inline, opening the release page if the fetch fails (v1.7.1).

### Logs

Key plugin actions, searches, and AI requests go per local day to `$DSH_HOME/logs/dsh-settings-search/settings-search-YYYY-MM-DD.log`, one dated file per day. A file that reaches 100 MB continues in numbered parts for the same day (`.1`, `.2`, …); the folder is held at 100 MB by deleting the oldest files, never the one being written.

From the Settings Search page you can view the log, open the log folder, copy it, export it, or clear it; the count beside the title is today's entry count (v1.13.0 / v1.7.0). API keys never reach the log.

The first time the panel opens after installation, a welcome modal appears once. It covers live search, pinyin and intent hints, AI hints, click-to-jump, the built-in page, and auto-indexing; dismiss it and it does not return, and there is no manual reopen (v1.9.0).

The interface ships Chinese and English dictionaries through DSH's localization system, and adding another language is straightforward. Styling uses CSS variables, so light and dark follow DSH.

## Installation (command line)

This is a standard DSH profile bundle: installing it wires it into the settings panel, with no DSH configuration file to edit.

The commands below are for a command-line profile. The desktop app runs its own `desktop` profile and manages it itself, so the CLI cannot touch it; install for the desktop app from its plugin management page.

### Prerequisites

- DSH: `engines.dsh` declares `>=0.2.1-rc.2 <0.3.0-0 || ^0.3.0-rc.1` — the 0.2 line from `0.2.1-rc.2` on, plus the 0.3 line from `0.3.0-rc.1` on. DSH gates the plugin on that same field and dsh-market shows it as the host requirement; 0.1 and 0.2.0 are outside the declaration and refuse to load it. Verified item by item against **0.3.0-rc.5** (`npm run compat`, 16/16).
- Node.js 18 or newer, LTS recommended.

### From npm (recommended)

```bash
dsh plugin --profile web add @objectivex666/dsh-settings-search
```

### From GitHub

```bash
dsh plugin --profile web add github:objectivex666/dsh-settings-search
```

### From a local checkout (development)

```bash
dsh plugin --profile web add /path/to/dsh-settings-search
```

Restart DSH after installing (`dsh web`), then open the settings panel. To uninstall, run `dsh plugin --profile web remove @objectivex666/dsh-settings-search`.

> If your profile is not named `web`, replace `--profile web` with its name.

## What it does not do

- The index lives in the local browser, so another browser means harvesting it again.
- Importing the model config never brings an API key, and nothing writes an API key to the log.
- With the shortcut turned off, `Ctrl+F` goes back to the browser and the plugin stops intercepting it.

## Security boundaries

The log route, like every other route here, is open only to DSH's own page and not to other sites. But every installed plugin's script runs in that page, so two things are worth stating:

- The log is for troubleshooting and is not tamper-evident. Any same-origin script can append to it or wipe it, so do not treat it as audit evidence.
- The AI API key lives in the current tab's `sessionStorage`: it survives a reload and dies with the tab. A same-origin script can read it, and a DSH plugin can already run arbitrary host code, so this is not an isolation boundary.
- The log files are readable only by the account running DSH (POSIX mode 0700 for the folder and 0600 for files; older installs are tightened on the next write). The log records search text truncated to 50 characters, so sensitive text pasted into the search box can land on disk — clear the log when that matters.
- The log route accepts same-origin requests with an `application/json` body only and rejects cross-site and non-JSON requests; "Open log folder" launches at most once per 3 seconds, and a failed launch is not retried inside that window.

## Manual wiring (when not using the command line)

Without the command line, add the package to your profile's dependencies and declare it as a bundle layer. That is the pair of steps `dsh plugin add` performs.

```yaml
# your profile's cordis.patch.yml (or pass it via --patch)
- insert:
    - id: settings-search
      name: '@objectivex666/dsh-settings-search'
```

The package ships the same `cordis.patch.yml`, and `dsh plugin add` applies it automatically.

## Local Ollama (v1.11.0)

On the Settings Search page, turn on "AI hints" and set the API type to "Ollama (local)". There is not much to fill in:

- Base URL: defaults to `http://127.0.0.1:11434`; the port is yours to change. The root URL, `/api`, `/api/chat`, and `/v1` are all accepted.
- Model: pick one from "Get models", or type the full name including its tag. `ollama list` shows what is installed.
- API key: not needed. Requests to Ollama never carry the cloud key.

Save, then use "Test API" to check connectivity. A local model can be slow on first load; requests time out after 120 seconds, and cancelling a search aborts that request.

Requests leave from the browser, so "local" means the browser's machine, not the DSH server. The plugin does not install or start Ollama and does not download models; the service and the model are yours to prepare.

If it does not connect, check the service URL first. On a cross-origin error, add the exact DSH page origin (for example `http://127.0.0.1:3080`) to Ollama's `OLLAMA_ORIGINS`, restart Ollama, and try again; do not take the shortcut of a wildcard origin. A non-local Ollama address still has to be HTTPS.

## Package layout

```
lib/index.js        Host half (log file + the `/api/settings-search-log` route)
lib/client.js       Browser half (search UI, __ModuleLoader__ format)
icon.svg            Plugins-page icon (exported as `./icon`; used by rows, cards, and the detail header)
locale/             Plugins-page title and description (`meta.title` / `meta.description`, English and Chinese)
cordis.patch.yml    Composition patch: inserts the settings-search plugin row
scripts/check.mjs   Structural self-checks (npm test)
scripts/ai.test.mjs Mock AI and settings-index regression tests (no model execution)
scripts/log.test.mjs Host log file and route regression tests (temp dirs; never your own log folder)
scripts/version-range.mjs SemVer evaluation for the declared host requirement (npm test and compat)
scripts/range.test.mjs    Regression tests for that evaluation
```

## Development

```bash
npm test       # structural checks and mocked Ollama / OpenAI / Anthropic regression tests
npm run compat # audit compatibility against the Harness installed on this machine, including engines.dsh
```

`npm run compat` reads the local install (auto-detected; `--asar <app.asar>` or `DSH_ASAR=<app.asar>` also work). It checks the surfaces this plugin relies on that belong to no npm API, and confirms that `engines.dsh` admits the running host. Run it after a Harness upgrade and the failing lines tell you what moved.

> Historical note: up to v1.1 the repo shipped `dsh-settings-search.js` (an
> in-session `cordis_define` dynamic-plugin source). It and the shipping package
> drifted apart over time, so it was removed in v1.4.1; retrieve it from git
> history (tag `v1.4.0`) if you need a reference.

## Feedback & contributions

If something feels wrong, you want a feature, or you just cannot work out how to use it, open an issue in
[GitHub Issues](https://github.com/objectivex666/dsh-settings-search/issues).
Code changes are welcome through
[GitHub Pull Requests](https://github.com/objectivex666/dsh-settings-search/pulls); read
[CONTRIBUTING.en.md](./CONTRIBUTING.en.md) before you start. Layout, conventions, tests, and the release flow are all there.

An issue is much faster to act on when it carries this:

- Problem description: what you expected and what happened instead.
- Reproduction steps: a step-by-step walkthrough, including the keywords you typed and the settings page you were on.
- Logs: open the Logs section on the Settings Search page and use "Export logs", then paste the recent search and runtime log. API keys are never logged, so it is safe to share; console errors help too.
- Environment: DSH version, Node.js version, plugin version (shown on the Settings Search page), OS, and browser.
- Screenshots or a recording: for anything about how the UI behaves, a screenshot beats a description.

## Changelog & releases

Every release updates the GitHub Release and the git tag together, with a bilingual body listing new features and fixes.

- Update [CHANGELOG.md](./CHANGELOG.md) (Chinese) and [CHANGELOG.en.md](./CHANGELOG.en.md) (English); each needs a features section and a fixes section (`新功能` / `修复` in Chinese, `Features` / `Fixes` in English).
- Bump `version` in `package.json` and `PKG_VERSION` in `lib/client.js` together (`npm test` enforces the match), add the version label for any new feature, then tag and push as `vX.Y.Z`. GitHub Actions publishes to npm (`npm-publish.yml`) and creates a bilingual GitHub Release (`release.yml`).
- Preview the release body locally: `node scripts/release.mjs --version <ver>`
- Tag and publish for real: `node scripts/release.mjs --version <ver> --publish` (requires the `gh` CLI, logged in)

> Without `--publish` the script only validates and prints the release body; it does not create a tag, push, or release.
