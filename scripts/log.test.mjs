/**
 * Host-half log store regression tests (`npm test`).
 *
 * The store owns the daily files behind the panel's 「查看日志 / 打开日志文件夹」
 * actions, so the invariants under test are the ones a reader depends on: one
 * file per local day with the date in its name, one line per entry, no forged
 * entries, a per-file cap that continues in a numbered part, a folder budget
 * that never deletes the active file, and a tail that never starts mid-line.
 */
import assert from 'node:assert/strict'
import {
  closeSync, existsSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync,
  rmSync, statSync, writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { apply, createLogRoute, createLogStore, folderLaunchCommand, inject } from '../lib/index.js'

const withStore = (options = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'sss-log-'))
  return {
    dir,
    store: createLogStore({ dir, ...options }),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  }
}

/** A day whose local stamp the store will write into the filename. */
const day = (iso, hour = '09:00:00') => new Date(`${iso}T${hour}`)

test('one file per local day, named with that date', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-06', '23:30:00') })
  try {
    store.append(['entry'])
    assert.equal(basename(store.file), 'settings-search-2026-10-06.log')
    assert.equal(store.dir, dir)
  } finally {
    cleanup()
  }
})

test('a new day starts a new file while the previous day is kept', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-05') })
  try {
    store.append(['yesterday'])
    const yesterday = store.file
    assert.equal(basename(yesterday), 'settings-search-2026-10-05.log')
    // Roll the clock over by rebuilding the store against the same folder.
    const next = createLogStore({ dir: store.dir, now: () => day('2026-10-06') })
    next.append(['today'])
    assert.equal(basename(next.file), 'settings-search-2026-10-06.log')
    assert.equal(readFileSync(yesterday, 'utf8'), 'yesterday\n')
    assert.equal(next.count(), 1, 'the count follows the new day')
  } finally {
    cleanup()
  }
})

test('the log store appends one line per entry and reads them back', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    assert.equal(store.append(['first', 'second']), 2)
    assert.equal(store.append([]), 0)
    assert.equal(store.append('not-an-array'), 0)
    const read = store.read()
    assert.equal(read.text, 'first\nsecond\n')
    assert.equal(read.truncated, false)
    assert.equal(read.size, 13)
  } finally {
    cleanup()
  }
})

test('embedded newlines cannot forge entries and one line stays capped', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    assert.equal(store.append(['one\ntwo']), 1)
    assert.equal(store.append([`x${'y'.repeat(4000)}`]), 1)
    const lines = store.read().text.split('\n').filter((line) => line !== '')
    assert.equal(lines.length, 2)
    assert.equal(lines[0], 'one two')
    assert.equal(lines[1].length, 1000)
  } finally {
    cleanup()
  }
})

test('a day that passes its per-file cap continues in a numbered part', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06'), maxBytes: 40 })
  try {
    store.append(['x'.repeat(20)])
    const base = store.file
    assert.match(basename(base), /^settings-search-2026-10-06\.log$/)
    store.append(['y'.repeat(20)])
    const part = store.file
    assert.match(basename(part), /^settings-search-2026-10-06\.1\.log$/)
    store.append(['z'])
    assert.equal(readFileSync(base, 'utf8'), `${'x'.repeat(20)}\n${'y'.repeat(20)}\n`)
    assert.equal(readFileSync(part, 'utf8'), 'z\n')
  } finally {
    cleanup()
  }
})

test('the folder is pruned to its budget, never deleting the active file', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-04'), maxTotalBytes: 40 })
  try {
    store.append(['a'.repeat(20)])
    const first = store.file
    const second = createLogStore({ dir, now: () => day('2026-10-05'), maxTotalBytes: 40 })
    second.append(['b'.repeat(20)])
    assert.equal(existsSync(first), false, 'the oldest file goes once the folder passes its budget')
    assert.equal(existsSync(second.file), true)

    const third = createLogStore({ dir, now: () => day('2026-10-06'), maxTotalBytes: 40 })
    third.append(['c'])
    assert.equal(existsSync(second.file), true, 'a file inside the budget survives')
    assert.equal(existsSync(third.file), true, 'the active file is never pruned')
  } finally {
    cleanup()
  }
})

