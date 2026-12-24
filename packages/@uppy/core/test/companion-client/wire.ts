/**
 * Replays the recorded Companion wire (`@uppy/companion-protocol`'s
 * `test/wire/*.json`, which Companion's own wire test replays too) to the
 * companion client. The test files enable MSW.
 */
import { network } from 'virtual:msw'
import { HttpResponse, http } from 'msw'

import BasePlugin from '../../lib/BasePlugin.js'
import Uppy from '../../lib/index.js'

export interface WireCase {
  name: string
  /** Companion's wire test sends a token when this is set. */
  authToken?: unknown
  request: { method: string; path: string; body?: unknown }
  response?: { status: number; body?: unknown; text?: string }
}

export interface SentRequest {
  method: string
  path: string
  authToken: string | null
  contentType: string | null
  body: string
}

export const companion = 'http://companion.test'

/** The cases of a fixture file, imported with `?raw`. */
export const casesOf = (json: string): WireCase[] => JSON.parse(json).cases

/**
 * Answers requests to Companion with the recorded response of the case named
 * `name`. `sent` collects the requests the client made, to compare with
 * `expected`, the recorded request, byte for byte.
 */
export function replay(cases: WireCase[], name: string) {
  const c = cases.find((wireCase) => wireCase.name === name)
  if (!c?.response) throw new Error(`no recorded case ${name}`)
  const { request, response } = c
  const sent: SentRequest[] = []
  network.use(
    http.all(`${companion}/*`, async ({ request: req }) => {
      const url = new URL(req.url)
      const body = await req.text()
      sent.push({
        method: req.method,
        path: `${url.pathname}${url.search}`,
        authToken: req.headers.get('uppy-auth-token'),
        // what tells Companion how to read the body
        contentType: body ? req.headers.get('content-type') : null,
        body,
      })
      return response.body === undefined
        ? new HttpResponse(response.text ?? null, { status: response.status })
        : HttpResponse.json(response.body as never, {
            status: response.status,
          })
    }),
  )
  const expected: SentRequest = {
    method: request.method,
    path: request.path,
    // the token `uppyWithPlugin`'s storage holds
    authToken: c.authToken === undefined ? null : 'token',
    contentType: request.body === undefined ? null : 'application/json',
    body: request.body === undefined ? '' : JSON.stringify(request.body),
  }
  return { sent, expected, response: response.body }
}

/**
 * An Uppy with a provider plugin `id`, which has what `Provider` needs of
 * one: token storage, holding `token` (none before the user logs in).
 */
export function uppyWithPlugin(id: string, token: string | null = 'token') {
  class ProviderPlugin extends BasePlugin<any, any, any> {
    storage = {
      getItem: () => token,
      setItem: () => {},
      removeItem: () => {},
    }

    constructor(uppy: Uppy) {
      super(uppy, {})
      this.id = id
      this.type = 'acquirer'
    }
  }
  const uppy = new Uppy()
  uppy.use(ProviderPlugin)
  return uppy
}
