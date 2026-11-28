function consumePasswordResetToken(User, tokenHash, passwordHash, now = new Date()) {
  if (!User || typeof User.findOneAndUpdate !== "function") {
    throw new TypeError("A compatible User model is required.");
  }
  if (typeof tokenHash !== "string" || !/^[a-f0-9]{64}$/.test(tokenHash)) {
    throw new TypeError("A valid password reset token hash is required.");
  }
  if (typeof passwordHash !== "string" || passwordHash.length < 1) {
    throw new TypeError("A password hash is required.");
  }
  const expiresBefore = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(expiresBefore.getTime())) throw new TypeError("A valid reset timestamp is required.");

  return User.findOneAndUpdate(
    {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: expiresBefore }
    },
    {
      $set: { passwordHash },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      $inc: { tokenVersion: 1 }
    },
    {
      new: true,
      runValidators: true,
      projection: { _id: 1 }
    }
  );
}

module.exports = { consumePasswordResetToken };
