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
          aiProviderConsent: true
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
      meta.textContent = "Model: " + payload.model + " · " + new Date(payload.generatedAt).toLocaleString();
      answer.append(meta);
      setStatus("Coaching response received. Challenge the reasoning and test the edge cases.", "success");
    } catch (error) {
      answer.replaceChildren();
      const p = document.createElement("p");
      p.className = "workspace-empty-state";
      p.textContent = error.message || "Unable to contact the coach.";
      answer.append(p);
      setStatus(error.message || "Unable to contact the coach.", "error");
    } finally {
      button.disabled = false;
      button.textContent = "Ask the DSA Coach →";
    }
  });
})();
