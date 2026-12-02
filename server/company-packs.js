"use strict";

const DIFFICULTIES = new Set(["Easy", "Medium", "Hard"]);
const STATUSES = new Set(["todo", "solving", "solved", "revisit"]);
const URL_PATTERN = /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/?$/i;

function invalid(message) {
  const error = new Error(message);
  error.code = "INVALID_COMPANY_PACK";
  return error;
}
function cleanText(value, label, max, required = false) {
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw invalid(label + " is required.");
  if (text.length > max) throw invalid(label + " must be " + max + " characters or fewer.");
  return text;
}
function normalizeItem(item = {}) {
  const title = cleanText(item.title, "Problem title", 120, true);
  const problemUrl = cleanText(item.problemUrl, "Problem URL", 250);
  const difficulty = item.difficulty === undefined ? "Medium" : item.difficulty;
  if (!DIFFICULTIES.has(difficulty)) throw invalid("Choose Easy, Medium or Hard difficulty.");
  const topic = cleanText(item.topic, "Topic", 60);
  const status = item.status === undefined ? "todo" : item.status;
  if (!STATUSES.has(status)) throw invalid("Choose a valid problem status.");
  if (problemUrl && !URL_PATTERN.test(problemUrl)) throw invalid("Problem links must use a canonical HTTPS LeetCode problem URL.");
  return { title, problemUrl, difficulty, topic, status, notes: cleanText(item.notes, "Problem notes", 500) };
}
function normalizePack(input = {}) {
  const company = cleanText(input.company, "Company", 60, true);
  const role = cleanText(input.role || "Software Engineer", "Role", 60, true);
  const title = cleanText(input.title, "Pack title", 100, true);
  const description = cleanText(input.description, "Description", 500);
  if (input.items !== undefined && !Array.isArray(input.items)) throw invalid("Problems must be provided as an array.");
  const items = Array.isArray(input.items) ? input.items.map(normalizeItem) : [];
  if (items.length > 100) throw invalid("A preparation pack can contain at most 100 problems.");
  return { company, role, title, description, items };
}
function normalizePackUpdate(input = {}, current = {}) {
  const update = {};
  for (const key of ["company", "role", "title", "description"]) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      update[key] = cleanText(input[key], key, key === "description" ? 500 : key === "title" ? 100 : 60, key !== "description");
    }
  }
  if (Object.prototype.hasOwnProperty.call(input, "items")) {
    if (!Array.isArray(input.items) || input.items.length > 100) throw invalid("A preparation pack can contain at most 100 problems.");
    update.items = input.items.map(normalizeItem);
  }
  if (!Object.keys(update).length) throw invalid("Provide at least one supported preparation-pack field.");
  if ((update.company || current.company || "").length > 60) throw invalid("Company name is too long.");
  return update;
}
module.exports = { normalizeItem, normalizePack, normalizePackUpdate };
