const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeItem, normalizePack, normalizePackUpdate } = require("../../server/company-packs");

test("normalizes a company pack and canonical problem metadata", () => {
  const result = normalizePack({
    company: "Example Corp",
    role: "Software Engineer",
    title: "SDE interview practice",
    description: "My personal curated list.",
    items: [{
      title: "Merge Intervals",
      problemUrl: "https://leetcode.com/problems/merge-intervals/",
      difficulty: "Medium",
      topic: "Intervals"
    }]
  });
  assert.equal(result.company, "Example Corp");
  assert.equal(result.items[0].status, "todo");
  assert.equal(result.items[0].difficulty, "Medium");
});

test("rejects malformed or non-LeetCode problem links", () => {
  assert.throws(() => normalizeItem({ title: "Two Sum", problemUrl: "http://leetcode.com/problems/two-sum/" }), { code: "INVALID_COMPANY_PACK" });
  assert.throws(() => normalizeItem({ title: "Two Sum", problemUrl: "https://example.com/problems/two-sum/" }), { code: "INVALID_COMPANY_PACK" });
  assert.throws(() => normalizeItem({ title: "Two Sum", difficulty: "Expert" }), { code: "INVALID_COMPANY_PACK" });
});

test("enforces bounded company pack fields and item counts", () => {
  assert.throws(() => normalizePack({ company: "", title: "Pack" }), { code: "INVALID_COMPANY_PACK" });
  assert.throws(() => normalizePack({ company: "Acme", title: "Pack", items: "not-an-array" }), { code: "INVALID_COMPANY_PACK" });
  assert.throws(() => normalizePack({ company: "Acme", title: "Pack", items: Array.from({ length: 101 }, (_, i) => ({ title: "Problem " + i })) }), { code: "INVALID_COMPANY_PACK" });
});

test("validates problem status transitions and optimistic pack updates", () => {
  const current = { company: "Acme", role: "SDE", title: "SDE Pack", version: 2 };
  const update = normalizePackUpdate({
    items: [{ title: "Two Sum", status: "solved", difficulty: "Easy" }]
  }, current);
  assert.equal(update.items[0].status, "solved");
  assert.throws(() => normalizePackUpdate({ items: [{ title: "Two Sum", status: "finished" }] }, current), { code: "INVALID_COMPANY_PACK" });
  assert.throws(() => normalizePackUpdate({}, current), { code: "INVALID_COMPANY_PACK" });
});
