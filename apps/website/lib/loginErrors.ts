import { ERROR_CODES, ERROR_MESSAGES } from "@repo/domain/consts/errorMessages";

/**
 * The codes Supabase's sign-in redirects and the site's own callback put in
 * the login page's address (`?error=` or `#error_code=`), each with a fixed
 * sentence. The page never shows text taken from the address itself
 * (`error_description`): an unknown code gets the generic sentence.
 */
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  signup_disabled: "Ce compte n'existe pas dans notre base de données",
  access_denied: "L'accès a été refusé.",
  inactive_account: "Votre compte n'est pas actif ou n'existe pas.",
  auth_callback_error: "Erreur lors de l'authentification.",
};

/**
 * The site's own codes (`ERROR_CODES`, from the callback and the sign-in
 * form), with the login page's wording where it differs from
 * `ERROR_MESSAGES`: the callback's refusal reads « Compte non autorisé ».
 */
const SITE_ERROR_MESSAGES: Record<string, string> = {
  ...ERROR_MESSAGES,
  [ERROR_CODES.UNAUTHORIZED]: "Compte non autorisé",
};

export const GENERIC_LOGIN_ERROR =
  "Une erreur est survenue lors de la connexion";

const lookup = (messages: Record<string, string>, key: string | null) =>
  key && Object.hasOwn(messages, key) ? messages[key] : undefined;

/**
 * The sentence the login page shows for the error in its address: `error`
 * from the query string, `errorCode` from the fragment. Null when there is
 * no error.
 */
export function loginErrorMessage(
  error: string | null,
  errorCode: string | null,
): string | null {
  if (!error && !errorCode) return null;
  return (
    lookup(OAUTH_ERROR_MESSAGES, errorCode || error) ??
    lookup(SITE_ERROR_MESSAGES, error) ??
    GENERIC_LOGIN_ERROR
  );
}
