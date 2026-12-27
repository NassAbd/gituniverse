import test from 'node:test'
import assert from 'node:assert/strict'
import { parseLink, shareUrl } from '../src/links.ts'

test('live links preserve view preferences and omit unrelated data', () => {
  const view = {
    login: 'NassAbd',
    style: 'pixel',
    count: 26,
    sort: 'oldest',
    orbits: false,
    labels: true,
    still: true,
  } as const
  const link = shareUrl('https://host.test/space/?demo=few&unrelated=123#local', view)
  assert.equal(new URL(link).pathname, '/space/')
  assert.doesNotMatch(link, /unrelated|local|demo/)
  assert.deepEqual(parseLink(new URL(link).searchParams), view)
})

test('the default and demo links remain explicitly offline', () => {
  const initial = parseLink(new URLSearchParams())
  assert.equal(initial.demo, 'nassabd')
  const view = parseLink(new URLSearchParams('demo=zero&count=0&sort=updated'))
  assert.equal(view.login, 'ghost')
  assert.deepEqual(parseLink(new URL(shareUrl('https://host.test/', view)).searchParams), view)
})

test('untrusted links never choose a path or inject preferences', () => {
  for (const bad of [
    'user=..%2Frepo',
    'user=',
    'demo=constructor',
    'demo=many&user=other',
    'user=a&user=b',
  ]) {
    assert.throws(() => parseLink(new URLSearchParams(bad)))
  }
  for (const count of ['1e2', '-1', '301', '1.2', 'Infinity', '']) {
    const view = parseLink(
      new URLSearchParams('user=abc&orbits=false&sort=constructor&labels=2&style=bogus&count=' + count),
    )
    assert.equal(view.count, 8)
    assert.equal(view.sort, 'stars')
    assert.equal(view.style, 'realism')
    assert.ok(view.labels && view.orbits)
  }
})
