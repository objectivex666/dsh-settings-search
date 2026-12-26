import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
const hook = '    exports.apply = apply'
assert.equal(source.split(hook).length, 2)
// Expose closure helpers only in the VM; the shipped module has no test exports.
const instrumented = source.replace(hook, `
    Object.assign(exports, {
      aiConfig, setAiConfig, aiConfigReady, ollamaChatUrl,
      requestUserAi, requestAiKeywords, testAiService, LOGS,
      modelsUrl, fetchAiModels,
      readIndexCache, serializeHarvest,
      readJsonLimited,
      readDshModelConfig, otherPluginFingerprint, DEEP_SLOTS,
      pinyinKeys, tokenMatch, intentKeywords, directMatch,
      localRelatedKeyword, aiRelatedKeyword, warmAllSections,
      log, flushLogs, discardPendingLogs, sessionLogText, logTarget, readLogCount,
      createNavigator,
    })
${hook}`)
const storage = () => {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}
const json = (data, status = 200) => {
  const text = JSON.stringify(data)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => String(new TextEncoder().encode(text).byteLength) },
    body: null,
    text: async () => text,
    json: async () => data,
  }
}
const plain = (value) => JSON.parse(JSON.stringify(value))
const ollama = { provider: 'ollama', baseUrl: '', model: 'local-model:7b', apiKey: '' }
const openai = { provider: 'openai', baseUrl: 'https://example.test/v1', model: 'cloud-model', apiKey: 'test-secret' }
const anthropic = { ...openai, provider: 'anthropic', baseUrl: 'https://example.test' }
const modelHook = '      const indexModel = createModel(ctx)'

const reply = (provider, content = '{"keywords":["Language"]}') => provider === 'ollama'
  ? { message: { role: 'assistant', content }, done: true }
  : provider === 'anthropic'
    ? { content: [{ type: 'text', text: content }] }
    : { choices: [{ message: { role: 'assistant', content } }] }

// --- A tiny synchronous DOM, enough for the in-page harvest (see the DSH classes below) ---

/** Parse one compound selector: an optional tag plus `[attr]`/`[attr="v"]`/`[attr*="v" i]`. */
const parseCompound = (token) => {
  const tag = /^[a-z0-9]+/i.exec(token)?.[0] ?? ''
  const attrs = []
  const re = /\[([a-zA-Z-]+)(?:([*^$]?=)"([^"]*)"(?:\s+(i))?)?\]/g
  let match
  while ((match = re.exec(token)) !== null) {
    attrs.push({ name: match[1], op: match[2], value: match[3], insensitive: match[4] === 'i' })
  }
  return { tag, attrs }
}

const attrOf = (node, name) => (name === 'class' ? node.class : node.attr[name])

const compoundMatches = (node, compound) => {
  if (compound.tag !== '' && node.tag.toLowerCase() !== compound.tag.toLowerCase()) return false
  for (const attr of compound.attrs) {
    const raw = attrOf(node, attr.name)
    if (raw === undefined) return false
    if (attr.op === undefined) continue
    const value = attr.insensitive ? raw.toLowerCase() : raw
    const expected = attr.insensitive ? attr.value.toLowerCase() : attr.value
    if (attr.op === '=' && value !== expected) return false
    if (attr.op === '*=' && !value.includes(expected)) return false
  }
  return true
}

/** Collect descendants matching any compound of a comma-separated selector. */
const matchAll = (root, selector) => {
  const compounds = selector.split(',')
    .map((token) => parseCompound(token.trim()))
    .filter((compound) => compound.tag !== '' || compound.attrs.length > 0)
  const out = []
  const walk = (node) => {
    for (const child of node.children) {
      if (compounds.some((compound) => compoundMatches(child, compound))) out.push(child)
      walk(child)
    }
  }
  walk(root)
  return out
}

/**
 * One element of the fake DOM. `class` follows DSH's CSS-module shape
 * (`RotMhW_groupTitle`), which is what the harvest has to recognise.
 */
const el = (tag, options = {}, children = []) => {
  const node = {
    tag,
    tagName: tag.toUpperCase(),
    class: options.class ?? '',
    attr: options.attr ?? {},
    text: options.text ?? '',
    children: [],
    parentElement: null,
    clicked: 0,
    click() { node.clicked += 1 },
    classList: { add() {}, remove() {} },
    scrollIntoView() {},
    get offsetWidth() { return 0 },
    get className() { return node.class },
    get textContent() { return [node.text, ...node.children.map((child) => child.textContent)].filter(Boolean).join(' ') },
    get childElementCount() { return node.children.length },
    get firstElementChild() { return node.children[0] ?? null },
    getAttribute(name) { return attrOf(node, name) ?? null },
    querySelectorAll(selector) { return matchAll(node, selector) },
    querySelector(selector) { return matchAll(node, selector)[0] ?? null },
  }
  node.children = children.map((child) => {
    child.parentElement = node
    return child
  })
  return node
}

/** A document stub over one tree, with the pieces `installStyles` and `panelRoot` need. */
const fakeDocument = (root) => ({
  head: { appendChild() {} },
  body: root,
  createElement: () => ({ dataset: {}, textContent: '', remove() {} }),
  querySelectorAll: (selector) => matchAll(root, selector),
  querySelector: (selector) => matchAll(root, selector)[0] ?? null,
})

/**
 * The DSH 0.2.1 Plugins settings page as the harvest sees it: a search row plus
 * the 会话插件 / 全局插件 groups, whose titles live in `RotMhW_groupTitle`
 * spans (camelCase, like every DSH CSS-module class).
 */
const pluginsPageDom = () => {
  const titleRow = (title) => el('div', { class: 'RotMhW_groupTitleRow' }, [
    el('button', { class: 'RotMhW_groupToggle', attr: { 'aria-expanded': 'false' } }, [
      el('span', { class: 'RotMhW_groupTitle', text: title }),
    ]),
  ])
  const group = (scope, title, rows = 0) => el('section', { class: 'RotMhW_group', attr: { 'data-plugin-scope': scope } }, [
    titleRow(title),
    el('p', { class: 'RotMhW_groupSub', text: scope === 'preset' ? '由 Agent 预设按会话组成' : '系统与所有会话共用' }),
    el('div', { class: 'RotMhW_pluginList' }, Array.from({ length: rows }, (_, i) =>
      el('button', { class: 'RotMhW_pluginRow' }, [
        el('strong', { class: 'RotMhW_cardTitle', text: `${scope}-plugin-${i}` }),
      ]))),
  ])
  const page = el('div', { class: 'RotMhW_section' }, [
    el('h2', { class: 'RotMhW_heading', text: '插件' }),
    el('div', { class: 'RotMhW_catalog' }, [
      el('label', { class: 'RotMhW_search' }, [
        el('span', { class: 'RotMhW_visuallyHidden', text: '搜索插件' }),
        el('input', { attr: { type: 'search' } }),
      ]),
      el('ul', { class: 'RotMhW_plainPluginList' }, [
        el('li', {}, [
          el('strong', { text: 'PowerShell 命令工具' }),
          el('span', { text: 'tool-pwsh' }),
        ]),
      ]),
      // More card titles than the 64-entry cap, so a DOM-order harvest would
      // truncate the second group title before seeing it.
      group('preset', '会话插件', 70),
      group('global', '全局插件'),
    ]),
  ])
  const navButton = el('button', { attr: { 'aria-current': 'true' }, text: '插件' })
  const dialog = el('div', { attr: { role: 'dialog' } }, [
    el('div', { class: 'RotMhW_nav' }, [navButton]),
    el('div', { attr: { 'data-slot': 'settings.section' } }, [page]),
  ])
  return { dialog }
}

