import { parseOriginUrl, isPrivateOrInternalHostname } from "./network.js";
import dotenv from "dotenv";
import { parseDurationToMicros } from "./time.js";

dotenv.config({ quiet: true });

const DEFAULT_MASK_FIELDS = [
  "password",
  "passwd",
  "pwd",
  "token",
  "secret",
  "authorization",
  "api_key",
  "apikey",
  "access_token",
  "refresh_token",
];

function parseIntEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value)) {
    throw new Error(`${name} must be an integer`);
  }

  return value;
}

function parseNonNegativeIntEnv(name, fallback) {
  const value = parseIntEnv(name, fallback);
  if (value < 0) {
    throw new Error(`${name} must be greater than or equal to 0`);
  }

  return value;
}

function parseCsvEnv(name, fallback, options = {}) {
  const { trimItems = true } = options;
  const raw = process.env[name];
  const source = raw && raw.trim() ? raw : fallback;

  return source
    .split(",")
    .map((item) => (trimItems ? item.trim() : item))
    .filter((item) => item.trim().length > 0);
}

function normalizeBaseUrl(url) {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

function parseBooleanEnv(name, fallback = false) {
  const raw = process.env[name];
  if (raw === undefined) {
    return fallback;
  }

  const normalized = raw.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  throw new Error(`${name} must be a boolean (true/false)`);
}

function parseAllowedBaseUrls() {
  const raw = process.env.OPENOBSERVE_ALLOWED_BASE_URLS;
  if (!raw || !raw.trim()) {
    return [];
  }

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => normalizeBaseUrl(parseOriginUrl(item, "OPENOBSERVE_ALLOWED_BASE_URLS entry").origin));
}

function validateBaseUrl(baseUrl, { allowInsecureBaseUrl, allowPrivateBaseUrl, allowedBaseUrls }) {
  const url = parseOriginUrl(baseUrl, "OPENOBSERVE_BASE_URL");
  const normalizedBaseUrl = normalizeBaseUrl(url.origin);
  const allowlisted = allowedBaseUrls.includes(normalizedBaseUrl);

  if (url.protocol !== "https:" && !allowInsecureBaseUrl) {
    throw new Error("OPENOBSERVE_BASE_URL must use HTTPS unless OPENOBSERVE_ALLOW_INSECURE_BASE_URL=true");
  }

  if (isPrivateOrInternalHostname(url.hostname) && !(allowPrivateBaseUrl || allowlisted)) {
    throw new Error(
      "OPENOBSERVE_BASE_URL must not point to a private or internal host unless it is explicitly allowlisted via OPENOBSERVE_ALLOWED_BASE_URLS or OPENOBSERVE_ALLOW_PRIVATE_BASE_URL=true",
    );
  }

  return normalizedBaseUrl;
}

function parseMaxRangeConfig() {
  const durationLike = process.env.OPENOBSERVE_MAX_RANGE ?? "31d";
  if (durationLike !== undefined && durationLike !== "") {
    const normalized = durationLike.trim().toLowerCase();
    if (normalized === "0") {
      return { maxRangeMicros: 0, maxRangeLabel: "0 (unlimited)" };
    }

    return {
      maxRangeMicros: parseDurationToMicros(durationLike, "OPENOBSERVE_MAX_RANGE"),
      maxRangeLabel: durationLike,
    };
  }
}

function parseDurationEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  if (raw.trim() === "0") {
    throw new Error(`${name} must be a positive duration like 30m, 6h, or 3d`);
  }

  parseDurationToMicros(raw, name);
  return raw;
}

export function loadConfig() {
  const baseUrl = process.env.OPENOBSERVE_BASE_URL;
  const orgId = process.env.OPENOBSERVE_ORG_ID || "default";
  const username = process.env.OPENOBSERVE_USERNAME;
  const password = process.env.OPENOBSERVE_PASSWORD;
  const allowPrivateBaseUrl = parseBooleanEnv("OPENOBSERVE_ALLOW_PRIVATE_BASE_URL", false);
  const allowInsecureBaseUrl = parseBooleanEnv("OPENOBSERVE_ALLOW_INSECURE_BASE_URL", false);
  const allowedBaseUrls = parseAllowedBaseUrls();

  if (!baseUrl) {
    throw new Error("Missing OPENOBSERVE_BASE_URL");
  }

  if (!(username && password)) {
    throw new Error("Provide OPENOBSERVE_USERNAME and OPENOBSERVE_PASSWORD");
  }

  const maskFields = (process.env.OPENOBSERVE_MASK_FIELDS ?? DEFAULT_MASK_FIELDS.join(","))
    .split(",")
    .map((field) => field.trim().toLowerCase())
    .filter(Boolean);
  const { maxRangeMicros, maxRangeLabel } = parseMaxRangeConfig();
  const normalizedBaseUrl = validateBaseUrl(baseUrl, {
    allowPrivateBaseUrl,
    allowInsecureBaseUrl,
    allowedBaseUrls,
  });

  return {
    baseUrl: normalizedBaseUrl,
    orgId,
    username,
    password,
    allowPrivateBaseUrl,
    allowInsecureBaseUrl,
    allowedBaseUrls,
    defaultLogStream: process.env.OPENOBSERVE_DEFAULT_LOG_STREAM || undefined,
    defaultTraceStream: process.env.OPENOBSERVE_DEFAULT_TRACE_STREAM || "default",
    defaultLogColumns: parseCsvEnv("OPENOBSERVE_DEFAULT_LOG_COLUMNS", "_timestamp,message"),
    defaultLookback: parseDurationEnv("OPENOBSERVE_DEFAULT_LOOKBACK", "3d"),
    defaultLogRows: parseNonNegativeIntEnv("OPENOBSERVE_DEFAULT_LOG_ROWS", 50),
    defaultStreamRows: parseNonNegativeIntEnv("OPENOBSERVE_DEFAULT_STREAM_ROWS", 100),
    logMessageCharLimit: parseNonNegativeIntEnv("OPENOBSERVE_LOG_MESSAGE_CHAR_LIMIT", 2000),
    logMessageNoTruncateKeywords: parseCsvEnv("OPENOBSERVE_LOG_NO_TRUNCATE_KEYWORDS", "ERROR,WARN", { trimItems: false })
      .map((keyword) => keyword.toUpperCase()),
    // 0 means "do not enforce an upper bound" for experience-first usage.
    maxRangeMicros,
    maxRangeLabel,
    maxLogRows: parseNonNegativeIntEnv("OPENOBSERVE_MAX_LOG_ROWS", 500),
    maxStreamRows: parseNonNegativeIntEnv("OPENOBSERVE_MAX_STREAM_ROWS", 500),
    maskFields,
  };
}
