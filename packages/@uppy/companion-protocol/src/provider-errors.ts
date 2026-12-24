/**
 * The codes of the user-facing errors Companion's providers report, as `code`
 * in a `ProviderUserErrorBody`. `@uppy/core` maps each to the locale string
 * describing it.
 *
 * Only ever add codes: Uppy versions in the field know the existing ones, and
 * show a generic message for codes they don't know.
 */
export type ProviderErrorCode =
  | 'S3_ALREADY_EXISTS'
  | 'S3_CONFLICT'
  | 'S3_DESTINATION_MUST_BE_FILE'
  | 'S3_FILE_TOO_LARGE_TO_MOVE'
  | 'S3_FOLDER_INTO_ITSELF'
  | 'S3_FOLDER_MOVE_NOT_SUPPORTED'
  | 'S3_FOLDER_NOT_EMPTY'
  | 'S3_INVALID_GRANT'
  | 'S3_INVALID_NAME'
  | 'S3_NOT_CONFIGURED'
  | 'S3_NOT_FOUND'
  | 'S3_OUTSIDE_ALLOWED_FOLDER'
  | 'S3_READ_ONLY_SESSION'
  | 'S3_REQUEST_FAILED'
  | 'S3_SELECTED_IN_OTHER_SESSION'
  | 'WEBDAV_CANNOT_CONNECT'
  | 'WEBDAV_INVALID_URL'
  | 'WEBDAV_LOGIN_FAILED'

/**
 * The body of the 400 response to a provider request that failed for a reason
 * to show the user.
 *
 * - `code`: a stable identifier of the failure (`S3_NOT_FOUND`), for every
 *   message Companion itself owns. Older Uppy versions read only `message`, so
 *   a code that replaces a message they used to show is sent together with
 *   that message. A client must expect codes it doesn't know: a newer
 *   Companion may send them.
 * - `message` alone: text shown verbatim, for what cannot have a code (an
 *   error forwarded from a provider's own API).
 *
 * See https://github.com/transloadit/uppy/issues/5436 for where this is going:
 * codes with typed metadata for every Companion error, not only provider ones.
 */
export type ProviderUserErrorBody =
  // `string & {}`: custom providers may report codes of their own.
  | { code: ProviderErrorCode | (string & {}); message?: string }
  | { message: string; code?: undefined }

/**
 * The body of an error response to a provider request (list, search, logout,
 * simple auth, mutations, …), by status:
 *
 * - 400: a `ProviderUserErrorBody`, or `{ message }` for invalid input.
 * - 401: `{ message }` when the provider rejected the session's token, so the
 *   client should refresh it or reconnect.
 * - 424, 429, 502: `{ message }` with the provider's own message, for a 4xx,
 *   a 429 and a 5xx from the provider's API respectively.
 * - 500: `{ message?, statusCode, body }`, the provider API's status and body,
 *   when an HTTP error escaped a provider's error handling. None of the
 *   recorded endpoints answer with it.
 *
 * Some failures get a bare text/plain status body instead of JSON:
 * `Unauthorized` (401) without a valid `uppy-auth-token`; `Bad Request` (400)
 * for invalid input or an operation the provider doesn't support (such as
 * mutations, or logout for a provider without OAuth); `Not Found` (404) for an
 * unknown mutation; `Internal Server Error` (500) for a search without `q`;
 * and `Not Implemented` (501) for preauth without a credentials URL.
 */
export type ProviderErrorBody =
  | ProviderUserErrorBody
  | {
      message?: string | undefined
      statusCode: number | undefined
      body: unknown
    }
