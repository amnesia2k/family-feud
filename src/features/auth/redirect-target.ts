/** Where hosts land after signing in when no page asked for somewhere else. */
export const DEFAULT_AFTER_AUTH = "/host";

/**
 * The page to return to after auth, taken from `?redirect_url=`. Only
 * same-site paths are allowed: an absolute or protocol-relative URL here
 * would let a crafted link send a freshly signed-in host to another site.
 */
export function safeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return DEFAULT_AFTER_AUTH;
  }
  return value;
}
