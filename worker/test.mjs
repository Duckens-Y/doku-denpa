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

test("each wall only lists and deletes its own messages", async () => {
  const life = url.replace("/api/", "/api/life/");
  const read = async path => (await (await fetch(path)).json()).map(row => row.id);
  for (const [path, other] of [[url, life], [life, url]]) {
    const response = await fetch(path, { method: "POST", headers, body: JSON.stringify({body:"隔离测试"}) });
    assert.equal(response.status, 201);
    const {id} = await response.json();
    assert.ok(!(await read(other)).includes(id));
    await fetch(other + "/" + id, { method: "DELETE", headers });
    assert.ok((await read(path)).includes(id));
    await fetch(path + "/" + id, { method: "DELETE", headers });
    assert.ok(!(await read(path)).includes(id));
  }
});