test('the pre-daily file is folded into today the first time the store runs', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    writeFileSync(join(dir, 'settings-search.log'), 'old\nline\n', 'utf8')
    assert.equal(store.read().text, 'old\nline\n')
    assert.equal(existsSync(join(dir, 'settings-search.log')), false)
    assert.equal(basename(store.file), 'settings-search-2026-10-06.log')
    assert.equal(store.count(), 2)
  } finally {
    cleanup()
  }
})

test('a pre-daily leftover file counts as an old file and is pruned first', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-06'), maxTotalBytes: 30 })
  try {
    const leftover = join(dir, 'settings-search.log.1')
    writeFileSync(leftover, `${'legacy'.repeat(6)}\n`, 'utf8')
    store.append(['fresh'])
    assert.equal(existsSync(leftover), false)
    assert.equal(existsSync(store.file), true)
  } finally {
    cleanup()
  }
})

test('the tail read drops the partial first line and reports truncation', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06'), tailBytes: 12 })
  try {
    store.append(['aaaa', 'bbbb', 'cccc', 'dddd'])
    const read = store.read()
    assert.equal(read.truncated, true)
    assert.equal(read.text, 'cccc\ndddd\n')
  } finally {
    cleanup()
  }
})

test('a short tail read never returns stale buffer contents', () => {
  const sentinel = 'LEAKED-HEAP-BYTES'
  const io = {
    openSync: () => 1,
    closeSync: () => {},
    readSync: (_fd, buffer, offset, length) => {
      // Simulate an uninitialized buffer whose read reports fewer bytes than requested.
      for (let at = 0; at < length; at += sentinel.length) {
        buffer.write(sentinel, at, Math.min(sentinel.length, length - at), 'utf8')
      }
      buffer.write('fresh\n', offset, 'utf8')
      return 'fresh\n'.length
    },
  }
  const { store, cleanup } = withStore({ now: () => day('2026-10-06'), tailBytes: 64, io })
  try {
    writeFileSync(store.file, `${'a'.repeat(200)}\n`, 'utf8')
    const read = store.read()
    assert.equal(read.truncated, true)
    assert.equal(read.text, '', 'a short read must not decode the untouched buffer')
  } finally {
    cleanup()
  }
})

test('clear truncates the active file and removes the older daily files', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-05') })
  try {
    store.append(['yesterday'])
    const yesterday = store.file
    const today = createLogStore({ dir, now: () => day('2026-10-06') })
    today.append(['today'])
    assert.equal(today.clear(), true)
    assert.equal(statSync(today.file).size, 0)
    assert.equal(existsSync(yesterday), false)
    assert.equal(today.count(), 0)
    assert.deepEqual(readdirSync(dir).filter((name) => name.startsWith('settings-search-')), ['settings-search-2026-10-06.log'])
  } finally {
    cleanup()
  }
})

test('count reports the entries of the active day', () => {
  const { dir, store, cleanup } = withStore({ now: () => day('2026-10-05') })
  try {
    assert.equal(store.count(), 0, 'a missing file counts zero')
    store.append(['a', 'b'])
    assert.equal(store.count(), 2)
    const next = createLogStore({ dir, now: () => day('2026-10-06') })
    assert.equal(next.count(), 0, 'a new day counts from zero')
    next.append(['c'])
    assert.equal(next.count(), 1)
    next.clear()
    assert.equal(next.count(), 0)
  } finally {
    cleanup()
  }
})

