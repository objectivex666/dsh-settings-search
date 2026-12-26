/**
 * Structural smoke checks for the installable package (run via `npm test`):
 *  1. the host half loads as ESM and exports a Cordis plugin (`apply`);
 *  2. the manifest carries the DSH bundle wiring (`dsh.bundle.patch`,
 *     `dsh.client.platform`, `exports["./client"]`);
 *  3. the client bundle registers the correct module id and its factory
 *     materializes to `{ apply, inject }` under a stub module table.
 */
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'
import { satisfiesRange } from './version-range.mjs'

const pkgUrl = new URL('../package.json', import.meta.url)
const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'))
let failed = 0
const check = (cond, msg) => {
  if (cond) return
  failed += 1
  console.error(`FAIL: ${msg}`)
}

// 1. host half
const host = await import('../lib/index.js')
check(typeof host.apply === 'function', 'lib/index.js must export apply(ctx)')

// 2. manifest
check(pkg.dsh?.bundle?.patch, 'dsh.bundle.patch is missing')
check(pkg.dsh?.client?.platform === 'web', 'dsh.client.platform must be "web"')
const clientExport = pkg.exports?.['./client']
check(typeof clientExport === 'string', 'exports["./client"] must be a string path')
check(typeof pkg.exports?.['./cordis.patch.yml'] === 'string', 'exports["./cordis.patch.yml"] must be a string path')
check(Array.isArray(pkg.dsh.client.inject) && pkg.dsh.client.inject.every((i) => typeof i === 'string'),
  'dsh.client.inject must be a string array')

// 2b. Host requirement. DSH gates a plugin on `engines.dsh` alone (with
//     prereleases admitted) and dsh-market reads the same field for discovery,
//     so the declared range must stay a SemVer range under the market's 256
//     character bound and must keep supporting the lines this plugin ships for.
const declaredRange = pkg.engines?.dsh
check(typeof declaredRange === 'string' && declaredRange.trim() !== '',
  'engines.dsh is missing: DSH then falls back to DSH peer ranges and dsh-market shows the host requirement as unknown')
check(typeof declaredRange !== 'string' || declaredRange.length <= 256,
  'engines.dsh exceeds the 256-character bound dsh-market reads')
const ACCEPTED = ['0.2.1-rc.2', '0.2.2-rc.3', '0.2.3', '0.3.0-rc.1', '0.3.0', '0.3.4']
const REJECTED = ['0.1.0-rc.6', '0.2.0', '0.3.0-alpha.1', '0.4.0-rc.1', '0.4.0']
if (typeof declaredRange === 'string' && declaredRange.trim() !== '') {
  for (const version of ACCEPTED) {
    check(satisfiesRange(version, declaredRange), `engines.dsh must accept DSH ${version}`)
  }
  for (const version of REJECTED) {
    check(!satisfiesRange(version, declaredRange), `engines.dsh must reject DSH ${version}`)
  }
}

// 2c. Plugin Manager reads a bundle's icon without activating it: a top-level
//     `icon` or an exported `./icon`, as SVG/PNG/JPEG/WebP inside the package
//     and at most 256 KiB. The Plugins page renders it on the bundle row, the
//     card, and the detail header.
const iconPath = pkg.exports?.['./icon']
check(typeof iconPath === 'string',
  'exports["./icon"] is missing: the Plugins page falls back to its default artwork')
