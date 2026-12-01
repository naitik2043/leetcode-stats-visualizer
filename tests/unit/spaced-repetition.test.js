const test = require("node:test");
const assert = require("node:assert/strict");
const { scheduleReview, getReviewState, normalizeQuality } = require("../../server/spaced-repetition");

const BASE = new Date("2026-12-02T00:00:00.000Z");

test("first successful recall schedules the next review in one day", () => {
  const result = scheduleReview({}, 4, BASE);
  assert.equal(result.reviewRepetitions, 1);
  assert.equal(result.reviewIntervalDays, 1);
  assert.equal(result.nextReviewAt.toISOString(), "2026-12-03T00:00:00.000Z");
  assert.equal(result.status, "reviewing");
});

test("SM-2 grows intervals after successive successful reviews without auto-declaring mastery", () => {
  const first = scheduleReview({}, 4, BASE);
  const second = scheduleReview(first, 4, first.nextReviewAt);
  const third = scheduleReview(second, 5, second.nextReviewAt);
  assert.equal(second.reviewIntervalDays, 6);
  assert.equal(third.reviewRepetitions, 3);
  assert.ok(third.reviewIntervalDays > second.reviewIntervalDays);
  assert.equal(third.status, "reviewing");
  assert.equal(third.reviewedAt, null);
});

test("failed recall resets repetitions and schedules a one-day retry", () => {
  const previous = { reviewRepetitions: 4, reviewIntervalDays: 20, reviewEaseFactor: 2.4 };
  const result = scheduleReview(previous, 2, BASE);
  assert.equal(result.reviewRepetitions, 0);
  assert.equal(result.reviewIntervalDays, 1);
  assert.equal(result.status, "queued");
  assert.equal(result.nextReviewAt.toISOString(), "2026-12-03T00:00:00.000Z");
});

test("ease factor never drops below the SM-2 minimum", () => {
  let state = {};
  for (let index = 0; index < 20; index += 1) state = scheduleReview(state, 3, state.nextReviewAt || BASE);
  assert.ok(state.reviewEaseFactor >= 1.3);
});

test("rejects qualities outside the supported integer range", () => {
  for (const value of [-1, 6, 2.5, "bad"]) assert.throws(() => normalizeQuality(value), { code: "INVALID_REVIEW_QUALITY" });
});

test("review state distinguishes due, upcoming and mastered records", () => {
  assert.equal(getReviewState({ status: "reviewing", nextReviewAt: "2026-12-01T00:00:00.000Z" }, BASE), "due");
  assert.equal(getReviewState({ status: "queued", nextReviewAt: "2026-12-04T00:00:00.000Z" }, BASE), "upcoming");
  assert.equal(getReviewState({ status: "mastered", nextReviewAt: "2026-12-04T00:00:00.000Z" }, BASE), "mastered");
});
