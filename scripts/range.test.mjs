import assert from 'node:assert/strict'
import test from 'node:test'
import { compareVersions, parseVersion, satisfiesRange } from './version-range.mjs'

const DECLARED = '>=0.2.1-rc.2 <0.3.0-0 || ^0.3.0-rc.1'

test('the declared engines.dsh range admits the lines this plugin supports', () => {
  for (const version of [
    '0.2.1-rc.2', '0.2.1', '0.2.2-rc.3', '0.2.2', '0.2.3-alpha.4', '0.2.3',
    '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0', '0.3.4',
  ]) {
    assert.equal(satisfiesRange(version, DECLARED), true, `${version} must be admitted`)
  }
})

test('the declared engines.dsh range excludes every line it does not claim', () => {
  for (const version of [
    '0.1.0-rc.6', '0.2.0',
    '0.3.0-alpha.1', '0.3.0-beta.1',
    '0.4.0-rc.1', '0.4.0',
  ]) {
    assert.equal(satisfiesRange(version, DECLARED), false, `${version} must be rejected`)
  }
})

test('range evaluation follows SemVer precedence', () => {
  assert.equal(satisfiesRange('0.3.0-rc.1', '^0.3.0-rc.1'), true)
  assert.equal(satisfiesRange('0.3.9', '^0.3.0-rc.1'), true)
  assert.equal(satisfiesRange('0.4.0', '^0.3.0-rc.1'), false)
  assert.equal(satisfiesRange('1.2.9', '~1.2.3'), true)
  assert.equal(satisfiesRange('1.3.0', '~1.2.3'), false)
  assert.equal(satisfiesRange('2.0.0', '^1.2.3'), false)
  assert.equal(satisfiesRange('1.2.2', '^1.2.3'), false)
  assert.equal(satisfiesRange('1.0.0-alpha.1', '>=1.0.0-0 <2.0.0-0'), true)
  assert.equal(satisfiesRange('1.0.0', '>=1.0.0-0 <2.0.0-0'), true)
  assert.equal(satisfiesRange('2.0.0-alpha.1', '>=1.0.0-0 <2.0.0-0'), false)
  assert.equal(satisfiesRange('0.1.0', '0.1.0'), true)
  assert.equal(satisfiesRange('0.1.1', '0.1.0'), false)
})

test('a prerelease outranks nothing and a release outranks its prereleases', () => {
  const parse = (value) => parseVersion(value)
  assert.ok(compareVersions(parse('0.3.0'), parse('0.3.0-rc.1')) > 0)
  assert.ok(compareVersions(parse('0.3.0-rc.1'), parse('0.3.0-alpha.1')) > 0)
  assert.ok(compareVersions(parse('0.3.0-alpha.1'), parse('0.3.0-0')) > 0)
  assert.equal(compareVersions(parse('0.3.0+build.2'), parse('0.3.0+build.1')), 0)
  assert.equal(parseVersion('nope'), null)
})

test('malformed input is reported instead of guessed', () => {
  assert.throws(() => satisfiesRange('0.3', DECLARED), /invalid dsh version/)
  assert.throws(() => satisfiesRange('0.3.0', ''), /empty dsh range/)
  assert.throws(() => satisfiesRange('0.3.0', 'latest'), /unsupported range token/)
  assert.throws(() => satisfiesRange('0.3.0', '0.3.0 || '), /empty range set/)
})
