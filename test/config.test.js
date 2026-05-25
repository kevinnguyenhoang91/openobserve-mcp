import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

function withEnv(entries, run) {
  const previous = new Map();
  for (const [key, value] of Object.entries(entries)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
      continue;
    }
    process.env[key] = value;
  }

  try {
    run();
  } finally {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) {
        delete process.env[key];
        continue;
      }
      process.env[key] = value;
    }
  }
}

function baseEnv() {
  return {
    OPENOBSERVE_BASE_URL: "http://localhost:5080",
    OPENOBSERVE_USERNAME: "user",
    OPENOBSERVE_PASSWORD: "pass",
  };
}

test("loadConfig appends extra mask fields to defaults", () => {
  withEnv(
    {
      ...baseEnv(),
      OPENOBSERVE_MASK_FIELDS: undefined,
      OPENOBSERVE_MASK_FIELDS_EXTRA: "sessionToken, x-api-token",
    },
    () => {
      const config = loadConfig();
      assert.ok(config.maskFields.includes("password"));
      assert.ok(config.maskFields.includes("token"));
      assert.ok(config.maskFields.includes("sessiontoken"));
      assert.ok(config.maskFields.includes("x-api-token"));
    },
  );
});

test("loadConfig keeps explicit mask fields as override", () => {
  withEnv(
    {
      ...baseEnv(),
      OPENOBSERVE_MASK_FIELDS: "custom_secret",
      OPENOBSERVE_MASK_FIELDS_EXTRA: "session_token",
    },
    () => {
      const config = loadConfig();
      assert.deepEqual(config.maskFields, ["custom_secret"]);
    },
  );
});
