import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../src/store.mjs";
import { readFields, receive, keyMatches } from "../src/intake.mjs";
import { combine } from "../src/repeats.mjs";
import { modes } from "../src/config.mjs";

test("the form's field names are read, including 'requesta'", () => {
  const f = readFields({ Name: " Ana  Ruiz ", company: "Northfield", email: "ana@northfield.example", requesta: "Hello" });
  assert.equal(f.name, "Ana Ruiz");
  assert.equal(f.request, "Hello");
  assert.equal(f.phone, "");
});

test("a submission with no name and no email is refused and not stored", async () => {
  const store = memoryStore();
  const result = await receive({ requesta: "Hi" }, { store, mode: "simulated" });
  assert.equal(result.ok, false);
  assert.deepEqual(await store.list("submission/"), []);
});

test("a usable submission is stored as pending", async () => {
  const store = memoryStore();
  const { ok, id } = await receive({ name: "Ana", email: "a@b.example" }, { store, mode: "simulated" });
  assert.ok(ok);
  assert.equal((await store.get(`submission/${id}`)).status, "pending");
});

test("the address key must match exactly", () => {
  assert.ok(keyMatches("s3cret-key", "s3cret-key"));
  assert.ok(!keyMatches("s3cret-kez", "s3cret-key"));
  assert.ok(!keyMatches("", "s3cret-key"));
  assert.ok(!keyMatches("anything", ""));
});

test("connections are simulated unless switched to live", () => {
  assert.deepEqual(modes({}), { mail: "simulated", slack: "simulated", creatio: "simulated" });
  assert.deepEqual(modes({ MAIL_MODE: "live", SLACK_MODE: "live" }), { mail: "live", slack: "live", creatio: "simulated" });
  assert.equal(modes({ CREATIO_MODE: "live" }).creatio, "live");
});

const rec = (id, at, fields) => ({
  id, received_at: at, copies: 1, status: "pending",
  fields: { name: "", company: "", email: "", phone: "", country: "", request: "", ...fields },
});

test("three copies within a minute become one, with the fullest fields", () => {
  const out = combine([
    rec("1", "2026-01-05T10:00:00Z", { email: "a@b.example", request: "Please call" }),
    rec("2", "2026-01-05T10:00:20Z", { email: "A@B.example", request: "please  call", company: "Northfield" }),
    rec("3", "2026-01-05T10:00:40Z", { email: "a@b.example", request: "Please call" }),
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].copies, 3);
  assert.equal(out[0].fields.company, "Northfield");
  assert.deepEqual(out[0].repeats, ["2", "3"]);
});

test("a different request, or the same one after ten minutes, is a new submission", () => {
  const out = combine([
    rec("1", "2026-01-05T10:00:00Z", { email: "a@b.example", request: "Please call" }),
    rec("2", "2026-01-05T10:01:00Z", { email: "a@b.example", request: "Another question" }),
    rec("3", "2026-01-05T10:11:00Z", { email: "a@b.example", request: "Please call" }),
  ]);
  assert.equal(out.length, 3);
});