/** A ctx whose Plugins page is the active settings section. */
const pluginsPageCtx = () => ({
  effect: (fn) => fn(),
  get: () => null,
  inject: () => {},
  locale: { register: () => {}, bind: () => () => '', subscribe: () => () => {} },
  slots: {
    register: (name, id, options) => ({ name, id, options }),
    inject: (_slot, registrar) => registrar(),
    entries: (slot) => (slot === 'settings.section'
      ? [{ options: { id: 'plugins', order: 15, label: '插件' } }]
      : []),
    subscribe: () => () => {},
  },
})

function load(fetchImpl = async () => json(reply('ollama'))) {
  let handoff
  const calls = []
  const sandbox = {
    window: { __ModuleLoader__: { load: (value) => { handoff = value } }, dispatchEvent() {} },
    localStorage: storage(),
    sessionStorage: storage(),
    CustomEvent: class { constructor(type) { this.type = type } },
    URL,
    AbortController,
    TextEncoder,
    TextDecoder,
    setTimeout,
    clearTimeout,
    fetch: async (url, options) => {
      const call = { url, ...options, body: options.body ? JSON.parse(options.body) : undefined }
      calls.push(call)
      return fetchImpl(call)
    },
  }
  const instrumentedModel = instrumented.replace(modelHook, modelHook + '\n    exports.__indexTestModel = indexModel')
  vm.runInNewContext(instrumentedModel, sandbox, { filename: 'lib/client.js' })
  const api = handoff.factory(() => ({ createElement: () => null }))
  return { api, calls, sandbox }
}

test('persistent settings index reuses matching fingerprints and drops invalid rows', () => {
  const { api, sandbox } = load()
  const records = {
    'settings.general.item': {
      row1: { title: 'Enable Workshop card', idx: 1, text: 'Enable Workshop card and save.', inner: [] },
      broken: { idx: 2 },
    },
  }
  assert.equal(Object.keys(api.serializeHarvest(new Map())).length, 0)
  sandbox.localStorage.setItem('dsh-settings-search:index:v5', JSON.stringify({
    version: 5,
    fingerprint: 'manager:test',
    updatedAt: 1,
    harvest: records,
  }))
  const cached = api.readIndexCache()
  assert.equal(cached.fingerprint, 'manager:test')
  assert.equal(cached.harvest.get('settings.general.item')?.get('row1')?.title, 'Enable Workshop card')
  assert.equal(cached.harvest.get('settings.general.item')?.has('broken'), false)

  const ctx = {
    effect: (fn) => fn(),
    get: () => null,
    inject: () => {},
    locale: {
      register: () => {},
      bind: () => () => '',
      subscribe: () => () => {},
    },
    slots: {
      register: (name, id, options) => ({ name, id, options }),
      inject: (_slot, registrar) => registrar(),
      entries: (slot) => slot === 'settings.general.item'
        ? [{ options: { id: 'row1', order: 1 } }]
        : [],
      subscribe: () => () => {},
    },
  }
  api.apply(ctx)
  const model = api.__indexTestModel
  assert.equal(model.indexFingerprintReady(), true)
  assert.equal(model.applyIndexFingerprint('manager:test'), false)
  assert.ok(model.readDeep().some((item) => item.label === 'Enable Workshop card'))
  assert.equal(model.applyIndexFingerprint('manager:changed'), true)
  assert.equal(model.readDeep().some((item) => item.label === 'Enable Workshop card'), false)
  assert.equal(model.persistIndex('manager:changed'), false)
})

test('readIndexCache rejects malformed and legacy persisted index payloads', () => {
  const { api, sandbox } = load()
  const legacyV4 = JSON.stringify({ version: 4, fingerprint: 'manager:v4', updatedAt: 1, harvest: {} })
  const legacyV3 = JSON.stringify({ version: 3, fingerprint: 'manager:v3', updatedAt: 1, harvest: {} })
  const legacyV2 = JSON.stringify({ version: 2, fingerprint: 'manager:v2', updatedAt: 1, harvest: {} })
  const legacyV1 = JSON.stringify({ version: 1, fingerprint: 'manager:old', updatedAt: 1, harvest: {} })
  for (const value of ['{', '{"version":5}', 'null', legacyV4, legacyV3, legacyV2, legacyV1]) {
    sandbox.localStorage.setItem('dsh-settings-search:index:v5', value)
    assert.equal(api.readIndexCache(), null)
  }
})

test('writing the index uses the current schema and drops the legacy cache key', () => {
  const { api, sandbox } = load()
  const records = { 'settings.general.item': { row1: { title: 'Row', idx: 0, text: '', inner: [] } } }
  sandbox.localStorage.setItem('dsh-settings-search:index:v1', JSON.stringify({ version: 1, fingerprint: 'manager:old', updatedAt: 1, harvest: records }))
  sandbox.localStorage.setItem('dsh-settings-search:index:v2', JSON.stringify({ version: 2, fingerprint: 'manager:test', updatedAt: 1, harvest: records }))
  sandbox.localStorage.setItem('dsh-settings-search:index:v3', JSON.stringify({ version: 3, fingerprint: 'manager:test', updatedAt: 1, harvest: records }))
  sandbox.localStorage.setItem('dsh-settings-search:index:v4', JSON.stringify({ version: 4, fingerprint: 'manager:test', updatedAt: 1, harvest: records }))
  sandbox.localStorage.setItem('dsh-settings-search:index:v5', JSON.stringify({ version: 5, fingerprint: 'manager:test', updatedAt: 1, harvest: records }))
  api.apply({
    effect: (fn) => fn(),
    get: () => null,
    inject: () => {},
    locale: { register: () => {}, bind: () => () => '', subscribe: () => () => {} },
    slots: {
      register: (name, id, options) => ({ name, id, options }),
      inject: (_slot, registrar) => registrar(),
      entries: (slot) => (slot === 'settings.general.item' ? [{ options: { id: 'row1', order: 1 } }] : []),
      subscribe: () => () => {},
    },
  })
  const model = api.__indexTestModel
  assert.equal(model.persistIndex('manager:next'), true)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:index:v1'), null)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:index:v2'), null)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:index:v3'), null)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:index:v4'), null)
  const raw = JSON.parse(sandbox.localStorage.getItem('dsh-settings-search:index:v5'))
  assert.equal(raw.version, 5)
  assert.equal(raw.fingerprint, 'manager:next')
})

test('in-page group titles on the Plugins page are harvested and searchable', () => {
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(pluginsPageDom().dialog)
  api.apply(pluginsPageCtx())
  const model = api.__indexTestModel
  // The warm pass visits the active section and mines what it renders; the
  // 会话插件 / 全局插件 groups are plain DOM, not slot registrations.
  model.runHarvest()
  const options = model.readDeep().filter((item) => item.parentLabel === '插件')
  const labels = options.map((item) => item.label)
  assert.ok(labels.includes('会话插件'), `会话插件 missing from ${JSON.stringify(labels)}`)
  assert.ok(labels.includes('全局插件'), `全局插件 missing from ${JSON.stringify(labels)}`)
  assert.ok(labels.includes('PowerShell 命令工具'), `plain plugin-list row missing from ${JSON.stringify(labels)}`)
  for (const label of ['会话插件', '全局插件']) {
    const option = options.find((item) => item.label === label)
    assert.equal(option.kind, 'option')
    assert.equal(option.pageLabel, '插件')
    assert.equal(option.slot, 'settings.section')
  }
  // The page's own filter box is not a setting: its label text must not become
  // an in-page option (the Plugins tab renders one).
  assert.ok(!labels.includes('搜索插件'), `the page filter leaked into the index: ${JSON.stringify(labels)}`)
})

