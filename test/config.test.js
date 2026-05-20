import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

const ORIGINAL_ENV = { ...process.env };

function withEnv(overrides, callback) {
  process.env = {
    ...ORIGINAL_ENV,
    OPENOBSERVE_BASE_URL: "https://openobserve.example.com",
    OPENOBSERVE_ORG_ID: "default",
    OPENOBSERVE_USERNAME: "demo",
    OPENOBSERVE_PASSWORD: "demo",
    OPENOBSERVE_ALLOWED_BASE_URLS: "",
    OPENOBSERVE_ALLOW_PRIVATE_BASE_URL: "false",
    OPENOBSERVE_ALLOW_INSECURE_BASE_URL: "false",
    ...overrides,
  };

  try {
    return callback();
  } finally {
    process.env = ORIGINAL_ENV;
  }
}

test("loadConfig requires HTTPS by default", () => {
  withEnv({
    OPENOBSERVE_BASE_URL: "http://openobserve.example.com",
  }, () => {
    assert.throws(() => loadConfig(), /must use HTTPS/);
  });
});

test("loadConfig rejects private hosts by default", () => {
  withEnv({
    OPENOBSERVE_BASE_URL: "https://localhost:5080",
  }, () => {
    assert.throws(() => loadConfig(), /private or internal host/);
  });
});

test("loadConfig allows explicit private origin allowlists", () => {
  withEnv({
    OPENOBSERVE_BASE_URL: "https://localhost:5080/",
    OPENOBSERVE_ALLOWED_BASE_URLS: "https://localhost:5080",
  }, () => {
    const config = loadConfig();
    assert.equal(config.baseUrl, "https://localhost:5080");
    assert.deepEqual(config.allowedBaseUrls, ["https://localhost:5080"]);
  });
});

test("loadConfig allows insecure private origins only with explicit escape hatches", () => {
  withEnv({
    OPENOBSERVE_BASE_URL: "http://localhost:5080",
    OPENOBSERVE_ALLOW_PRIVATE_BASE_URL: "true",
    OPENOBSERVE_ALLOW_INSECURE_BASE_URL: "true",
  }, () => {
    const config = loadConfig();
    assert.equal(config.baseUrl, "http://localhost:5080");
    assert.equal(config.allowPrivateBaseUrl, true);
    assert.equal(config.allowInsecureBaseUrl, true);
  });
});
