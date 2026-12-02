import { NextResponse } from "next/server";
import {
  Auth0Client,
  filterDefaultIdTokenClaims,
} from "@auth0/nextjs-auth0/server";
import type { User } from "@auth0/nextjs-auth0/types";
import { sessionKeepsGitHubClaims } from "@/lib/github-claims";
import {
  buildPromptLoginRetryUrl,
  isUnmetAuthRequirementsError,
  stripReauthMarker,
} from "@/lib/auth0-callback-helpers";

const auth0Domain = process.env.AUTH0_DOMAIN
  ?.trim()
  .replace(/^https?:\/\//, "")
  .replace(/\/+$/, "");

export const auth0 = new Auth0Client({
  enableConnectAccountEndpoint: true,
  authorizationParameters: {
    ...(auth0Domain ? { audience: `https://${auth0Domain}/me/` } : {}),
    scope: "openid profile email offline_access create:me:connected_accounts",
  },
  async onCallback(error, ctx) {
    const appBaseUrl =
      ctx.appBaseUrl || process.env.APP_BASE_URL || "http://localhost:3000";

    if (error) {
      if (isUnmetAuthRequirementsError(error)) {
        const retryUrl = buildPromptLoginRetryUrl(ctx.returnTo, appBaseUrl);
        if (retryUrl) {
          return NextResponse.redirect(retryUrl);
        }
      }
      return new NextResponse(error.message, { status: 500 });
    }

    const cleanReturnTo = stripReauthMarker(ctx.returnTo || "/", appBaseUrl);
    return NextResponse.redirect(new URL(cleanReturnTo, appBaseUrl));
  },
  async beforeSessionSaved(session) {
    const original = session.user as Record<string, unknown>;
    return {
      ...session,
      user: sessionKeepsGitHubClaims(
        filterDefaultIdTokenClaims(original),
        original,
      ) as User,
    };
  },
});
