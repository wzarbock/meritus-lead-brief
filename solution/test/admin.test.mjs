import test from "node:test";
import assert from "node:assert/strict";

process.env.PROCESS_KEY = "test-key-123";
const { default: admin } = await import("../netlify/functions/admin.mjs");
const call = (method, body, key = "test-key-123") =>
  admin(new Request("http://x/api/admin/companies", { method, headers: { "x-process-key": key, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }));

test("without the key the list can be neither read nor replaced", async () => {
  assert.equal((await call("GET", null, "wrong")).status, 404);
  assert.equal((await call("POST", [], "")).status, 404);
});

test("the list is replaced whole, and can be read back", async () => {
  const one = [{ company: "Northfield Instruments", domains: ["northfield-instruments.example"], relationship: "customer" }];
  const saved = await (await call("POST", one)).json();
  assert.deepEqual([saved.ok, saved.count], [true, 1]);
  const two = [{ company: "Calder Freight", domains: ["calderfreight.example"], relationship: "customer" }];
  await call("POST", two);
  const now = await (await call("GET")).json();
  assert.deepEqual(now.companies.map((c) => c.company), ["Calder Freight"]);
});

test("an entry without a valid relationship is refused and the list is left as it was", async () => {
  const bad = await call("POST", [{ company: "X", relationship: "friend" }]);
  assert.equal(bad.status, 422);
  assert.equal((await (await call("GET")).json()).companies[0].company, "Calder Freight");
});
