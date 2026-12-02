/**
 * Standard API response envelope.
 * Security: `error` must not expose internal details (stack traces, provider
 * payloads, validation internals, raw caught errors). Log details server-side
 * and return `null` or a sanitized, user-facing error value.
 */
export function returnJson(
  status: number,
  message: string,
  data: any,
  error: any
) {
  return {
    status: status,
    message: message,
    data: data,
    error: error,
  };
}
