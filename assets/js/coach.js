(() => {
  "use strict";
  const form = document.getElementById("coach-form");
  const button = document.getElementById("coach-submit");
  const status = document.getElementById("coach-status");
  const answer = document.getElementById("coach-answer");
  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "coach-status" + (kind ? " " + kind : "");
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!document.getElementById("coach-consent").checked) return setStatus("Confirm that your prompt and pasted code may be sent to the configured AI provider.", "error");
    const includeLatestSnapshot = document.getElementById("coach-context-snapshot").checked;
    const includeRevisionNotes = document.getElementById("coach-context-revisions").checked;
    const usesSavedContext = includeLatestSnapshot || includeRevisionNotes;
    const savedContextConsent = document.getElementById("coach-context-consent").checked;
    if (usesSavedContext && !savedContextConsent) {
      return setStatus("Separately consent to sharing the selected saved profile or revision data, or untick those context options.", "error");
    }
    const question = document.getElementById("coach-question").value.trim();
    if (question.length < 8) return setStatus("Add a little more detail so the coach can help accurately.", "error");
    button.disabled = true;
    button.textContent = "Thinking through it…";
    setStatus("Preparing a guided explanation. This may take a moment.");
    answer.replaceChildren();
    answer.append(document.createElement("p"));
    answer.firstChild.className = "workspace-empty-state";
    answer.firstChild.textContent = "Working on your explanation…";
    try {
      const response = await fetch("/api/coach", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          level: document.getElementById("coach-level").value,
          question,
          code: document.getElementById("coach-code").value,
          context: document.getElementById("coach-context").value,
          aiProviderConsent: true,
          contextSelection: { includeLatestSnapshot, includeRevisionNotes },
          savedContextConsent
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "The coaching request failed.");
      answer.replaceChildren();
      const pre = document.createElement("pre");
      pre.className = "coach-response-text";
      pre.textContent = payload.answer;
      answer.append(pre);
      const meta = document.createElement("div");
      meta.className = "coach-response-meta";
      meta.textContent = (payload.aiGenerated ? "AI-generated · " : "") + "Model: " + payload.model + " · " + new Date(payload.generatedAt).toLocaleString();
      answer.append(meta);
      const sources = Array.isArray(payload.sources) ? payload.sources : [];
      if (sources.length) {
        const sourceSection = document.createElement("section");
        sourceSection.className = "coach-sources";
        const heading = document.createElement("h3");
        heading.textContent = "Saved evidence shared with the coach";
        sourceSection.append(heading);
        const list = document.createElement("ul");
        sources.forEach((source) => {
          const item = document.createElement("li");
          item.textContent = "[" + source.reference + "] " + source.label + " · " + source.source + (source.asOf ? " · " + source.asOf : "");
          list.append(item);
        });
        sourceSection.append(list);
        answer.append(sourceSection);
      }
      (Array.isArray(payload.contextNotices) ? payload.contextNotices : []).forEach((notice) => {
        const note = document.createElement("p");
        note.className = "coach-context-note";
        note.textContent = notice;
        answer.append(note);
      });
      setStatus("Coaching response received. Challenge the reasoning and test the edge cases.", "success");
    } catch (error) {
      answer.replaceChildren();
      const p = document.createElement("p");
      p.className = "workspace-empty-state";
      p.textContent = error.message || "Unable to contact the coach.";
      answer.append(p);
      setStatus(error.message || "Unable to contact the coach.", "error");
    } finally {
      if (usesSavedContext) document.getElementById("coach-context-consent").checked = false;
      button.disabled = false;
      button.textContent = "Ask the DSA Coach →";
    }
  });
})();