test('a fresh store reads the count of a file written by an earlier run', () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    store.append(['one', 'two', 'three'])
    const reopened = createLogStore({ dir: store.dir, now: () => day('2026-10-06') })
    assert.equal(reopened.count(), 3)
    assert.equal(reopened.count(), 3, 'the count is cached after the first read')
  } finally {
    cleanup()
  }
})

test('a persisted log is counted in bounded chunks instead of one large allocation', () => {
  const { dir, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    const file = join(dir, 'settings-search-2026-10-06.log')
    writeFileSync(file, 'entry\n'.repeat(20000), 'utf8')
    let largestRequest = 0
    let reads = 0
    const io = {
      openSync,
      closeSync,
      readSync(fd, buffer, offset, length, position) {
        largestRequest = Math.max(largestRequest, length)
        reads += 1
        return readSync(fd, buffer, offset, length, position)
      },
    }
    const reopened = createLogStore({ dir, now: () => day('2026-10-06'), io })
    assert.equal(reopened.count(), 20000)
    assert.ok(largestRequest <= 64 * 1024, `requested ${largestRequest} bytes`)
    assert.ok(reads > 1, 'the file must be streamed across multiple reads')
  } finally {
    cleanup()
  }
})

const send = async (route, method, body, query = '') => {
  const request = new Request(`http://dsh.internal${route.path}${query}`, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const response = await route.fetch(request)
  return { status: response.status, headers: response.headers, body: await response.json() }
}

test('the log route answers the entry count with and without the file tail', async () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  const route = createLogRoute(store)
  try {
    await send(route, 'POST', { action: 'append', lines: ['a', 'b'] })
    const appended = await send(route, 'POST', { action: 'append', lines: ['c'] })
    assert.equal(appended.body.count, 3)

    const full = await send(route, 'GET')
    assert.equal(full.body.count, 3)
    assert.equal(full.body.text, 'a\nb\nc\n')

    const countOnly = await send(route, 'GET', undefined, '?count=1')
    assert.equal(countOnly.body.count, 3)
    assert.equal(countOnly.body.text, undefined, 'the count-only read must not transfer the tail')

    const cleared = await send(route, 'POST', { action: 'clear' })
    assert.equal(cleared.body.count, 0)
  } finally {
    cleanup()
  }
})

test('the log route serves the tail and accepts append/clear only', async () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  const route = createLogRoute(store)
  try {
    assert.equal(route.path, '/api/settings-search-log')
    assert.deepEqual(route.methods, ['GET', 'POST'])
    assert.equal(route.requestBody, 'streaming')

    const appended = await send(route, 'POST', { action: 'append', lines: ['hello'] })
    assert.equal(appended.status, 200)
    assert.equal(appended.body.ok, true)
    assert.equal(appended.body.written, 1)

    const read = await send(route, 'GET')
    assert.equal(read.body.ok, true)
    assert.equal(read.body.text, 'hello\n')
    assert.equal(read.body.file, 'settings-search-2026-10-06.log',
      'the response names the file, not the home path behind it')
    assert.equal(read.body.dir, undefined, 'the absolute folder stays host-side')
    // The tail can hold a user's search text, so no cache may keep it and no
    // browser may sniff a different type out of it.
    assert.equal(read.headers.get('cache-control'), 'no-store')
    assert.equal(read.headers.get('x-content-type-options'), 'nosniff')
    assert.match(read.headers.get('content-type'), /application\/json; charset=utf-8/)

    assert.equal((await send(route, 'POST', { action: 'nope' })).status, 400)
    assert.equal((await send(route, 'POST')).status, 415, 'a bodyless POST has no JSON content type')
    assert.equal((await send(route, 'POST', { action: 'clear' })).body.ok, true)
    assert.equal((await send(route, 'GET')).body.text, '')
  } finally {
    cleanup()
  }
})

