import type {
  ProviderListItem,
  SearchProviderListItem,
} from '@uppy/companion-protocol'

/**
 * A file or folder in a Companion listing or search, as Companion sends it
 * (`ProviderListItem`: `mimeType`, `size`, `icon` and `thumbnail` may be
 * missing or null, `modifiedDate` missing), plus what Uppy adds to it.
 */
export type CompanionFile = ProviderListItem & {
  /** Sent by search providers (Unsplash). */
  author?: SearchProviderListItem['author'] | undefined
  /** The file's path from the folder the user checked, if it checked one. */
  relDirPath?: string | undefined
  /** The file's path from the provider's root, starting with `/`. */
  absDirPath?: string | undefined
}
