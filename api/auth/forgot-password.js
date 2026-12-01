const crypto = require("crypto");
const connectToDatabase = require("../../server/db");
const User = require("../../server/models/User");
const { json, enforceSameOrigin, rateLimitShared, methodNotAllowed, isValidEmail } = require("../../server/auth");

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

module.exports = async function handler(req, res) {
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
      headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [user.email],
        subject: "Reset your LeetMetric password",
        html: `<p>Hello ${escapeHtml(user.name)},</p><p>Use the link below to choose a new LeetMetric password. This link expires in 15 minutes and can only be used once.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`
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
    if (error.code === "DATABASE_NOT_CONFIGURED") return json(res, 503, { error: "Password reset is not available until account storage is configured." });
    console.error("password_reset_request_failed", error.message);
    return json(res, 500, { error: "Unable to process the password reset request." });
  }
};
