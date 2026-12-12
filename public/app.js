const HISTORY_KEY = "cheatsheet-history-v1";

const form = document.getElementById("upload-form");
const input = document.getElementById("document");
const fileLabel = document.getElementById("file-label");
const statusNode = document.getElementById("status");
const uploadView = document.getElementById("upload-view");
const resultView = document.getElementById("result-view");
const titleNode = document.getElementById("result-title");
const fileNode = document.getElementById("result-file");
const historyNode = document.getElementById("history-list");
const progressWrap = document.getElementById("progress-wrap");
const progressBar = document.getElementById("progress-bar");
const progressText = document.getElementById("progress-text");
const progressPercent = document.getElementById("progress-percent");
const newSheetButton = document.getElementById("new-sheet-btn");
const homeButton = document.getElementById("home-btn");
const copyButton = document.getElementById("copy-btn");
const downloadButton = document.getElementById("download-btn");
const generationOverlay = document.getElementById("generation-overlay");
const overlayBar = document.getElementById("overlay-bar");
const deleteOverlay = document.getElementById("delete-overlay");
const cancelDeleteButton = document.getElementById("cancel-delete-btn");
const confirmDeleteButton = document.getElementById("confirm-delete-btn");

const listTargets = {
  overview: document.getElementById("overview-list"),
  keyConcepts: document.getElementById("concepts-list"),
  detailedNotes: document.getElementById("detailed-notes-list"),
  mustRemember: document.getElementById("must-remember-list"),
  quickFlow: document.getElementById("quick-flow-list"),
  likelyQuestions: document.getElementById("questions-list"),
  readyAnswers: document.getElementById("ready-answers-list"),
  answerFrame: document.getElementById("answer-frame-list"),
  rawPreview: document.getElementById("preview-list"),
};

const keywordsNode = document.getElementById("keywords-list");

let currentEntry = null;
let pendingDeleteId = null;

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderList(target, items) {
  target.innerHTML = "";

  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    target.appendChild(li);
  }
}

function renderKeywords(items) {
  keywordsNode.innerHTML = "";

  for (const item of items) {
    const chip = document.createElement("span");
    chip.textContent = item;
    keywordsNode.appendChild(chip);
  }
}

function setProgress(percent, label) {
  progressWrap.classList.remove("hidden");
  progressBar.style.width = `${percent}%`;
  progressPercent.textContent = `${percent}%`;
  progressText.textContent = label;
}

function resetProgress() {
  progressWrap.classList.add("hidden");
  progressBar.style.width = "0%";
  progressPercent.textContent = "0%";
  progressText.textContent = "Uploading...";
}

function showGenerationOverlay() {
  generationOverlay.classList.remove("hidden");
  generationOverlay.setAttribute("aria-hidden", "false");
  overlayBar.style.width = "0%";

  requestAnimationFrame(() => {
    overlayBar.style.width = "100%";
  });
}

function hideGenerationOverlay() {
  generationOverlay.classList.add("hidden");
  generationOverlay.setAttribute("aria-hidden", "true");
  overlayBar.style.width = "0%";
}

function showDeleteOverlay(id) {
  pendingDeleteId = id;
  deleteOverlay.classList.remove("hidden");
  deleteOverlay.setAttribute("aria-hidden", "false");
}

function hideDeleteOverlay() {
  pendingDeleteId = null;
  deleteOverlay.classList.add("hidden");
  deleteOverlay.setAttribute("aria-hidden", "true");
}

function showUploadView() {
  resultView.classList.add("hidden");
  uploadView.classList.remove("hidden");
}

function showResultView() {
  uploadView.classList.add("hidden");
  resultView.classList.remove("hidden");
}

