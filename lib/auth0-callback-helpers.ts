const REAUTH_MARKER = "_reauth";

export function isUnmetAuthRequirementsError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; message?: unknown; cause?: unknown };
  const cause = err.cause as { code?: unknown; message?: unknown } | undefined;
  return (
    cause?.code === "unmet_authentication_requirements" ||
    err.code === "unmet_authentication_requirements" ||
    (typeof err.message === "string" &&
      err.message.includes("unmet_authentication_requirements")) ||
    (typeof cause?.message === "string" &&
      cause.message.includes("unmet_authentication_requirements"))
  );
}

export function stripReauthMarker(returnTo: string, appBaseUrl: string): string {
  const url = new URL(returnTo || "/", appBaseUrl);
  url.searchParams.delete(REAUTH_MARKER);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildPromptLoginRetryUrl(
  returnTo: string | undefined,
  appBaseUrl: string,
): string | null {
  const target = new URL(returnTo || "/", appBaseUrl);
  if (target.searchParams.get(REAUTH_MARKER) === "1") {
    return null;
  }
  target.searchParams.set(REAUTH_MARKER, "1");
  const nextReturnTo = `${target.pathname}${target.search}${target.hash}`;
  const loginUrl = new URL("/auth/login", appBaseUrl);
  loginUrl.searchParams.set("prompt", "login");
  loginUrl.searchParams.set("returnTo", nextReturnTo);
  return loginUrl.toString();
}
