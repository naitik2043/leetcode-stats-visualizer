"use strict";

const { json } = require("../server/auth");
const dispatchAuthRoute = require("../server/auth-routes");

module.exports = async function authApiHandler(req, res) {
  const action = String(req.query && req.query.action || "").trim().toLowerCase();
  if (!action) return json(res, 404, { error: "Authentication endpoint not found." });
  return dispatchAuthRoute(action, req, res);
};
