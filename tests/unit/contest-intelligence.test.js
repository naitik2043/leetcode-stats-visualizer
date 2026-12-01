const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeContestHistory, validateHandle, ContestDataError } = require("../../server/contest-intelligence");

test("normalizes Codeforces contest history and rating change metrics", () => {
  const result = normalizeContestHistory({
    status: "OK",
    result: [
      { contestId: 1, contestName: "Round One", ratingUpdateTimeSeconds: 1000, rank: 100, oldRating: 1200, newRating: 1300 },
      { contestId: 2, contestName: "Round Two", ratingUpdateTimeSeconds: 2000, rank: 80, oldRating: 1300, newRating: 1250 },
      { contestId: 3, contestName: "Round Three", ratingUpdateTimeSeconds: 3000, rank: 50, oldRating: 1250, newRating: 1450 }
    ]
  }, "sample_handle");
  assert.equal(result.summary.contests, 3);
  assert.equal(result.summary.currentRating, 1450);
  assert.equal(result.summary.peakRating, 1450);
  assert.equal(result.summary.totalRatingChange, 250);
  assert.equal(result.summary.positiveContests, 2);
  assert.equal(result.summary.negativeContests, 1);
  assert.equal(result.history[0].contestName, "Round One");
});

test("handles unrated users with an empty contest history", () => {
  const result = normalizeContestHistory({ status: "OK", result: [] }, "new_handle");
  assert.equal(result.summary.contests, 0);
  assert.equal(result.summary.currentRating, null);
  assert.equal(result.summary.ratingVolatility, null);
});

test("maps invalid handles, missing users and upstream rate limits", () => {
  assert.throws(() => validateHandle("invalid handle"), (error) => error instanceof ContestDataError && error.status === 400);
  assert.throws(() => normalizeContestHistory({ status: "FAILED", comment: "User not found" }, "missing"), (error) => error.status === 404);
  assert.throws(() => normalizeContestHistory({ status: "FAILED", comment: "Call limit exceeded" }, "limited"), (error) => error.status === 429);
});

test("does not coerce missing rating values into a fake zero rating", () => {
  const result = normalizeContestHistory({
    status: "OK",
    result: [{ contestName: "Incomplete row", ratingUpdateTimeSeconds: 1700000000, rank: 10, oldRating: null, newRating: null }]
  }, "partial_handle");
  assert.equal(result.history[0].oldRating, null);
  assert.equal(result.history[0].newRating, null);
  assert.equal(result.history[0].change, null);
  assert.equal(result.summary.currentRating, null);
  assert.equal(result.summary.totalRatingChange, null);
});
