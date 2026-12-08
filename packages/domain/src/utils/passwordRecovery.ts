// The « Mot de passe oublié » link, as the Supabase « Reset password » email
// template builds it once it sends a token hash:
//
//   {{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery
//
// The update-password page (website and admin) verifies the token itself
// (`verifyOtp`), so the link works on any device and in any browser. The
// default template's link (`{{ .ConfirmationURL }}`) comes back with a PKCE
// `code` instead, which only the browser that asked for the email can
// exchange: asked on a computer and opened on a phone, it failed. Pure.

/**
 * The recovery token hash carried by the page's query string, or null when
 * there is none (an old-style link, or a member who is already signed in).
 */
export function recoveryTokenHash(search: string): string | null {
  const params = new URLSearchParams(search);
  if (params.get("type") !== "recovery") return null;
  const tokenHash = params.get("token_hash")?.trim();
  return tokenHash ? tokenHash : null;
}
