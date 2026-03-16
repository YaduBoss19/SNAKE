const { setDirection, startOrRestart, step, togglePause } = window.SnakeLogic;

const config = {
  rows: 20,
  cols: 20,
};

function lineX(x, y1, y2, gapY) {
  const out = [];
  for (let y = y1; y <= y2; y += 1) {
    if (gapY !== undefined && y === gapY) continue;
    out.push({ x, y });
  }
  return out;
}

function lineY(y, x1, x2, gapX) {
  const out = [];
  for (let x = x1; x <= x2; x += 1) {
    if (gapX !== undefined && x === gapX) continue;
    out.push({ x, y });
  }
  return out;
}

function rectOutline(left, top, right, bottom, gate) {
  return [
    ...lineY(top, left, right, gate?.top),
    ...lineY(bottom, left, right, gate?.bottom),
    ...lineX(left, top, bottom, gate?.left),
    ...lineX(right, top, bottom, gate?.right),
  ];
}

const layouts = {
  open() {
    return [];
  },
  twinPillars(rows, cols) {
    return [
      ...lineX(5, 2, rows - 3, Math.floor(rows / 2)),
      ...lineX(cols - 6, 2, rows - 3, Math.floor(rows / 2)),
    ];
  },
  centerCross(rows, cols) {
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    return [
      ...lineY(cy, 2, cols - 3, cx),
      ...lineX(cx, 2, rows - 3, cy),
    ];
  },
  gateRing(rows, cols) {
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    return rectOutline(3, 3, cols - 4, rows - 4, {
      top: cx,
      bottom: cx - 1,
      left: cy,
      right: cy - 1,
    });
  },
  splitRows(rows, cols) {
    return [
      ...lineY(5, 2, cols - 3, 3),
      ...lineY(10, 2, cols - 3, cols - 4),
      ...lineY(15, 2, cols - 3, 3),
    ];
  },
  splitCols(rows, cols) {
    return [
      ...lineX(5, 2, rows - 3, rows - 4),
      ...lineX(10, 2, rows - 3, 3),
      ...lineX(15, 2, rows - 3, rows - 4),
    ];
  },
  zigzag(rows, cols) {
    const out = [];
    for (let y = 3; y <= rows - 4; y += 4) {
      if ((y / 4) % 2 === 0) {
        out.push(...lineY(y, 2, cols - 6, 3));
      } else {
        out.push(...lineY(y, 5, cols - 3, cols - 4));
      }
    }
    return out;
  },
  doubleBox(rows, cols) {
    return [
      ...rectOutline(2, 2, cols - 3, rows - 3, {
        top: Math.floor(cols / 2),
        bottom: Math.floor(cols / 2),
      }),
      ...rectOutline(6, 6, cols - 7, rows - 7, {
        left: Math.floor(rows / 2),
        right: Math.floor(rows / 2),
      }),
    ];
  },
  corridors(rows, cols) {
    return [
      ...lineY(4, 2, cols - 8, 3),
      ...lineY(8, 6, cols - 3, cols - 4),
      ...lineY(12, 2, cols - 8, 3),
      ...lineY(16, 6, cols - 3, cols - 4),
    ];
  },
  pinwheel(rows, cols) {
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    return [
      ...lineY(cy - 4, cx, cols - 3, cols - 5),
      ...lineX(cx + 4, 2, cy, 4),
      ...lineY(cy + 4, 2, cx, 4),
      ...lineX(cx - 4, cy, rows - 3, rows - 5),
    ];
  },
  spiral(rows, cols) {
    return [
      ...rectOutline(2, 2, cols - 3, rows - 3, { top: 4 }),
      ...rectOutline(5, 5, cols - 6, rows - 6, { right: 8 }),
      ...rectOutline(8, 8, cols - 9, rows - 9, { bottom: 11 }),
    ];
  },
  fortress(rows, cols) {
    return [
      ...rectOutline(2, 2, cols - 3, rows - 3, {
        top: Math.floor(cols / 2),
        bottom: Math.floor(cols / 2),
      }),
      ...lineX(Math.floor(cols / 2) - 4, 5, rows - 6, Math.floor(rows / 2)),
      ...lineX(Math.floor(cols / 2) + 4, 5, rows - 6, Math.floor(rows / 2)),
      ...lineY(Math.floor(rows / 2), 5, cols - 6, Math.floor(cols / 2)),
    ];
  },
};