function buildPlainText(entry) {
  const { fileName, cheatsheet } = entry;
  const sections = [
    ["Overview", cheatsheet.overview],
    ["Core Keywords", cheatsheet.keywords],
    ["Key Concepts", cheatsheet.keyConcepts],
    ["Detailed Notes", cheatsheet.detailedNotes],
    ["Must Remember", cheatsheet.mustRemember],
    ["Quick Flow", cheatsheet.quickFlow],
    ["Likely Questions", cheatsheet.likelyQuestions],
    ["Ready-to-Write Answers", cheatsheet.readyAnswers],
    ["Answer Frame", cheatsheet.answerFrame],
  ];

  return [
    "Cheatsheet for Exam Ready Notes",
    `Source: ${fileName}`,
    "",
    ...sections.flatMap(([title, items]) => [
      `${title}:`,
      ...(items || []).map((item, index) => `${index + 1}. ${item}`),
      "",
    ]),
  ].join("\n");
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function renderHistory(activeId) {
  const entries = getHistory();

  if (entries.length === 0) {
    historyNode.innerHTML = '<p class="empty-note">Your previous cheatsheets will appear here.</p>';
    return;
  }

  historyNode.innerHTML = entries
    .map((entry) => {
      const activeClass = entry.id === activeId ? " active" : "";
      const title = entry.cheatsheet.title || "Cheatsheet for Exam Ready Notes";

      return `
        <div class="history-item${activeClass}" data-id="${entry.id}">
          <button class="history-open" type="button" data-open-id="${entry.id}">
            <span class="history-name">${escapeHtml(title)}</span>
            <span class="history-meta">${escapeHtml(entry.fileName)}</span>
          </button>
          <button class="history-delete" type="button" data-delete-id="${entry.id}" aria-label="Delete note">
            ×
          </button>
        </div>
      `;
    })
    .join("");
}

function renderResult(entry) {
  currentEntry = entry;
  titleNode.textContent = "Cheatsheet for Exam Ready Notes";
  fileNode.textContent = entry.fileName;
  renderKeywords(entry.cheatsheet.keywords || []);

  for (const [key, target] of Object.entries(listTargets)) {
    renderList(target, entry.cheatsheet[key] || []);
  }

  renderHistory(entry.id);
  showResultView();
}

function storeEntry(entry) {
  const entries = getHistory();
  const updated = [entry, ...entries].slice(0, 20);
  saveHistory(updated);
  renderHistory(entry.id);
}

function deleteEntry(id) {
  const remaining = getHistory().filter((entry) => entry.id !== id);
  saveHistory(remaining);

  if (currentEntry?.id === id) {
    currentEntry = null;
    if (remaining.length > 0) {
      renderResult(remaining[0]);
    } else {
      renderHistory(null);
      showUploadView();
    }
    return;
  }

  renderHistory(currentEntry?.id || null);
}

function createHistoryEntry(response) {
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    fileName: response.fileName,
    cheatsheet: response.cheatsheet,
  };
}

function uploadDocument(formData) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/cheatsheet");

    request.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      setProgress(percent, percent < 100 ? "Uploading file..." : "Upload complete. Generating notes...");
    });

    request.addEventListener("load", () => {
      try {
        const data = JSON.parse(request.responseText || "{}");
        if (request.status >= 200 && request.status < 300) {
          setProgress(100, "Cheatsheet ready.");
          resolve(data);
          return;
        }

        reject(new Error(data.error || "Something went wrong."));
      } catch {
        reject(new Error("Unable to read the server response."));
      }
    });

    request.addEventListener("error", () => {
      reject(new Error("Network error while uploading the file."));
    });

    request.send(formData);
  });
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function restoreLatest() {
  const entries = getHistory();
  if (entries.length > 0) {
    renderResult(entries[0]);
  } else {
    renderHistory(null);
    showUploadView();
  }
}

input.addEventListener("change", () => {
  const file = input.files?.[0];
  fileLabel.textContent = file ? `Selected: ${file.name}` : "Drop a `PDF` or `PPTX`, up to 20 MB.";
  statusNode.textContent = file ? "File selected and ready to upload." : "";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = input.files?.[0];
  if (!file) {
    statusNode.textContent = "Choose a PDF or PPTX file to continue.";
    return;
  }

  const formData = new FormData();
  formData.append("document", file);

  const button = form.querySelector("button");
  button.disabled = true;
  statusNode.textContent = "Uploading your file and generating notes...";
  setProgress(0, "Starting upload...");

  try {
    const response = await uploadDocument(formData);
    showGenerationOverlay();
    await wait(2000);
    const entry = createHistoryEntry(response);
    storeEntry(entry);
    renderResult(entry);
    statusNode.textContent = `Built notes from ${response.fileName}.`;
    input.value = "";
    fileLabel.textContent = "Drop a `PDF` or `PPTX`, up to 20 MB.";
  } catch (error) {
    statusNode.textContent =
      error instanceof Error ? error.message : "Unable to generate notes.";
  } finally {
    button.disabled = false;
    hideGenerationOverlay();
    setTimeout(resetProgress, 600);
  }
});

historyNode.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".history-delete");
  if (deleteButton) {
    showDeleteOverlay(deleteButton.dataset.deleteId);
    return;
  }

  const openButton = event.target.closest(".history-open");
  if (!openButton) return;

  const entry = getHistory().find((item) => item.id === openButton.dataset.openId);
  if (entry) {
    renderResult(entry);
  }
});

homeButton.addEventListener("click", showUploadView);
newSheetButton.addEventListener("click", showUploadView);

copyButton.addEventListener("click", async () => {
  if (!currentEntry) return;

  await navigator.clipboard.writeText(buildPlainText(currentEntry));
  copyButton.textContent = "Copied";
  setTimeout(() => {
    copyButton.textContent = "Copy";
  }, 1200);
});

downloadButton.addEventListener("click", () => {
  if (!currentEntry) return;

  const safeName = currentEntry.fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-");
  downloadTextFile(`${safeName || "cheatsheet"}-exam-notes.txt`, buildPlainText(currentEntry));
});

cancelDeleteButton.addEventListener("click", hideDeleteOverlay);

confirmDeleteButton.addEventListener("click", () => {
  if (pendingDeleteId) {
    deleteEntry(pendingDeleteId);
  }
  hideDeleteOverlay();
});

restoreLatest();
