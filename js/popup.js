// Get DOM elements
const statusCheck = document.getElementById("status-check");
const statusLoading = document.getElementById("status-loading");
const statusError = document.getElementById("status-error");
const errorMessage = document.getElementById("error-message");
const btnOpenOptions = document.getElementById("btn-open-options");
const btnRetry = document.getElementById("btn-retry");
const addMode = document.getElementById("add-mode");
const inputTags = document.getElementById("input-tags");
const inputManualUrl = document.getElementById("input-manual-url");
const btnRemove = document.getElementById("btn-remove");
const btnLibraries = document.getElementById("btn-libraries");
const btnSave = document.getElementById("btn-save");
const btnSaveManual = document.getElementById("btn-save-manual");
const loading = document.getElementById("loading-sign");
const loadingManual = document.getElementById("loading-sign-manual");
const inputBoxManual = document.getElementById("input-box-manual");

function getTags() {
    return inputTags.value
        .toLowerCase()
        .replace(/\s+/g, " ")
        .split(/\s*,\s*/g)
        .filter(tag => tag.trim() !== "")
        .map(tag => ({ name: tag.trim() }));
}

async function showError(err) {
    if (err instanceof Error) err = err.message;
    try {
        const tabs = await browser.tabs.query({ currentWindow: true, active: true });
        if (tabs.length > 0) {
            await browser.tabs.sendMessage(tabs[0].id, { type: "show-error", message: err });
        }
    } catch (e) {
        // Content script blocked (e.g. X.com) — show error in popup instead
        showStatusError(err);
    }
}

function showStatusError(message, needsConfig = false) {
    addMode.style.display = 'none';
    statusCheck.style.display = 'block';
    statusLoading.style.display = 'none';
    statusError.style.display = 'block';
    errorMessage.textContent = message;
    btnOpenOptions.style.display = needsConfig ? 'inline-block' : 'none';
}

function showAddMode() {
    statusCheck.style.display = 'none';
    addMode.style.display = 'block';
    setTimeout(() => inputTags.focus(), 50);
}

// Save current page
btnSave.addEventListener("click", () => {
    const tags = getTags();
    btnSave.style.display = "none";
    loading.style.display = "block";

    browser.runtime.sendMessage({ type: "save-bookmark", tags })
        .catch(err => showError(err))
        .finally(() => window.close());
});

// Save on Enter key in tags field
inputTags.addEventListener("keyup", (e) => {
    if (e.keyCode === 13) {
        e.preventDefault();
        btnSave.click();
    }
});

// Save manual URL
btnSaveManual.addEventListener("click", () => {
    const url = inputManualUrl.value.trim();
    if (!url) return;

    const tags = getTags();
    btnSaveManual.style.display = "none";
    loadingManual.style.display = "block";

    browser.runtime.sendMessage({ type: "save-manual-bookmark", url, tags })
        .then(() => window.close())
        .catch(err => {
            btnSaveManual.style.display = "block";
            loadingManual.style.display = "none";
            showError(err);
        });
});

inputManualUrl.addEventListener("keyup", (e) => {
    if (e.keyCode === 13) {
        e.preventDefault();
        btnSaveManual.click();
    }
});

// Remove bookmark
btnRemove.addEventListener("click", () => {
    btnSave.style.display = "none";
    loading.style.display = "block";
    btnRemove.style.display = "none";

    browser.runtime.sendMessage({ type: "remove-bookmark" })
        .catch(err => showError(err))
        .finally(() => window.close());
});

// Open libraries
btnLibraries.addEventListener("click", () => {
    browser.runtime.sendMessage({ type: "open-libraries" })
        .finally(() => window.close());
});

// Status screen buttons
btnOpenOptions.addEventListener("click", () => {
    browser.runtime.openOptionsPage();
    window.close();
});

btnRetry.addEventListener("click", async () => {
    statusError.style.display = 'none';
    statusLoading.style.display = 'block';
    await initializeExtension();
});

// Initialize — skip health check for speed, just check config
async function initializeExtension() {
    try {
        const config = await browser.runtime.sendMessage({ type: "check-config" });

        if (!config.server || !config.token) {
            showStatusError("Extension not configured. Please open Settings to login.", true);
            return;
        }

        showAddMode();
    } catch (error) {
        showStatusError(`Initialization failed: ${error.message}`, true);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initializeExtension();
});
