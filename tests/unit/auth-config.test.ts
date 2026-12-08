import { describe, expect, it } from "vitest";
import { validateOAuthCredentialPair } from "@/modules/auth/config";

describe("optional OAuth configuration", () => {
  it("keeps an absent provider disabled", () => {
    expect(
      validateOAuthCredentialPair("Test OAuth", undefined, undefined)
    ).toBeNull();
  });

  it("requires a complete credential pair", () => {
    expect(() =>
      validateOAuthCredentialPair("Test OAuth", "client-id", undefined)
    ).toThrow(/both its client ID and client secret/);
    expect(
      validateOAuthCredentialPair("Test OAuth", "client-id", "client-secret")
    ).toEqual({ clientId: "client-id", clientSecret: "client-secret" });
  });
});