test('the settings-search page and its .sss-vr-label controls stay indexed', () => {
  const { api, sandbox } = load()
  const label = (text) => el('span', { class: 'sss-vr-label', text })
  const page = el('div', { class: 'sss-vr' }, [
    el('span', { class: 'sss-vr-name', text: '设置搜索' }),
    el('div', { class: 'sss-vr-field' }, [label('搜索框样式')]),
  ])
  const dialog = el('div', { attr: { role: 'dialog' } }, [
    el('div', { class: 'settings-nav' }, [
      el('button', { attr: { 'aria-current': 'true' }, text: '设置搜索' }),
    ]),
    el('div', { attr: { 'data-slot': 'settings.section' } }, [page]),
  ])
  sandbox.document = fakeDocument(dialog)
  const ctx = pluginsPageCtx()
  ctx.slots.entries = (slot) => slot === 'settings.section'
    ? [{ options: { id: 'settings-search', order: 1600, label: '设置搜索' } }]
    : []
  api.apply(ctx)
  const model = api.__indexTestModel

  assert.ok(model.readSections().some((section) => section.id === 'settings-search'))
  model.runHarvest()
  let options = model.readDeep().filter((item) => item.parentLabel === '设置搜索')
  assert.deepEqual(plain(options.map((item) => item.label)), ['搜索框样式'])

  // Expanding the page adds controls after the first non-empty harvest. They
  // must merge into the existing record rather than being ignored.
  for (const text of ['AI 联想搜索', '设置索引']) {
    const field = el('div', { class: 'sss-vr-field' }, [label(text)])
    field.parentElement = page
    page.children.push(field)
  }
  model.runHarvest()
  options = model.readDeep().filter((item) => item.parentLabel === '设置搜索')
  const labels = options.map((item) => item.label)
  for (const expected of ['搜索框样式', 'AI 联想搜索', '设置索引']) {
    assert.ok(labels.includes(expected), `${expected} missing from ${JSON.stringify(labels)}`)
  }
  for (const option of options) {
    assert.equal(option.slot, 'settings.section')
    assert.equal(option.pageLabel, '设置搜索')
  }
})

