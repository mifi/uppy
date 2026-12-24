import { network } from 'virtual:msw'
import { afterEach, describe, expect, test } from 'vitest'

import mutateJson from '../../../companion-protocol/test/wire/s3-mutate.json?raw'
import Provider from '../../lib/companion-client/Provider.js'
import { casesOf, companion, replay, uppyWithPlugin } from './wire.js'

network.configure({ context: { quiet: true } })
await network.enable()

afterEach(() => {
  network.resetHandlers()
})

const cases = casesOf(mutateJson)

const provider = () =>
  new Provider(uppyWithPlugin('S3'), {
    companionUrl: companion,
    provider: 's3',
    pluginId: 'S3',
  })

describe('Provider mutations against the recorded Companion wire', () => {
  test('delete: a file', async () => {
    const { sent, expected } = replay(cases, 'delete: a file')
    await expect(provider().deleteItem('photos/cat.jpg')).resolves.toBe(
      undefined,
    )
    expect(sent).toEqual([expected])
  })

  test('move: a file', async () => {
    const { sent, expected } = replay(cases, 'move: a file')
    const result = await provider().moveItem(
      'photos/cat.jpg',
      'archive/cat 1.jpg',
    )
    expect(sent).toEqual([expected])
    expect(result).toEqual({
      id: 'archive/cat 1.jpg',
      requestPath: 'archive%2Fcat%201.jpg',
    })
  })

  test.each([
    ['create-folder: at the root', null, 'New folder', 'New folder/'],
    ['create-folder: in a folder', 'photos/', '2026', 'photos/2026/'],
  ])('%s', async (name, parentId, folderName, id) => {
    const { sent, expected } = replay(cases, name)
    const result = await provider().createFolder(parentId, folderName)
    expect(sent).toEqual([expected])
    expect(result.id).toBe(id)
  })

  test("delete: a folder that isn't empty", async () => {
    const { sent, expected } = replay(
      cases,
      "delete: a folder that isn't empty",
    )
    await expect(provider().deleteItem('photos/')).rejects.toMatchObject({
      name: 'UserFacingApiError',
      code: 'S3_FOLDER_NOT_EMPTY',
    })
    expect(sent).toEqual([expected])
  })

  test('delete: a session from another configuration', async () => {
    const { sent, expected } = replay(
      cases,
      'delete: a session from another configuration',
    )
    await expect(provider().deleteItem('user-2/cat.jpg')).rejects.toMatchObject(
      { isAuthError: true },
    )
    expect(sent).toEqual([expected])
  })
})
