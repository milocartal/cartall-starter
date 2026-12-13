import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export function isPrivateOrReservedAddress(rawAddress: string) {
  const address = rawAddress.toLowerCase().replace(/^\[|\]$/g, "");
  if (address.startsWith("::ffff:")) {
    return isPrivateOrReservedAddress(address.slice(7));
  }
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && b === 51) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 203 && b === 0) ||
      a >= 224
    );
  }
  if (isIP(address) === 6) {
    return (
      address === "::" ||
      address === "::1" ||
      address.startsWith("fc") ||
      address.startsWith("fd") ||
      /^fe[89ab]/.test(address) ||
      address.startsWith("2001:db8:")
    );
  }
  return true;
}

export async function assertSafeRemoteResource(
  rawUrl: string,
  allowedHosts: ReadonlySet<string>
) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Unsupported remote resource protocol");
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!allowedHosts.has(hostname))
    throw new Error("Remote host is not allowed");
  const addresses = isIP(hostname)
    ? [{ address: hostname }]
    : await lookup(hostname, { all: true, verbatim: true });
  if (
    addresses.length === 0 ||
    addresses.some(({ address }) => isPrivateOrReservedAddress(address))
  ) {
    throw new Error("Remote host resolves to a private or reserved address");
  }
}