test('the warm pass always receives the index model, never a component model string', () => {
  // Regression guard for "手动重建索引" failing with
  // `model.readSections is not a function`: UpdatePanel keeps its own `model`
  // state (the AI model id), so the index model is bound as `indexModel` and
  // cannot be shadowed at the call sites.
  const callees = [...source.matchAll(/warmAllSections\(\s*([A-Za-z_$][\w$]*)/g)].map((match) => match[1])
  assert.ok(callees.length >= 3, `expected warmAllSections call sites, got ${callees.length}`)
  for (const callee of callees) {
    assert.equal(callee, 'indexModel', `warmAllSections receives "${callee}", which may be shadowed by component state`)
  }
  assert.ok(/const indexModel = createModel\(ctx\)/.test(source),
    'the settings index model must be bound as `indexModel`')
})

test('a rebuild handed a non-model value fails with a message the panel can show', async () => {
  const { api } = load()
  await assert.rejects(() => api.warmAllSections('gpt-4'), /settings index model is unavailable/)
})

test('pinyin keeps known segments after an unknown character', () => {
  const { api } = load()
  const keys = api.pinyinKeys('知演功能')
  assert.ok(keys, 'known pinyin segments must survive an unknown character')
  assert.equal(keys.full, 'zhi\u0000gongneng')
  assert.ok(keys.initialSegments.includes('gn'))
  assert.ok(api.tokenMatch('知演功能', keys, 'gn'))
  assert.equal(api.tokenMatch('知演功能', keys, 'zhign'), null, 'matching must not cross the unknown character')
})

test('intent expansion rejects one-character and internal substring noise', () => {
  const { api } = load()
  assert.deepEqual(plain(api.intentKeywords('文件')), [])
  assert.deepEqual(plain(api.intentKeywords('文')), [])
  const cancel = api.intentKeywords('取消')
  assert.ok(cancel.includes('订阅'))
  assert.ok(api.intentKeywords('我想取消订阅').includes('订阅'))
})

test('local intent suggestions require every query token', () => {
  const { api } = load()
  const language = {
    keys: api.pinyinKeys('语言'),
    hay: '语言',
  }
  const expanded = new Map([
    ['中文', ['语言']],
    ['外观', []],
  ])
  assert.equal(api.localRelatedKeyword(language, language.hay, ['中文'], expanded), '语言')
  assert.equal(
    api.localRelatedKeyword(language, language.hay, ['外观', '中文'], expanded),
    null,
    'an unmatched token must not be ignored',
  )
  const theme = { keys: api.pinyinKeys('主题'), hay: '主题' }
  const themeExpanded = new Map([
    ['太亮', ['主题']],
    ['主题', []],
  ])
  assert.equal(api.localRelatedKeyword(theme, theme.hay, ['太亮', '主题'], themeExpanded), '主题')
  assert.equal(api.aiRelatedKeyword(language, language.hay, ['语言']), 'AI · 语言')
})

test('Ollama configuration persists and requires a model but no key', () => {
  const { api, sandbox } = load()
  api.setAiConfig({ ...ollama, model: ' local-model:7b ' })
  assert.deepEqual(plain(api.aiConfig()), { ...ollama, baseUrl: 'http://127.0.0.1:11434' })
  assert.equal(api.aiConfigReady(api.aiConfig()), true)
  assert.equal(api.aiConfigReady({ ...ollama, model: ' ' }), false)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:ai-provider'), 'ollama')
  assert.equal(sandbox.sessionStorage.getItem('dsh-settings-search:ai-api-key'), null)
})

test('legacy providers still require keys and unknown provider falls back to OpenAI', () => {
  const { api } = load()
  for (const cfg of [openai, anthropic]) {
    assert.equal(api.aiConfigReady(cfg), true)
    assert.equal(api.aiConfigReady({ ...cfg, apiKey: ' ' }), false)
  }
  api.setAiConfig({ ...openai, provider: 'unknown' })
  assert.equal(api.aiConfig().provider, 'openai')
})

test('Ollama accepts root, native, compatibility, proxy and IPv6 base URLs', () => {
  const { api } = load()
  for (const suffix of ['', '/', '/api', '/api/', '/api/chat', '/api/chat/', '/v1', '/v1/chat/completions']) {
    assert.equal(api.ollamaChatUrl(`http://localhost:11434${suffix}`), 'http://localhost:11434/api/chat')
  }
  assert.equal(api.ollamaChatUrl('http://[::1]:11434/'), 'http://[::1]:11434/api/chat')
  assert.equal(api.ollamaChatUrl('https://example.test/ollama/v1/'), 'https://example.test/ollama/api/chat')
})

test('users discover selectable models from each supported API type', async () => {
  const cases = [
    {
      cfg: ollama,
      payload: { models: [{ name: 'qwen3:8b' }, { name: 'llama3.1:8b' }, { name: 'qwen3:8b' }] },
      url: 'http://127.0.0.1:11434/api/tags',
      headers: {},
      models: ['qwen3:8b', 'llama3.1:8b'],
    },
    {
      cfg: openai,
      payload: { data: [{ id: 'gpt-4o-mini' }, { id: 'gpt-4.1-mini' }] },
      url: 'https://example.test/v1/models',
      headers: { authorization: `Bearer ${openai.apiKey}` },
      models: ['gpt-4o-mini', 'gpt-4.1-mini'],
    },
    {
      cfg: anthropic,
      payload: { data: [{ id: 'claude-sonnet-4-20250514' }] },
      url: 'https://example.test/v1/models',
      headers: {
        'x-api-key': anthropic.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      models: ['claude-sonnet-4-20250514'],
    },
  ]
  for (const expected of cases) {
    const { api, calls } = load(async () => json(expected.payload))
    assert.deepEqual(plain(await api.fetchAiModels(expected.cfg)), { ok: true, models: expected.models, code: 'ok', detail: '' })
    const [call] = calls
    assert.equal(call.url, expected.url)
    assert.equal(call.method, 'GET')
    assert.equal(call.redirect, 'error')
    assert.deepEqual(plain(call.headers), expected.headers)
  }
})

test('model discovery rejects unsafe or incomplete sources before fetching', async () => {
  const { api, calls } = load(async () => json({ data: [{ id: 'should-not-load' }] }))
  assert.equal(api.modelsUrl('ollama', 'javascript:alert(1)'), '')
  assert.deepEqual(plain(await api.fetchAiModels({ ...ollama, baseUrl: 'file:///models' })), { ok: false, code: 'unsafe-url', models: [], detail: '' })
  assert.deepEqual(plain(await api.fetchAiModels({ ...openai, apiKey: '' })), { ok: false, code: 'need-config', models: [], detail: '' })
  assert.equal(calls.length, 0)
})

test('model discovery reports provider failures without inventing choices', async () => {
  const { api, calls } = load(async () => json({ error: 'denied' }, 401))
  assert.deepEqual(plain(await api.fetchAiModels(ollama)), { ok: false, code: 'auth', models: [], detail: 'HTTP 401' })
  assert.equal(calls.length, 1)
})

test('Ollama search uses native non-streaming JSON and never sends a stored cloud key', async () => {
  const { api, calls, sandbox } = load(async () => json(reply('ollama', '{"keywords":["Language","Language"," Theme ",42]}')))
  api.setAiConfig({ ...ollama, apiKey: 'test-secret' })
  const keywords = await api.requestUserAi('unmatched intent', 'Language\nTheme')
  assert.deepEqual(plain(keywords), ['Language', 'Theme'])
  const [call] = calls
  assert.equal(call.url, 'http://127.0.0.1:11434/api/chat')
  assert.equal(call.method, 'POST')
  assert.equal(call.redirect, 'error')
  assert.deepEqual(plain(call.headers), { 'content-type': 'application/json' })
  assert.equal(call.body.model, ollama.model)
  assert.equal(call.body.stream, false)
  assert.equal(call.body.format, 'json')
  assert.equal(call.body.options.temperature, 0)
  assert.equal(call.body.options.num_predict, 1024)
  assert.equal(call.body.messages[0].role, 'system')
  assert.match(call.body.messages[1].content, /unmatched intent/)
  assert.match(call.body.messages[1].content, /Language\nTheme/)
  assert.equal(JSON.stringify(call.body).includes('test-secret'), false)
  assert.equal(JSON.stringify(api.LOGS).includes('test-secret'), false)
  assert.equal(sandbox.localStorage.getItem('dsh-settings-search:ai-api-key'), null)
})

test('Ollama connectivity test works without an API key and limits generation', async () => {
  const { api, calls } = load()
  assert.deepEqual(plain(await api.testAiService(ollama)), { ok: true })
  assert.deepEqual(plain(calls[0].body), {
    model: ollama.model,
    messages: [{ role: 'user', content: 'ping' }],
    stream: false,
    options: { temperature: 0, num_predict: 1 },
  })
  assert.equal(calls[0].headers.authorization, undefined)
})

for (const cfg of [openai, anthropic]) {
  test(`${cfg.provider} search and test preserve protocol, authentication and redirect protection`, async () => {
    const { api, calls } = load(async () => json(reply(cfg.provider)))
    api.setAiConfig(cfg)
    assert.deepEqual(plain(await api.requestUserAi('intent', 'Language')), ['Language'])
    assert.deepEqual(plain(await api.testAiService(cfg)), { ok: true })
    for (const call of calls) {
      assert.equal(call.redirect, 'error')
      assert.equal(call.body.model, cfg.model)
      assert.equal(call.body.stream, undefined)
      assert.equal(call.body.options, undefined)
      if (cfg.provider === 'anthropic') {
        assert.equal(call.url, 'https://example.test/v1/messages')
        assert.equal(call.headers['x-api-key'], cfg.apiKey)
        assert.equal(call.headers['anthropic-version'], '2023-06-01')
        assert.equal(call.headers['anthropic-dangerous-direct-browser-access'], 'true')
        assert.equal(call.headers.authorization, undefined)
      } else {
        assert.equal(call.url, 'https://example.test/v1/chat/completions')
        assert.equal(call.headers.authorization, `Bearer ${cfg.apiKey}`)
      }
    }
    assert.equal(calls[1].body.max_tokens, 1)
    assert.equal(calls[1].body.messages.length, 1)
    if (cfg.provider === 'anthropic') assert.equal(typeof calls[0].body.system, 'string')
    else assert.equal(calls[0].body.messages[0].role, 'system')
  })
}

test('incomplete configuration never sends requests', async () => {
  const { api, calls } = load()
  for (const cfg of [{ ...ollama, model: '' }, { ...openai, apiKey: '' }, { ...anthropic, apiKey: '' }]) {
    api.setAiConfig(cfg)
    assert.deepEqual(plain(await api.requestUserAi('intent', 'Language')), [])
    assert.equal((await api.testAiService(cfg)).code, 'need-config')
  }
  assert.equal(calls.length, 0)
})

test('unsafe URLs are rejected before search and connectivity requests', async () => {
  const { api, calls } = load()
  for (const baseUrl of ['javascript:alert(1)', 'file:///tmp/model', 'http://example.test', 'https://user:pass@example.test']) {
    const cfg = { ...ollama, baseUrl }
    api.setAiConfig(cfg)
    assert.deepEqual(plain(await api.requestUserAi('intent', 'Language')), [])
    assert.equal((await api.testAiService(cfg)).code, 'unsafe-url')
  }
  assert.equal(calls.length, 0)
})

for (const [status, code] of [[400, 'bad-request'], [401, 'auth'], [403, 'forbidden'], [404, 'not-found'], [429, 'rate-limit'], [500, 'server']]) {
  test(`Ollama HTTP ${status} produces ${code}`, async () => {
    const { api } = load(async () => json({ error: 'test error' }, status))
    assert.equal((await api.testAiService(ollama)).code, code)
    api.setAiConfig(ollama)
    await assert.rejects(api.requestUserAi('intent', 'Language'), { message: `HTTP ${status}` })
  })
}

test('malformed responses and native error payloads cannot pass connectivity checks', async () => {
  for (const data of [null, {}, { message: {} }, { message: { content: 123 } }, { error: 'bad model', ...reply('ollama') }]) {
    const { api } = load(async () => json(data))
    assert.equal((await api.testAiService(ollama)).code, 'bad-response')
  }
  const { api } = load(async () => ({ ok: true, status: 200, headers: { get: () => null }, body: null, text: async () => '{' }))
  assert.equal((await api.testAiService(ollama)).code, 'bad-response')
})

test('oversized provider responses are rejected without an unbounded read', async () => {
  let cancelled = false
  const { api } = load(async () => ({
    ok: true,
    status: 200,
    headers: { get: () => String(1024 * 1024 + 1) },
    body: { cancel: async () => { cancelled = true } },
    text: async () => { throw new Error('must not read declared-oversized body') },
  }))
  assert.equal((await api.fetchAiModels(openai)).code, 'bad-response')
  assert.equal(cancelled, true)
  api.setAiConfig(openai)
  await assert.rejects(api.requestUserAi('intent', 'Language'), { name: 'AI_BAD_RESPONSE' })
})

test('streamed provider responses stop at the byte ceiling', async () => {
  let cancelled = false
  const chunk = new Uint8Array(1024 * 1024 + 1)
  const { api } = load(async () => ({
    ok: true,
    status: 200,
    headers: { get: () => null },
    body: {
      getReader: () => {
        let sent = false
        return {
          read: async () => {
            if (sent) return { done: true, value: undefined }
            sent = true
            return { done: false, value: chunk }
          },
          cancel: async () => { cancelled = true },
          releaseLock: () => {},
        }
      },
    },
    text: async () => { throw new Error('stream must be used') },
  }))
  assert.equal((await api.fetchAiModels(openai)).code, 'bad-response')
  assert.equal(cancelled, true)
})

test('network failure is reported without claiming connection success', async () => {
  const { api } = load(async () => { throw new TypeError('Failed to fetch') })
  assert.equal((await api.testAiService(ollama)).code, 'network')
})

const abortedFetch = ({ signal }) => new Promise((_, reject) => {
  const abort = () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
  if (signal.aborted) abort()
  else signal.addEventListener('abort', abort, { once: true })
})

for (const cfg of [ollama, openai, anthropic]) {
  test(`${cfg.provider} timeout aborts the request and uses its provider deadline`, async () => {
    const { api, sandbox, calls } = load(abortedFetch)
    let expire
    let cleared = false
    const deadline = cfg.provider === 'ollama' ? 120000 : 12000
    const delays = []
    sandbox.setTimeout = (callback, ms) => {
      delays.push(ms)
      // The log batch timer shares this seam, so select the request deadline.
      if (ms === deadline) expire = callback
      return 1
    }
    sandbox.clearTimeout = () => { cleared = true }
    const result = api.testAiService(cfg)
    assert.ok(delays.includes(deadline), `the request must use a ${deadline}ms deadline, saw ${delays.join('/')}`)
    expire()
    assert.equal((await result).code, 'timeout')
    assert.equal(calls[0].signal.aborted, true)
    assert.equal(cleared, true)
  })
}

test('search and connectivity propagate cancellation, including pre-aborted signals', async () => {
  const { api, calls } = load(abortedFetch)
  api.setAiConfig(ollama)
  const controller = new AbortController()
  const search = api.requestUserAi('intent', 'Language', controller.signal)
  controller.abort()
  await assert.rejects(search, { name: 'AbortError' })
  assert.equal(calls[0].signal.aborted, true)
  assert.equal((await api.testAiService(ollama, controller.signal)).code, 'cancelled')
})

test('a successful request clears its timer and detaches the caller abort listener', async () => {
  const { api, calls, sandbox } = load()
  const cleared = []
  sandbox.setTimeout = () => 7
  sandbox.clearTimeout = (timer) => cleared.push(timer)
  const controller = new AbortController()
  api.setAiConfig(ollama)
  await api.requestUserAi('intent', 'Language', controller.signal)
  controller.abort()
  assert.equal(calls[0].signal.aborted, false)
  assert.deepEqual(cleared, [7])
})

test('cache respects settings labels and is invalidated when provider configuration changes', async () => {
  let provider = 'ollama'
  const { api, calls } = load(async () => json(reply(provider)))
  api.setAiConfig(ollama)
  await api.requestAiKeywords('intent', 'Language')
  await api.requestAiKeywords('intent', 'Language')
  assert.equal(calls.length, 1)
  await api.requestAiKeywords('intent', 'Theme')
  assert.equal(calls.length, 2)
  api.setAiConfig({ ...ollama, model: 'another-model' })
  await api.requestAiKeywords('intent', 'Language')
  assert.equal(calls.length, 3)
  provider = 'openai'
  api.setAiConfig(openai)
  await api.requestAiKeywords('intent', 'Language')
  assert.equal(calls.length, 4)
  assert.equal(calls[3].headers.authorization, `Bearer ${openai.apiKey}`)
})

// --- DSH default-model import: 0.2 Remote namespaces and failures ---

const dshNamespaces = (provider, model, providerProfiles) => ([
  { ns: 'agent-default-model', value: { provider, model, reasoningEffort: 'high' } },
  { ns: 'llm-pi-ai', value: { providers: providerProfiles } },
])
const describeReply = (namespaces) => ({ ok: true, value: { writable: true, hasDocument: true, namespaces } })

test('DSH 0.2 remote namespaces supply the default model config without touching credentials', async () => {
  const { api } = load()
  const requested = []
  const ctx = {
    get: (name) => {
      requested.push(name)
      if (name === 'remote.settings') {
        return {
          describe: async () => describeReply(dshNamespaces('openai', 'gpt-x', {
            openai: { api: 'openai-completions', baseURL: 'https://example.test/v1', models: [{ id: 'gpt-x' }] },
          })),
        }
      }
      if (name === 'remote.llm') {
        return {
          listConfigurableProviders: async () => ({
            ok: true,
            value: [{ provider: 'openai', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'openai'] }],
          }),
        }
      }
      return undefined
    },
  }
  assert.deepEqual(plain(await api.readDshModelConfig(ctx, (key) => key)), {
    provider: 'openai',
    baseUrl: 'https://example.test/v1',
    model: 'gpt-x',
  })
  assert.deepEqual(requested, ['remote.settings', 'remote.llm'])
})

test('a missing llm namespace falls back to the provider profile inside the settings namespace', async () => {
  const { api } = load()
  const ctx = {
    get: (name) => name === 'remote.settings'
      ? {
          describe: async () => describeReply(dshNamespaces('ollama', 'qwen3:8b', {
            ollama: { baseURL: 'http://127.0.0.1:11434/v1', models: [{ id: 'qwen3:8b' }] },
          })),
        }
      : undefined,
  }
  assert.deepEqual(plain(await api.readDshModelConfig(ctx, (key) => key)), {
    provider: 'ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen3:8b',
  })
})

test('a failed describe is reported instead of being mistaken for a missing model', async () => {
  const { api } = load()
  const ctx = {
    get: (name) => name === 'remote.settings'
      ? { describe: async () => ({ ok: false, error: { message: 'settings are read-only' } }) }
      : undefined,
  }
  await assert.rejects(api.readDshModelConfig(ctx, (key) => key), { message: 'settings are read-only' })
})

test('a DSH build with no settings API fails with a readable reason instead of a TypeError', async () => {
  const { api } = load()
  await assert.rejects(api.readDshModelConfig({ get: () => undefined }, (key) => key), { message: 'aiDshImportApi' })
})

// --- DSH default-model import: the built-in DeepSeek route ---

/** A ctx whose default model is one route, with whatever namespaces it reads. */
const dshDefaultModel = (provider, model, { settingsNs, namespaces = [] } = {}) => ({
  get: (name) => name === 'remote.settings'
    ? {
        describe: async () => describeReply([
          { ns: 'agent-default-model', value: { provider, model } },
          ...namespaces,
        ]),
      }
    : name === 'remote.llm'
      ? {
          listConfigurableProviders: async () => ({
            ok: true,
            value: [{ provider, settingsNs, settingsPath: [] }],
          }),
        }
      : undefined,
})

test('a built-in DeepSeek default model imports the adapter\u2019s own endpoint', async () => {
  const { api } = load()
  for (const [provider, settingsNs] of [['deepseek-account', 'llm-deepseek-account'], ['deepseek-official', 'llm-deepseek']]) {
    const ctx = dshDefaultModel(provider, 'deepseek-flash', { settingsNs })
    assert.deepEqual(plain(await api.readDshModelConfig(ctx, (key) => key)), {
      provider: 'anthropic',
      baseUrl: 'https://api.deepseek.com/anthropic',
      model: 'deepseek-flash',
      builtin: true,
    }, `${provider} must fall back to the DeepSeek endpoint`)
  }
})

test('a configured DeepSeek base URL wins over the built-in fallback', async () => {
  const { api } = load()
  const ctx = dshDefaultModel('deepseek-official', 'deepseek-chat', {
    settingsNs: 'llm-deepseek',
    namespaces: [{ ns: 'llm-deepseek', value: { baseURL: 'https://proxy.test/anthropic' } }],
  })
  assert.deepEqual(plain(await api.readDshModelConfig(ctx, (key) => key)), {
    provider: 'anthropic',
    baseUrl: 'https://proxy.test/anthropic',
    model: 'deepseek-chat',
  })
})

test('a third-party route without an importable Base URL still names the model', async () => {
  const { api } = load()
  const ctx = dshDefaultModel('acme-gateway', 'acme-large', {
    settingsNs: 'llm-pi-ai',
    namespaces: [{ ns: 'llm-pi-ai', value: { providers: { 'acme-gateway': { models: [{ id: 'acme-large' }] } } } }],
  })
  await assert.rejects(api.readDshModelConfig(ctx, (key) => key), { message: 'aiDshImportNoBaseUrl' })
})

test('no default model imports nothing', async () => {
  const { api } = load()
  const idle = {
    get: (name) => name === 'remote.settings'
      ? { describe: async () => describeReply([{ ns: 'agent-default-model', value: {} }]) }
      : undefined,
  }
  assert.equal(await api.readDshModelConfig(idle, (key) => key), null)
})

// --- DSH 0.2 adaptation: plugin-inventory fingerprint and in-page seats ---

test('the plugin-inventory fingerprint drops this plugin and follows 0.2 bundle/plugin rows', () => {
  const { api } = load()
  const own = { id: '@objectivex666/dsh-settings-search', npm: '@objectivex666/dsh-settings-search', version: '1.13.0' }
  const shell = { id: '@deepseek-ai/dsh-client-ui-shell', npm: '@deepseek-ai/dsh-client-ui-shell', version: '0.2.0-rc.2', enabled: true }
  const baseline = api.otherPluginFingerprint([own, shell])
  assert.equal(api.otherPluginFingerprint([shell]), baseline, 'this plugin must not affect its own index fingerprint')
  assert.notEqual(api.otherPluginFingerprint([own, { ...shell, version: '0.2.1' }]), baseline, 'a plugin update must invalidate')
  assert.notEqual(api.otherPluginFingerprint([own, { ...shell, enabled: false }]), baseline, 'a plugin toggle must invalidate')
  assert.notEqual(api.otherPluginFingerprint([own]), baseline, 'a plugin removal must invalidate')
  assert.equal(api.otherPluginFingerprint([]), api.otherPluginFingerprint([own]))
  // 0.2 plugin rows carry entryId/moduleName rather than id/name.
  assert.notEqual(
    api.otherPluginFingerprint([own, { id: 'ui-theme', npm: '@deepseek-ai/dsh-client-ui-theme', enabled: true }]),
    baseline,
  )
})

test('each deep seat keeps its routing: a settings parent or a standalone panel', () => {
  const { api } = load()
  const seats = Object.fromEntries(api.DEEP_SLOTS.map((config) => [config.slot, config]))
  assert.equal(seats['settings.plugins.tab'].parent, 'plugins')
  assert.equal(seats['settings.general.item'].parent, 'general')
  // 0.3 moved the Plugins page out of Settings: these seats are indexed, and
  // reached by switching to the panel instead of the settings navigation.
  assert.equal(seats['plugins.tab'].panel, 'plugins')
  assert.equal(seats['plugins.tab'].tab, true, 'a contributed tab is opened, not flashed')
  assert.equal(seats['plugins.item'].panel, 'plugins')
  assert.equal(seats['plugins.item'].tab, undefined, 'a plugin card is flashed')
  assert.deepEqual(Object.keys(seats).sort(),
    ['plugins.item', 'plugins.tab', 'settings.general.item', 'settings.plugins.tab'],
    'the pre-0.2 card seats are gone: engines.dsh does not admit those builds')
})

test('the seat fingerprint stays meaningful when no plugin inventory is exposed', () => {  const { api } = load()
  const pages = [{ options: { id: 'general', order: 0, label: 'General' } }]
  const ctx = {
    effect: (fn) => fn(),
    get: () => null,
    inject: () => {},
    locale: { register: () => {}, bind: () => () => '', subscribe: () => () => {} },
    slots: {
      register: (name, id, options) => ({ name, id, options }),
      inject: (_slot, registrar) => registrar(),
      entries: (slot) => (slot === 'settings.section' ? pages : []),
      subscribe: () => () => {},
    },
  }
  api.apply(ctx)
  const model = api.__indexTestModel
  const before = model.slotsFingerprint()
  assert.notEqual(before, '[]', 'an empty fingerprint would disable every rebuild signal on 0.2')
  pages.push({ options: { id: 'plugins', order: 15, label: 'Plugins' } })
  assert.notEqual(model.slotsFingerprint(), before, 'a settings page appearing must invalidate a stored index')
})

// --- Log recording: the in-memory ring, the batched host write-through, and the viewer fallback ---

const logRouteCalls = (calls) => calls.filter((call) => String(call.url).includes('api/settings-search-log'))

test('log entries are batched to the host log route as one formatted line each', () => {
  const { api, calls } = load()
  api.log('info', '应用装载', { version: '1.14.0' })
  api.log('error', '导入失败')
  api.flushLogs()
  const [call] = logRouteCalls(calls)
  assert.ok(call, 'the host log route must be posted to')
  assert.equal(call.method, 'POST')
  assert.deepEqual(plain(call.headers), { 'content-type': 'application/json' })
  assert.equal(call.body.action, 'append')
  assert.equal(call.body.lines.length, 2)
  assert.match(call.body.lines[0], /^\d{4}-\d{2}-\d{2}T[\d:.]+Z \[info\] \[[0-9a-f]{8}:1\] 应用装载 \{"version":"1\.14\.0"\}$/)
  assert.match(call.body.lines[1], /\[error\] \[[0-9a-f]{8}:2\] 导入失败$/)
})

test('the debounce timer ships queued lines, and clearing drops them instead', () => {
  const { api, calls, sandbox } = load()
  let fire = null
  let delay = 0
  sandbox.setTimeout = (callback, ms) => { fire = callback; delay = ms; return 1 }
  sandbox.clearTimeout = () => {}
  api.log('info', 'a')
  assert.equal(delay, 1200, 'the batch must be debounced instead of posting per line')
  assert.equal(logRouteCalls(calls).length, 0)
  fire()
  assert.equal(logRouteCalls(calls).length, 1, 'the debounce must ship the queued line')

  api.log('info', 'b')
  api.discardPendingLogs()
  api.flushLogs()
  assert.equal(logRouteCalls(calls).length, 1, 'a cleared queue must not be shipped')
})

test('the session log text mirrors the on-disk line format for the viewer fallback', () => {
  const { api } = load()
  assert.deepEqual(plain(api.logTarget()), { dir: '', file: '', state: 'idle', detail: '', count: null })
  api.log('info', 'only line')
  assert.match(api.sessionLogText(), /^\d{4}-\d{2}-\d{2}T[\d:.]+Z \[info\] \[[0-9a-f]{8}:1\] only line$/)
})

test('a failing host log channel never throws and never logs about itself', async () => {
  const { api, calls } = load(async () => { throw new TypeError('Failed to fetch') })
  api.log('info', 'first')
  api.flushLogs()
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(logRouteCalls(calls).length, 1)
  assert.equal(api.logTarget().state, 'fail')
  // The failed transport must not have queued a log line of its own.
  api.flushLogs()
  assert.equal(logRouteCalls(calls).length, 1)
})

test('the badge count follows the host file, not just this session', async () => {
  // The host reports the entries that exist on disk, including earlier runs.
  const { api, calls } = load(async () => json({ ok: true, count: 7, dir: 'D', file: 'F' }))
  assert.equal(await api.readLogCount(), 7)
  const [call] = logRouteCalls(calls)
  assert.equal(call.method, 'GET')
  assert.match(String(call.url), /api\/settings-search-log\?count=1$/)
  assert.deepEqual(plain(api.logTarget()), { dir: 'D', file: 'F', state: 'ok', detail: '', count: 7 })

  // A count that fails to arrive leaves the badge on the session fallback.
  const { api: offline } = load(async () => { throw new TypeError('Failed to fetch') })
  assert.equal(await offline.readLogCount(), null)
  assert.equal(offline.logTarget().count, null)
})

// --- DSH 0.3: the Plugins page is a standalone main panel -------------------
// 0.3 removed the Settings → Plugins inventory section (`settings.plugins.tab`)
// and moved the page to a main panel whose seats are `plugins.tab` (contributed
// tabs) and `plugins.item` (official plugin cards). Results from those seats
// carry the panel's sidebar label and are reached by leaving the modal.

/** A registration whose label is a thunk, like every DSH 0.3 slot registrant. */
const panelEntry = (id, label, order = 0) => ({ options: { id, order, label: () => label } })

/** A ctx carrying the 0.3 Plugins panel seats and nothing else plugin-specific. */
const panelPageCtx = () => ({
  effect: (fn) => fn(),
  get: () => null,
  inject: () => {},
  locale: { register: () => {}, bind: () => () => '', subscribe: () => () => {} },
  slots: {
    register: (name, id, options) => ({ name, id, options }),
    inject: (_slot, registrar) => registrar(),
    entries: (slot) => {
      if (slot === 'sidebar.panellist') return [panelEntry('plugins', '插件')]
      if (slot === 'plugins.tab') return [panelEntry('dsh-market', '插件市场', -1), panelEntry('discover', '发现')]
      if (slot === 'plugins.item') return [panelEntry('cua', '电脑操作')]
      if (slot === 'settings.section') return [{ options: { id: 'general', order: 0, label: '通用设置' } }]
      return []
    },
    subscribe: () => () => {},
  },
})

test('DSH 0.3 Plugins-panel seats index under the panel label', () => {
  const { api } = load()
  api.apply(panelPageCtx())
  const deep = api.__indexTestModel.readDeep()
  const market = deep.find((item) => item.slot === 'plugins.tab' && item.label === '插件市场')
  assert.ok(market, `missing 插件市场 in ${JSON.stringify(deep.map((item) => item.label))}`)
  assert.equal(market.kind, 'option')
  assert.equal(market.parentLabel, '插件')
  assert.equal(market.panelId, 'plugins')
  assert.equal(market.tab, true)
  assert.ok(deep.some((item) => item.slot === 'plugins.tab' && item.label === '发现'))
  const [card] = deep.filter((item) => item.slot === 'plugins.item')
  assert.equal(card.label, '电脑操作')
  assert.equal(card.panelId, 'plugins')
  assert.equal(card.tab, false)
  for (const item of deep.filter((entry) => entry.slot === 'settings.general.item')) {
    assert.equal(item.panelId, undefined)
  }
})

test('an unregistered Plugins panel contributes no results with an empty breadcrumb', () => {
  const { api } = load()
  const ctx = panelPageCtx()
  const entries = ctx.slots.entries
  ctx.slots.entries = (slot) => (slot === 'sidebar.panellist' ? [] : entries(slot))
  api.apply(ctx)
  const deep = api.__indexTestModel.readDeep()
  assert.equal(deep.filter((item) => item.slot === 'plugins.tab').length, 0)
  assert.equal(deep.filter((item) => item.slot === 'plugins.item').length, 0)
})

/** A settings modal, a sidebar entry, and the Plugins page tab strip. */
const panelDom = ({ sidebar = true } = {}) => {
  const installedTab = el('button', { attr: { role: 'tab', 'aria-selected': 'true' }, text: '已安装' })
  const tabButton = el('button', { attr: { role: 'tab', 'aria-selected': 'false' }, text: '插件市场' })
  const page = el('div', { attr: { 'data-plugin-header-part': 'tabs' } }, [installedTab, tabButton])
  const closeButton = el('button', { class: 'XyZ_close' }, [])
  const dialog = el('div', { attr: { 'data-shortcut-modal': 'settings' } }, [
    el('div', { class: 'XyZ_header' }, [closeButton]),
  ])
  closeButton.click = () => {
    closeButton.clicked += 1
    delete dialog.attr['data-shortcut-modal']
  }
  const panelButton = el('button', { attr: { 'aria-label': '插件' } }, [])
  const root = el('div', {}, [dialog, page, ...(sidebar ? [panelButton] : [])])
  return { root, installedTab, tabButton, panelButton, closeButton }
}

test('a Plugins-panel result closes Settings, selects the panel, and opens its tab', async () => {
  const dom = panelDom()
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(dom.root)
  const navigator = api.createNavigator({ get: () => null })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: true, label: '插件市场', parentLabel: '插件', slot: 'plugins.tab',
  })
  assert.equal(jumped, true)
  assert.equal(dom.closeButton.clicked, 1, 'the modal must be dismissed exactly once')
  assert.equal(dom.panelButton.clicked, 1, 'the sidebar entry selects the panel')
  assert.equal(dom.installedTab.clicked, 1, 'the list view returns to the Installed tab')
  assert.equal(dom.tabButton.clicked, 1, 'the contributed tab is opened')
})

