/**
 * The JSON endpoints of a provider (`/:provider/…`) other than the uploads
 * and the OAuth flow, with the session's `uppy-auth-token`. Errors are
 * `ProviderErrorBody`s. `test/wire/providers-*.json` has recorded examples.
 */

/** A file or folder in a listing. */
export interface ProviderListItem {
  isFolder: boolean
  /** An icon name (`file`, `folder`, `video`, …) or an icon URL. */
  icon: string | null | undefined
  id: string
  name?: string | undefined
  /** `id` as a path segment, for the list (folders) and get (files) endpoints. */
  requestPath: string
  /** An ISO 8601 date. */
  modifiedDate?: string | undefined
  mimeType?: string | null | undefined
  size?: number | null | undefined
  /** A URL, on Companion (`/:provider/thumbnail/…`) or on the provider. */
  thumbnail?: string | null | undefined
  /**
   * Provider-specific details: image and video metadata from Google Drive, a
   * meeting's topic from Zoom.
   */
  custom?: Record<string, unknown> | undefined
}

/**
 * The answer to `GET /:provider/list/:folder?` (the root without one) and to
 * `GET /:provider/search?q=…`.
 */
export interface ProviderListResponse {
  items: ProviderListItem[]
  /**
   * What the listing tells the client about the session it was served for.
   *
   * @experimental Part of the file-management provider API (S3, Transloadit
   * Storage): options, endpoints and methods will change incompatibly, also
   * in minor releases.
   */
  session?: {
    /** Bucket (or equivalent container) the session is browsing. */
    bucket: string
    /** Whether the session may change files (delete, move, create folders). */
    canWrite: boolean
    /** Whether `moveItem` accepts a folder id and moves the whole folder itself. */
    supportsMoveFolder: boolean
    /** Root the session is confined to, which paths the user types are relative to. */
    prefix: string
  }
  /**
   * Where the next page is, relative to the list endpoint (`?cursor=…`, or a
   * folder and a query); null on the last page.
   */
  nextPagePath?: string | null | undefined
  username?: string | null | undefined
}

export type ProviderSearchResponse = ProviderListResponse

/** An item a search provider found. */
export interface SearchProviderListItem extends ProviderListItem {
  author: { name: string; url: string }
}

/**
 * The answer to `GET /search/:provider/list?q=…` for a search provider
 * (Unsplash). Pages are numbered: the next page is this endpoint with
 * `nextPageQuery` as its query.
 */
export interface SearchProviderListResponse {
  searchedFor: string
  username: null
  items: SearchProviderListItem[]
  nextPageQuery: string | null
}

/** The answer to `GET /:provider/logout`, for OAuth providers. */
export interface LogoutResponse {
  ok: true
  /** Whether the provider revoked the access token. */
  revoked: boolean
  /** Where the user can revoke it, when the provider didn't. */
  manual_revoke_url?: string | undefined
}

/** `POST /:provider/simple-auth?uppyVersions=…`, as JSON. */
export interface SimpleAuthRequest {
  /** What the user entered in the provider's login form. */
  form?: unknown
}

/** The answer to `POST /:provider/simple-auth`. */
export interface SimpleAuthResponse {
  /** The session's token, for the `uppy-auth-token` header. */
  uppyAuthToken: string
}

/**
 * `POST /:provider/preauth/`, as JSON, for a provider whose credentials
 * Companion gets from a `credentialsURL`.
 */
export interface PreAuthRequest {
  /** Passed on to the `credentialsURL`. */
  params: unknown
}

/** The answer to `POST /:provider/preauth/`. */
export interface PreAuthResponse {
  /** Passed back as `uppyPreAuthToken` when connecting to the provider. */
  token: string
}
