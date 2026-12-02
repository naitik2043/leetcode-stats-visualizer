const connectToDatabase = require("../server/db");
const CompanyPack = require("../server/models/CompanyPack");
const { normalizePack } = require("../server/company-packs");
const { json, enforceSameOrigin, rateLimitShared, getSessionUser } = require("../server/auth");

function payload(pack) {
  return { id: String(pack._id), company: pack.company, role: pack.role, title: pack.title,
    description: pack.description, items: pack.items, version: pack.version || 1,
    createdAt: pack.createdAt, updatedAt: pack.updatedAt };
}
module.exports = async function companyPacksHandler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Method not allowed." });
  }
  if (req.method === "POST" && !enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, req.method === "POST" ? "company-packs-write" : "company-packs-read", req.method === "POST" ? 30 : 120, 60 * 60 * 1000)) return;
  try {
    await connectToDatabase();
    const user = await getSessionUser(req);
    if (!user) return json(res, 401, { error: "Sign in to save private company preparation packs." });
    if (req.method === "GET") {
      const packs = await CompanyPack.find({ userId: user._id }).sort({ updatedAt: -1 }).limit(50).lean();
      return json(res, 200, { packs: packs.map(payload), limit: 50 });
    }
    let normalized;
    try { normalized = normalizePack(req.body || {}); }
    catch (error) { return json(res, 400, { error: error.message || "Invalid preparation pack." }); }
    const count = await CompanyPack.countDocuments({ userId: user._id });
    if (count >= 50) return json(res, 409, { error: "You have reached the 50-pack limit. Delete an older pack first." });
    const pack = await CompanyPack.create({ ...normalized, userId: user._id });
    return json(res, 201, { message: "Private company pack saved.", pack: payload(pack) });
  } catch (error) {
    console.error("company_pack_list_create_failed", error && error.name ? error.name : "UnknownError");
    return json(res, 500, { error: "Unable to load or save company packs right now." });
  }
};
