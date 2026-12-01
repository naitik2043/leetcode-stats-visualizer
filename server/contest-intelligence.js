"use strict";

const HANDLE = /^[a-zA-Z0-9_-]{1,24}$/;
class ContestDataError extends Error {
  constructor(message, status = 502, code = "CONTEST_UPSTREAM_ERROR") {
    super(message); this.name = "ContestDataError"; this.status = status; this.code = code;
  }
}
function validateHandle(handle) {
  if (!HANDLE.test(String(handle || ""))) throw new ContestDataError("Enter a valid Codeforces handle.", 400, "INVALID_HANDLE");
}
function nullableNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
function normalizeContestHistory(payload, username) {
  if (!payload || payload.status !== "OK" || !Array.isArray(payload.result)) {
    const comment = String(payload && payload.comment || "");
    if (/not found|no such user/i.test(comment)) throw new ContestDataError("That Codeforces handle was not found.", 404, "PROFILE_NOT_FOUND");
    if (/limit|too many/i.test(comment)) throw new ContestDataError("Codeforces request limit reached. Try again later.", 429, "UPSTREAM_RATE_LIMIT");
    throw new ContestDataError("Codeforces returned an invalid contest history.", 502, "INVALID_UPSTREAM_PAYLOAD");
  }
  const history = payload.result.filter((row) => row && row.ratingUpdateTimeSeconds !== null && row.ratingUpdateTimeSeconds !== undefined && row.ratingUpdateTimeSeconds !== "" && Number.isSafeInteger(Number(row.ratingUpdateTimeSeconds)) && Number(row.ratingUpdateTimeSeconds) >= 0 && Number(row.ratingUpdateTimeSeconds) <= 253402300799)
    .map((row) => ({
      contestId: Number(row.contestId) || null,
      contestName: String(row.contestName || "Codeforces contest").slice(0, 160),
      date: new Date(Number(row.ratingUpdateTimeSeconds) * 1000).toISOString(),
      rank: Number.isSafeInteger(Number(row.rank)) && Number(row.rank) > 0 ? Number(row.rank) : null,
      oldRating: nullableNumber(row.oldRating),
      newRating: nullableNumber(row.newRating),
      change: nullableNumber(row.newRating) !== null && nullableNumber(row.oldRating) !== null
        ? Number(row.newRating) - Number(row.oldRating) : null
    })).sort((a, b) => new Date(a.date) - new Date(b.date));
  const rated = history.filter((row) => row.newRating !== null);
  const changes = rated.map((row) => row.change).filter(Number.isFinite);
  const lastTen = changes.slice(-10);
  const average = (values) => values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;
  const mean = average(changes);
  const volatility = changes.length
    ? Math.sqrt(changes.reduce((sum, n) => sum + Math.pow(n - mean, 2), 0) / changes.length)
    : null;
  return {
    platform: "Codeforces",
    username,
    source: "Codeforces public API user.rating",
    fetchedAt: new Date().toISOString(),
    summary: {
      contests: history.length,
      currentRating: rated.length ? rated[rated.length - 1].newRating : null,
      peakRating: rated.length ? Math.max(...rated.map((row) => row.newRating)) : null,
      lowestRating: rated.length ? Math.min(...rated.map((row) => row.newRating)) : null,
      totalRatingChange: rated.length && rated[0].oldRating !== null ? rated[rated.length - 1].newRating - rated[0].oldRating : null,
      averageChange: average(changes),
      lastTenAverageChange: average(lastTen),
      positiveContests: changes.filter((n) => n > 0).length,
      negativeContests: changes.filter((n) => n < 0).length,
      ratingVolatility: volatility === null ? null : Number(volatility.toFixed(2)),
      bestGain: changes.length ? Math.max(...changes) : null,
      worstLoss: changes.length ? Math.min(...changes) : null
    },
    history: history.slice(-100)
  };
}
async function loadCodeforcesContestHistory(username, fetchImpl = fetch) {
  validateHandle(username);
  const url = new URL("https://codeforces.com/api/user.rating");
  url.searchParams.set("handle", username);
  let payload;
  try {
    const { requestCodeforces } = require("./developer-platforms");
    payload = await requestCodeforces(url.toString(), fetchImpl);
  } catch (error) {
    throw new ContestDataError(
      error && error.message ? error.message : "Unable to reach Codeforces.",
      error && error.status ? error.status : 502,
      error && error.code ? error.code : "UPSTREAM_UNAVAILABLE"
    );
  }
  return normalizeContestHistory(payload, username);
}

module.exports = { ContestDataError, validateHandle, normalizeContestHistory, loadCodeforcesContestHistory };
