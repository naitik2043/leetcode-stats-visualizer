"use strict";

const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const MAX_INTERVAL_DAYS = 365;

function normalizeQuality(value) {
  const quality = Number(value);
  if (!Number.isSafeInteger(quality) || quality < 0 || quality > 5) {
    const error = new Error("Review quality must be a whole number between 0 and 5.");
    error.code = "INVALID_REVIEW_QUALITY";
    throw error;
  }
  return quality;
}

/** Calculate the next review using SM-2 interval/ease-factor rules. */
function scheduleReview(current = {}, qualityInput, nowInput = new Date()) {
  const quality = normalizeQuality(qualityInput);
  const now = nowInput instanceof Date ? new Date(nowInput.getTime()) : new Date(nowInput);
  if (Number.isNaN(now.getTime())) throw new TypeError("A valid review timestamp is required.");

  const repetitions = Number.isSafeInteger(current.reviewRepetitions) && current.reviewRepetitions >= 0 ? current.reviewRepetitions : 0;
  const previousInterval = Number.isSafeInteger(current.reviewIntervalDays) && current.reviewIntervalDays >= 0 ? current.reviewIntervalDays : 0;
  const previousEase = Number.isFinite(Number(current.reviewEaseFactor)) ? Math.max(MIN_EASE_FACTOR, Number(current.reviewEaseFactor)) : DEFAULT_EASE_FACTOR;
  let nextRepetitions;
  let intervalDays;
  let easeFactor = previousEase;

  if (quality < 3) {
    nextRepetitions = 0;
    intervalDays = 1;
  } else {
    nextRepetitions = repetitions + 1;
    if (nextRepetitions === 1) intervalDays = 1;
    else if (nextRepetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(Math.max(1, previousInterval) * previousEase));
    const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
    easeFactor = Math.max(MIN_EASE_FACTOR, previousEase + delta);
  }

  intervalDays = Math.min(MAX_INTERVAL_DAYS, intervalDays);
  const nextReviewAt = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  return {
    reviewRepetitions: nextRepetitions,
    reviewIntervalDays: intervalDays,
    reviewEaseFactor: Math.round(easeFactor * 100) / 100,
    lastReviewQuality: quality,
    lastReviewedAt: now,
    nextReviewAt,
    status: quality < 3 ? "queued" : nextRepetitions >= 3 ? "mastered" : "reviewing",
    reviewedAt: quality >= 3 && nextRepetitions >= 3 ? now : null
  };
}

function getReviewState(item, nowInput = new Date()) {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const nextReviewAt = item && item.nextReviewAt ? new Date(item.nextReviewAt) : null;
  if (!nextReviewAt || Number.isNaN(nextReviewAt.getTime())) return "unscheduled";
  if (item && item.status === "mastered") return "mastered";
  return nextReviewAt.getTime() <= now.getTime() ? "due" : "upcoming";
}

module.exports = { DEFAULT_EASE_FACTOR, MIN_EASE_FACTOR, MAX_INTERVAL_DAYS, normalizeQuality, scheduleReview, getReviewState };
