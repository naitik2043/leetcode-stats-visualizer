const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CACHE_KEY_PREFIX,
  MAX_CACHE_VALUE_BYTES,
  readSharedProfileCache,
  writeSharedProfileCache
} = require("../../server/profile-cache");

function response(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    async json() { return payload; }
  };
}

test("uses a hashed namespaced key and reads a valid cache envelope", async () => {
  let command;
  const cachedAtMs = 1795900000000;
  const fetchImpl = async (_url, options) => {
    command = JSON.parse(options.body);
    return response({
      result: JSON.stringify({
        schemaVersion: 1,
        cachedAtMs,
        value: { username: "sample_user", totalSolved: 123 }
      })
    });
  };

  const value = await readSharedProfileCache("leetcode", "Sample_User", {
    url: "https://redis.example",
    token: "test-token",
    fetchImpl
  });

  assert.deepEqual(value, {
    value: { username: "sample_user", totalSolved: 123 },
    cachedAtMs
  });
  assert.equal(command[0], "GET");
  assert.match(command[1], new RegExp("^" + CACHE_KEY_PREFIX + "[a-f0-9]{64}$"));
  assert.equal(command[1].includes("Sample_User"), false);
});

test("writes an expiring cache envelope with a hashed key", async () => {
  let command;
  const cachedAtMs = 1795900000000;
  const result = await writeSharedProfileCache(
    "developer",
    "octocat",
    { followers: 20 },
    300,
    {
      url: "https://redis.example",
      token: "test-token",
      cachedAtMs,
      fetchImpl: async (_url, options) => {
        command = JSON.parse(options.body);
        return response({ result: "OK" });
      }
    }
  );

  assert.equal(result, true);
  assert.equal(command[0], "SET");
  assert.match(command[1], new RegExp("^" + CACHE_KEY_PREFIX + "[a-f0-9]{64}$"));
  assert.equal(command[3], "EX");
  assert.equal(command[4], "300");
  assert.deepEqual(JSON.parse(command[2]), {
    schemaVersion: 1,
    cachedAtMs,
    value: { followers: 20 }
  });
});

test("uses local-cache fallback when Redis is not configured or unavailable", async () => {
  let calls = 0;
  assert.equal(await readSharedProfileCache("leetcode", "user", {
    url: "",
    token: "",
    fetchImpl: async () => { calls += 1; return response({ result: null }); }
  }), null);
  assert.equal(await writeSharedProfileCache("leetcode", "user", { ok: true }, 300, {
    url: "https://redis.example",
    token: "test-token",
    fetchImpl: async () => { calls += 1; throw new TypeError("network unavailable"); }
  }), false);
  assert.equal(calls, 1);
});

test("rejects malformed, incompatible and oversized cached envelopes", async () => {
  const fetchWith = (raw) => async () => response({ result: raw });
  const options = { url: "https://redis.example", token: "test-token" };

  assert.equal(await readSharedProfileCache("leetcode", "bad-json", {
    ...options, fetchImpl: fetchWith("{")
  }), null);
  assert.equal(await readSharedProfileCache("leetcode", "old-schema", {
    ...options,
    fetchImpl: fetchWith(JSON.stringify({ schemaVersion: 99, cachedAtMs: Date.now(), value: {} }))
  }), null);
  assert.equal(await readSharedProfileCache("leetcode", "too-big", {
    ...options, fetchImpl: fetchWith("x".repeat(MAX_CACHE_VALUE_BYTES + 1))
  }), null);
});

test("rejects insecure Redis URLs and invalid TTLs without a network call", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return response({ result: "OK" }); };
  assert.equal(await readSharedProfileCache("leetcode", "sample", {
    url: "http://redis.example",
    token: "test-token",
    fetchImpl
  }), null);
  assert.equal(await writeSharedProfileCache("leetcode", "sample", { ok: true }, 0, {
    url: "https://redis.example",
    token: "test-token",
    fetchImpl
  }), false);
  assert.equal(calls, 0);
});


test("keeps profile lookups available when the MongoDB shared-cache fallback is unavailable", async () => {
  const originalRead = require("../../server/shared-storage").readProfileCacheRecord;
  const originalWrite = require("../../server/shared-storage").writeProfileCacheRecord;
  const sharedStorage = require("../../server/shared-storage");
  const profileCache = require("../../server/profile-cache");

  sharedStorage.readProfileCacheRecord = async () => { throw new Error("MongoDB unavailable"); };
  sharedStorage.writeProfileCacheRecord = async () => { throw new Error("MongoDB unavailable"); };
  try {
    assert.equal(await profileCache.readSharedProfileCache("leetcode", "fallback-user", {
      url: "", token: ""
    }), null);
    assert.equal(await profileCache.writeSharedProfileCache(
      "leetcode", "fallback-user", { totalSolved: 7 }, 300, { url: "", token: "" }
    ), false);
  } finally {
    sharedStorage.readProfileCacheRecord = originalRead;
    sharedStorage.writeProfileCacheRecord = originalWrite;
  }
});
