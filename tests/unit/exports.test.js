const test = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeCodeVaultExportOptions,
  buildCodeVaultChunk,
  buildWorkspaceCsv,
  csvCell
} = require("../../server/exports");

test("validates bounded Code Vault pagination options", () => {
  assert.deepEqual(normalizeCodeVaultExportOptions({}), { limit: 10, cursor: "" });
  assert.deepEqual(normalizeCodeVaultExportOptions({
    limit: ["25"], cursor: ["507f1f77bcf86cd799439011"]
  }), { limit: 25, cursor: "507f1f77bcf86cd799439011" });
  assert.throws(() => normalizeCodeVaultExportOptions({ limit: "0" }), { code: "INVALID_EXPORT" });
  assert.throws(() => normalizeCodeVaultExportOptions({ limit: "51" }), { code: "INVALID_EXPORT" });
  assert.throws(() => normalizeCodeVaultExportOptions({ cursor: "../private" }), { code: "INVALID_EXPORT" });
});

test("builds stable Code Vault pages with a continuation cursor", () => {
  const items = [
    { _id: "507f1f77bcf86cd799439011", title: "One", content: "1", userId: "private-user" },
    { _id: "507f1f77bcf86cd799439012", title: "Two", content: "2" },
    { _id: "507f1f77bcf86cd799439013", title: "Three", content: "3" }
  ];
  const first = buildCodeVaultChunk(items, { limit: 2, exportedAt: "2026-11-29T00:00:00.000Z" });
  assert.deepEqual(first.items.map((item) => item.title), ["One", "Two"]);
  assert.equal(first.pagination.hasMore, true);
  assert.equal(first.pagination.nextCursor, "507f1f77bcf86cd799439012");
  assert.equal(Object.hasOwn(first.items[0], "userId"), false);
  const last = buildCodeVaultChunk(items.slice(2), { limit: 2 });
  assert.equal(last.pagination.hasMore, false);
  assert.equal(last.pagination.nextCursor, null);
});

test("enforces chunk byte ceilings without losing the next cursor", () => {
  const items = [
    { _id: "507f1f77bcf86cd799439011", title: "One", content: "a".repeat(140) },
    { _id: "507f1f77bcf86cd799439012", title: "Two", content: "b".repeat(140) }
  ];
  const page = buildCodeVaultChunk(items, { limit: 10, maxBytes: 400 });
  assert.equal(page.items.length, 1);
  assert.equal(page.pagination.hasMore, true);
  assert.equal(page.pagination.nextCursor, "507f1f77bcf86cd799439011");
  assert.throws(() => buildCodeVaultChunk([items[0]], { maxBytes: 256 }), { code: "EXPORT_ITEM_TOO_LARGE" });
});

test("serializes CSV safely and includes every workspace record type", () => {
  const csv = buildWorkspaceCsv({
    account: { id: "user-1", name: "Developer", email: "dev@example.test", leetcodeUsername: "sample_user" },
    snapshots: [{ id: "s-1", username: "sample_user", dateKey: "2026-11-29", totalSolved: 20, solved: { easy: 10 } }],
    goals: [{ id: "g-1", username: "sample_user", title: "=HYPERLINK(1)", metric: "totalSolved", target: 30, baselineValue: 20 }],
    revisions: [{ id: "r-1", username: "sample_user", title: "Two Sum", notes: "+cmd|' /C calc'!A0", difficulty: "Easy", timeSpentSeconds: 125, reviewRepetitions: 2, reviewIntervalDays: 6, reviewEaseFactor: 2.44, nextReviewAt: "2026-12-08T00:00:00.000Z" }],
    roadmaps: [{ id: "m-1", username: "sample_user", title: "30-day plan", horizonDays: 30, plan: { weeks: [] }, progress: {} }],
    companyPacks: [{ id: "c-1", company: "Acme", role: "SDE", title: "Acme SDE", description: "personal pack", items: [{ title: "Two Sum" }], version: 1 }],
    developerProfile: {
      id: "p-1", githubUsername: "octocat", githubVerifiedAt: "2026-12-01T00:00:00.000Z",
      isPublic: true, displayName: "Octo", leetcodeUsername: "sample_user", totalSolved: 150
    }
  });
  assert.match(csv, /^"record_type","id","username"/);
  assert.ok(csv.includes('"snapshot","s-1"'));
  assert.ok(csv.includes('"goal","g-1"'));
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes('"revision","r-1"'));
  assert.ok(csv.includes('""timeSpentSeconds"":125'));
  assert.ok(csv.includes('""reviewIntervalDays"":6'));
  assert.ok(csv.includes('"roadmap","m-1"'));
  assert.ok(csv.includes('"companyPack","c-1"'));
  assert.ok(csv.includes('"developerProfile","p-1"'));
  assert.ok(csv.includes("githubUsername"));
  assert.ok(csv.includes("octocat"));
  assert.ok(csv.includes("'+cmd"));
  assert.ok(csv.endsWith(String.fromCharCode(13, 10)));
  assert.equal(csvCell('Hello, "LeetMetric"'), '"Hello, ""LeetMetric"""');
});
