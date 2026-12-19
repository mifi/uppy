import type {
  UnknownPlugin,
  UnknownProviderPlugin,
  UnknownSearchProviderPlugin,
} from '../../index.js'
import type {
  Body,
  CompanionFile,
  Meta,
  RemoteUppyFile,
} from '../../utils/index.js'

const companionFileToUppyFile = <M extends Meta, B extends Body>(
  file: CompanionFile,
  plugin: UnknownPlugin<M, B>,
  provider:
    | UnknownProviderPlugin<M, B>['provider']
    | UnknownSearchProviderPlugin<M, B>['provider'],
): RemoteUppyFile<M, B> => {
  const name = file.name || file.id

  return {
    id: file.id,
    source: plugin.id,
    name,
    // Uppy guesses an empty type from the name, as it did a missing one.
    type: file.mimeType ?? '',
    isRemote: true,
    // Passed on as Companion sent it: the file ID includes `data.size` unless
    // it is `undefined`, so turning a missing size into `null` would change the
    // IDs of existing files. `RemoteUppyFile` types an unknown size as `null`.
    data: file as CompanionFile & { size: number | null },
    preview: file.thumbnail || undefined,
    // @ts-expect-error TODO: fixme
    meta: {
      // name, // todo shouldn't this be here?
      authorName: file.author?.name,
      authorUrl: file.author?.url,
      // We need to do this `|| null` check, because null value
      // for .relDirPath is `undefined` and for .relativePath is `null`.
      // I do think we should just use `null` everywhere.
      relativePath: file.relDirPath || null,
      absolutePath: file.absDirPath,
    },
    body: {
      fileId: file.id,
    },
    remote: {
      companionUrl: plugin.opts.companionUrl,
      url: `${provider.fileUrl(file.requestPath)}`,
      body: {
        fileId: file.id,
      },
      providerName: provider.name,
      provider: provider.provider,
      requestClientId: provider.provider,
    },
  }
}

export default companionFileToUppyFile
