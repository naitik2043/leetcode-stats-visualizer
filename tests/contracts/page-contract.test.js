const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const pagesRoot = path.join(root, "pages");
const htmlFiles = fs.readdirSync(pagesRoot)
  .filter((name) => name.endsWith(".html"))
  .sort();

function resolvePublicAsset(reference) {
  const cleanPath = reference.split(/[?#]/, 1)[0];
  if (!cleanPath || cleanPath === "/") return path.join(pagesRoot, "index.html");
  if (cleanPath === "/favicon.svg") return path.join(root, "assets/images/favicon.svg");
  if (cleanPath === "/preview.png") return path.join(root, "assets/images/preview.png");

  const pageName = cleanPath.replace(/^\/+/, "");
  if (/^[a-z0-9-]+\.html$/i.test(pageName)) {
    return path.join(pagesRoot, pageName);
  }
  return path.join(root, cleanPath.replace(/^\/+/, ""));
}

function localReferenceExists(htmlPath, reference) {
  const withoutSuffix = reference.split(/[?#]/, 1)[0];
  if (!withoutSuffix || withoutSuffix.startsWith("#") ||
      /^(?:https?:)?\/\//i.test(withoutSuffix) ||
      /^(?:data|mailto|tel):/i.test(withoutSuffix)) {
    return true;
  }
  const target = withoutSuffix.startsWith("/")
    ? resolvePublicAsset(withoutSuffix)
    : path.resolve(root, path.dirname(htmlPath), withoutSuffix);
  return fs.existsSync(target);
}

test("every public page has a title, main landmark and unique IDs", () => {
  assert.ok(htmlFiles.length > 0, "expected public HTML pages in pages/");
  for (const filename of htmlFiles) {
    const relativePath = path.join("pages", filename);
    const source = fs.readFileSync(path.join(pagesRoot, filename), "utf8");
    assert.match(source, /<title>[^<]+<\/title>/i, relativePath + " needs a document title");
    assert.match(source, /<main\b/i, relativePath + " needs a main landmark");
    const ids = Array.from(source.matchAll(/\bid=["']([^"']+)["']/gi), (match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert.deepEqual([...new Set(duplicates)], [], relativePath + " contains duplicate IDs");
  }
});

test("page script and stylesheet references resolve to committed assets", () => {
  for (const filename of htmlFiles) {
    const relativePath = path.join("pages", filename);
    const source = fs.readFileSync(path.join(pagesRoot, filename), "utf8");
    const scripts = Array.from(source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi), (match) => match[1]);
    const styles = Array.from(source.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*\bhref=["']([^"']+)["'][^>]*>/gi), (match) => match[1]);
    for (const reference of [...scripts, ...styles]) {
      assert.equal(localReferenceExists(relativePath, reference), true, relativePath + " has a missing local asset: " + reference);
    }
  }
});

test("all labels with a for attribute target a control on the same page", () => {
  for (const filename of htmlFiles) {
    const source = fs.readFileSync(path.join(pagesRoot, filename), "utf8");
    const ids = new Set(Array.from(source.matchAll(/\bid=["']([^"']+)["']/gi), (match) => match[1]));
    const labels = Array.from(source.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["'][^>]*>/gi), (match) => match[1]);
    for (const id of labels) {
      assert.equal(ids.has(id), true, filename + " has a label targeting missing id: " + id);
    }
  }
});

test("profile lookup forms use a neutral example without account-specific defaults", () => {
  const lookupForms = [
    ["index.html", "user-input"],
    ["dashboard.html", "user-input"],
    ["readiness.html", "readiness-username"],
    ["reports.html", "report-username"],
    ["roadmap.html", "roadmap-username"]
  ];

  for (const [filename, inputId] of lookupForms) {
    const source = fs.readFileSync(path.join(pagesRoot, filename), "utf8");
    const inputLine = source.split(String.fromCharCode(10)).find((line) => line.includes(`id="${inputId}"`));
    assert.ok(inputLine, filename + " exposes its profile lookup input");
    assert.ok(inputLine.includes('placeholder="e.g. leetcode_username"'), filename + " uses a neutral example");
    assert.equal(inputLine.toLowerCase().includes("value="), false, filename + " must not prefill a profile username");
  }
});

test("dashboard revision workflow exposes spaced-repetition filters and practice timer", () => {
  const source = fs.readFileSync(path.join(pagesRoot, "dashboard.html"), "utf8");
  assert.match(source, /data-revision-filter="due"/);
  assert.match(source, /data-revision-filter="upcoming"/);
  assert.match(source, /data-revision-filter="mastered"/);
  assert.match(source, /SM-2 spaced-repetition schedule/);
  const revisions = fs.readFileSync(path.join(root, "assets/js/dashboard-revisions.js"), "utf8");
  assert.match(revisions, /reviewQuality: quality/);
  assert.match(revisions, /timeSpentSeconds/);
  assert.match(revisions, /Start timer/);
});

test("serverless API entrypoints stay within the Vercel Hobby function limit and auth routes are rewritten safely", () => {
  const apiRoot = path.join(root, "api");
  const apiFiles = [];
  function collectFiles(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) collectFiles(target);
      else if (entry.isFile() && entry.name.endsWith(".js")) apiFiles.push(target);
    }
  }
  collectFiles(apiRoot);
  assert.ok(apiFiles.length <= 12, "Vercel Hobby supports at most 12 Serverless Functions; found " + apiFiles.length);
  assert.equal(fs.existsSync(path.join(apiRoot, "auth.js")), true);
  assert.equal(fs.existsSync(path.join(apiRoot, "auth/signup.js")), false);
  assert.equal(fs.existsSync(path.join(root, "server/auth-routes.js")), true);

  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  const rewrites = new Map(config.rewrites.map((item) => [item.source, item.destination]));
  for (const action of ["signup", "login", "logout", "me", "forgot-password", "reset-password"]) {
    assert.equal(rewrites.get("/api/auth/" + action), "/api/auth?action=" + action);
  }
});

test("new product pages, API rewrites and browser extension files are present", () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  const rewrites = new Map(vercel.rewrites.map((item) => [item.source, item.destination]));
  for (const [route, destination] of [
    ["/coach.html", "/pages/coach.html"],
    ["/company-prep.html", "/pages/company-prep.html"],
    ["/contest-intelligence.html", "/pages/contest-intelligence.html"],
    ["/community.html", "/pages/community.html"]
  ]) {
    assert.equal(rewrites.get(route), destination);
    assert.equal(fs.existsSync(path.join(root, destination)), true);
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(root, "extension/manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.permissions.includes("activeTab"));
  assert.ok(manifest.permissions.includes("scripting"));
  assert.ok(!manifest.permissions.includes("cookies"));
  assert.ok(!manifest.permissions.includes("webRequest"));
  assert.equal(fs.existsSync(path.join(root, "extension/popup.js")), true);
  assert.equal(fs.existsSync(path.join(root, "extension/content.js")), true);

  const communityApi = fs.readFileSync(path.join(root, "api/community.js"), "utf8");
  assert.match(communityApi, /githubVerifiedAt/);
  assert.match(communityApi, /isPublic/);
  assert.match(communityApi, /ProfileSnapshot/);
  const coachApi = fs.readFileSync(path.join(root, "api/coach.js"), "utf8");
  assert.match(coachApi, /AI_API_KEY/);
  assert.match(coachApi, /VERCEL_OIDC_TOKEN/);
  assert.match(coachApi, /aiAuthToken/);
  assert.ok(coachApi.includes("https://ai-gateway.vercel.sh/v1"));
  assert.doesNotMatch(coachApi, /AI coaching is not configured\\. Set AI_API_KEY/);
  assert.match(coachApi, /rateLimitShared/);
  assert.match(coachApi, /aiProviderConsent !== true/);
  assert.match(coachApi, /savedContextConsent !== true/);
  assert.match(coachApi, /userId: user\._id, usernameKey/);
  assert.match(coachApi, /buildCoachContextEvidence/);
  const coachContext = fs.readFileSync(path.join(root, "server/coach-context.js"), "utf8");
  assert.match(coachContext, /MAX_REVISION_ITEMS = 5/);
  assert.match(coachContext, /User-authored note/);
  const coachPage = fs.readFileSync(path.join(pagesRoot, "coach.html"), "utf8");
  assert.match(coachPage, /coach-context-consent/);
  assert.match(coachPage, /coach-context-snapshot/);
  const dashboardAuth = fs.readFileSync(path.join(root, "assets/js/dashboard.js"), "utf8");
  assert.match(dashboardAuth, /initialReturnPath = window.location.pathname \+ window.location.search/);
  assert.match(dashboardAuth, /searchParams.set\("next", next/);
  const developerPage = fs.readFileSync(path.join(pagesRoot, "developer-profile.html"), "utf8");
  const developerScript = fs.readFileSync(path.join(root, "assets/js/developer-profile.js"), "utf8");
  assert.match(developerPage, /developer-codeforces-history/);
  assert.match(developerScript, /api\/contests\/codeforces/);
  assert.match(developerScript, /rated-contest history/);
  const siteScript = fs.readFileSync(path.join(root, "assets/js/site.js"), "utf8");
  assert.match(siteScript, /function safePostAuthPath/);
  assert.match(siteScript, /target.origin !== window.location.origin/);
  assert.doesNotMatch(coachApi, /res\.status\(200\)\.json\(\{[^}]*apiKey/i);
});

test("verified community directory never exposes challenge storage fields", () => {
  const source = fs.readFileSync(path.join(root, "api/community.js"), "utf8");
  assert.match(source, /find\(\{ isPublic: true, githubVerifiedAt: \{ \$ne: null \} \}\)/);
  assert.match(source, /select\("githubUsername displayName bio leetcodeUsername totalSolved sourceUpdatedAt updatedAt"\)/);
  const publicPayload = source.slice(source.indexOf("function publicPayload"), source.indexOf("async function getGithubBio"));
  assert.doesNotMatch(publicPayload, /githubVerifiedAt|verificationTokenHash|contestRating/);
  assert.match(source, /githubVerifiedAt/);
  const model = fs.readFileSync(path.join(root, "server/models/DeveloperProfile.js"), "utf8");
  assert.match(model, /one_verified_github_identity/);
  assert.match(model, /partialFilterExpression/);
});
