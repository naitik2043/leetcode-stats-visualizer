const crypto = require("node:crypto");
const { readProfileCacheRecord, writeProfileCacheRecord } = require("./shared-storage");

const CACHE_KEY_PREFIX = "leetmetric:profile-cache:v1:";
const CACHE_SCHEMA_VERSION = 1;
const DEFAULT_TIMEOUT_MS = 900;
const MAX_CACHE_VALUE_BYTES = 512 * 1024;

function cacheKey(namespace, key) {
  if (typeof namespace !== "string" || !/^[a-z0-9:_-]{1,80}$/i.test(namespace)) return null;
  if (key === undefined || key === null || String(key).length === 0) return null;
  const digest = crypto.createHash("sha256")
    .update(namespace + ":" + String(key))
    .digest("hex");
  return CACHE_KEY_PREFIX + digest;
}

function redisConfig(options = {}) {
  const url = options.url === undefined ? process.env.UPSTASH_REDIS_REST_URL : options.url;
  const token = options.token === undefined ? process.env.UPSTASH_REDIS_REST_TOKEN : options.token;
  if (!url || !token) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
    return {
      url: parsed.toString().replace(/\/$/, ""),
      token: String(token)
    };
  } catch {
    return null;
  }
}

async function executeRedisCommand(command, options = {}) {
  const config = redisConfig(options);
  if (!config) return null;

  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = Number.isSafeInteger(options.timeoutMs) && options.timeoutMs > 0
    ? Math.min(options.timeoutMs, 2000)
    : DEFAULT_TIMEOUT_MS;

  try {
    const response = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + config.token,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) return null;
    const payload = await response.json().catch(() => null);
    if (!payload || payload.error || !Object.prototype.hasOwnProperty.call(payload, "result")) return null;
    return payload.result;
  } catch {
    // Profile analytics remain available from the bounded process-local cache
    // and public upstream even when the optional Redis service is unavailable.
    return null;
  }
}

async function readSharedProfileCache(namespace, key, options = {}) {
  const redisKey = cacheKey(namespace, key);
  if (!redisKey) return null;

  let raw = await executeRedisCommand(["GET", redisKey], options);
  if (typeof raw !== "string") {
    try {
      const readMongoRecord = options.readMongoCacheRecord || readProfileCacheRecord;
      const sharedRecord = await readMongoRecord(redisKey);
      raw = sharedRecord ? sharedRecord.payload : null;
    } catch {
      // Shared MongoDB storage is an optional optimization. Upstream fetches
      // and bounded per-instance caches remain available during DB outages.
      raw = null;
    }
  }
  if (typeof raw !== "string" || Buffer.byteLength(raw, "utf8") > MAX_CACHE_VALUE_BYTES) return null;

  try {
    const envelope = JSON.parse(raw);
    if (!envelope || envelope.schemaVersion !== CACHE_SCHEMA_VERSION ||
        !Number.isSafeInteger(envelope.cachedAtMs) || envelope.cachedAtMs <= 0 ||
        !Object.prototype.hasOwnProperty.call(envelope, "value") ||
        envelope.value === undefined || envelope.value === null) {
      return null;
    }
    return {
      value: envelope.value,
      cachedAtMs: envelope.cachedAtMs
    };
  } catch {
    return null;
  }
}

async function writeSharedProfileCache(namespace, key, value, ttlSeconds, options = {}) {
  const redisKey = cacheKey(namespace, key);
  const ttl = Number(ttlSeconds);
  if (!redisKey || value === undefined || value === null ||
      !Number.isSafeInteger(ttl) || ttl < 1 || ttl > 86400) {
    return false;
  }

  const envelope = {
    schemaVersion: CACHE_SCHEMA_VERSION,
    cachedAtMs: Number.isSafeInteger(options.cachedAtMs) && options.cachedAtMs > 0
      ? options.cachedAtMs
      : Date.now(),
    value
  };
  const serialized = JSON.stringify(envelope);
  if (Buffer.byteLength(serialized, "utf8") > MAX_CACHE_VALUE_BYTES) return false;

  const result = await executeRedisCommand(
    ["SET", redisKey, serialized, "EX", String(ttl)],
    options
  );
  if (result === "OK") return true;
  try {
    const writeMongoRecord = options.writeMongoCacheRecord || writeProfileCacheRecord;
    return await writeMongoRecord(redisKey, serialized, ttl, envelope.cachedAtMs);
  } catch {
    // Do not make an otherwise successful public profile response fail merely
    // because an optional shared cache could not be reached.
    return false;
  }
}

module.exports = {
  CACHE_KEY_PREFIX,
  CACHE_SCHEMA_VERSION,
  MAX_CACHE_VALUE_BYTES,
  readSharedProfileCache,
  writeSharedProfileCache
};
