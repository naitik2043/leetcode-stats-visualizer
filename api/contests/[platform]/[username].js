const { loadCodeforcesContestHistory, ContestDataError } = require("../../../server/contest-intelligence");
const { rateLimitShared, json } = require("../../../server/auth");

module.exports = async function contestHistoryHandler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=60");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return json(res, 405, { error: "Method not allowed." });
  }
  if (!await rateLimitShared(req, res, "contest-history-lookup", 90, 60 * 60 * 1000)) return;
  const platform = String(req.query && req.query.platform || "").toLowerCase();
  const username = String(req.query && req.query.username || "").trim();
  if (platform !== "codeforces") return json(res, 404, { error: "Contest history is not available for this platform yet." });
  try {
    const history = await loadCodeforcesContestHistory(username);
    return json(res, 200, history);
  } catch (error) {
    if (error instanceof ContestDataError) return json(res, error.status, { error: error.message, code: error.code });
    console.error("contest_history_lookup_failed", error && error.name ? error.name : "UnknownError");
    return json(res, 502, { error: "Unable to load contest history right now." });
  }
};
