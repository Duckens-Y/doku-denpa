// Run only against a disposable local Wrangler database.
import assert from "node:assert/strict";
import test from "node:test";

const url = "http://127.0.0.1:8791/api/messages";
const origin = "https://duckens-y.github.io";
const headers = { Origin: origin, "Content-Type": "application/json" };
const post = body => fetch(url, { method: "POST", headers, body: JSON.stringify({ body }) });

test("public message lifecycle", async () => {
  const preflight = await fetch(url, { method: "OPTIONS", headers });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal((await fetch(url, { method: "POST" })).status, 403);
  for (const invalid of ["   ", "x".repeat(281), null]) {
    assert.equal((await post(invalid)).status, 400);
  }
  const body = "测试 ' <em> 🐦";
  const response = await post(" " + body + " ");
  assert.equal(response.status, 201);
  const row = await response.json();
  assert.equal(row.body, body);
  const read = async () => (await fetch(url)).json();
  assert.deepEqual((await read()).at(-1), row);
  assert.equal((await fetch(url + "/" + row.id, { method: "DELETE", headers })).status, 204);
  assert.ok(!(await read()).some(item => item.id === row.id));
});
