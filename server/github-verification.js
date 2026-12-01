"use strict";

const crypto = require("crypto");

function hashChallenge(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function createVerificationChallenge(now = new Date(), ttlMs = 15 * 60 * 1000) {
  const issuedAt = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (Number.isNaN(issuedAt.getTime()) || !Number.isSafeInteger(ttlMs) || ttlMs < 60 * 1000 || ttlMs > 30 * 60 * 1000) {
    throw new TypeError("A valid issue time and bounded challenge lifetime are required.");
  }
  const token = "leetmetric-verify:" + crypto.randomBytes(18).toString("hex");
  return {
    token,
    tokenHash: hashChallenge(token),
    expiresAt: new Date(issuedAt.getTime() + ttlMs)
  };
}

function verifyChallenge({ token, tokenHash, expiresAt, profileBio, now = new Date() } = {}) {
  const current = now instanceof Date ? now : new Date(now);
  const expiry = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (typeof token !== "string" || !/^leetmetric-verify:[a-f0-9]{36}$/.test(token) || typeof tokenHash !== "string" ||
      Number.isNaN(current.getTime()) || Number.isNaN(expiry.getTime()) || expiry <= current) return false;
  if (typeof profileBio !== "string" || !profileBio.includes(token)) return false;
  const actual = Buffer.from(hashChallenge(token), "hex");
  const expected = Buffer.from(tokenHash, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = { hashChallenge, createVerificationChallenge, verifyChallenge };
