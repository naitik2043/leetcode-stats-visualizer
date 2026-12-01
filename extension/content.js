"use strict";
function leetMetricCaptureProblem() {
  const path = location.pathname.match(/^\/problems\/([a-z0-9-]+)/i);
  if (!path) return null;
  const titleNode = document.querySelector('[data-cy="question-title"], h1');
  const rawTitle = titleNode ? titleNode.textContent.trim() : "";
  const title = rawTitle.replace(/^\d+\.\s*/, "").replace(/\s*[-–—]\s*LeetCode\s*$/i, "").trim();
  const validDifficulty = new Set(["Easy", "Medium", "Hard"]);
  const candidateNodes = Array.from(document.querySelectorAll('[diff], [data-difficulty], [class*="difficulty"]'));
  let difficulty = "Medium";
  for (const node of candidateNodes) {
    const value = String(node.getAttribute("diff") || node.getAttribute("data-difficulty") || node.textContent || "").trim();
    const found = ["Easy", "Medium", "Hard"].find((item) => value.toLowerCase().includes(item.toLowerCase()));
    if (found && validDifficulty.has(found)) { difficulty = found; break; }
  }
  return {
    title: title || path[1].replace(/-/g, " "),
    difficulty,
    problemUrl: "https://leetcode.com/problems/" + path[1] + "/"
  };
}
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "LEETMETRIC_CAPTURE_PROBLEM") return false;
  sendResponse(leetMetricCaptureProblem());
  return false;
});
