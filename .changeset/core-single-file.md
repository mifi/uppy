---
"@uppy/core": minor
---

Add the `singleFile` option. With `singleFile: true`, Uppy holds one file at a time and a newly added file takes the place of the current one, for an avatar, a logo or a cover image. The new file is validated first, so a file that fails a restriction never costs the user the file it would have replaced. It implies `restrictions.maxNumberOfFiles: 1` and throws when combined with another limit.

`addFiles()` now updates the state before it emits `restriction-failed`, so a listener that adds or removes files no longer has its change overwritten. `restriction-failed` now fires after `files-added`.
