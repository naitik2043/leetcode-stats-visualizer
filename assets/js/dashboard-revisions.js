(() => {
  const form = document.getElementById("revision-form");
  const list = document.getElementById("revision-list");
  const statusBox = document.getElementById("revision-status");
  const count = document.getElementById("revision-count");
  const intelligenceBox = document.getElementById("revision-intelligence");
  let savedUsername = "";
  let items = [];
  let submitting = false;
  let activeFilter = "all";
  let activeTimer = null;
  let timerInterval = null;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function message(text, kind) {
    if (!statusBox) return;
    statusBox.textContent = text;
    statusBox.className = "feature-status show" + (kind ? " " + kind : "");
  }

  function reviewState(item, now = Date.now()) {
    if (item.status === "mastered") return "mastered";
    const date = new Date(item.nextReviewAt || item.createdAt || now);
    if (Number.isNaN(date.getTime())) return "due";
    return date.getTime() <= now ? "due" : "upcoming";
  }

  function reviewLabel(item) {
    const state = reviewState(item);
    if (state === "mastered") return "Mastered";
    const next = new Date(item.nextReviewAt || item.createdAt || Date.now());
    const delta = next.getTime() - Date.now();
    if (state === "due") {
      const overdueDays = Math.floor(Math.max(0, -delta) / 86400000);
      return overdueDays > 0 ? "Overdue " + overdueDays + "d" : "Due now";
    }
    const days = Math.max(1, Math.ceil(delta / 86400000));
    return days === 1 ? "Due tomorrow" : "Due in " + days + "d";
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return hours
      ? String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0")
      : String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  function updateTimerDisplay() {
    if (!activeTimer) return;
    const node = list && list.querySelector('[data-revision-timer="' + activeTimer.id + '"]');
    if (!node) return;
    const elapsed = Math.floor((Date.now() - activeTimer.startedAt) / 1000);
    node.textContent = formatDuration(activeTimer.baseSeconds + elapsed);
  }

  function startTimer(item) {
    if (activeTimer && activeTimer.id !== item.id) {
      message("Stop and save the active problem timer before starting another.", "error");
      return;
    }
    if (activeTimer && activeTimer.id === item.id) {
      stopTimer();
      return;
    }
    activeTimer = {
      id: item.id,
      startedAt: Date.now(),
      baseSeconds: Number(item.timeSpentSeconds) || 0
    };
    render();
    timerInterval = window.setInterval(updateTimerDisplay, 1000);
    message("Practice timer started for " + item.title + ".", "success");
  }

  async function stopTimer() {
    if (!activeTimer) return;
    const current = activeTimer;
    if (timerInterval) window.clearInterval(timerInterval);
    timerInterval = null;
    const additionalSeconds = Math.max(1, Math.floor((Date.now() - current.startedAt) / 1000));
    const totalSeconds = Math.min(36000, current.baseSeconds + additionalSeconds);
    activeTimer = null;
    render();
    const saved = await updateItem(current.id, { timeSpentSeconds: totalSeconds });
    if (!saved && items.some((item) => item.id === current.id)) {
      activeTimer = { id: current.id, startedAt: Date.now(), baseSeconds: totalSeconds };
      timerInterval = window.setInterval(updateTimerDisplay, 1000);
      render();
      message("The timer could not be saved. It is still running; stop it again when the connection is restored.", "error");
    }
  }

  function dateLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Saved recently"
      : "Updated " + date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  async function api(url, options) {
    const requestOptions = options || {};
    const response = await fetch(url, {
      ...requestOptions,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(requestOptions.headers || {}) }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "The revision request could not be completed.");
    return payload;
  }

  function renderInsights() {
    if (!intelligenceBox) return;
    intelligenceBox.replaceChildren();
    if (!savedUsername) return;
    const engine = window.LeetMetricIntelligence;
    if (!engine || typeof engine.analyzeRevisionHistory !== "function") return;
    const analysis = engine.analyzeRevisionHistory(items);
    const stats = analysis.behavior;
    const cards = element("div", "revision-intelligence-grid");
    const metrics = [
      ["DUE REVIEWS", analysis.counts.due],
      ["MASTERED", analysis.counts.mastered],
      ["TIMED PRACTICE", formatDuration(stats.trackedSeconds)],
      ["AVG ATTEMPTS", stats.averageAttemptsBeforeAccepted === null ? "—" : stats.averageAttemptsBeforeAccepted]
    ];
    metrics.forEach(([label, value]) => {
      const card = element("div", "revision-insight-card");
      card.append(element("span", "revision-insight-label", label));
      card.append(element("strong", "revision-insight-value", String(value)));
      cards.append(card);
    });
    intelligenceBox.append(cards);

    const details = element("div", "revision-intelligence-details");
    const mistake = analysis.topMistake
      ? "Most recorded mistake: " + analysis.topMistake.type.replace(/-/g, " ") + " (" + analysis.topMistake.count + ")."
      : "Add revision notes to begin identifying recurring mistake patterns.";
    details.append(element("p", "", mistake));
    if (analysis.topicSignals.length) {
      const topics = analysis.topicSignals.slice(0, 3).map((topic) =>
        topic.topic + " · " + topic.records + " record(s), " + topic.due + " due"
      ).join("  |  ");
      details.append(element("p", "", "Journal topics: " + topics));
    }
    if (analysis.recommendations.length) {
      const recommendation = analysis.recommendations[0];
      details.append(element("p", "revision-insight-recommendation", recommendation.title + ": " + recommendation.detail));
    }
    details.append(element("p", "revision-insight-disclaimer", analysis.disclaimer));
    intelligenceBox.append(details);
  }

  function render() {
    if (!list) return;
    list.replaceChildren();
    const dueCount = items.filter((item) => reviewState(item) === "due").length;
    if (count) count.textContent = dueCount + " DUE · " + items.length + " ITEMS";
    renderInsights();

    if (!savedUsername) {
      list.append(element("p", "workspace-empty-state", "Save a preferred LeetCode profile to start a private revision queue."));
      return;
    }
    if (items.length === 0) {
      list.append(element("p", "workspace-empty-state", "Your revision queue is empty. Add a problem you want to revisit after your next practice session."));
      return;
    }

    const labels = {
      "pattern-recognition": "Pattern recognition",
      "edge-cases": "Edge cases",
      complexity: "Time / space complexity",
      implementation: "Implementation",
      recall: "Concept recall",
      other: "Other"
    };

    const visibleItems = items.filter((item) => {
      const state = reviewState(item);
      if (activeFilter === "due") return state === "due";
      if (activeFilter === "upcoming") return state === "upcoming";
      if (activeFilter === "mastered") return state === "mastered";
      return true;
    });
    if (visibleItems.length === 0) {
      const emptyText = activeFilter === "due" ? "No reviews are due. Your next review will appear here when scheduled."
        : activeFilter === "upcoming" ? "No upcoming reviews are scheduled."
        : activeFilter === "mastered" ? "No mastered problems yet. Complete successful review cycles to build mastery."
        : "Your revision queue is empty. Add a problem you want to revisit after your next practice session.";
      list.append(element("p", "workspace-empty-state", emptyText));
      return;
    }
    const orderedItems = visibleItems.slice().sort((a, b) => {
      const stateOrder = { due: 0, upcoming: 1, mastered: 2 };
      const difference = stateOrder[reviewState(a)] - stateOrder[reviewState(b)];
      if (difference !== 0) return difference;
      return new Date(a.nextReviewAt || a.createdAt || 0) - new Date(b.nextReviewAt || b.createdAt || 0);
    });

    orderedItems.forEach((item) => {
      const card = element("article", "revision-item");
      const top = element("div", "revision-item-top");
      const heading = element("div", "revision-item-heading");
      heading.append(element("h4", "", item.title));
      const meta = element("div", "revision-item-meta");
      meta.append(
        element("span", "revision-badge", item.difficulty),
        element("span", "revision-badge revision-badge-muted", item.topic || "Topic not set"),
        element("span", "revision-badge revision-badge-muted", labels[item.mistakeType] || "Other"),
        element("span", "revision-badge " + (reviewState(item) === "due" ? "revision-badge-due" : "revision-badge-muted"),
          reviewLabel(item))
      );
      if (Number.isInteger(item.attemptsBeforeAccepted) && item.attemptsBeforeAccepted > 0) {
        meta.append(element("span", "revision-badge revision-badge-muted", "Accepted in " + item.attemptsBeforeAccepted + " attempt(s)"));
      }
      if (Number.isInteger(item.timeSpentMinutes) && item.timeSpentMinutes > 0) {
        meta.append(element("span", "revision-badge revision-badge-muted", item.timeSpentMinutes + " min manual"));
      }
      if (Number.isInteger(item.timeSpentSeconds) && item.timeSpentSeconds > 0) {
        meta.append(element("span", "revision-badge revision-badge-muted", formatDuration(item.timeSpentSeconds) + " timed"));
      }
      heading.append(meta);
      const statusWrap = element("label", "revision-status-control");
      statusWrap.append(element("span", "", "STATUS"));
      const status = document.createElement("select");
      status.setAttribute("aria-label", "Revision status for " + item.title);
      [
        ["queued", "To revisit"],
        ["reviewing", "Revisiting"],
        ["mastered", "Mastered"]
      ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        status.append(option);
      });
      status.value = item.status;
      status.addEventListener("change", () => updateItem(item.id, { status: status.value }));
      statusWrap.append(status);
      top.append(heading, statusWrap);

      card.append(top);

      const practiceActions = element("div", "revision-practice-actions");
      const timerButton = element("button", "revision-timer-button",
        activeTimer && activeTimer.id === item.id ? "Stop & save timer" : "Start timer");
      timerButton.type = "button";
      timerButton.setAttribute("aria-label",
        (activeTimer && activeTimer.id === item.id ? "Stop and save" : "Start") + " practice timer for " + item.title);
      timerButton.addEventListener("click", () => startTimer(item));
      const timerDisplay = element("span", "revision-timer-display",
        formatDuration((Number(item.timeSpentSeconds) || 0) +
          (activeTimer && activeTimer.id === item.id ? Math.floor((Date.now() - activeTimer.startedAt) / 1000) : 0)));
      timerDisplay.setAttribute("data-revision-timer", item.id);
      practiceActions.append(timerButton, timerDisplay);

      const reviewActions = element("div", "revision-rating-controls");
      reviewActions.setAttribute("role", "group");
      reviewActions.setAttribute("aria-label", "Record recall quality for " + item.title);
      [["Again", 1], ["Hard", 3], ["Good", 4], ["Easy", 5]].forEach(([label, quality]) => {
        const rating = element("button", "revision-rating-button", label);
        rating.type = "button";
        rating.addEventListener("click", () => updateItem(item.id, { reviewQuality: quality }));
        reviewActions.append(rating);
      });
      card.append(practiceActions, reviewActions);

      if (item.problemUrl) {
        const link = element("a", "revision-problem-link", "Open problem ↗");
        link.href = item.problemUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.append(link);
      }
      if (item.notes) card.append(element("p", "revision-notes", item.notes));

      const footer = element("div", "revision-item-footer");
      footer.append(element("span", "", dateLabel(item.updatedAt)));
      const deleteButton = element("button", "revision-delete", "Delete");
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () => deleteItem(item.id));
      footer.append(deleteButton);
      card.append(footer);
      list.append(card);
    });
  }

  async function loadItems() {
    if (!savedUsername) {
      items = [];
      render();
      return;
    }
    try {
      const payload = await api("/api/revisions");
      items = Array.isArray(payload.revisions) ? payload.revisions : [];
      render();
    } catch (error) {
      message(error.message || "Unable to load your revision queue.", "error");
    }
  }

  async function updateItem(id, changes) {
    try {
      const payload = await api("/api/revisions/" + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes)
      });
      const index = items.findIndex((item) => item.id === id);
      if (index >= 0) items[index] = payload.revision;
      render();
      message(payload.message || "Revision updated.", "success");
      return true;
    } catch (error) {
      message(error.message || "Unable to update this revision.", "error");
      await loadItems();
      return false;
    }
  }

  async function deleteItem(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item || !window.confirm('Delete "' + item.title + '" from your revision queue?')) return;
    try {
      const payload = await api("/api/revisions/" + encodeURIComponent(id), { method: "DELETE" });
      if (activeTimer && activeTimer.id === id) {
        if (timerInterval) window.clearInterval(timerInterval);
        timerInterval = null;
        activeTimer = null;
      }
      items = items.filter((entry) => entry.id !== id);
      render();
      message(payload.message || "Revision deleted.", "success");
    } catch (error) {
      message(error.message || "Unable to delete this revision.", "error");
    }
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submitting) return;
      const data = Object.fromEntries(new FormData(form).entries());
      const button = form.querySelector('button[type="submit"]');
      const original = button.textContent;
      submitting = true;
      button.disabled = true;
      button.textContent = "Adding…";
      try {
        const payload = await api("/api/revisions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        });
        if (payload.revision) items.unshift(payload.revision);
        render();
        form.reset();
        message(payload.message || "Problem added to your revision queue.", "success");
      } catch (error) {
        message(error.message || "Unable to add this problem.", "error");
      } finally {
        submitting = false;
        button.disabled = false;
        button.textContent = original;
      }
    });
  }

  document.querySelectorAll("[data-revision-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.getAttribute("data-revision-filter") || "all";
      document.querySelectorAll("[data-revision-filter]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      render();
    });
  });

  document.addEventListener("leetmetric:workspace-ready", (event) => {
    const nextUsername = String(event.detail && event.detail.username || "").trim();
    if (nextUsername.toLowerCase() !== savedUsername.toLowerCase()) {
      if (timerInterval) window.clearInterval(timerInterval);
      timerInterval = null;
      activeTimer = null;
      savedUsername = nextUsername;
      items = [];
      render();
      if (savedUsername) loadItems();
    }
  });

  const extensionParams = new URLSearchParams(window.location.search);
  if (extensionParams.get("extension") === "1" && form) {
    const importedTitle = (extensionParams.get("title") || "").slice(0, 120);
    const importedUrl = extensionParams.get("problemUrl") || "";
    const importedDifficulty = extensionParams.get("difficulty") || "Medium";
    if (importedTitle) {
      form.elements.namedItem("title").value = importedTitle;
      form.elements.namedItem("problemUrl").value = importedUrl;
      form.elements.namedItem("difficulty").value = ["Easy", "Medium", "Hard"].includes(importedDifficulty)
        ? importedDifficulty : "Medium";
      const titleInput = form.elements.namedItem("title");
      titleInput.focus();
      message("Problem imported from LeetMetric Quick Capture. Review the details and add it to your private queue.", "success");
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    }
  }

  render();
})();