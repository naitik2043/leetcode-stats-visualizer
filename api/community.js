const { createVerificationChallenge, verifyChallenge } = require("../server/github-verification");
const connectToDatabase = require("../server/db");
const DeveloperProfile = require("../server/models/DeveloperProfile");
const ProfileSnapshot = require("../server/models/ProfileSnapshot");
const { json, enforceSameOrigin, rateLimitShared, getSessionUser } = require("../server/auth");

const HANDLE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
function publicPayload(profile) {
  return {
    displayName: profile.displayName || profile.githubUsername,
    bio: profile.bio || "",
    githubUsername: profile.githubUsername,
    githubUrl: "https://github.com/" + encodeURIComponent(profile.githubUsername),
    leetcodeUsername: profile.leetcodeUsername,
    totalSolved: profile.totalSolved,
    contestRating: profile.contestRating,
    verifiedAt: profile.githubVerifiedAt,
    updatedAt: profile.sourceUpdatedAt || profile.updatedAt
  };
}
async function getGithubBio(username) {
  let response;
  try {
    response = await fetch("https://api.github.com/users/" + encodeURIComponent(username), {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10", "User-Agent": "LeetMetric-GitHub-Ownership-Verification" },
      signal: AbortSignal.timeout(8000)
    });
  } catch (error) {
    throw Object.assign(new Error(error && error.name === "TimeoutError" ? "GitHub verification timed out." : "Unable to reach GitHub verification right now."), { status: 502 });
  }
  const body = await response.json().catch(() => ({}));
  if (response.status === 404) throw Object.assign(new Error("GitHub username was not found."), { status: 404 });
  if (response.status === 403 || response.status === 429) throw Object.assign(new Error("GitHub rate limit reached. Try again later."), { status: 429 });
  if (!response.ok) throw Object.assign(new Error("GitHub verification service is temporarily unavailable."), { status: 502 });
  return typeof body.bio === "string" ? body.bio : "";
}