const missions = [
  { name: "Boot Sequence", objective: "Eat 4 food to calibrate controls.", goal: 4, baseTickMs: 150, layout: "open" },
  { name: "Twin Reactors", objective: "Navigate between reactor pillars and eat 5 food.", goal: 5, baseTickMs: 142, layout: "twinPillars" },
  { name: "Core Intersection", objective: "Cross the core lanes and collect 6 food.", goal: 6, baseTickMs: 136, layout: "centerCross" },
  { name: "Gate Protocol", objective: "Use ring gates smartly. Collect 6 food.", goal: 6, baseTickMs: 130, layout: "gateRing" },
  { name: "Row Lockdown", objective: "Thread the horizontal checkpoints. Collect 7 food.", goal: 7, baseTickMs: 124, layout: "splitRows" },
  { name: "Column Lockdown", objective: "Thread the vertical checkpoints. Collect 7 food.", goal: 7, baseTickMs: 118, layout: "splitCols" },
  { name: "Zigzag Relay", objective: "Follow the zigzag corridors for 8 food.", goal: 8, baseTickMs: 112, layout: "zigzag" },
  { name: "Twin Vault", objective: "Outer and inner rings active. Collect 8 food.", goal: 8, baseTickMs: 106, layout: "doubleBox" },
  { name: "Corridor Rush", objective: "Fast lane switching. Collect 9 food.", goal: 9, baseTickMs: 100, layout: "corridors" },
  { name: "Pinwheel Node", objective: "Four-arm trap field. Collect 9 food.", goal: 9, baseTickMs: 95, layout: "pinwheel" },
  { name: "Spiral Grid", objective: "Tight turns only. Collect 10 food.", goal: 10, baseTickMs: 90, layout: "spiral" },
  { name: "Fortress Final", objective: "Final mission. Collect 12 food and clear campaign.", goal: 12, baseTickMs: 84, layout: "fortress" },
];

const STORAGE_KEY = "snake.bestScore";

const appRootEl = document.getElementById("appRoot");
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const levelEl = document.getElementById("level");
const levelGoalEl = document.getElementById("levelGoal");
const statusEl = document.getElementById("status");
const missionTitleEl = document.getElementById("missionTitle");
const missionObjectiveEl = document.getElementById("missionObjective");
const missionListEl = document.getElementById("missionList");
const missionProgressFillEl = document.getElementById("missionProgressFill");
const eventTextEl = document.getElementById("eventText");
const headerMissionNameEl = document.getElementById("headerMissionName");
const headerPrevMissionBtn = document.getElementById("headerPrevMission");
const headerNextMissionBtn = document.getElementById("headerNextMission");
const headerStartSelectedBtn = document.getElementById("headerStartSelected");
const startRestartBtn = document.getElementById("startRestart");
const pauseResumeBtn = document.getElementById("pauseResume");
const wrapToggleEl = document.getElementById("wrapToggle");
const mobileModeToggleEl = document.getElementById("mobileModeToggle");