test('a failed panel jump leaves Settings open so the search panel can report', async () => {
  const dom = panelDom()
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(dom.root)
  const navigator = api.createNavigator({ get: () => null })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: true, label: '连接器', parentLabel: '插件', slot: 'plugins.tab',
  })
  assert.equal(jumped, false)
  assert.equal(dom.closeButton.clicked, 0, 'Settings must survive a destination that was never prepared')
})

test('the host pluginNavigation service prepares the Plugins list view first', async () => {
  const dom = panelDom({ sidebar: false })
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(dom.root)
  const opened = []
  const navigator = api.createNavigator({
    get: (key) => (key === 'pluginNavigation' ? { openList: () => opened.push('list') } : null),
  })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: true, label: '插件市场', parentLabel: '插件', slot: 'plugins.tab',
  })
  assert.equal(jumped, true)
  assert.deepEqual(opened, ['list'])
  assert.equal(dom.panelButton.clicked, 0, 'openList owns the panel selection')
  assert.equal(dom.tabButton.clicked, 1)
  assert.equal(dom.closeButton.clicked, 1)
})

test('the layout client service selects the panel when the host offers it', async () => {
  const dom = panelDom({ sidebar: false })
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(dom.root)
  const selected = []
  const navigator = api.createNavigator({
    get: (key) => (key === 'layout' ? { selectPanel: (id) => selected.push(id) } : null),
  })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: true, label: '插件市场', parentLabel: '插件', slot: 'plugins.tab',
  })
  assert.equal(jumped, true)
  assert.deepEqual(selected, ['plugins'])
  assert.equal(dom.installedTab.clicked, 1)
  assert.equal(dom.tabButton.clicked, 1)
})

