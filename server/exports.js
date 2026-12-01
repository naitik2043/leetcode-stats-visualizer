const DEFAULT_CODE_VAULT_PAGE_SIZE = 10;
const MAX_CODE_VAULT_PAGE_SIZE = 50;
const MAX_CODE_VAULT_CHUNK_BYTES = 2 * 1024 * 1024;
const CSV_COLUMNS = ["record_type","id","username","date","title","metric","value","baseline_value","status","difficulty","topic","attempts_before_accepted","time_spent_minutes","notes","problem_url","period","created_at","updated_at","details_json"];

function invalid(message, code = "INVALID_EXPORT") {
  const error = new Error(message);
  error.code = code;
  return error;
}
function scalar(value) { return Array.isArray(value) ? value[0] : value; }

function normalizeCodeVaultExportOptions(query = {}) {
  const rawLimit = scalar(query.limit);
  const limit = rawLimit === undefined || rawLimit === "" ? DEFAULT_CODE_VAULT_PAGE_SIZE : Number(rawLimit);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_CODE_VAULT_PAGE_SIZE) {
    throw invalid("Code Vault export page size must be between 1 and 50.");
  }
  const rawCursor = scalar(query.cursor);
  const cursor = rawCursor === undefined || rawCursor === "" ? "" : String(rawCursor);
  if (cursor && !/^[a-f0-9]{24}$/i.test(cursor)) throw invalid("The Code Vault export cursor is invalid.");
  return { limit, cursor };
}

function serializeCodeVaultItem(item) {
  return {
    id: String(item._id), title: item.title, content: item.content, language: item.language,
    category: item.category, problemTitle: item.problemTitle, problemUrl: item.problemUrl,
    difficulty: item.difficulty, topic: item.topic, approach: item.approach,
    timeComplexity: item.timeComplexity, spaceComplexity: item.spaceComplexity,
    keyTakeaway: item.keyTakeaway, tags: item.tags, visibility: item.visibility,
    isPinned: item.isPinned, history: item.history, createdAt: item.createdAt, updatedAt: item.updatedAt
  };
}

function buildCodeVaultChunk(items, options = {}) {
  const limit = options.limit || DEFAULT_CODE_VAULT_PAGE_SIZE;
  const maxBytes = options.maxBytes || MAX_CODE_VAULT_CHUNK_BYTES;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_CODE_VAULT_PAGE_SIZE) {
    throw invalid("Code Vault export page size must be between 1 and 50.");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 256 || maxBytes > MAX_CODE_VAULT_CHUNK_BYTES) {
    throw invalid("Code Vault export chunk size is invalid.");
  }
  const base = {
    schemaVersion: 1, product: "LeetMetric", section: "codeVault",
    exportedAt: options.exportedAt || new Date().toISOString()
  };
  const candidates = Array.isArray(items) ? items : [];
  const selected = [];
  for (const item of candidates) {
    if (selected.length >= limit) break;
    const safeItem = serializeCodeVaultItem(item);
    const proposed = { ...base, items: [...selected, safeItem] };
    if (Buffer.byteLength(JSON.stringify(proposed), "utf8") > maxBytes) {
      if (!selected.length) {
        throw invalid(
          "A Code Vault item is too large for a safe export chunk. Reduce its stored history or export that snippet separately.",
          "EXPORT_ITEM_TOO_LARGE"
        );
      }
      break;
    }
    selected.push(safeItem);
  }
  const hasMore = candidates.length > selected.length;
  return {
    ...base,
    items: selected,
    pagination: {
      limit,
      hasMore,
      nextCursor: hasMore && selected.length ? selected[selected.length - 1].id : null
    }
  };
}

function csvText(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
function csvCell(value) {
  let text = csvText(value);
  const firstNonWhitespace = text.trimStart()[0];
  if (["=", "+", "-", "@"].includes(firstNonWhitespace)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
function csvRow(values) { return values.map(csvCell).join(","); }

function buildWorkspaceCsv(data = {}) {
  const rows = [csvRow(CSV_COLUMNS)];
  const account = data.account || {};
  rows.push(csvRow([
    "account", account.id, account.leetcodeUsername, "", account.name, "", "", "",
    "", "", "", "", "", "", "", "", account.createdAt, "", { email: account.email }
  ]));
  for (const item of data.snapshots || []) {
    rows.push(csvRow([
      "snapshot", item.id, item.username, item.dateKey, "", "totalSolved", item.totalSolved,
      "", "", "", "", "", "", "", "", "", item.fetchedAt, "",
      { solved: item.solved, totalQuestions: item.totalQuestions, acceptedTotal: item.acceptedTotal,
        submissionTotal: item.submissionTotal, acceptanceRate: item.acceptanceRate }
    ]));
  }
  for (const item of data.goals || []) {
    rows.push(csvRow([
      "goal", item.id, item.username, "", item.title, item.metric, item.target,
      item.baselineValue, item.status, "", "", "", "", "", "", item.period,
      item.createdAt, item.updatedAt, { startsAt: item.startsAt, dueAt: item.dueAt }
    ]));
  }
  for (const item of data.revisions || []) {
    rows.push(csvRow([
      "revision", item.id, item.username, "", item.title, "", "", "", item.status,
      item.difficulty, item.topic, item.attemptsBeforeAccepted, item.timeSpentMinutes,
      item.notes, item.problemUrl, "", item.createdAt, item.updatedAt,
      { mistakeType: item.mistakeType, reviewedAt: item.reviewedAt,
        timeSpentSeconds: item.timeSpentSeconds, reviewRepetitions: item.reviewRepetitions,
        reviewIntervalDays: item.reviewIntervalDays, reviewEaseFactor: item.reviewEaseFactor,
        lastReviewQuality: item.lastReviewQuality, lastReviewedAt: item.lastReviewedAt, nextReviewAt: item.nextReviewAt }
    ]));
  }
  for (const item of data.companyPacks || []) {
    rows.push(csvRow([
      "companyPack", item.id, "", "", item.title, item.role, (item.items || []).length,
      "", "", "", "", "", "", item.description, "", "", item.createdAt, item.updatedAt,
      { company: item.company, items: item.items || [], version: item.version }
    ]));
  }
  if (data.developerProfile) {
    const profile = data.developerProfile;
    rows.push(csvRow([
      "developerProfile", profile.id, profile.leetcodeUsername, "", profile.displayName,
      "", profile.totalSolved, "", profile.isPublic ? "public" : "private", "", "", "", "",
      profile.bio, "", "", profile.updatedAt, profile.updatedAt,
      { githubUsername: profile.githubUsername, githubVerifiedAt: profile.githubVerifiedAt,
        contestRating: profile.contestRating, sourceUpdatedAt: profile.sourceUpdatedAt }
    ]));
  }
  for (const item of data.roadmaps || []) {
    rows.push(csvRow([
      "roadmap", item.id, item.username, "", item.title, "horizonDays", item.horizonDays,
      "", "", "", "", "", "", "", "", "", item.createdAt, item.updatedAt,
      { plan: item.plan, progress: item.progress, version: item.version }
    ]));
  }
  return rows.join(String.fromCharCode(13, 10)) + String.fromCharCode(13, 10);
}

module.exports = {
  DEFAULT_CODE_VAULT_PAGE_SIZE, MAX_CODE_VAULT_PAGE_SIZE, MAX_CODE_VAULT_CHUNK_BYTES,
  normalizeCodeVaultExportOptions, serializeCodeVaultItem, buildCodeVaultChunk,
  csvCell, buildWorkspaceCsv
};