if (!ctx) {
  statusEl.textContent = "Canvas not supported in this browser.";
} else {
  let state = startOrRestart(config);
  let timerId = null;
  let countdownTimerId = null;
  let bestScore = loadBestScore();
  let missionIndex = 0;
  let selectedMission = 0;
  let missionStartScore = 0;
  let campaignComplete = false;
  let missionNotice = "";
  let countdownValue = 0;
  let countdownLabel = "";
  let obstacles = [];
  let eventTimer = null;

  const cellW = canvas.width / config.cols;
  const cellH = canvas.height / config.rows;
  const safeZone = buildSafeZone();

  function loadBestScore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(score) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(score));
    } catch {
      // Ignore storage errors.
    }
  }

  function clampMissionIndex(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(missions.length - 1, value));
  }

  function selectedMissionIndex() {
    return clampMissionIndex(selectedMission);
  }

  function currentMission() {
    return missions[missionIndex];
  }

  function isCountingDown() {
    return countdownValue > 0;
  }

  function missionProgress() {
    return state.score - missionStartScore;
  }

  function buildSafeZone() {
    const safe = new Set();
    const cx = Math.floor(config.cols / 2);
    const cy = Math.floor(config.rows / 2);

    for (let x = cx - 3; x <= cx + 1; x += 1) {
      for (let y = cy - 1; y <= cy + 1; y += 1) {
        safe.add(`${x},${y}`);
      }
    }

    return safe;
  }

  function buildObstaclesForMission(index) {
    const mission = missions[index];
    const generator = layouts[mission.layout] || layouts.open;
    const generated = generator(config.rows, config.cols);
    const unique = new Set();
    const filtered = [];

    generated.forEach((cell) => {
      if (cell.x < 0 || cell.y < 0 || cell.x >= config.cols || cell.y >= config.rows) {
        return;
      }

      const key = `${cell.x},${cell.y}`;
      if (safeZone.has(key) || unique.has(key)) {
        return;
      }

      unique.add(key);
      filtered.push(cell);
    });

    return filtered;
  }

  function currentTickMs() {
    const extraSpeed = Math.floor(missionProgress() / 3) * 4;
    return Math.max(62, currentMission().baseTickMs - extraSpeed);
  }

  function statusText(currentState) {
    if (missionNotice) return missionNotice;
    if (isCountingDown()) return `${countdownLabel} in ${countdownValue}`;
    if (campaignComplete) return "Campaign complete. Select mission and start again.";

    const mode = wrapToggleEl.checked ? "Wrap" : "Classic";
    if (currentState.status === "ready") return `Ready | ${mode}`;
    if (currentState.status === "paused") return `Paused | ${mode}`;
    if (currentState.status === "gameover") return "Mission failed. Press Enter to restart selected mission.";

    const speed = Math.round(1000 / currentTickMs());
    return `Running | ${currentMission().name} | ${mode} | ${speed} t/s`;
  }

  function drawBoardBackground() {
    const t = Date.now() * 0.0012;
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, `hsl(${220 + Math.sin(t) * 10} 70% 8%)`);
    gradient.addColorStop(1, `hsl(${242 + Math.cos(t * 0.8) * 10} 70% 14%)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawGrid() {
    const alpha = 0.2 + (Math.sin(Date.now() * 0.002) + 1) * 0.08;
    ctx.strokeStyle = `rgba(94, 163, 255, ${alpha})`;
    ctx.lineWidth = 1;

    for (let x = 0; x <= config.cols; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * cellW, 0);
      ctx.lineTo(x * cellW, canvas.height);
      ctx.stroke();
    }

    for (let y = 0; y <= config.rows; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellH);
      ctx.lineTo(canvas.width, y * cellH);
      ctx.stroke();
    }
  }

  function drawCell(cell, color, borderColor) {
    const x = cell.x * cellW + 1;
    const y = cell.y * cellH + 1;
    const w = cellW - 2;
    const h = cellH - 2;

    ctx.fillStyle = color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function showEvent(text) {
    if (!eventTextEl) {
      return;
    }

    eventTextEl.textContent = text;
    eventTextEl.classList.add("active");
    if (eventTimer !== null) {
      window.clearTimeout(eventTimer);
    }
    eventTimer = window.setTimeout(() => {
      eventTextEl.classList.remove("active");
    }, 900);
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = "rgba(2, 8, 20, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e8f1ff";
    ctx.font = "700 34px Segoe UI";
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 8);

    ctx.fillStyle = "#9fc2ff";
    ctx.font = "600 15px Segoe UI";
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 24);
  }

  function renderMissionList() {
    missionListEl.innerHTML = "";

    missions.forEach((mission, index) => {
      const li = document.createElement("li");
      li.textContent = `${index + 1}. ${mission.name}`;

      if (index < missionIndex || campaignComplete) {
        li.className = "done";
      }

      if (index === missionIndex && !campaignComplete) {
        li.className = "active";
      }

      missionListEl.appendChild(li);
    });
  }

  function updateSelectionUI() {
    const mission = missions[selectedMissionIndex()];
    headerMissionNameEl.textContent = `Mission ${selectedMissionIndex() + 1}: ${mission.name}`;
  }

  function shiftSelectedMission(delta) {
    const total = missions.length;
    selectedMission = (selectedMission + delta + total) % total;
    updateSelectionUI();
    previewSelectedMission();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBoardBackground();
    drawGrid();

    obstacles.forEach((cell) => drawCell(cell, "#5b2d91", "#d8b6ff"));

    if (state.food) {
      drawCell(state.food, "#ff7a00", "#fff2cc");
    }

    state.snake.forEach((segment, index) => {
      drawCell(segment, index === 0 ? "#67ff56" : "#2df3a2", "#d9ffe8");
    });

    if (state.score > bestScore) {
      bestScore = state.score;
      saveBestScore(bestScore);
    }

    const mission = currentMission();
    const progress = Math.min(missionProgress(), mission.goal);

    scoreEl.textContent = String(state.score);
    bestScoreEl.textContent = String(bestScore);
    levelEl.textContent = `${missionIndex + 1}/${missions.length}`;
    levelGoalEl.textContent = `${progress}/${mission.goal}`;
    missionProgressFillEl.style.width = `${(progress / mission.goal) * 100}%`;
    missionTitleEl.textContent = `Mission ${missionIndex + 1}: ${mission.name}`;
    missionObjectiveEl.textContent = mission.objective;
    statusEl.textContent = statusText(state);
    pauseResumeBtn.textContent = state.status === "paused" ? "Resume" : "Pause";

    renderMissionList();

    if (isCountingDown()) {
      drawOverlay(String(countdownValue), countdownLabel);
    } else if (campaignComplete) {
      drawOverlay("Campaign Complete", "Select any mission and press Start Selected");
    } else if (state.status === "paused") {
      drawOverlay("Paused", "Press Space or Pause button to continue");
    } else if (state.status === "gameover") {
      drawOverlay("Mission Failed", "Press Enter to restart selected mission");
    }
  }

  function stopLoop() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function clearCountdown() {
    if (countdownTimerId !== null) {
      window.clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
    countdownValue = 0;
    countdownLabel = "";
  }

  function runCountdown(label) {
    clearCountdown();
    countdownLabel = label;
    countdownValue = 3;
    render();

    countdownTimerId = window.setInterval(() => {
      countdownValue -= 1;
      if (countdownValue <= 0) {
        clearCountdown();
      }
      render();
    }, 700);
  }

  function resetForMission(preserveScore, readyMode = false) {
    const previousScore = preserveScore ? state.score : 0;
    obstacles = buildObstaclesForMission(missionIndex);
    state = startOrRestart(config, Math.random, { blockedCells: obstacles });
    state = {
      ...state,
      score: previousScore,
      status: readyMode ? "ready" : "running",
    };
  }

  function previewSelectedMission() {
    stopLoop();
    clearCountdown();
    missionIndex = selectedMissionIndex();
    missionStartScore = 0;
    campaignComplete = false;
    missionNotice = "";
    resetForMission(false, true);
    showEvent("Mission loaded");
    render();
  }

  function completeMissionIfNeeded() {
    if (state.status !== "running" || campaignComplete || isCountingDown()) {
      return;
    }

    if (missionProgress() < currentMission().goal) {
      return;
    }

    if (missionIndex === missions.length - 1) {
      campaignComplete = true;
      state = { ...state, status: "gameover" };
      showEvent("Campaign complete");
      return;
    }

    const finished = missionIndex + 1;
    missionIndex += 1;
    selectedMission = missionIndex;
    missionStartScore = state.score;
    missionNotice = `Mission ${finished} complete. Mission ${missionIndex + 1} online.`;
    showEvent(`Mission ${finished} complete`);
    updateSelectionUI();

    resetForMission(true, false);
    runCountdown(`Mission ${missionIndex + 1}`);

    window.setTimeout(() => {
      missionNotice = "";
      render();
    }, 1400);
  }

  function scheduleNextTick() {
    stopLoop();

    timerId = window.setTimeout(() => {
      const previousScore = state.score;
      if (state.status === "running" && !campaignComplete && !isCountingDown()) {
        state = step(state, Math.random, {
          wrapAround: wrapToggleEl.checked,
          blockedCells: obstacles,
        });
        if (state.score > previousScore) {
          showEvent("Food secured +1");
        }
        completeMissionIfNeeded();
      }

      render();
      scheduleNextTick();
    }, currentTickMs());
  }

  function startCampaign(startFrom = selectedMissionIndex()) {
    clearCountdown();
    missionIndex = clampMissionIndex(startFrom);
    selectedMission = missionIndex;
    missionStartScore = 0;
    campaignComplete = false;
    missionNotice = "";

    updateSelectionUI();
    resetForMission(false, false);
    showEvent(`Mission ${missionIndex + 1} started`);
    runCountdown(`Mission ${missionIndex + 1}`);
    render();
    scheduleNextTick();
  }

  function applyDirection(direction) {
    if (isCountingDown() || campaignComplete || state.status === "gameover" || state.status === "ready") {
      return;
    }

    state = setDirection(state, direction);
  }

  function pauseOrResume() {
    if (campaignComplete || isCountingDown() || state.status === "gameover" || state.status === "ready") {
      return;
    }

    state = togglePause(state);
    render();
  }

  function applyMobileMode() {
    appRootEl.classList.toggle("mobile-mode", mobileModeToggleEl.checked);
  }

  const keyToDirection = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    a: "left",
    s: "down",
    d: "right",
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (key === "enter") {
      event.preventDefault();
      startCampaign(selectedMissionIndex());
      return;
    }

    if (key === " ") {
      event.preventDefault();
      pauseOrResume();
      return;
    }

    const dir = keyToDirection[key];
    if (!dir) {
      return;
    }

    event.preventDefault();
    applyDirection(dir);
  });

  let swipeStart = null;

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") {
      return;
    }

    swipeStart = { x: event.clientX, y: event.clientY };
  });

  canvas.addEventListener("pointerup", (event) => {
    if (!swipeStart) {
      return;
    }

    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;

    const threshold = 18;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      applyDirection(dx > 0 ? "right" : "left");
      return;
    }

    applyDirection(dy > 0 ? "down" : "up");
  });

  canvas.addEventListener("pointercancel", () => {
    swipeStart = null;
  });

  headerPrevMissionBtn.addEventListener("click", () => shiftSelectedMission(-1));
  headerNextMissionBtn.addEventListener("click", () => shiftSelectedMission(1));
  headerStartSelectedBtn.addEventListener("click", () => startCampaign(selectedMissionIndex()));
  startRestartBtn.addEventListener("click", () => startCampaign(selectedMissionIndex()));
  pauseResumeBtn.addEventListener("click", pauseOrResume);
  wrapToggleEl.addEventListener("change", render);
  mobileModeToggleEl.addEventListener("change", applyMobileMode);

  document.querySelectorAll("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      applyDirection(button.getAttribute("data-dir"));
    });
  });

  updateSelectionUI();
  applyMobileMode();
  previewSelectedMission();
}
