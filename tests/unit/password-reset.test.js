const test = require("node:test");
const assert = require("node:assert/strict");
const { consumePasswordResetToken } = require("../../server/password-reset");

test("consumes a reset token with one conditional atomic database update", async () => {
  let call;
  const userModel = {
    findOneAndUpdate(...args) {
      call = args;
      return Promise.resolve({ _id: "user-123" });
    }
  };
  const tokenHash = "a".repeat(64);
  const passwordHash = "bcrypt-hash";
  const now = new Date("2026-11-29T00:00:00.000Z");

  const updated = await consumePasswordResetToken(userModel, tokenHash, passwordHash, now);

  assert.deepEqual(updated, { _id: "user-123" });
  assert.deepEqual(call, [
    { resetTokenHash: tokenHash, resetTokenExpiresAt: { $gt: now } },
    {
      $set: { passwordHash },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      $inc: { tokenVersion: 1 }
    },
    { new: true, runValidators: true, projection: { _id: 1 } }
  ]);
});

test("rejects malformed reset data before touching the database", async () => {
  let calls = 0;
  const userModel = { findOneAndUpdate() { calls += 1; } };
  await assert.rejects(
    consumePasswordResetToken(userModel, "invalid-token", "bcrypt-hash"),
    TypeError
  );
  await assert.rejects(
    consumePasswordResetToken(userModel, "a".repeat(64), ""),
    TypeError
  );
  assert.equal(calls, 0);
});
