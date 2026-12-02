import { describe, expect, it } from "vitest";
import {
  buildPromptLoginRetryUrl,
  isUnmetAuthRequirementsError,
  stripReauthMarker,
} from "./auth0-callback-helpers";

describe("auth0 callback unmet_authentication_requirements recovery", () => {
  it("detects OAuth2 unmet_authentication_requirements on error.cause.code", () => {
    const err = {
      message: "An error occurred during the authorization flow.",
      cause: {
        code: "unmet_authentication_requirements",
        message: "User does not meet the required authentication assurance level.",
      },
    };
    expect(isUnmetAuthRequirementsError(err)).toBe(true);
  });

  it("ignores unrelated callback errors", () => {
    const err = {
      message: "access_denied",
      cause: { code: "access_denied" },
    };
    expect(isUnmetAuthRequirementsError(err)).toBe(false);
    expect(isUnmetAuthRequirementsError(null)).toBe(false);
  });

  it("builds a one-shot prompt=login retry URL and refuses a second retry", () => {
    const first = buildPromptLoginRetryUrl("/settings", "http://localhost:3000");
    expect(first).toBe(
      "http://localhost:3000/auth/login?prompt=login&returnTo=%2Fsettings%3F_reauth%3D1",
    );

    const second = buildPromptLoginRetryUrl(
      "/settings?_reauth=1",
      "http://localhost:3000",
    );
    expect(second).toBeNull();
  });

  it("strips the internal _reauth marker after a successful callback", () => {
    expect(
      stripReauthMarker("/settings?_reauth=1&tab=github", "http://localhost:3000"),
    ).toBe("/settings?tab=github");
    expect(stripReauthMarker("/settings?_reauth=1", "http://localhost:3000")).toBe(
      "/settings",
    );
  });
});
