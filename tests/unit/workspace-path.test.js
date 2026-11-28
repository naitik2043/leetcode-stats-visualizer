const test = require("node:test");
const assert = require("node:assert/strict");
const { workspacePathSegments } = require("../../server/workspace/path");

test("prefers a catch-all route parameter when the platform provides it", () => {
  assert.deepEqual(workspacePathSegments({
    query: { path: ["roadmaps", "507f1f77bcf86cd799439011"] },
    url: "/api/health"
  }), ["roadmaps", "507f1f77bcf86cd799439011"]);
});

test("normalizes a string catch-all route parameter", () => {
  assert.deepEqual(workspacePathSegments({
    query: { path: "roadmaps/507f1f77bcf86cd799439011" },
    url: "/api/workspace"
  }), ["roadmaps", "507f1f77bcf86cd799439011"]);
  assert.deepEqual(workspacePathSegments({
    query: { workspaceRoute: "revisions/507f1f77bcf86cd799439011" },
    url: "/api/workspace"
  }), ["revisions", "507f1f77bcf86cd799439011"]);
});

test("resolves the public API aliases used by vercel.json rewrites", () => {
  const cases = [
    ["/api/health", ["health"]],
    ["/api/user/profile", ["profile"]],
    ["/api/user/account", ["account"]],
    ["/api/user/export", ["export"]],
    ["/api/analytics/snapshots", ["snapshots"]]
  ];

  for (const [url, expected] of cases) {
    assert.deepEqual(workspacePathSegments({ query: {}, url }), expected, url);
  }
});

test("appends an explicit resource identifier without embedding another slash in the route query", () => {
  for (const route of ["goals", "revisions", "roadmaps"]) {
    assert.deepEqual(workspacePathSegments({
      query: { path: route, resourceId: "507f1f77bcf86cd799439011" },
      url: "/api/workspace"
    }), [route, "507f1f77bcf86cd799439011"]);
  }
});

test("resolves collection and item endpoints for goals, revisions and roadmaps", () => {
  for (const route of ["goals", "revisions", "roadmaps"]) {
    assert.deepEqual(workspacePathSegments({ query: {}, url: "/api/" + route }), [route]);
    assert.deepEqual(
      workspacePathSegments({ query: {}, url: "/api/" + route + "/507f1f77bcf86cd799439011" }),
      [route, "507f1f77bcf86cd799439011"]
    );
  }
});

test("resolves direct workspace catch-all paths and decodes one encoded segment", () => {
  assert.deepEqual(
    workspacePathSegments({ query: {}, url: "/api/workspace/roadmaps/507f1f77bcf86cd799439011" }),
    ["roadmaps", "507f1f77bcf86cd799439011"]
  );
  assert.deepEqual(
    workspacePathSegments({ query: {}, url: "/api/workspace/roadmaps/a%20b" }),
    ["roadmaps", "a b"]
  );
});

test("returns no route for unrelated or malformed paths", () => {
  assert.deepEqual(workspacePathSegments({ query: {}, url: "/api/auth/me" }), []);
  assert.deepEqual(workspacePathSegments({ query: {}, url: "/api/workspace/%E0%A4%A" }), []);
});
