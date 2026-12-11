/* Three Card Draw — plain JS, no dependencies, no build step. */

const DECK = [
  { name: "The Fool", meaning: "A beginning taken on faith. Leap before the map is finished." },
  { name: "The Magician", meaning: "You already hold the tools. The question is whether you will use them." },
  { name: "The High Priestess", meaning: "Something is known but not yet spoken. Listen before you act." },
  { name: "The Empress", meaning: "Growth that needs tending, not forcing. Nurture what is already alive." },
  { name: "The Emperor", meaning: "Structure and boundaries. Decide what you will no longer tolerate." },
  { name: "The Hierophant", meaning: "Tradition offers a path. Learn the rules before you break them." },
  { name: "The Lovers", meaning: "A choice that defines you. Alignment matters more than ease." },
  { name: "The Chariot", meaning: "Momentum through will. Hold the reins and stop negotiating with yourself." },
  { name: "Strength", meaning: "Patience is the stronger move here. Gentleness is not weakness." },
  { name: "The Hermit", meaning: "Withdraw to see clearly. The answer is not in the crowd." },
  { name: "Wheel of Fortune", meaning: "The cycle turns without asking. Work with the change, not against it." },
  { name: "Justice", meaning: "Cause and consequence. Weigh honestly, including your own part." },
  { name: "The Hanged Man", meaning: "Suspension is the lesson. Change the angle rather than the situation." },
  { name: "Death", meaning: "An ending that clears ground. Let the old form go." },
  { name: "Temperance", meaning: "Blend, don't choose. The middle path is the work." },
  { name: "The Devil", meaning: "A bargain you keep renewing. Name the attachment and it loosens." },
  { name: "The Tower", meaning: "A structure fails so something honest can stand. Do not rebuild the same walls." },
  { name: "The Star", meaning: "Quiet repair after damage. Hope, but slowly and without spectacle." },
  { name: "The Moon", meaning: "Not everything visible is true. Move carefully through uncertainty." },
  { name: "The Sun", meaning: "Clarity and permission. Step into the open." },
  { name: "Judgement", meaning: "A summons to account for yourself. Answer it." },
  { name: "The World", meaning: "A cycle completes. Mark it before beginning the next." },
];

const POSITIONS = ["Past", "Present", "Future"];
const STORAGE_KEY = "tarot.readings.v1";
const HISTORY_LIMIT = 10;

const spreadEl = document.getElementById("spread");
const drawBtn = document.getElementById("draw");
const revealBtn = document.getElementById("reveal");
const readingEl = document.getElementById("reading");
const historyEl = document.getElementById("history");
const historyList = document.getElementById("history-list");
const clearBtn = document.getElementById("clear");

let current = null;
let revealed = new Set();

/* ---------- helpers ---------- */

function shuffle(cards) {
  const a = cards.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

/* ---------- draw ---------- */

function draw() {
  const picks = shuffle(DECK).slice(0, POSITIONS.length);
  current = picks.map((card, i) => ({ position: POSITIONS[i], name: card.name, meaning: card.meaning }));
  revealed = new Set();
  renderSpread();
  renderReading();
  saveReading(current);
}

function renderSpread() {
  spreadEl.innerHTML = "";
  revealBtn.hidden = false;

  current.forEach((card, i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "card";
    el.setAttribute("aria-label", `Card ${i + 1}, face down. Activate to reveal.`);
    el.innerHTML = `
      <span class="card-inner">
        <span class="card-face card-back" aria-hidden="true"><span class="sigil">&#10022;</span></span>
        <span class="card-face card-front">
          <span class="pos">${escapeHtml(card.position)}</span>
          <span class="name">${escapeHtml(card.name)}</span>
          <span class="meaning">${escapeHtml(card.meaning)}</span>
        </span>
      </span>`;
    el.addEventListener("click", () => revealCard(i, el));
    spreadEl.appendChild(el);
  });
}

function revealCard(index, el) {
  if (revealed.has(index)) return;
  revealed.add(index);
  el.classList.add("flipped");
  el.setAttribute("aria-label", `${current[index].position}: ${current[index].name}`);
  renderReading();
  if (revealed.size === current.length) revealBtn.hidden = true;
}

function revealAll() {
  const cards = spreadEl.querySelectorAll(".card");
  current.forEach((_, i) => {
    if (!revealed.has(i) && cards[i]) revealCard(i, cards[i]);
  });
}

/* ---------- reading ---------- */

function renderReading() {
  if (!current || revealed.size === 0) {
    readingEl.hidden = true;
    readingEl.innerHTML = "";
    return;
  }

  const items = current
    .map((card, i) => {
      if (!revealed.has(i)) return "";
      return `<li>
        <strong>${escapeHtml(card.position)}</strong>
        <span class="card-name">${escapeHtml(card.name)}</span>
        <div class="card-meaning">${escapeHtml(card.meaning)}</div>
      </li>`;
    })
    .join("");

  readingEl.innerHTML = `<ul class="reading-list">${items}</ul>`;
  readingEl.hidden = false;
}

/* ---------- history (localStorage) ---------- */

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReading(cards) {
  try {
    const history = loadHistory();
    history.unshift({ at: new Date().toISOString(), cards });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
  } catch {
    /* storage unavailable or full — the draw still works */
  }
  renderHistory();
}

function renderHistory() {
  const history = loadHistory();

  if (history.length === 0) {
    historyEl.hidden = true;
    historyList.innerHTML = "";
    return;
  }

  historyEl.hidden = false;
  historyList.innerHTML = history
    .map((entry) => {
      const when = new Date(entry.at);
      const label = Number.isNaN(when.getTime())
        ? ""
        : when.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const names = (entry.cards || []).map((c) => escapeHtml(c.name)).join(" &middot; ");
      return `<li><span>${names}</span><span class="when">${escapeHtml(label)}</span></li>`;
    })
    .join("");
}

function clearHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  renderHistory();
}

/* ---------- init ---------- */

drawBtn.addEventListener("click", draw);
revealBtn.addEventListener("click", revealAll);
clearBtn.addEventListener("click", clearHistory);

renderHistory();