test('a Plugins-panel card is flashed after returning to the Installed tab', async () => {
  const card = el('div', { text: '电脑操作' })
  const installedTab = el('button', { attr: { role: 'tab', 'aria-selected': 'false' }, text: '已安装' })
  const discoverTab = el('button', { attr: { role: 'tab', 'aria-selected': 'true' }, text: '发现' })
  const tabs = el('div', { attr: { 'data-plugin-header-part': 'tabs' } }, [installedTab, discoverTab])
  const page = el('div', {}, [tabs, el('div', { attr: { 'data-slot': 'plugins.item' } }, [card])])
  const root = el('div', {}, [page])
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(root)
  const navigator = api.createNavigator({ get: () => ({ selectPanel() {} }) })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: false, label: '电脑操作', parentLabel: '插件', slot: 'plugins.item', rowIndex: 0,
  })
  assert.equal(jumped, true)
  // The official card lives on the page's own Installed tab, so the jump
  // returns to it instead of flashing nothing while another tab is shown.
  assert.equal(installedTab.clicked, 1)
  assert.equal(discoverTab.clicked, 0)
})

test('rc.5 plugin slots are descriptions; cards harvest by data-plugin-item and control stays inside the card', () => {
  const card = (id, label, description) => el('li', { attr: { 'data-plugin-item': id } }, [
    el('button', { class: 'X_title', text: label }, []),
    el('span', { class: 'X_cardDesc' }, [
      el('div', { attr: { 'data-slot': 'plugins.item' } }, [el('div', { text: description })]),
    ]),
    el('div', { attr: { 'data-slot': 'plugins.item.control' } }, [el('button', { text: '启用' }, [])]),
  ])
  const root = el('div', {}, [
    card('cua', '自动电脑操作', '允许智能体直接操作电脑上的应用程序。'),
    card('voice-input', '语音输入', '云端识别转写录音。'),
  ])
  const ctx = panelPageCtx()
  const entries = ctx.slots.entries
  ctx.slots.entries = (slot) => {
    if (slot !== 'plugins.item') return entries(slot)
    // Registration order is deliberately the reverse of DOM order: a correct
    // harvest pairs by data-plugin-item, not by position in the description
    // slot's wrapper list.
    return [panelEntry('voice-input', '语音输入', -1), panelEntry('cua', '自动电脑操作')]
  }
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(root)
  api.apply(ctx)
  const model = api.__indexTestModel
  assert.equal(model.runHarvest(), true)
  const deep = model.readDeep()
  const cards = deep.filter((item) => item.slot === 'plugins.item')
  assert.equal(cards.length, 2, 'plugins.item.control must not become a third card')
  const cua = cards.find((item) => item.id === 'cua')
  const voice = cards.find((item) => item.id === 'voice-input')
  assert.equal(cua.label, '自动电脑操作')
  assert.match(cua.hay, /允许智能体直接操作电脑/)
  assert.doesNotMatch(cua.hay, /云端识别转写录音/)
  assert.equal(cua.rowIndex, 0)
  assert.equal(voice.rowIndex, 1)
  assert.match(voice.hay, /云端识别转写录音/)
  assert.ok(deep.every((item) => item.label !== '允许智能体直接操作电脑上的应用程序。'),
    'a card description must not be indexed as a separate setting')
})

