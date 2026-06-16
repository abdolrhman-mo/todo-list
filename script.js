/* =========================================================
   مهامي — قائمة مهام بسيطة
   تتخزن المهام في المتصفح (localStorage) فمش بتضيع.
   ========================================================= */

const STORAGE_KEY = "my-tasks-v1";

/** @typedef {{ id: string, text: string, done: boolean, createdAt: number }} Task */

/** @type {Task[]} */
let tasks = load();
let focusMode = false;

// ===== عناصر الصفحة =====
const els = {
  form: document.getElementById("addForm"),
  input: document.getElementById("taskInput"),
  list: document.getElementById("taskList"),
  empty: document.getElementById("emptyState"),
  progressFill: document.getElementById("progressFill"),
  progressText: document.getElementById("progressText"),
  remainingCount: document.getElementById("remainingCount"),
  focusToggle: document.getElementById("focusToggle"),
  focusView: document.getElementById("focusView"),
  focusText: document.getElementById("focusText"),
  focusDone: document.getElementById("focusDone"),
  focusHint: document.getElementById("focusHint"),
  doneSection: document.getElementById("doneSection"),
  doneToggle: document.getElementById("doneToggle"),
  doneList: document.getElementById("doneList"),
  doneCount: document.getElementById("doneCount"),
  clearDone: document.getElementById("clearDone"),
};

// =========================================================
//  التخزين
// =========================================================
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// =========================================================
//  أدوات مساعدة
// =========================================================
const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const activeTasks = () => tasks.filter((t) => !t.done);
const doneTasks = () => tasks.filter((t) => t.done);

// =========================================================
//  العمليات على المهام
// =========================================================
function addTask(text) {
  const clean = text.trim();
  if (!clean) return;
  tasks.push({ id: newId(), text: clean, done: false, createdAt: Date.now() });
  save();
  render();
}

function completeTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task || task.done) return;
  task.done = true;
  save();
  render();
}

function restoreTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = false;
  save();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  save();
  render();
}

function clearDone() {
  tasks = tasks.filter((t) => !t.done);
  save();
  render();
}

/**
 * بيعمل أنميشن للمهمة إنها تختفي قبل ما تتشال فعليًا من القائمة،
 * فتحس إنها "اختفت" والمهمة اللي بعدها ظهرت.
 */
function completeWithAnimation(id, rowEl) {
  if (rowEl) {
    rowEl.classList.add("task--leaving");
    setTimeout(() => completeTask(id), 250);
  } else {
    completeTask(id);
  }
}

// =========================================================
//  الرسم على الشاشة
// =========================================================
function render() {
  const active = activeTasks();
  const done = doneTasks();

  renderProgress(active.length, done.length);
  renderRemaining(active.length);

  // ===== وضع التركيز: مهمة واحدة بس =====
  if (focusMode) {
    els.list.hidden = true;
    els.empty.hidden = true;
    renderFocus(active);
  } else {
    els.focusView.hidden = true;
    renderList(active);
  }

  renderDoneSection(done);
}

function renderProgress(activeLen, doneLen) {
  const total = activeLen + doneLen;
  const pct = total === 0 ? 0 : Math.round((doneLen / total) * 100);
  els.progressFill.style.width = pct + "%";
  els.progressText.textContent = `${doneLen} من ${total}`;
}

function renderRemaining(activeLen) {
  const word =
    activeLen === 0 ? "مفيش مهام" :
    activeLen === 1 ? "مهمة واحدة متبقية" :
    activeLen === 2 ? "مهمتان متبقيتان" :
    activeLen <= 10 ? `${activeLen} مهام متبقية` :
    `${activeLen} مهمة متبقية`;
  els.remainingCount.textContent = word;
}

function renderList(active) {
  els.list.hidden = false;
  els.list.innerHTML = "";

  if (active.length === 0) {
    els.empty.hidden = false;
    return;
  }
  els.empty.hidden = true;

  active.forEach((task, index) => {
    els.list.appendChild(buildTaskRow(task, index === 0));
  });
}

/** بيبني صف مهمة واحدة. أول مهمة بتتعلّم كـ "التالية". */
function buildTaskRow(task, isNext) {
  const li = document.createElement("li");
  li.className = "task" + (isNext ? " task--next" : "");
  li.dataset.id = task.id;

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "task__check";
  check.setAttribute("aria-label", "علّم كمنجَزة");
  check.addEventListener("change", () => completeWithAnimation(task.id, li));

  const text = document.createElement("span");
  text.className = "task__text";
  text.textContent = task.text;

  const del = document.createElement("button");
  del.className = "task__delete";
  del.type = "button";
  del.innerHTML = "&times;";
  del.setAttribute("aria-label", "حذف");
  del.addEventListener("click", () => deleteTask(task.id));

  li.append(check, text);
  if (isNext) {
    const badge = document.createElement("span");
    badge.className = "task__badge";
    badge.textContent = "التالية";
    li.appendChild(badge);
  }
  li.appendChild(del);
  return li;
}

function renderFocus(active) {
  els.focusView.hidden = false;

  if (active.length === 0) {
    els.focusText.textContent = "🎉 خلّصت كل المهام!";
    els.focusDone.hidden = true;
    els.focusHint.textContent = "أضف مهمة جديدة عشان تبدأ من تاني.";
    return;
  }

  els.focusDone.hidden = false;
  els.focusText.textContent = active[0].text;
  const rest = active.length - 1;
  els.focusHint.textContent =
    rest === 0 ? "دي آخر مهمة 💪" : `فاضل بعدها ${rest} ${rest === 1 ? "مهمة" : "مهام"}`;
}

function renderDoneSection(done) {
  if (done.length === 0) {
    els.doneSection.hidden = true;
    return;
  }
  els.doneSection.hidden = false;
  els.doneCount.textContent = done.length;
  els.clearDone.hidden = els.doneList.hidden;

  els.doneList.innerHTML = "";
  // الأحدث إنجازًا الأول
  [...done].reverse().forEach((task) => {
    const li = document.createElement("li");
    li.className = "done-task";

    const text = document.createElement("span");
    text.className = "done-task__text";
    text.textContent = task.text;

    const restore = document.createElement("button");
    restore.className = "done-task__restore";
    restore.type = "button";
    restore.textContent = "↩ رجّعها";
    restore.addEventListener("click", () => restoreTask(task.id));

    li.append(text, restore);
    els.doneList.appendChild(li);
  });
}

// =========================================================
//  الأحداث
// =========================================================
els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  addTask(els.input.value);
  els.input.value = "";
  els.input.focus();
});

els.focusToggle.addEventListener("click", () => {
  focusMode = !focusMode;
  els.focusToggle.setAttribute("aria-pressed", String(focusMode));
  render();
});

els.focusDone.addEventListener("click", () => {
  const active = activeTasks();
  if (active.length) completeTask(active[0].id);
});

els.doneToggle.addEventListener("click", () => {
  const open = els.doneList.hidden;
  els.doneList.hidden = !open;
  els.clearDone.hidden = !open;
  els.doneToggle.setAttribute("aria-expanded", String(open));
});

els.clearDone.addEventListener("click", clearDone);

// أول رسمة
render();
