const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");

const enabled = Boolean(process.env.MONGODB_URI);
const User = require("../../server/models/User");
const ProfileSnapshot = require("../../server/models/ProfileSnapshot");
const Goal = require("../../server/models/Goal");
const RevisionItem = require("../../server/models/RevisionItem");
const CodePaste = require("../../server/models/CodePaste");
const IntegrationTicket = require("../../server/models/IntegrationTicket");
const Roadmap = require("../../server/models/Roadmap");
const CompanyPack = require("../../server/models/CompanyPack");
const DeveloperProfile = require("../../server/models/DeveloperProfile");
const { deleteOwnedAccountData } = require("../../server/account-data");
const { upsertDailySnapshot } = require("../../server/snapshots");
const { consumePasswordResetToken } = require("../../server/password-reset");
const { incrementRateLimitCounter, readProfileCacheRecord, writeProfileCacheRecord } = require("../../server/shared-storage");

test("MongoDB replica-set account deletion, owner isolation and optimistic concurrency", {
  skip: !enabled && "Set MONGODB_URI to a MongoDB replica-set test database."
}, async (t) => {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 5
  });
  t.after(async () => {
    await mongoose.connection.dropDatabase().catch(() => undefined);
    await mongoose.disconnect();
  });

  await mongoose.connection.dropDatabase();
  const sharedBucketKey = "integration-rate-limit:" + crypto.randomUUID();
  const sharedCounters = await Promise.all(Array.from({ length: 8 }, () =>
    incrementRateLimitCounter(sharedBucketKey, 60000)
  ));
  assert.deepEqual(
    sharedCounters.map((item) => item.count).sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );

  const sharedCacheKey = "integration-profile-cache:" + crypto.randomUUID();
  const sharedCachePayload = JSON.stringify({
    schemaVersion: 1,
    cachedAtMs: Date.now(),
    value: { username: "integration_user", solved: 42 }
  });
  assert.equal(await writeProfileCacheRecord(sharedCacheKey, sharedCachePayload, 300), true);
  const sharedCacheRead = await readProfileCacheRecord(sharedCacheKey);
  assert.equal(sharedCacheRead.payload, sharedCachePayload);
  await mongoose.connection.db.collection("leetmetric_rate_limits").deleteOne({ _id: sharedBucketKey });
  await mongoose.connection.db.collection("leetmetric_profile_cache").deleteOne({ _id: sharedCacheKey });

  await Promise.all([
    User.init(), ProfileSnapshot.init(), Goal.init(), RevisionItem.init(),
    CodePaste.init(), IntegrationTicket.init(), Roadmap.init(), CompanyPack.init(), DeveloperProfile.init()
  ]);

  const owner = await User.create({
    name: "Integration Owner",
    email: "owner-" + crypto.randomUUID() + "@example.test",
    passwordHash: "test-only-hash",
    leetcodeUsername: "owner_handle"
  });
  const otherUser = await User.create({
    name: "Other Owner",
    email: "other-" + crypto.randomUUID() + "@example.test",
    passwordHash: "test-only-hash",
    leetcodeUsername: "other_handle"
  });

  const resetTokenHash = crypto.randomBytes(32).toString("hex");
  const resetUser = await User.create({
    name: "Reset Race Test",
    email: "reset-" + crypto.randomUUID() + "@example.test",
    passwordHash: "old-test-hash",
    resetTokenHash,
    resetTokenExpiresAt: new Date(Date.now() + 60000)
  });
  const newPasswordHash = "new-test-password-hash";
  const resetResults = await Promise.all([
    consumePasswordResetToken(User, resetTokenHash, newPasswordHash),
    consumePasswordResetToken(User, resetTokenHash, newPasswordHash)
  ]);
  assert.equal(resetResults.filter(Boolean).length, 1);
  const resetUserAfterRace = await User.findById(resetUser._id)
    .select("+passwordHash +resetTokenHash +resetTokenExpiresAt")
    .lean();
  assert.equal(resetUserAfterRace.passwordHash, newPasswordHash);
  assert.equal(resetUserAfterRace.tokenVersion, 1);
  assert.equal(resetUserAfterRace.resetTokenHash, undefined);
  assert.equal(resetUserAfterRace.resetTokenExpiresAt, undefined);

  const expiredTokenHash = crypto.randomBytes(32).toString("hex");
  const expiredResetUser = await User.create({
    name: "Expired Reset Test",
    email: "expired-reset-" + crypto.randomUUID() + "@example.test",
    passwordHash: "old-test-hash",
    resetTokenHash: expiredTokenHash,
    resetTokenExpiresAt: new Date(Date.now() - 60000)
  });
  const expiredReset = await consumePasswordResetToken(
    User,
    expiredTokenHash,
    "must-not-be-applied"
  );
  assert.equal(expiredReset, null);
  const expiredAfterAttempt = await User.findById(expiredResetUser._id)
    .select("+passwordHash +resetTokenHash +resetTokenExpiresAt")
    .lean();
  assert.equal(expiredAfterAttempt.passwordHash, "old-test-hash");
  assert.equal(expiredAfterAttempt.resetTokenHash, expiredTokenHash);

  const today = new Date().toISOString().slice(0, 10);
  const snapshotFilter = {
    userId: owner._id,
    usernameKey: "owner_handle",
    dateKey: today
  };
  const snapshotUpdate = {
    $set: {
      username: "owner_handle",
      totalSolved: 10,
      solved: { easy: 4, medium: 4, hard: 2 },
      totalQuestions: { easy: 100, medium: 100, hard: 100 },
      acceptedTotal: 10,
      submissionTotal: 15,
      acceptanceRate: 66.67
    },
    $setOnInsert: snapshotFilter
  };

  const snapshots = await Promise.all(Array.from({ length: 6 }, () =>
    upsertDailySnapshot(ProfileSnapshot, snapshotFilter, snapshotUpdate)
  ));
  assert.equal(new Set(snapshots.map((item) => String(item._id))).size, 1);
  const baselineSnapshot = await ProfileSnapshot.findOne(snapshotFilter).lean();
  assert.ok(baselineSnapshot);

  await Promise.all([
    Goal.create({
      userId: owner._id, username: "owner_handle", usernameKey: "owner_handle",
      title: "Integration test goal", metric: "totalSolved", target: 20,
      baselineValue: 10, baselineSnapshotId: baselineSnapshot._id,
      period: "7d", startsAt: new Date(), dueAt: new Date(Date.now() + 7 * 86400000)
    }),
    RevisionItem.create({
      userId: owner._id, username: "owner_handle", usernameKey: "owner_handle",
      title: "Two Sum", difficulty: "Easy", notes: "Integration test"
    }),
    CodePaste.create({
      userId: owner._id, title: "Two Sum solution", content: "return [0, 1];"
    }),
    IntegrationTicket.create({
      ticketId: crypto.randomBytes(32).toString("hex"),
      userId: owner._id,
      tokenVersion: owner.tokenVersion,
      expiresAt: new Date(Date.now() + 60000)
    }),
    Roadmap.create({
      userId: owner._id, username: "owner_handle", usernameKey: "owner_handle",
      title: "Integration roadmap", horizonDays: 7,
      plan: { weeks: [{ week: 1, focus: "Arrays" }] },
      progress: { "1": false },
      version: 1
    }),
    CompanyPack.create({
      userId: owner._id,
      company: "Integration Corp",
      role: "SDE",
      title: "Integration prep pack",
      items: [{ title: "Two Sum", difficulty: "Easy", status: "todo" }]
    }),
    DeveloperProfile.create({
      userId: owner._id,
      githubUsername: "integration-owner-" + crypto.randomUUID().replace(/-/g, "").slice(0, 12),
      githubVerifiedAt: new Date(),
      isPublic: true,
      displayName: "Integration Owner",
      leetcodeUsername: "owner_handle",
      totalSolved: 10
    })
  ]);

  const otherSnippet = await CodePaste.create({
    userId: otherUser._id,
    title: "Other owner's private snippet",
    content: "must remain private"
  });
  const otherRoadmap = await Roadmap.create({
    userId: otherUser._id, username: "other_handle", usernameKey: "other_handle",
    title: "Other owner's roadmap", horizonDays: 7,
    plan: { weeks: [{ week: 1, focus: "Graphs" }] },
    version: 1
  });

  const verification = await deleteOwnedAccountData(owner._id);
  assert.equal(verification.verified, true);
  assert.equal(verification.snapshots, 0);
  assert.equal(verification.goals, 0);
  assert.equal(verification.revisions, 0);
  assert.equal(verification.codeVaultItems, 0);
  assert.equal(verification.integrationTickets, 0);
  assert.equal(verification.roadmaps, 0);
  assert.equal(verification.companyPacks, 0);
  assert.equal(verification.developerProfiles, 0);
  assert.equal(verification.account, 0);
  assert.equal(await CodePaste.countDocuments({ _id: otherSnippet._id, userId: otherUser._id }), 1);

  const unauthorizedDelete = await Roadmap.findOneAndDelete({
    _id: otherRoadmap._id,
    userId: owner._id
  });
  assert.equal(unauthorizedDelete, null);
  assert.equal(await Roadmap.countDocuments({ _id: otherRoadmap._id, userId: otherUser._id }), 1);

  const casUpdates = await Promise.all([
    Roadmap.findOneAndUpdate(
      { _id: otherRoadmap._id, userId: otherUser._id, version: 1 },
      { $set: { progress: { "1": true } }, $inc: { version: 1 } },
      { new: true, runValidators: true }
    ).lean(),
    Roadmap.findOneAndUpdate(
      { _id: otherRoadmap._id, userId: otherUser._id, version: 1 },
      { $set: { progress: { "1": false } }, $inc: { version: 1 } },
      { new: true, runValidators: true }
    ).lean()
  ]);
  assert.equal(casUpdates.filter(Boolean).length, 1);
  const persisted = await Roadmap.findById(otherRoadmap._id).lean();
  assert.equal(persisted.version, 2);
  assert.ok(Object.prototype.hasOwnProperty.call(persisted.progress, "1"));
});