test('rc.5 official plugin cards flash by data-plugin-item without a tab strip and with a same-label decoy', async () => {
  const card = (id, label, description) => {
    const node = el('li', { attr: { 'data-plugin-item': id } }, [
      el('button', { class: 'X_title', text: label }, []),
      el('span', { class: 'X_cardDesc' }, [
        el('div', { attr: { 'data-slot': 'plugins.item' } }, [el('div', { text: description })]),
      ]),
      el('div', { attr: { 'data-slot': 'plugins.item.control' } }, [el('button', { text: '启用' }, [])]),
    ])
    const seen = { scrolled: 0, flashed: 0 }
    node.scrollIntoView = () => { seen.scrolled += 1 }
    node.classList = {
      add: (name) => { if (name === 'sss-flash') seen.flashed += 1 },
      remove: () => {},
    }
    return { node, seen }
  }
  const decoy = card('other', '自动电脑操作', '另一张同名卡片的说明。')
  const target = card('cua', '自动电脑操作', '允许智能体直接操作电脑上的应用程序。')
  // DSH 0.3.0-rc.5 omits the tab strip entirely when no plugin contributes a
  // tab. The card list is still ready; waiting for an Installed tab would
  // reject every official-card jump on that composition.
  const root = el('div', {}, [decoy.node, target.node])
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(root)
  const navigator = api.createNavigator({ get: () => ({ selectPanel() {} }) })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: false, label: '自动电脑操作', parentLabel: '插件', slot: 'plugins.item', id: 'cua', rowIndex: 1,
  })
  assert.equal(jumped, true)
  assert.equal(target.seen.scrolled, 1, 'the whole anchored card must be scrolled into view')
  assert.equal(target.seen.flashed, 1, 'the whole anchored card must be flashed, including its rc.5 control')
  assert.equal(decoy.seen.scrolled, 0, 'a same-label card must not win over the entry id')
  assert.equal(decoy.seen.flashed, 0)
})