if (typeof iconPath === 'string') {
  const relativeIcon = iconPath.replace(/^\.\//, '')
  check(Array.isArray(pkg.files) && pkg.files.includes(relativeIcon),
    `files must include ${relativeIcon}, or a packed install ships no icon`)
  let iconText = ''
  try {
    iconText = readFileSync(new URL(`../${relativeIcon}`, import.meta.url), 'utf8')
  } catch {
    check(false, `the declared icon ${relativeIcon} must exist`)
  }
  if (iconText !== '') {
    check(Buffer.byteLength(iconText) <= 256 * 1024, 'the icon must stay under the host\'s 256 KiB limit')
    check(/^<svg[\s>]/.test(iconText.trim()), 'the icon must be an SVG document')
    check(iconText.includes('viewBox="0 0 36 36"'),
      'the icon must use the 36x36 viewBox the Plugin Manager draws at')
    check(!/<script[\s>]|<style[\s>]|<foreignObject[\s>]|<text[\s>]/i.test(iconText),
      'the icon must stay self-contained: no script, style, foreignObject, or text')
  }
}

// 2d. Plugin Manager reads display text from `<package>/locale/<language>.json`
//     (`meta.title`, `meta.description`) through the `./locale/*.json` export.
//     It scans every .json in that directory, so a stray file there becomes a
//     metadata diagnostic on the Plugins page.
check(typeof pkg.exports?.['./locale/*.json'] === 'string',
  'exports["./locale/*.json"] is missing: the Plugins page falls back to the package name')
check(Array.isArray(pkg.files) && pkg.files.includes('locale'),
  'files must include locale/, or a packed install ships no display metadata')
const localeDir = new URL('../locale/', import.meta.url)
let localeFiles = []
try {
  localeFiles = readdirSync(localeDir).filter((name) => name.endsWith('.json'))
} catch {
  check(false, 'locale/ must exist and contain en.json')
}
check(localeFiles.includes('en.json'),
  'locale/en.json is required: the host only scans the directory it resolves en.json to')
const LANGUAGE_FILE = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})?\.json$/
for (const name of localeFiles) {
  check(LANGUAGE_FILE.test(name),
    `locale/${name} must be named after a language id, or the host reports a metadata error`)
  let meta
  try {
    meta = JSON.parse(readFileSync(new URL(name, localeDir), 'utf8')).meta
  } catch {
    meta = undefined
  }
  check(meta !== null && typeof meta === 'object', `locale/${name} must be a JSON object with meta`)
  check(typeof meta?.title === 'string' && meta.title.trim() !== '',
    `locale/${name} needs a non-empty meta.title`)
  check(typeof meta?.description === 'string' && meta.description.trim() !== '',
    `locale/${name} needs a non-empty meta.description`)
}

// 3. client bundle handoff
const source = readFileSync(new URL(`../${clientExport}`, import.meta.url), 'utf8')
let handoff = null
const sandbox = {
  window: {
    __ModuleLoader__: { load: (h) => { handoff = h } },
  },
}
vm.createContext(sandbox)
vm.runInContext(source, sandbox, { filename: clientExport })
check(handoff !== null, `client bundle must call window.__ModuleLoader__.load(...)`)
check(handoff?.id === pkg.name, `client module id must equal the package name (${pkg.name}), got ${handoff?.id}`)
const stubRequire = (spec) => {
  if (spec === 'react') {
    return { createElement: () => null, useState: () => [], useEffect: () => {} }
  }
  throw new Error(`unexpected require in client factory: ${spec}`)
}
const client = handoff.factory(stubRequire)
check(typeof client.apply === 'function', 'client half must export apply(ctx)')
check(Array.isArray(client.inject) && client.inject.includes('slots') && client.inject.includes('locale'),
  'client half inject must include "slots" and "locale"')

// 4. embedded version constant matches the manifest (update panel displays it)
const versionMatch = /const PKG_VERSION = '([^']+)'/.exec(source)
check(versionMatch !== null, 'lib/client.js must define const PKG_VERSION')
check(versionMatch?.[1] === pkg.version,
  `PKG_VERSION (${versionMatch?.[1]}) must equal package.json version (${pkg.version})`)

// 4b. The index model must reach warmAllSections as the model object. UI
//     components hold their own `model` string state (the AI model id); passing
//     that state instead is how "手动重建索引" once failed with
//     "model.readSections is not a function".
check(/const indexModel = createModel\(ctx\)/.test(source),
  'lib/client.js must bind the settings index model as `indexModel`')
