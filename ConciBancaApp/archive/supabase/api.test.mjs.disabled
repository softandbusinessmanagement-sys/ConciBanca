import assert from "node:assert/strict";
import test from "node:test";
import companies from "../api/companies.ts";
import dashboard from "../api/dashboard.ts";
import health from "../api/health.ts";
import reconciliations from "../api/reconciliations.ts";

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("health endpoint returns the API status", () => {
  const res = createResponse();

  health({ method: "GET" }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { status: "ok", service: "ConciBanca API" });
});

test("data endpoints reject methods other than GET", async () => {
  for (const handler of [companies, dashboard, reconciliations]) {
    const res = createResponse();

    await handler({ method: "POST" }, res);

    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, "GET");
  }
});

test("data endpoints report missing Supabase credentials", async () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_PUBLISHABLE_KEY;

  try {
    for (const handler of [companies, dashboard, reconciliations]) {
      const res = createResponse();

      await handler({ method: "GET" }, res);

      assert.equal(res.statusCode, 503);
      assert.match(res.body.error, /publishable key are not configured/i);
    }
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = previousKey;
  }
});

test("data endpoints require an authenticated Supabase session", async () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  try {
    for (const handler of [companies, dashboard, reconciliations]) {
      const res = createResponse();

      await handler({ method: "GET", headers: {} }, res);

      assert.equal(res.statusCode, 401);
      assert.match(res.body.error, /sign in/i);
    }
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = previousKey;
  }
});
