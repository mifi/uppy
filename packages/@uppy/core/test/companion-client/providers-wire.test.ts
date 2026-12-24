import { network } from 'virtual:msw'
import { afterEach, describe, expect, test } from 'vitest'

import dropboxJson from '../../../companion-protocol/test/wire/providers-dropbox.json?raw'
import s3Json from '../../../companion-protocol/test/wire/providers-s3.json?raw'
import unsplashJson from '../../../companion-protocol/test/wire/providers-unsplash.json?raw'
import webdavJson from '../../../companion-protocol/test/wire/providers-webdav.json?raw'
import Provider from '../../lib/companion-client/Provider.js'
import SearchProvider from '../../lib/companion-client/SearchProvider.js'
import { casesOf, companion, replay, uppyWithPlugin } from './wire.js'

network.configure({ context: { quiet: true } })
await network.enable()

afterEach(() => {
  network.resetHandlers()
})

/** Logs in with a form, as the WebDAV and S3 plugins' providers do. */
class SimpleAuthProvider extends Provider<any, any> {
  override login({ authFormData }: { authFormData: unknown }) {
    return this.loginSimpleAuth({
      uppyVersions: '',
      authFormData,
      signal: new AbortController().signal,
    })
  }
}

const provider = (
  id: string,
  opts: { companionKeysParams?: { key: string; credentialsName: string } } = {},
) =>
  new Provider(uppyWithPlugin(id), {
    companionUrl: companion,
    provider: id,
    pluginId: id,
    ...opts,
  })

const simpleAuthProvider = (id: string) =>
  new SimpleAuthProvider(uppyWithPlugin(id, null), {
    companionUrl: companion,
    provider: id,
    pluginId: id,
  })

describe('Dropbox against the recorded Companion wire', () => {
  const cases = casesOf(dropboxJson)
  const signal = new AbortController().signal

  test.each([
    ['list: the root, first page', null],
    ['list: the next page', '?cursor=cursor-1'],
    ['list: a folder', '%2Fphotos'],
  ])('%s', async (name, directory) => {
    const { sent, expected, response } = replay(cases, name)
    const result = await provider('dropbox').list(directory, { signal })
    expect(sent).toEqual([expected])
    expect(result).toEqual(response)
  })

  test.each([
    ['search: first page', {}],
    ['search: with a cursor', { cursor: 'search-cursor-1' }],
  ])('%s', async (name, options) => {
    const { sent, expected, response } = replay(cases, name)
    const result = await provider('dropbox').search('cat', {
      signal,
      ...options,
    })
    expect(sent).toEqual([expected])
    expect(result).toEqual(response)
  })

  test('logout: success', async () => {
    const { sent, expected } = replay(cases, 'logout: success')
    const result = await provider('dropbox').logout({ signal })
    expect(sent).toEqual([expected])
    expect(result).toEqual({ ok: true, revoked: true })
  })

  test('preauth: success', async () => {
    const { sent, expected, response } = replay(cases, 'preauth: success')
    const dropbox = provider('dropbox', {
      companionKeysParams: {
        key: 'dropbox-key',
        credentialsName: 'dropbox-credentials',
      },
    })
    await dropbox.fetchPreAuthToken()
    expect(sent).toEqual([expected])
    expect(dropbox.preAuthToken).toBe((response as { token: string }).token)
  })

  test.each([
    ['list: an expired access token', { isAuthError: true }],
    [
      'list: Dropbox answers 409',
      { name: 'UserFacingApiError', message: 'HTTP 409: path/not_found/..' },
    ],
    [
      'list: Dropbox answers 429',
      {
        name: 'UserFacingApiError',
        message: 'HTTP 429: too_many_requests/..',
      },
    ],
    [
      'list: Dropbox answers 503',
      { cause: { name: 'HttpError', statusCode: 502 } },
    ],
  ])('%s', async (name, error) => {
    const { sent, expected } = replay(cases, name)
    const directory = name.includes('409') ? '%2Fgone' : null
    await expect(
      provider('dropbox').list(directory, { signal }),
    ).rejects.toMatchObject(error)
    expect(sent).toEqual([expected])
  })
})

describe('the S3 provider against the recorded Companion wire', () => {
  const cases = casesOf(s3Json)

  test('simple-auth: a bucket session', async () => {
    const { sent, expected } = replay(cases, 'simple-auth: a bucket session')
    await simpleAuthProvider('s3').login({ authFormData: {} })
    expect(sent).toEqual([expected])
  })

  test.each([
    ['list: the root, first page', null],
    ['list: the next page', '?cursor=next%2Ftoken'],
    ['list: a folder', 'photos%2F'],
  ])('%s', async (name, directory) => {
    const { sent, expected, response } = replay(cases, name)
    const result = await provider('s3').list(directory, {
      signal: new AbortController().signal,
    })
    expect(sent).toEqual([expected])
    expect(result).toEqual(response)
  })

  test('list: S3 fails', async () => {
    const { sent, expected } = replay(cases, 'list: S3 fails')
    await expect(
      provider('s3').list(null, { signal: new AbortController().signal }),
    ).rejects.toMatchObject({
      name: 'UserFacingApiError',
      code: 'S3_REQUEST_FAILED',
    })
    expect(sent).toEqual([expected])
  })
})

describe('WebDAV simple auth against the recorded Companion wire', () => {
  const cases = casesOf(webdavJson)

  test.each([
    [
      'simple-auth: no form',
      undefined,
      { name: 'UserFacingApiError', message: 'Invalid request body' },
    ],
    [
      'simple-auth: an invalid URL',
      { webdavUrl: 'example.com' },
      {
        name: 'UserFacingApiError',
        code: 'WEBDAV_INVALID_URL',
        message: 'Enter a valid WebDAV URL',
      },
    ],
  ])('%s', async (name, authFormData, error) => {
    const { sent, expected } = replay(cases, name)
    await expect(
      simpleAuthProvider('webdav').login({ authFormData }),
    ).rejects.toMatchObject(error)
    expect(sent).toEqual([expected])
  })
})

describe('Unsplash against the recorded Companion wire', () => {
  const cases = casesOf(unsplashJson)
  const unsplash = () =>
    new SearchProvider(uppyWithPlugin('Unsplash'), {
      companionUrl: companion,
      provider: 'unsplash',
      pluginId: 'Unsplash',
    })

  test.each([
    ['search: first page', undefined],
    ['search: the last page', 'cursor=3'],
  ])('%s', async (name, queries) => {
    const { sent, expected, response } = replay(cases, name)
    const result = await unsplash().search('cat', queries)
    expect(sent).toEqual([expected])
    expect(result).toEqual(response)
  })
})