module.exports = async function communityHandler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    if (!await rateLimitShared(req, res, "community-read", 120, 60 * 60 * 1000)) return;
    try {
      await connectToDatabase();
      if (String(req.query && req.query.mine || "") === "1") {
        const user = await getSessionUser(req);
        if (!user) return json(res, 401, { error: "Sign in to view your verification settings." });
        const profile = await DeveloperProfile.findOne({ userId: user._id }).select("+verificationTokenHash +verificationExpiresAt").lean();
        return json(res, 200, {
          profile: profile ? {
            githubUsername: profile.githubUsername,
            githubVerifiedAt: profile.githubVerifiedAt,
            isPublic: profile.isPublic,
            displayName: profile.displayName,
            bio: profile.bio,
            verificationPending: Boolean(profile.verificationTokenHash && profile.verificationExpiresAt && profile.verificationExpiresAt > new Date())
          } : null
        });
      }
      const rows = await DeveloperProfile.find({ isPublic: true, githubVerifiedAt: { $ne: null } })
        .select("githubUsername githubVerifiedAt displayName bio leetcodeUsername totalSolved contestRating sourceUpdatedAt updatedAt")
        .sort({ totalSolved: -1, contestRating: -1, updatedAt: -1 }).limit(50).lean();
      return json(res, 200, { leaderboard: rows.map(publicPayload), generatedAt: new Date().toISOString(), limit: 50 });
    } catch (error) {
      console.error("community_leaderboard_failed", error && error.name ? error.name : "UnknownError");
      return json(res, 500, { error: "Unable to load the community leaderboard." });
    }
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Method not allowed." });
  }
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "community-profile-write", 12, 60 * 60 * 1000)) return;
  try {
    await connectToDatabase();
    const user = await getSessionUser(req);
    if (!user) return json(res, 401, { error: "Sign in to manage your public profile." });
    const action = String(req.body && req.body.action || "");
    let profile = await DeveloperProfile.findOne({ userId: user._id }).select("+verificationTokenHash +verificationExpiresAt");
    if (!profile) profile = new DeveloperProfile({ userId: user._id });

    if (action === "start-verification") {
      const githubUsername = String(req.body && req.body.githubUsername || "").trim();
      if (!HANDLE.test(githubUsername)) return json(res, 400, { error: "Enter a valid GitHub username." });
      const challenge = createVerificationChallenge();
      profile.githubUsername = githubUsername.toLowerCase();
      profile.githubVerifiedAt = null;
      profile.verificationTokenHash = challenge.tokenHash;
      profile.verificationExpiresAt = challenge.expiresAt;
      profile.isPublic = false;
      await profile.save();
      return json(res, 200, {
        message: "Add this temporary challenge to your GitHub profile bio, then verify it here. The challenge expires in 15 minutes.",
        verificationToken: challenge.token,
        expiresAt: profile.verificationExpiresAt
      });
    }

    if (action === "verify") {
      if (!profile.githubUsername || !profile.verificationTokenHash || !profile.verificationExpiresAt || profile.verificationExpiresAt <= new Date()) {
        return json(res, 409, { error: "Start a new GitHub verification challenge first." });
      }
      let bio;
      try { bio = await getGithubBio(profile.githubUsername); }
      catch (error) { return json(res, error.status || 502, { error: error.message }); }
      const token = String(req.body && req.body.verificationToken || "");
      if (!verifyChallenge({ token, tokenHash: profile.verificationTokenHash, expiresAt: profile.verificationExpiresAt, profileBio: bio })) {
        return json(res, 400, { error: "The challenge was not found in that GitHub profile's public bio. Keep the exact token in the bio and try again." });
      }
      profile.githubVerifiedAt = new Date();
      profile.verificationTokenHash = "";
      profile.verificationExpiresAt = null;
      try { await profile.save(); }
      catch (error) {
        if (error && error.code === 11000) return json(res, 409, { error: "This GitHub profile is already linked to another LeetMetric account." });
        throw error;
      }
      return json(res, 200, { message: "GitHub profile ownership verified.", profile: {
        githubUsername: profile.githubUsername, githubVerifiedAt: profile.githubVerifiedAt, isPublic: false
      } });
    }

    if (action === "publish" || action === "unpublish") {
      if (!profile.githubUsername || !profile.githubVerifiedAt) {
        return json(res, 409, { error: "Verify GitHub profile ownership before publishing a community profile." });
      }
      if (action === "unpublish") {
        profile.isPublic = false;
        await profile.save();
        return json(res, 200, { message: "Your community profile is now private.", isPublic: false });
      }
      const displayName = String(req.body && req.body.displayName || user.name).trim().slice(0, 80);
      const bio = String(req.body && req.body.bio || "").trim().slice(0, 240);
      if (!user.leetcodeUsername) return json(res, 409, { error: "Save a LeetCode username to publish a verified developer profile." });
      const snapshot = await ProfileSnapshot.findOne({
        userId: user._id, usernameKey: user.leetcodeUsername.toLowerCase()
      }).sort({ dateKey: -1 }).lean();
      if (!snapshot) return json(res, 409, { error: "Save a LeetCode profile snapshot in your dashboard before joining the leaderboard." });
      profile.displayName = displayName || profile.githubUsername;
      profile.bio = bio;
      profile.leetcodeUsername = user.leetcodeUsername;
      profile.totalSolved = Number(snapshot.totalSolved) || 0;
      profile.sourceUpdatedAt = snapshot.updatedAt || snapshot.createdAt || new Date();
      profile.isPublic = true;
      await profile.save();
      return json(res, 200, { message: "Your verified profile is now visible on the opt-in leaderboard.", profile: publicPayload(profile) });
    }

    return json(res, 400, { error: "Unknown community profile action." });
  } catch (error) {
    console.error("community_profile_write_failed", error && error.name ? error.name : "UnknownError");
    return json(res, 500, { error: "Unable to update your community profile right now." });
  }
};
