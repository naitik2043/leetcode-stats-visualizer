(() => {
  const form = document.getElementById("delete-account-form");
  const statusBox = document.getElementById("delete-account-status");
  const emailInput = document.getElementById("delete-account-email");
  if (!form || !statusBox || !emailInput) return;

  function show(message, kind) {
    statusBox.textContent = message;
    statusBox.className = "feature-status show" + (kind ? " " + kind : "");
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function responseError(response, fallback) {
    const payload = await response.json().catch(() => ({}));
    return new Error(payload.error || fallback);
  }

  async function fetchExport(url, fallback) {
    const response = await fetch(url, {
      credentials: "same-origin",
      headers: { Accept: "application/json, text/csv" }
    });
    if (!response.ok) throw await responseError(response, fallback);
    return response;
  }

  document.addEventListener("leetmetric:workspace-ready", (event) => {
    const email = String(event.detail && event.detail.email || "").trim();
    if (email && !emailInput.value) emailInput.value = email;
  });

  document.getElementById("export-account-data")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const status = document.getElementById("export-account-status");
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing JSON…";
    if (status) status.textContent = "Collecting your private account data securely…";
    try {
      const response = await fetchExport("/api/user/export", "Account JSON export could not be completed.");
      downloadBlob(await response.blob(), "leetmetric-account-export-" + new Date().toISOString().slice(0, 10) + ".json");
      if (status) status.textContent = "JSON export downloaded. Keep this file private because it contains personal workspace data.";
    } catch (error) {
      if (status) status.textContent = error.message || "Unable to export account data.";
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });

  document.getElementById("export-workspace-csv")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const status = document.getElementById("export-workspace-csv-status");
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing CSV…";
    if (status) status.textContent = "Preparing your private workspace records…";
    try {
      const response = await fetchExport("/api/user/export?format=csv", "Workspace CSV export could not be completed.");
      downloadBlob(await response.blob(), "leetmetric-workspace-export-" + new Date().toISOString().slice(0, 10) + ".csv");
      if (status) status.textContent = "Workspace CSV downloaded. Code Vault snippet contents are exported separately.";
    } catch (error) {
      if (status) status.textContent = error.message || "Unable to export the workspace CSV.";
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });

  let codeVaultCursor = "";
  let codeVaultPart = 0;
  let codeVaultComplete = false;
  let codeVaultEmpty = false;
  document.getElementById("export-code-vault-chunk")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const status = document.getElementById("export-code-vault-status");
    if (codeVaultComplete || codeVaultEmpty) {
      codeVaultCursor = "";
      codeVaultPart = 0;
      codeVaultComplete = false;
      codeVaultEmpty = false;
    }

    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing chunk…";
    if (status) status.textContent = "Fetching a bounded Code Vault export page…";
    try {
      const params = new URLSearchParams({ section: "codeVault", limit: "10" });
      if (codeVaultCursor) params.set("cursor", codeVaultCursor);
      const response = await fetchExport(
        "/api/user/export?" + params.toString(),
        "Code Vault chunk export could not be completed."
      );
      const payload = await response.json();
      if (payload.section !== "codeVault" || !Array.isArray(payload.items) ||
          !payload.pagination || typeof payload.pagination.hasMore !== "boolean") {
        throw new Error("The Code Vault export response was incomplete. Please retry this chunk.");
      }
      if (!payload.items.length && codeVaultPart === 0) {
        codeVaultEmpty = true;
        if (status) status.textContent = "Your Code Vault does not contain any snippets to export.";
        return;
      }
      if (payload.pagination.hasMore &&
          !/^[a-f0-9]{24}$/i.test(String(payload.pagination.nextCursor || ""))) {
        throw new Error("The Code Vault export returned an invalid continuation cursor.");
      }

      codeVaultPart += 1;
      const part = String(codeVaultPart).padStart(3, "0");
      downloadBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
        "leetmetric-code-vault-part-" + part + ".json"
      );
      codeVaultCursor = payload.pagination.hasMore ? payload.pagination.nextCursor : "";
      codeVaultComplete = payload.pagination.hasMore !== true;
      if (status) {
        status.textContent = codeVaultComplete
          ? "Part " + part + " downloaded. Your Code Vault export is complete."
          : "Part " + part + " downloaded. Click Download next Code Vault chunk to continue.";
      }
    } catch (error) {
      if (status) status.textContent = error.message || "Unable to export this Code Vault chunk.";
    } finally {
      button.disabled = false;
      button.textContent = codeVaultComplete || codeVaultEmpty
        ? "Restart Code Vault export ↧"
        : codeVaultPart > 0 ? "Download next Code Vault chunk ↧" : original;
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    if (values.confirmation !== "DELETE") {
      show('Type DELETE exactly in the confirmation field to continue.', "error");
      return;
    }
    const confirmed = window.confirm(
      "This permanently deletes your LeetMetric account, snapshots, goals, revisions, saved roadmaps, Code Vault snippets and integration tickets. This cannot be undone. Continue?"
    );
    if (!confirmed) return;

    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Deleting account…";
    try {
      const response = await fetch("/api/user/account", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(values)
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Account deletion could not be completed.");
      show((payload.message || "Your account has been deleted.") + (payload.verification ? " Remaining records: " + Object.entries(payload.verification).filter(([key, value]) => key !== "verified" && typeof value === "number").map(([key, value]) => key + "=" + value).join(", ") + "." : ""), "success");
      form.reset();
      window.setTimeout(() => window.location.replace("/"), 1200);
    } catch (error) {
      show(error.message || "Account deletion could not be completed.", "error");
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });
})();
