import { isIP } from "node:net";

function normalizeHostname(hostname) {
  return String(hostname).trim().toLowerCase().replace(/\.$/, "");
}

function isPrivateIpv4(address) {
  const octets = address.split(".").map((part) => Number.parseInt(part, 10));
  if (octets.length !== 4 || octets.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateIpv6(address) {
  const normalized = address.toLowerCase().split("%")[0];
  const mappedIpv4 = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedIpv4) {
    return isPrivateIpv4(mappedIpv4[1]);
  }

  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    /^fe[89ab]/.test(normalized) ||
    normalized.startsWith("ff")
  );
}

export function isPrivateOrInternalAddress(address) {
  const family = isIP(address);
  if (family === 4) {
    return isPrivateIpv4(address);
  }

  if (family === 6) {
    return isPrivateIpv6(address);
  }

  return false;
}

export function isPrivateOrInternalHostname(hostname) {
  const normalized = normalizeHostname(hostname);
  if (!normalized) {
    return true;
  }

  if (isPrivateOrInternalAddress(normalized)) {
    return true;
  }

  return (
    !normalized.includes(".") ||
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".localdomain") ||
    normalized.endsWith(".internal") ||
    normalized.endsWith(".home.arpa")
  );
}

export function parseOriginUrl(value, label = "URL") {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    throw new Error(`${label} must be an absolute http:// or https:// origin`);
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error(`${label} must use http:// or https://`);
  }

  if (url.username || url.password) {
    throw new Error(`${label} must not include credentials`);
  }

  if (url.pathname && url.pathname !== "/") {
    throw new Error(`${label} must not include a path`);
  }

  if (url.search) {
    throw new Error(`${label} must not include a query string`);
  }

  if (url.hash) {
    throw new Error(`${label} must not include a fragment`);
  }

  return url;
}