check(!/warmAllSections\(\s*model\b/.test(source),
  'warmAllSections must receive the indexModel object, not a component `model` string')

// 4c. The nav-row glyph must be registered under the settings page's own id:
//     the shell renders `settings.section.icon` only for a SECTION with that
//     id and keeps its fallback gear for anything else, so the two ids have to
//     match or the icon silently never appears.
const registeredId = (slot) => new RegExp(`name: '${slot.replaceAll('.', '\\.')}',\\s*\\n\\s*id: '([^']+)'`).exec(source)?.[1]
const sectionId = registeredId('settings.section')
const sectionIconId = registeredId('settings.section.icon')
check(sectionId !== undefined, 'lib/client.js must register a settings.section')
check(sectionIconId !== undefined, 'lib/client.js must register settings.section.icon')
check(sectionId === sectionIconId,
  `settings.section.icon id (${sectionIconId}) must equal the settings.section id (${sectionId})`)

// 5. theme variables: every token the bundle styles with must exist in the DSH
//    0.2 theme registry (verified against @deepseek-ai/dsh-client-ui-theme).
//    A token that 0.2 never defines silently falls back to the inherited value.
const VERIFIED_THEME_TOKENS = new Set([
  '--dsw-alias-bg-layer-1',
  '--dsw-alias-bg-layer-2',
  '--dsw-alias-bg-layer-3',
  '--dsw-alias-bg-mask-1',
  '--dsw-alias-bg-module-platform',
  '--dsw-alias-bg-overlay',
  '--dsw-alias-border-l1',
  '--dsw-alias-border-l2',
  '--dsw-alias-brand-primary',
  '--dsw-alias-interactive-bg-hover',
  '--dsw-alias-label-dimmed',
  '--dsw-alias-label-primary',
  '--dsw-alias-label-secondary',
  '--dsw-alias-label-tertiary',
  '--dsw-alias-state-error-primary',
  '--dsw-alias-state-success-primary',
  '--dsw-shadow-lv2',
  '--dsw-shadow-lv3',
])
for (const token of new Set([...source.matchAll(/--dsw-[a-z0-9-]+/g)].map((match) => match[0]))) {
  check(VERIFIED_THEME_TOKENS.has(token),
    `lib/client.js uses ${token}, which the DSH 0.2 theme does not define`)
}

// 6. The seats the deep index is built from. DSH 0.3 moved the Plugins page
//    out of Settings into a standalone main panel, so the index must carry
//    both generations: the 0.2 settings inventory tab and 0.3's panel seats.
for (const slot of ['settings.general.item', 'settings.plugins.tab', 'plugins.tab', 'plugins.item']) {
  check(source.includes(`{ slot: '${slot}'`), `lib/client.js must index ${slot}`)
}
check(source.includes("entriesOf('sidebar.panellist')"),
  'panel results take their breadcrumb from the sidebar entry label')
check(/const jumpToPanelOption = async/.test(source),
  'lib/client.js must route standalone-panel results through jumpToPanelOption')
check(source.includes('[data-shortcut-modal="settings"]'),
  'a panel jump must close the settings modal by its shell marker')
check(source.includes("'dsh-settings-search:index:v5'"),
  'the index schema must be v5: v4 could pair rc.5 card descriptions with the wrong card ids')
check(source.includes("'[data-plugin-item]'"),
  'official plugin cards must be harvested through the Plugin Manager card anchors')

// 7. Network hardening: the non-AI JSON reads go through the byte-ceiling
//    parser, and the search box caps what a paste can hand the filter loop.
check((source.match(/readJsonLimited\(res\)/g) ?? []).length >= 2,
  'the update check and release-note fetches must parse JSON under a size ceiling')
check(/maxLength: 200/.test(source), 'the search input must cap its length')

if (failed > 0) {
  console.error(`${failed} check(s) failed`)
  process.exit(1)
}
console.log(`ok: ${pkg.name}@${pkg.version} — host half, manifest, and client handoff are valid`)
