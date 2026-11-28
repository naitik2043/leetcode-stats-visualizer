const test = require("node:test");
const assert = require("node:assert/strict");
const { upsertDailySnapshot } = require("../../server/snapshots");

const filter = {
  userId: "user-1",
  usernameKey: "sample_user",
  dateKey: "2026-11-29"
};
const update = {
  $set: { totalSolved: 120 },
  $setOnInsert: { userId: "user-1", usernameKey: "sample_user", dateKey: "2026-11-29" }
};

test("creates or updates a daily snapshot with validated upsert options", async () => {
  const saved = { _id: "snapshot-1", totalSolved: 120 };
  const calls = [];
  const model = {
    findOneAndUpdate(...args) {
      calls.push(args);
      return { lean: async () => saved };
    }
  };

  assert.equal(await upsertDailySnapshot(model, filter, update), saved);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][0], filter);
  assert.deepEqual(calls[0][1], update);
  assert.deepEqual(calls[0][2], {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true
  });
});

test("retries only a duplicate-key race without a second upsert", async () => {
  const duplicateKey = Object.assign(new Error("duplicate key"), { code: 11000 });
  const saved = { _id: "snapshot-1", totalSolved: 120 };
  const calls = [];
  const model = {
    findOneAndUpdate(...args) {
      calls.push(args);
      return {
        lean: async () => {
          if (calls.length === 1) throw duplicateKey;
          return saved;
        }
      };
    }
  };

  assert.equal(await upsertDailySnapshot(model, filter, update), saved);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1][0], filter);
  assert.deepEqual(calls[1][1], { $set: update.$set });
  assert.deepEqual(calls[1][2], { new: true, runValidators: true });
});

test("does not hide or retry non-duplicate database errors", async () => {
  const databaseError = Object.assign(new Error("database unavailable"), { code: "ECONNRESET" });
  let calls = 0;
  const model = {
    findOneAndUpdate() {
      calls += 1;
      return { lean: async () => { throw databaseError; } };
    }
  };

  await assert.rejects(
    () => upsertDailySnapshot(model, filter, update),
    error => error === databaseError
  );
  assert.equal(calls, 1);
});

test("propagates a failure from the duplicate-key recovery update", async () => {
  const duplicateKey = Object.assign(new Error("duplicate key"), { code: 11000 });
  const recoveryError = new Error("recovery update failed");
  let calls = 0;
  const model = {
    findOneAndUpdate() {
      calls += 1;
      return {
        lean: async () => {
          throw calls === 1 ? duplicateKey : recoveryError;
        }
      };
    }
  };

  await assert.rejects(
    () => upsertDailySnapshot(model, filter, update),
    error => error === recoveryError
  );
  assert.equal(calls, 2);
});
