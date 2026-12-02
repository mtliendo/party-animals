import {
  Auth0Client,
  filterDefaultIdTokenClaims,
} from "@auth0/nextjs-auth0/server";
import type { User } from "@auth0/nextjs-auth0/types";
import { sessionKeepsGitHubClaims } from "@/lib/github-claims";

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
