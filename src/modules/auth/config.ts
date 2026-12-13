export function validateOAuthCredentialPair(
  name: string,
  clientId: string | undefined,
  clientSecret: string | undefined
) {
  if (!clientId && !clientSecret) return null;
  if (!clientId || !clientSecret) {
    throw new Error(
      `${name} requires both its client ID and client secret when configured.`
    );
  }
  return { clientId, clientSecret };
}
