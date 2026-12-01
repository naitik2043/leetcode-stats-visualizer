const mongoose = require("mongoose");
const connectToDatabase = require("./db");

const RATE_LIMIT_COLLECTION = "leetmetric_rate_limits";
const PROFILE_CACHE_COLLECTION = "leetmetric_profile_cache";
const indexPromises = new Map();

async function getCollection(name, options = {}) {
  if (options.collection) {
    await ensureExpiryIndex(options.collection, name, options);
    return options.collection;
  }
  if (!process.env.MONGODB_URI) return null;

  await (options.connect || connectToDatabase)();
  if (!mongoose.connection.db) throw new Error("Shared storage database is unavailable.");
  const collection = mongoose.connection.db.collection(name);
  await ensureExpiryIndex(collection, name, options);
  return collection;
}

async function ensureExpiryIndex(collection, name, options = {}) {
  if (options.ensureIndex === false || typeof collection.createIndex !== "function") return;
  let pending = indexPromises.get(name);
  if (!pending) {
    pending = collection.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: "expiresAt_ttl" }
    ).catch((error) => {
      indexPromises.delete(name);
      throw error;
    });
    indexPromises.set(name, pending);
  }
  await pending;
}

function unwrapDocument(result) {
  if (!result) return null;
  if (result.ok !== undefined && Object.prototype.hasOwnProperty.call(result, "value")) {
    return result.value;
  }
  return result;
}

function validKey(key) {
  return typeof key === "string" && key.length >= 8 && key.length <= 300;
}

async function incrementRateLimitCounter(key, windowMs, now = Date.now(), options = {}) {
  const duration = Number(windowMs);
  const timestamp = Number(now);
  if (!validKey(key) || !Number.isSafeInteger(duration) || duration < 1000 ||
      duration > 24 * 60 * 60 * 1000 || !Number.isFinite(timestamp)) {
    return null;
  }

  const collection = await getCollection(RATE_LIMIT_COLLECTION, options);
  if (!collection) return null;

  const currentTime = new Date(timestamp);
  const nextExpiry = new Date(timestamp + duration);
  const shouldReset = {
    $or: [
      { $eq: [{ $type: "$expiresAt" }, "missing"] },
      { $lte: ["$expiresAt", currentTime] }
    ]
  };
  const pipeline = [
    { $set: { __leetmetricResetWindow: shouldReset } },
    {
      $set: {
        count: {
          $cond: [
            "$__leetmetricResetWindow",
            1,
            { $add: [{ $ifNull: ["$count", 0] }, 1] }
          ]
        },
        expiresAt: {
          $cond: ["$__leetmetricResetWindow", nextExpiry, "$expiresAt"]
        }
      }
    },
    { $unset: "__leetmetricResetWindow" }
  ];
  const queryOptions = {
    upsert: true,
    returnDocument: "after",
    includeResultMetadata: false,
    maxTimeMS: 1500
  };

  let document;
  try {
    document = unwrapDocument(await collection.findOneAndUpdate({ _id: key }, pipeline, queryOptions));
  } catch (error) {
    // Two cold instances can race to create the first counter. Retry the loser
    // against the now-existing document instead of weakening the shared limit.
    if (!error || error.code !== 11000) throw error;
    document = unwrapDocument(await collection.findOneAndUpdate(
      { _id: key },
      pipeline,
      { ...queryOptions, upsert: false }
    ));
  }

  if (!document || !Number.isSafeInteger(Number(document.count))) return null;
  const resetAt = new Date(document.expiresAt).getTime();
  if (!Number.isFinite(resetAt)) return null;
  return { count: Number(document.count), resetAt };
}

async function readProfileCacheRecord(key, now = Date.now(), options = {}) {
  if (!validKey(key) || !Number.isFinite(Number(now))) return null;
  const collection = await getCollection(PROFILE_CACHE_COLLECTION, options);
  if (!collection) return null;

  const document = await collection.findOne(
    { _id: key, expiresAt: { $gt: new Date(Number(now)) } },
    { projection: { payload: 1, cachedAtMs: 1 } }
  );
  if (!document || typeof document.payload !== "string" ||
      !Number.isSafeInteger(Number(document.cachedAtMs))) return null;
  return { payload: document.payload, cachedAtMs: Number(document.cachedAtMs) };
}

async function writeProfileCacheRecord(key, payload, ttlSeconds, cachedAtMs = Date.now(), options = {}) {
  const ttl = Number(ttlSeconds);
  const cachedAt = Number(cachedAtMs);
  const now = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  if (!validKey(key) || typeof payload !== "string" || !payload.length ||
      !Number.isSafeInteger(ttl) || ttl < 1 || ttl > 86400 ||
      !Number.isSafeInteger(cachedAt) || cachedAt <= 0) return false;

  const collection = await getCollection(PROFILE_CACHE_COLLECTION, options);
  if (!collection) return false;

  await collection.updateOne(
    { _id: key },
    {
      $set: {
        payload,
        cachedAtMs: cachedAt,
        expiresAt: new Date(now + ttl * 1000)
      }
    },
    { upsert: true, maxTimeMS: 1500 }
  );
  return true;
}

module.exports = {
  RATE_LIMIT_COLLECTION,
  PROFILE_CACHE_COLLECTION,
  incrementRateLimitCounter,
  readProfileCacheRecord,
  writeProfileCacheRecord
};