test('the log route rejects cross-site, non-JSON, and unsupported-method requests', async () => {
  let actions = 0
  const store = {
    dir: 'unused',
    file: 'unused',
    ensure() {},
    append() { actions += 1; return 0 },
    count() { return 0 },
    clear() { actions += 1; return true },
    read() { return { text: '', size: 0, truncated: false } },
    open: async () => ({ failure: undefined, command: 'cmd.exe' }),
  }
  const route = createLogRoute(store)
  const url = 'http://dsh.internal/api/settings-search-log'
  // A cross-site form can post text/plain without a CORS preflight; the route
  // must not treat that as JSON.
  const plain = new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ action: 'clear' }),
  })
  assert.equal((await route.fetch(plain)).status, 415)
  const crossSite = new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
    body: JSON.stringify({ action: 'clear' }),
  })
  assert.equal((await route.fetch(crossSite)).status, 403)
  const put = new Request(url, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'clear' }),
  })
  assert.equal((await route.fetch(put)).status, 405)
  assert.equal(actions, 0, 'a rejected request must not run any action')
})

test('a failed folder launch is not retried inside the cooldown', async () => {
  let launches = 0
  const store = {
    dir: 'unused',
    file: 'unused',
    ensure() {},
    append() { return 0 },
    count() { return 0 },
    clear() { return true },
    read() { return { text: '', size: 0, truncated: false } },
    open: async () => { launches += 1; return { failure: 'boom', command: 'cmd.exe' } },
  }
  const route = createLogRoute(store)
  const first = await send(route, 'POST', { action: 'open' })
  const second = await send(route, 'POST', { action: 'open' })
  assert.equal(first.status, 500)
  assert.equal(second.status, 500)
  assert.equal(second.body.detail, 'boom')
  assert.equal(launches, 1, 'a launcher that cannot start a window must not spawn per request')
})

test('log files and their folder are private to the account on POSIX', { skip: process.platform === 'win32' }, () => {
  const root = mkdtempSync(join(tmpdir(), 'sss-log-'))
  try {
    // A nested path proves the store's own mkdir mode, not mkdtemp's.
    const dir = join(root, 'nested', 'logs')
    const store = createLogStore({ dir, now: () => day('2026-10-06') })
    store.append(['hello'])
    assert.equal(statSync(store.file).mode & 0o077, 0,
      'the log file must not be group or world readable')
    assert.equal(statSync(dir).mode & 0o077, 0,
      'the log folder must not be group or world accessible')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('an over-budget request body is rejected before any action runs', async () => {
  let actions = 0
  const route = createLogRoute({
    dir: 'unused',
    file: 'unused',
    ensure() {},
    append() { actions += 1; return 0 },
    count() { actions += 1; return 0 },
    clear() { actions += 1; return true },
    open() { actions += 1; return { failure: undefined, command: 'test' } },
    read() { actions += 1; return { text: '', size: 0, truncated: false } },
  })
  const request = new Request('http://dsh.internal/api/settings-search-log', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'append', lines: ['x'.repeat(257 * 1024)] }),
  })
  const response = await route.fetch(request)
  assert.equal(response.status, 400)
  assert.equal(actions, 0)
})

test('the folder launcher uses the OS shell open verb, never a hidden file manager', () => {
  const win = folderLaunchCommand('win32', 'C:\\logs\\dsh-settings-search')
  assert.equal(win.command, 'cmd.exe')
  assert.deepEqual(win.args, ['/c', 'start', '', 'C:\\logs\\dsh-settings-search'])
  // Only cmd's own console may hide: starting explorer.exe with CREATE_NO_WINDOW
  // produces a window that never becomes visible.
  assert.equal(win.hideWindow, true)
  // cmd parses its command line again: a folder carrying a metacharacter must
  // go through explorer.exe instead of becoming a second command.
  const injected = folderLaunchCommand('win32', 'C:\\Users\\A&B\\logs')
  assert.equal(injected.command, 'explorer.exe')
  assert.deepEqual(injected.args, ['C:\\Users\\A&B\\logs'])
  assert.equal(injected.hideWindow, false)
  assert.deepEqual(folderLaunchCommand('darwin', '/tmp/dsh'), { command: 'open', args: ['/tmp/dsh'], hideWindow: false })
  assert.deepEqual(folderLaunchCommand('linux', '/tmp/dsh'), { command: 'xdg-open', args: ['/tmp/dsh'], hideWindow: false })
})

