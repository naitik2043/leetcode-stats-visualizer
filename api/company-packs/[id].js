const mongoose = require("mongoose");
const connectToDatabase = require("../../server/db");
const CompanyPack = require("../../server/models/CompanyPack");
const { normalizePackUpdate } = require("../../server/company-packs");
const { json, enforceSameOrigin, rateLimitShared, getSessionUser } = require("../../server/auth");

function payload(pack) {
  return { id: String(pack._id), company: pack.company, role: pack.role, title: pack.title,
    description: pack.description, items: pack.items, version: pack.version || 1,
    createdAt: pack.createdAt, updatedAt: pack.updatedAt };
}
module.exports = async function companyPackItemHandler(req, res) {
  if (!["PATCH", "DELETE"].includes(req.method)) {
    res.setHeader("Allow", "PATCH, DELETE");
    return json(res, 405, { error: "Method not allowed." });
  }
  if (!enforceSameOrigin(req, res)) return;
  if (!await rateLimitShared(req, res, "company-pack-item-write", 60, 60 * 60 * 1000)) return;
  const id = String(req.query && req.query.id || "");
  if (!mongoose.isValidObjectId(id)) return json(res, 400, { error: "Invalid company pack identifier." });
  try {
    await connectToDatabase();
    const user = await getSessionUser(req);
    if (!user) return json(res, 401, { error: "Sign in to manage private company packs." });
    const filter = { _id: id, userId: user._id };
    if (req.method === "DELETE") {
      const deleted = await CompanyPack.findOneAndDelete(filter);
      if (!deleted) return json(res, 404, { error: "Company pack not found." });
      return json(res, 200, { ok: true, message: "Company pack deleted." });
    }
    const current = await CompanyPack.findOne(filter).lean();
    if (!current) return json(res, 404, { error: "Company pack not found." });
    const expectedVersion = Number(req.body && req.body.version);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion !== Number(current.version || 1)) {
      return json(res, 409, { error: "This pack changed in another session. Reload it before editing.", code: "PACK_VERSION_CONFLICT", pack: payload(current) });
    }
    let update;
    try { update = normalizePackUpdate(req.body || {}, current); }
    catch (error) { return json(res, 400, { error: error.message || "Invalid pack update." }); }
    const updated = await CompanyPack.findOneAndUpdate(
      { ...filter, version: current.version || 1 },
      { $set: update, $inc: { version: 1 } },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) return json(res, 409, { error: "This pack was changed concurrently. Reload and try again.", code: "PACK_VERSION_CONFLICT" });
    return json(res, 200, { message: "Company pack updated.", pack: payload(updated) });
  } catch (error) {
    console.error("company_pack_item_write_failed", error && error.name ? error.name : "UnknownError");
    return json(res, 500, { error: "Unable to update this company pack right now." });
  }
};
