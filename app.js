const STORAGE_KEY = "pomodoro.hourly.logs.v1";

const timerModeEl = document.getElementById("timerMode");
const timerDisplayEl = document.getElementById("timerDisplay");
const taskInputEl = document.getElementById("taskInput");
const saveNowBtn = document.getElementById("saveNowBtn");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const skipBtn = document.getElementById("skipBtn");
const applySettingBtn = document.getElementById("applySettingBtn");
const workMinEl = document.getElementById("workMin");
const breakMinEl = document.getElementById("breakMin");

const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const monthLabelEl = document.getElementById("monthLabel");
const weekdayRowEl = document.getElementById("weekdayRow");
const calendarGridEl = document.getElementById("calendarGrid");
const dayLogTitleEl = document.getElementById("dayLogTitle");
const dayLogListEl = document.getElementById("dayLogList");

const KOR_WEEK = ["일", "월", "화", "수", "목", "금", "토"];

let workSeconds = 25 * 60;
let breakSeconds = 5 * 60;
let mode = "work";
let leftSeconds = workSeconds;
let intervalId = null;

let logs = loadLogs();
let selectedDate = new Date();
let calendarMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

function loadLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLogs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatClock(sec) {
  const min = String(Math.floor(sec / 60)).padStart(2, "0");
  const rem = String(sec % 60).padStart(2, "0");
  return `${min}:${rem}`;
}

function nowStamp() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function getHour(date) {
  return date.getHours();
}

function ensureDay(dateKey) {
  if (!logs[dateKey]) {
    logs[dateKey] = Array.from({ length: 24 }, () => []);
  }
}

function addEntry(date, text, source) {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }

  const dateKey = formatDateKey(date);
  const hour = getHour(date);
  ensureDay(dateKey);
  logs[dateKey][hour].push({
    text: trimmed,
    at: nowStamp(),
    source,
  });
  saveLogs();
  renderCalendar();
  renderDayLog();
}

function setMode(nextMode) {
  mode = nextMode;
  timerModeEl.textContent = nextMode.toUpperCase();
  leftSeconds = nextMode === "work" ? workSeconds : breakSeconds;
  renderTimer();
}

function renderTimer() {
  timerDisplayEl.textContent = formatClock(leftSeconds);
}

function tick() {
  leftSeconds -= 1;
  if (leftSeconds <= 0) {
    completeSession();
    return;
  }
  renderTimer();
}

function startTimer() {
  if (intervalId) {
    return;
  }
  intervalId = setInterval(tick, 1000);
}

function stopTimer() {
  if (!intervalId) {
    return;
  }
  clearInterval(intervalId);
  intervalId = null;
}

function completeSession() {
  stopTimer();

  if (mode === "work") {
    addEntry(new Date(), taskInputEl.value, "pomodoro");
    setMode("break");
  } else {
    setMode("work");
  }
}

function resetTimer() {
  stopTimer();
  leftSeconds = mode === "work" ? workSeconds : breakSeconds;
  renderTimer();
}

function applySettings() {
  const workMin = Number(workMinEl.value);
  const breakMin = Number(breakMinEl.value);

  if (!Number.isFinite(workMin) || !Number.isFinite(breakMin) || workMin < 1 || breakMin < 1) {
    alert("유효한 분 단위를 입력해 주세요.");
    return;
  }

  workSeconds = Math.floor(workMin * 60);
  breakSeconds = Math.floor(breakMin * 60);
  resetTimer();
}

function renderWeekdays() {
  weekdayRowEl.innerHTML = "";
  for (const day of KOR_WEEK) {
    const el = document.createElement("div");
    el.className = "weekday";
    el.textContent = day;
    weekdayRowEl.appendChild(el);
  }
}

function hasAnyLog(date) {
  const key = formatDateKey(date);
  const day = logs[key];
  if (!day) {
    return false;
  }
  return day.some((slot) => slot.length > 0);
}

function sameDate(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function renderCalendar() {
  const y = calendarMonth.getFullYear();
  const m = calendarMonth.getMonth();
  monthLabelEl.textContent = `${y}년 ${m + 1}월`;

  calendarGridEl.innerHTML = "";

  const first = new Date(y, m, 1);
  const startOffset = first.getDay();
  const start = new Date(y, m, 1 - startOffset);

  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);

    const cell = document.createElement("button");
    cell.className = "day-cell";
    if (d.getMonth() !== m) cell.classList.add("outside");
    if (sameDate(d, selectedDate)) cell.classList.add("selected");

    const num = document.createElement("div");
    num.className = "date-num";
    num.textContent = String(d.getDate());
    cell.appendChild(num);

    if (hasAnyLog(d)) {
      const dot = document.createElement("div");
      dot.className = "dot";
      cell.appendChild(dot);
    }

    cell.addEventListener("click", () => {
      selectedDate = d;
      renderCalendar();
      renderDayLog();
    });

    calendarGridEl.appendChild(cell);
  }
}

function renderDayLog() {
  const key = formatDateKey(selectedDate);
  dayLogTitleEl.textContent = `${key} 시간 슬롯`;
  ensureDay(key);

  dayLogListEl.innerHTML = "";
  for (let hour = 0; hour < 24; hour += 1) {
    const row = document.createElement("div");
    row.className = "slot-row";

    const hourEl = document.createElement("div");
    hourEl.className = "slot-hour";
    hourEl.textContent = `${String(hour).padStart(2, "0")}:00`;
    row.appendChild(hourEl);

    const entries = logs[key][hour];
    if (!entries || entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "slot-empty";
      empty.textContent = "기록 없음";
      row.appendChild(empty);
    } else {
      for (const entry of entries) {
        const box = document.createElement("div");
        box.className = "slot-entry";
        box.innerHTML = `<small>${entry.at} · ${entry.source}</small><br>${escapeHtml(entry.text)}`;
        row.appendChild(box);
      }
    }

    dayLogListEl.appendChild(row);
  }
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", stopTimer);
resetBtn.addEventListener("click", resetTimer);
skipBtn.addEventListener("click", completeSession);
applySettingBtn.addEventListener("click", applySettings);
saveNowBtn.addEventListener("click", () => addEntry(new Date(), taskInputEl.value, "manual"));

prevMonthBtn.addEventListener("click", () => {
  calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
  renderCalendar();
});

renderWeekdays();
renderTimer();
renderCalendar();
renderDayLog();
