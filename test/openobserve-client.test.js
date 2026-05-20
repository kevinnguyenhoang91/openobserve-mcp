import test from "node:test";
import assert from "node:assert/strict";
import { OpenObserveClient } from "../src/openobserve-client.js";

function createClient() {
  return new OpenObserveClient({
    baseUrl: "https://openobserve.example.com",
    orgId: "default",
    username: "demo",
    password: "demo",
    allowPrivateBaseUrl: false,
    allowedBaseUrls: [],
  });
}

test("queryMetricsInstant uses the Prometheus instant query endpoint", async () => {
  const client = createClient();
  let captured;
  client.request = async (pathname, options) => {
    captured = { pathname, options };
    return { ok: true };
  };

  await client.queryMetricsInstant({
    query: "up",
    time: 123,
  });

  assert.deepEqual(captured, {
    pathname: "/api/default/prometheus/api/v1/query",
    options: {
      query: {
        query: "up",
        time: 123,
      },
    },
  });
});

test("queryMetricsRange uses the Prometheus range query endpoint", async () => {
  const client = createClient();
  let captured;
  client.request = async (pathname, options) => {
    captured = { pathname, options };
    return { ok: true };
  };

  await client.queryMetricsRange({
    query: "rate(http_requests_total[5m])",
    start: 100,
    end: 200,
    step: 60,
  });

  assert.deepEqual(captured, {
    pathname: "/api/default/prometheus/api/v1/query_range",
    options: {
      query: {
        query: "rate(http_requests_total[5m])",
        start: 100,
        end: 200,
        step: 60,
      },
    },
  });
});

test("listMetricNames uses the metric names endpoint", async () => {
  const client = createClient();
  let captured;
  client.request = async (pathname, options) => {
    captured = { pathname, options };
    return { ok: true };
  };

  await client.listMetricNames({
    start: 100,
    end: 200,
    match: '{job="api"}',
  });

  assert.deepEqual(captured, {
    pathname: "/api/default/prometheus/api/v1/label/__name__/values",
    options: {
      query: {
        start: 100,
        end: 200,
        match: '{job="api"}',
      },
    },
  });
});

test("listAlerts uses the alerts endpoint", async () => {
  const client = createClient();
  let captured;
  client.request = async (pathname, options) => {
    captured = { pathname, options };
    return { ok: true };
  };

  await client.listAlerts();

  assert.deepEqual(captured, {
    pathname: "/api/default/alerts",
    options: undefined,
  });
});

test("request redacts upstream error bodies and query strings", async () => {
  const client = createClient();
  client.lookupHostname = async () => [{ address: "93.184.216.34", family: 4 }];

  const originalFetch = global.fetch;
  let capturedOptions;
  global.fetch = async (_url, options) => {
    capturedOptions = options;
    return {
    ok: false,
    status: 502,
    statusText: "Bad Gateway",
    };
  };

  try {
    await assert.rejects(
      () => client.request("/api/default/_search", {
        method: "POST",
        query: { api_key: "secret", keyword: "timeout" },
      }),
      (error) => {
        assert.match(error.message, /OpenObserve request failed \(502 Bad Gateway\) for POST \/api\/default\/_search/);
        assert.doesNotMatch(error.message, /secret|keyword|\?/);
        return true;
      },
    );
    assert.equal(capturedOptions.redirect, "error");
  } finally {
    global.fetch = originalFetch;
  }
});

test("request blocks private DNS resolutions unless explicitly trusted", async () => {
  const client = createClient();
  client.lookupHostname = async () => [{ address: "10.0.0.8", family: 4 }];

  await assert.rejects(
    () => client.request("/api/default/alerts"),
    /resolves to a private or internal address/,
  );
});

test("request allows explicitly allowlisted private origins", async () => {
  const client = new OpenObserveClient({
    baseUrl: "https://logs.internal.example",
    orgId: "default",
    username: "demo",
    password: "demo",
    allowPrivateBaseUrl: false,
    allowedBaseUrls: ["https://logs.internal.example"],
  });
  client.lookupHostname = async () => [{ address: "10.0.0.8", family: 4 }];

  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    text: async () => JSON.stringify({ ok: true }),
  });

  try {
    const result = await client.request("/api/default/alerts");
    assert.deepEqual(result, { ok: true });
  } finally {
    global.fetch = originalFetch;
  }
});
