const ROUTE_ALIASES = new Map([
  ["/api/health", ["health"]],
  ["/api/user/profile", ["profile"]],
  ["/api/user/account", ["account"]],
  ["/api/user/export", ["export"]],
  ["/api/analytics/snapshots", ["snapshots"]]
]);

const COLLECTION_ROUTES = new Set([
  "/api/goals",
  "/api/revisions",
  "/api/roadmaps"
]);

function normalizeSegments(value) {
  const values = Array.isArray(value) ? value : [value];
  return values
    .filter((part) => typeof part === "string" && part.length > 0)
    .flatMap((part) => part.split("/"))
    .filter(Boolean);
}

function decodeSegments(pathname) {
  try {
    return pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  } catch {
    return [];
  }
}

function workspacePathSegments(req) {
  const querySegments = normalizeSegments(req.query?.workspaceRoute ?? req.query?.path);
  if (querySegments.length > 0) {
    const resourceId = Array.isArray(req.query?.resourceId)
      ? req.query.resourceId[0]
      : req.query?.resourceId;
    if (querySegments.length === 1 && ["goals", "revisions", "roadmaps"].includes(querySegments[0]) &&
        typeof resourceId === "string" && resourceId.length > 0) {
      querySegments.push(resourceId);
    }
    return querySegments;
  }

  let pathname = "";
  try {
    pathname = new URL(req.url || "/", "http://localhost").pathname;
    pathname = pathname.replace(/\/+$/, "") || "/";
  } catch {
    return [];
  }

  const aliasSegments = ROUTE_ALIASES.get(pathname);
  if (aliasSegments) return aliasSegments;

  if (pathname.startsWith("/api/workspace/")) {
    return decodeSegments(pathname.slice("/api/workspace/".length));
  }

  if (COLLECTION_ROUTES.has(pathname)) {
    return [pathname.slice("/api/".length)];
  }

  const itemMatch = pathname.match(/^\/api\/(goals|revisions|roadmaps)\/([^/]+)$/);
  if (itemMatch) {
    const identifier = decodeSegments(itemMatch[2])[0];
    return identifier ? [itemMatch[1], identifier] : [];
  }

  return [];
}

module.exports = { workspacePathSegments };
