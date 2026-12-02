"use strict";

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const connectToDatabase = require("./db");
const User = require("./models/User");
const { consumePasswordResetToken } = require("./password-reset");
const {
  json,
  requireSecret,
  setSessionCookie,
  clearSessionCookie,
  enforceSameOrigin,
  rateLimitShared,
  methodNotAllowed,
  isValidEmail,
  publicUser,
  getSessionUser
} = require("./auth");

async function signup(req, res) {
  if (req.method !== "POST") return methodNotAllowed(req, res, "POST");
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "signup", 5)) return;

  const { name, email, password } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (cleanName.length < 2 || cleanName.length > 80) return json(res, 400, { error: "Enter a name between 2 and 80 characters." });
  if (!isValidEmail(cleanEmail)) return json(res, 400, { error: "Enter a valid email address." });
  if (typeof password !== "string" || password.length < 10 || Buffer.byteLength(password, "utf8") > 72) {
    return json(res, 400, { error: "Password must be at least 10 characters and no more than 72 UTF-8 bytes." });
  }

  try {
    requireSecret();
    await connectToDatabase();
    const exists = await User.exists({ email: cleanEmail });
    if (exists) return json(res, 409, { error: "An account with this email already exists. Try logging in instead." });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: cleanName, email: cleanEmail, passwordHash });
    setSessionCookie(res, user);
    return json(res, 201, { user: publicUser(user) });
  } catch (error) {
    if (error.code === "DATABASE_NOT_CONFIGURED" || error.code === "AUTH_NOT_CONFIGURED") {
      return json(res, 503, { error: "Account registration is not available yet. The site database and session settings need to be configured." });
    }
    if (error.code === 11000) return json(res, 409, { error: "An account with this email already exists." });
    console.error("signup_failed", error.message);
    return json(res, 500, { error: "We could not create your account. Please try again later." });
  }
}

async function login(req, res) {
  if (req.method !== "POST") return methodNotAllowed(req, res, "POST");
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "login", 8)) return;

  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!isValidEmail(email) || !password || Buffer.byteLength(password, "utf8") > 72) {
    return json(res, 400, { error: "Enter a valid email address and password." });
  }

  try {
    requireSecret();
    await connectToDatabase();
    const user = await User.findOne({ email }).select("+passwordHash");
    const valid = user && await bcrypt.compare(password, user.passwordHash);
    if (!valid) return json(res, 401, { error: "Email or password is incorrect." });
    setSessionCookie(res, user);
    return json(res, 200, { user: publicUser(user) });
  } catch (error) {
    if (error.code === "DATABASE_NOT_CONFIGURED" || error.code === "AUTH_NOT_CONFIGURED") {
      return json(res, 503, { error: "Account login is not available yet. The site database and session settings need to be configured." });
    }
    console.error("login_failed", error.message);
    return json(res, 500, { error: "We could not sign you in. Please try again later." });
  }
}

async function logout(req, res) {
  if (req.method !== "POST") return methodNotAllowed(req, res, "POST");
  if (!enforceSameOrigin(req, res)) return;
  clearSessionCookie(res);
  return json(res, 200, { ok: true });
}

async function me(req, res) {
  if (req.method !== "GET") return methodNotAllowed(req, res, "GET");
  try {
    await connectToDatabase();
    const user = await getSessionUser(req);
    if (!user) clearSessionCookie(res);
    return json(res, 200, { user: publicUser(user) });
  } catch (error) {
    if (error.code === "DATABASE_NOT_CONFIGURED" || error.code === "AUTH_NOT_CONFIGURED") {
      return json(res, 503, { error: "Account services are not configured on this deployment.", user: null });
    }
    console.error("session_lookup_failed", error.message);
    return json(res, 500, { error: "Unable to check the current session.", user: null });
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function buildResetUrl(req, rawToken) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  const forwardedHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const configuredBase = process.env.APP_URL || (forwardedHost ? forwardedProto + "://" + forwardedHost : "");
  if (!configuredBase) throw new Error("APP_URL is required to build a password reset URL.");

  const base = new URL(configuredBase);
  const localHttp = base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname);
  if (base.protocol !== "https:" && !localHttp) {
    throw new Error("Password reset URLs must use HTTPS outside local development.");
  }
  const resetUrl = new URL("/reset-password.html", base.origin);
  resetUrl.hash = new URLSearchParams({ token: rawToken }).toString();
  return resetUrl.toString();
}

