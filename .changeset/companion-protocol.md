---
'@uppy/companion-protocol': major
'@uppy/companion': patch
'@uppy/core': patch
'@uppy/aws-s3': patch
---

Add `@uppy/companion-protocol`, the request and response types Companion and
Uppy share. The provider error codes, the `/s3/*` endpoints and the provider
endpoints (list, search, logout, simple auth, preauth, mutations) are typed
from it; nothing changes on the wire. In `@uppy/core`, `Provider`'s `list`,
`search` and `logout` and `SearchProvider`'s `search` now default their
response type to Companion's.
