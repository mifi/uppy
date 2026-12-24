---
"@uppy/core": minor
---

`CompanionFile` now matches what Companion sends: it is `ProviderListItem` from `@uppy/companion-protocol` plus `author`, `relDirPath` and `absDirPath`. `mimeType`, `size`, `icon` and `thumbnail` may be `undefined` or `null`, and `modifiedDate` may be `undefined`; `custom` is `Record<string, unknown>`, and `type` and `extension`, which Companion never sent, are gone. TypeScript code that reads these fields must handle that, most often code that reads `item.data` of a `PartialTreeFile`, for example with the `useRemoteSource` hook of `@uppy/react`, `@uppy/vue` or `@uppy/svelte`. `ValidateableFile` accepts a file whose `type`, `extension` or `size` is unknown, as the restriction checks already did.