async function forgotPassword(req, res) {
  if (req.method !== "POST") return methodNotAllowed(req, res, "POST");
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "forgot-password", 4)) return;

  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!isValidEmail(email)) return json(res, 400, { error: "Enter a valid email address." });
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    return json(res, 503, { error: "Password reset email delivery has not been configured for this site yet." });
  }

  try {
    await connectToDatabase();
    const user = await User.findOne({ email });
    const generic = { message: "If that email address is registered, password reset instructions will be sent shortly." };
    if (!user) return json(res, 200, generic);

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const resetUrl = buildResetUrl(req, rawToken);
    user.resetTokenHash = tokenHash;
    user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    let mailResponse;
    try {
      mailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [user.email],
          subject: "Reset your LeetMetric password",
          html: "<p>Hello " + escapeHtml(user.name) + ",</p><p>Use the link below to choose a new LeetMetric password. This link expires in 15 minutes and can only be used once.</p><p><a href=\"" + escapeHtml(resetUrl) + "\">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>"
        }),
        signal: AbortSignal.timeout(10000)
      });
    } catch (deliveryError) {
      await User.updateOne(
        { _id: user._id, resetTokenHash: tokenHash },
        { $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } }
      ).catch(() => undefined);
      console.warn("password_reset_email_delivery_failed", deliveryError.name || "UnknownError");
      return json(res, 502, { error: "We could not send the reset email right now. Please try again later." });
    }

    if (!mailResponse.ok) {
      await User.updateOne(
        { _id: user._id, resetTokenHash: tokenHash },
        { $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } }
      );
      return json(res, 502, { error: "We could not send the reset email right now. Please try again later." });
    }
    return json(res, 200, generic);
  } catch (error) {
    if (error.code === "DATABASE_NOT_CONFIGURED") {
      return json(res, 503, { error: "Password reset is not available until account storage is configured." });
    }
    console.error("password_reset_request_failed", error.message);
    return json(res, 500, { error: "Unable to process the password reset request." });
  }
}

async function resetPassword(req, res) {
  if (req.method !== "POST") return methodNotAllowed(req, res, "POST");
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "reset-password", 5)) return;

  const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return json(res, 400, { error: "This password reset link is invalid or has expired." });
  }
  if (password.length < 10 || Buffer.byteLength(password, "utf8") > 72) {
    return json(res, 400, { error: "Password must be at least 10 characters and no more than 72 UTF-8 bytes." });
  }

  try {
    await connectToDatabase();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();
    const tokenExists = await User.exists({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: now }
    });
    if (!tokenExists) return json(res, 400, { error: "This password reset link is invalid or has expired." });

    const passwordHash = await bcrypt.hash(password, 12);
    const consumed = await consumePasswordResetToken(User, tokenHash, passwordHash, now);
    if (!consumed) return json(res, 400, { error: "This password reset link is invalid or has expired." });
    return json(res, 200, { ok: true });
  } catch (error) {
    if (error.code === "DATABASE_NOT_CONFIGURED") {
      return json(res, 503, { error: "Password reset is not available until account storage is configured." });
    }
    console.error("password_reset_failed", error.message);
    return json(res, 500, { error: "Unable to update your password right now." });
  }
}

const ROUTES = Object.freeze({
  signup,
  login,
  logout,
  me,
  "forgot-password": forgotPassword,
  "reset-password": resetPassword
});

module.exports = async function dispatchAuthRoute(action, req, res) {
  const handler = ROUTES[String(action || "").toLowerCase()];
  if (!handler) return json(res, 404, { error: "Authentication endpoint not found." });
  return handler(req, res);
};

module.exports.ROUTES = Object.keys(ROUTES);