test('an unreachable panel reports a failed jump instead of a false one', async () => {
  const { api, sandbox } = load()
  sandbox.document = fakeDocument(el('div', {}, []))
  const navigator = api.createNavigator({ get: () => null })
  const jumped = await navigator.jumpToOption({
    panelId: 'plugins', tab: true, label: '插件市场', parentLabel: '插件', slot: 'plugins.tab',
  })
  assert.equal(jumped, false)
})

test('registry and release JSON responses are parsed under a byte ceiling', async () => {
  const { api } = load()
  assert.deepEqual(plain(await api.readJsonLimited(json({ version: '1.2.3' }))), { version: '1.2.3' })

  // A declared length beyond the ceiling is rejected before reading the body.
  const declared = { ok: true, headers: { get: () => String(2 * 1024 * 1024) }, body: null, text: async () => '{}' }
  await assert.rejects(() => api.readJsonLimited(declared), /too large/)

  // A body that streams past the ceiling is cancelled, not buffered.
  let cancelled = false
  const streamed = {
    ok: true,
    headers: { get: () => null },
    body: {
      getReader: () => {
        let sent = false
        return {
          read: async () => {
            if (sent) return { done: true, value: undefined }
            sent = true
            return { done: false, value: new Uint8Array(1024 * 1024 + 1) }
          },
          cancel: async () => { cancelled = true },
          releaseLock: () => {},
        }
      },
    },
  }
  await assert.rejects(() => api.readJsonLimited(streamed), /too large/)
  assert.equal(cancelled, true, 'an oversized body must be cancelled')
})