test('the open action reports the launcher outcome and records the attempt', async () => {
  const { store, cleanup } = withStore({ now: () => day('2026-10-06') })
  try {
    const failing = createLogRoute({ ...store, open: async () => ({ failure: 'boom', command: 'cmd.exe' }) })
    const failed = await send(failing, 'POST', { action: 'open' })
    assert.equal(failed.status, 500)
    assert.equal(failed.body.reason, 'open-failed')
    assert.equal(failed.body.detail, 'boom')
    assert.match(store.read().text, /\[host\] 打开日志文件夹 failed \(cmd\.exe\): boom/)

    const succeeding = createLogRoute({ ...store, open: async () => ({ failure: undefined, command: 'cmd.exe' }) })
    const opened = await send(succeeding, 'POST', { action: 'open' })
    assert.equal(opened.body.ok, true)
    assert.equal(opened.body.opened, true)
    assert.equal(opened.body.command, 'cmd.exe')
    assert.match(store.read().text, /\[host\] 打开日志文件夹 ok \(cmd\.exe\)/)
  } finally {
    cleanup()
  }
})

test('the open action launches once per cooldown window', async () => {
  let launches = 0
  const store = {
    dir: 'unused',
    file: 'unused',
    ensure() {},
    append() { return 0 },
    count() { return 0 },
    clear() { return true },
    read() { return { text: '', size: 0, truncated: false } },
    open: async () => { launches += 1; return { failure: undefined, command: 'cmd.exe' } },
  }
  const route = createLogRoute(store)
  const first = await send(route, 'POST', { action: 'open' })
  const second = await send(route, 'POST', { action: 'open' })
  assert.equal(first.body.opened, true)
  assert.equal(second.body.opened, true, 'a second request inside the cooldown still answers ok')
  assert.equal(launches, 1, 'the cooldown must keep the second request from starting a process')
})

test('an internal failure reports a stable reason instead of the host message', async () => {
  const store = {
    dir: 'unused',
    file: 'unused',
    ensure() {},
    append() { return 0 },
    count() { throw new Error('C:\\Users\\alice\\boom') },
    clear() { return true },
    read() { return { text: '', size: 0, truncated: false } },
    open: async () => ({ failure: undefined, command: 'cmd.exe' }),
  }
  const route = createLogRoute(store)
  const response = await send(route, 'GET')
  assert.equal(response.status, 500)
  assert.equal(response.body.reason, 'internal')
  assert.equal(response.body.detail, undefined, 'the host exception text must not reach the page')
})

test('the host half registers the route on the connection fetch registry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sss-log-apply-'))
  const previous = process.env.DSH_SETTINGS_SEARCH_LOG_DIR
  process.env.DSH_SETTINGS_SEARCH_LOG_DIR = dir
  let registered = null
  let disposed = false
  try {
    apply({
      connection: { fetch: { register: (route) => { registered = route; return () => { disposed = true } } } },
      effect: (callback) => { const dispose = callback(); return () => { dispose?.(); disposed = true } },
    })
    assert.deepEqual(inject, ['connection'])
    assert.equal(registered.path, '/api/settings-search-log')
    assert.equal(typeof registered.fetch, 'function')
    assert.equal(disposed, false)
  } finally {
    if (previous === undefined) delete process.env.DSH_SETTINGS_SEARCH_LOG_DIR
    else process.env.DSH_SETTINGS_SEARCH_LOG_DIR = previous
    rmSync(dir, { recursive: true, force: true })
  }
})
