const statsGrid = document.getElementById("stats-grid");
const gameLog = document.getElementById("game-log");
const choicesEl = document.getElementById("choices");
const sceneTitle = document.getElementById("scene-title");
const turnCount = document.getElementById("turn-count");
const phaseLabel = document.getElementById("phase-label");
const outcomeBanner = document.getElementById("outcome-banner");
const newGameBtn = document.getElementById("new-game-btn");

const STAT_LABELS = {
  integrity: "Bone Integrity",
  threat: "Threat",
  memory: "Memory",
};

const request = (url, options = {}) =>
  fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  }).then(async (response) => {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Request failed.");
    }
    return data;
  });

const renderStats = (stats = {}) => {
  statsGrid.innerHTML = Object.entries(stats)
    .map(
      ([key, value]) => `
        <div class="stat-row">
          <div class="stat-label">
            <span>${STAT_LABELS[key] || key}</span>
            <strong>${value}</strong>
          </div>
          <div class="stat-bar">
            <div class="stat-fill ${key}" style="width: ${value}%"></div>
          </div>
        </div>
      `
    )
    .join("");
};

const renderLog = (log = []) => {
  gameLog.innerHTML = log
    .map(
      (entry) =>
        `<div class="log-entry ${entry.type}">${escapeHtml(entry.text)}</div>`
    )
    .join("");

  gameLog.scrollTop = gameLog.scrollHeight;
};

const renderChoices = (scene, phase) => {
  if (!scene || phase !== "playing") {
    choicesEl.innerHTML = "";
    return;
  }

  choicesEl.innerHTML = scene.choices
    .map(
      (choice) => `
        <button class="btn btn-primary choice-btn" data-choice-id="${choice.id}">
          ${escapeHtml(choice.label)}
          ${choice.hint ? `<span class="choice-hint">${escapeHtml(choice.hint)}</span>` : ""}
        </button>
      `
    )
    .join("");

  choicesEl.querySelectorAll(".choice-btn").forEach((button) => {
    button.addEventListener("click", () => handleChoice(button.dataset.choiceId));
  });
};

const renderOutcome = (outcome) => {
  if (!outcome) {
    outcomeBanner.classList.add("hidden");
    outcomeBanner.textContent = "";
    outcomeBanner.classList.remove("defeat");
    return;
  }

  outcomeBanner.classList.remove("hidden");
  outcomeBanner.classList.toggle("defeat", outcome === "defeat");

  const labels = {
    victory: "Victory",
    awakening: "Awakening",
    defeat: "Defeat",
  };

  outcomeBanner.textContent = `Game Over — ${labels[outcome] || outcome}. Start a new run to test again.`;
};

const renderState = (state) => {
  sceneTitle.textContent = state.scene?.title || state.title || "Skeleton Plate";
  turnCount.textContent = state.turn ?? "-";
  phaseLabel.textContent = state.phase ?? "-";
  renderStats(state.stats);
  renderLog(state.log);
  renderChoices(state.scene, state.phase);
  renderOutcome(state.outcome);
};

const handleChoice = async (choiceId) => {
  try {
    const state = await request("/api/game/action", {
      method: "POST",
      body: JSON.stringify({ choiceId }),
    });
    renderState(state);
  } catch (error) {
    alert(error.message);
  }
};

const startNewGame = async () => {
  try {
    const state = await request("/api/game/new", { method: "POST" });
    renderState(state);
  } catch (error) {
    alert(error.message);
  }
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

newGameBtn.addEventListener("click", startNewGame);

request("/api/game/state")
  .then((state) => {
    if (state.status === "no_game") {
      return startNewGame();
    }
    renderState(state);
  })
  .catch(() => startNewGame());
