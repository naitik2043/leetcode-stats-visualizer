const test = require("node:test");
const assert = require("node:assert/strict");
const {
  incrementRateLimitCounter,
  readProfileCacheRecord,
  writeProfileCacheRecord
} = require("../../server/shared-storage");

test("increments a shared MongoDB rate counter atomically with a bounded TTL", async () => {
  let captured = null;
  const expiresAt = new Date("2026-12-01T12:01:00.000Z");
  const collection = {
    async findOneAndUpdate(filter, update, options) {
      captured = { filter, update, options };
      return { _id: filter._id, count: 3, expiresAt };
    }
  };

  const result = await incrementRateLimitCounter(
    "leetmetric:rate-limit:0123456789abcdef",
    60000,
    Date.parse("2026-12-01T12:00:00.000Z"),
    { collection, ensureIndex: false }
  );

  assert.deepEqual(result, { count: 3, resetAt: expiresAt.getTime() });
  assert.equal(captured.filter._id, "leetmetric:rate-limit:0123456789abcdef");
  assert.equal(captured.options.upsert, true);
  assert.equal(captured.options.returnDocument, "after");
  assert.equal(captured.options.maxTimeMS, 1500);
  assert.equal(captured.update.length, 3);
  assert.ok(captured.update[0].$set.__leetmetricResetWindow);
  assert.ok(captured.update[1].$set.count.$cond);
  assert.deepEqual(captured.update[2], { $unset: "__leetmetricResetWindow" });
});

test("retries a first-write duplicate-key race without another upsert", async () => {
  const options = [];
  const collection = {
    async findOneAndUpdate(_filter, _update, queryOptions) {
      options.push(queryOptions);
      if (options.length === 1) {
        const error = new Error("duplicate key");
        error.code = 11000;
        throw error;
      }
      return { count: 2, expiresAt: new Date(Date.now() + 60000) };
    }
  };
  const result = await incrementRateLimitCounter(
    "leetmetric:rate-limit:race-key",
    60000,
    Date.now(),
    { collection, ensureIndex: false }
  );
  assert.equal(result.count, 2);
  assert.equal(options[0].upsert, true);
  assert.equal(options[1].upsert, false);
});

test("reads only unexpired shared cache records and writes bounded TTL records", async () => {
  let query;
  let update;
  const collection = {
    async findOne(filter, options) {
      query = { filter, options };
      return { payload: "{\"schemaVersion\":1}", cachedAtMs: 1796126400000 };
    },
    async updateOne(filter, updateDoc, options) {
      update = { filter, updateDoc, options };
      return { acknowledged: true };
    }
  };
  const now = 1796126400000;
  const read = await readProfileCacheRecord(
    "leetmetric:profile-cache:v1:abcdef0123456789",
    now,
    { collection, ensureIndex: false }
  );
  assert.deepEqual(read, { payload: "{\"schemaVersion\":1}", cachedAtMs: now });
  assert.ok(query.filter.expiresAt.$gt instanceof Date);
  assert.deepEqual(query.options.projection, { payload: 1, cachedAtMs: 1 });

  const wrote = await writeProfileCacheRecord(
    "leetmetric:profile-cache:v1:abcdef0123456789",
    "{\"schemaVersion\":1}",
    300,
    now,
    { collection, ensureIndex: false, now }
  );
  assert.equal(wrote, true);
  assert.equal(update.options.upsert, true);
  assert.equal(update.updateDoc.$set.payload, "{\"schemaVersion\":1}");
  assert.equal(update.updateDoc.$set.expiresAt.getTime(), now + 300000);
});

test("rejects invalid rate windows, cache keys, payloads and cache TTLs", async () => {
  assert.equal(await incrementRateLimitCounter("short", 60000), null);
  assert.equal(await incrementRateLimitCounter("valid-key-123", 1), null);
  assert.equal(await readProfileCacheRecord("short"), null);
  assert.equal(await writeProfileCacheRecord("valid-cache-key", "", 300, Date.now()), false);
  assert.equal(await writeProfileCacheRecord("valid-cache-key", "{}", 86401, Date.now()), false);
});
