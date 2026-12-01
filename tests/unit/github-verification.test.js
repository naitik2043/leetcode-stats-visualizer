const test = require("node:test");
const assert = require("node:assert/strict");
const { createVerificationChallenge, verifyChallenge } = require("../../server/github-verification");

const NOW = new Date("2026-12-02T00:00:00.000Z");

test("creates a one-time challenge with a hashed token and bounded expiry", () => {
  const challenge = createVerificationChallenge(NOW);
  assert.match(challenge.token, /^leetmetric-verify:[a-f0-9]{36}$/);
  assert.notEqual(challenge.tokenHash, challenge.token);
  assert.equal(challenge.expiresAt.toISOString(), "2026-12-02T00:15:00.000Z");
});

test("verifies only the exact token in the public profile bio before expiry", () => {
  const challenge = createVerificationChallenge(NOW);
  assert.equal(verifyChallenge({ ...challenge, profileBio: "builder · " + challenge.token, now: NOW }), true);
  assert.equal(verifyChallenge({ ...challenge, profileBio: "no token here", now: NOW }), false);
  assert.equal(verifyChallenge({ ...challenge, token: challenge.token + "x", profileBio: challenge.token, now: NOW }), false);
});

test("rejects expired, malformed and invalid-lifetime challenges", () => {
  const challenge = createVerificationChallenge(NOW);
  assert.equal(verifyChallenge({ ...challenge, profileBio: challenge.token, now: challenge.expiresAt }), false);
  assert.equal(verifyChallenge({ ...challenge, tokenHash: "bad", profileBio: challenge.token, now: NOW }), false);
  assert.throws(() => createVerificationChallenge(NOW, 0), TypeError);
  assert.throws(() => createVerificationChallenge(NOW, 31 * 60 * 1000), TypeError);
});

test("rejects tokens that do not match the generated challenge format", () => {
  const challenge = createVerificationChallenge(NOW);
  for (const token of ["", "leetmetric-verify:short", "leetmetric-verify:" + "g".repeat(36), "leetmetric-verify:" + "a".repeat(37)]) {
    assert.equal(verifyChallenge({ ...challenge, token, profileBio: token, now: NOW }), false);
  }
});
