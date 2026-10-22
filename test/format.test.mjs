import { test } from "node:test";
import assert from "node:assert/strict";
import { formatValue, formatLoose, encodeMentions, mentionSegments, toPatch, toForm, isEditable } from "../src/format.ts";

const field = (type, extra = {}) => ({ name: "f", label: "F", type, ...extra });

test("formatValue renders each field type", () => {
  assert.equal(formatValue(field("currency"), { f: 157500 }, "USD"), "$157,500");
  assert.equal(formatValue(field("currency"), { f: 10, currency_iso_code: "EUR" }, "USD"), "€10");
  assert.equal(formatValue(field("percent"), { f: 25 }), "25%");
  assert.equal(formatValue(field("checkbox"), { f: true }), "Yes");
  assert.equal(formatValue(field("checkbox"), { f: false }), "No");
  assert.equal(formatValue(field("lookup"), { f: "001x", $names: { f: "Acme" } }), "Acme");
  assert.equal(formatValue(field("lookup", { name: "owner", key: "ownerId" }), { ownerId: "005", $names: { owner: "Ada" } }), "Ada");
  assert.equal(formatValue(field("date"), { f: "2026-10-23" }), "Oct 23, 2026");
  assert.equal(formatValue(field("text"), { f: null }), "");
  assert.equal(formatValue(field("formula", { returnType: "currency" }), { f: 15750 }, "USD"), "$15,750");
});

test("mentions encode to API tokens and decode to segments", () => {
  const body = encodeMentions("Hi @Max Mehta, see @Max Mehta notes", [{ id: "005000000000002", name: "Max Mehta" }]);
  assert.equal(body, "Hi @[Max Mehta](005000000000002), see @[Max Mehta](005000000000002) notes");
  assert.deepEqual(mentionSegments(body), [
    { text: "Hi " }, { text: "@Max Mehta", userId: "005000000000002" }, { text: ", see " },
    { text: "@Max Mehta", userId: "005000000000002" }, { text: " notes" },
  ]);
  assert.equal(encodeMentions("@Max Mehta", []), "@Max Mehta");
});

test("toPatch converts form strings to API values and keeps only changed editable fields", () => {
  const fields = [field("currency", { name: "amount" }), field("text", { name: "name" }),
    field("checkbox", { name: "is_private" }), field("formula", { name: "er", readonly: true }), field("date", { name: "d" })];
  const before = { amount: 100, name: "A", is_private: false, er: 5, d: "2026-01-01" };
  const form = { amount: "1,250.5", name: "A", is_private: true, er: "9", d: "" };
  assert.deepEqual(toPatch(fields, form, before), { amount: 1250.5, is_private: true, d: null });
  assert.equal(isEditable(fields[3]), false);
  assert.equal(isEditable({ name: "owner", type: "lookup", system: true }), false);
});

test("formatLoose formats related-list cells without field metadata", () => {
  const r = { id: "1", object: "x", name: "n", qty: 1200, ok: true, d: "2026-10-23", c: "005", $names: { c: "Ada" } };
  assert.deepEqual(["qty", "ok", "d", "c", "missing"].map((c) => formatLoose(r, c)), ["1,200", "Yes", "Oct 23, 2026", "Ada", ""]);
});

test("datetime round-trips through the local form value", () => {
  const f = field("datetime", { name: "start" });
  const iso = "2026-10-22T07:30:00.000Z";
  const local = toForm(f, { start: iso });
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.deepEqual(toPatch([f], { start: local }, {}), { start: iso });
});
