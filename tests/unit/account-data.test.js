const test = require("node:test");
const assert = require("node:assert/strict");
const { OWNED_COLLECTIONS } = require("../../server/account-data");

test("account deletion covers every new private feature collection", () => {
  const keys = OWNED_COLLECTIONS.map((item) => item.key);
  assert.ok(keys.includes("companyPacks"));
  assert.ok(keys.includes("developerProfiles"));
  assert.ok(keys.includes("revisions"));
  assert.ok(keys.includes("roadmaps"));
  assert.equal(new Set(keys).size, keys.length);
});
