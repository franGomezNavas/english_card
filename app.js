// ===== Estado y almacenamiento =====
const KEY = "vocab-data-v1";
const SEED = {
  categories: [
    { id: "c1", name: "Comida" },
    { id: "c2", name: "Viajes" },
  ],
  words: [
    ["apple", "manzana", "c1", 1], ["bread", "pan", "c1", 1], ["to boil", "hervir", "c1", 2],
    ["seasoning", "condimento", "c1", 3], ["fork", "tenedor", "c1", 1],
    ["luggage", "equipaje", "c2", 2], ["boarding pass", "tarjeta de embarque", "c2", 2],
    ["to check in", "facturar / registrarse", "c2", 2], ["layover", "escala", "c2", 3],
    ["ticket", "billete", "c2", 1],
  ].map(([en, es, categoryId, level], i) => ({ id: "w" + i, en, es, categoryId, level, example: "", stats: { ok: 0, ko: 0 } })),
  scores: [],
};

let db = load();
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED); }
  catch { return structuredClone(SEED); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
const uid = () => Math.random().toString(36).slice(2, 10);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const catName = (id) => db.categories.find((c) => c.id === id)?.name ?? "—";
const LEVELS = { 1: "Fácil", 2: "Media", 3: "Difícil" };

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}

// ===== Navegación =====
document.querySelectorAll("nav button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + b.dataset.view));
    renderAll();
  })
);

// ===== Render =====
function fillCatSelect(sel, { all = false, random = false } = {}) {
  const prev = sel.value;
  let html = "";
  if (random) html += `<option value="__all">🎲 Aleatorio (todas)</option>`;
  else if (all) html += `<option value="__all">Todas las categorías</option>`;
  html += db.categories.map((c) => `<option value="${c.id}">${esc(c.name)} (${db.words.filter((w) => w.categoryId === c.id).length})</option>`).join("");
  sel.innerHTML = html;
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}

function renderAll() {
  $("#cat-list").innerHTML = db.categories.map((c) =>
    `<li>${esc(c.name)} <button data-del-cat="${c.id}" title="Borrar">✕</button></li>`).join("");
  fillCatSelect($("#w-cat"));
  fillCatSelect($("#filter-cat"), { all: true });
  fillCatSelect($("#fc-cat"), { random: true });
  fillCatSelect($("#g-cat"), { random: true });
  fillCatSelect($("#ai-cat"));
  renderWords();
  renderBest();
}

function renderWords() {
  const f = $("#filter-cat").value, q = $("#search").value.trim().toLowerCase();
  const list = db.words.filter((w) => (f === "__all" || !f || w.categoryId === f) &&
    (!q || w.en.toLowerCase().includes(q) || w.es.toLowerCase().includes(q)));
  $("#word-count").textContent = `(${list.length})`;
  $("#word-list").innerHTML = list.map((w) =>
    `<tr><td>${esc(w.en)}</td><td>${esc(w.es)}</td><td>${esc(catName(w.categoryId))}</td><td>${LEVELS[w.level] ?? ""}</td>
     <td><button data-del-word="${w.id}" title="Borrar">🗑</button></td></tr>`).join("") ||
    `<tr><td colspan="5" class="muted">No hay palabras todavía.</td></tr>`;
}

// ===== CRUD =====
$("#cat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#cat-name").value.trim();
  if (!name) return;
  if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) return toast("Esa categoría ya existe");
  const c = { id: uid(), name }; db.categories.push(c); save();
  $("#cat-name").value = ""; renderAll(); $("#w-cat").value = c.id; toast("Categoría creada");
});

$("#cat-list").addEventListener("click", (e) => {
  const id = e.target.dataset.delCat; if (!id) return;
  const n = db.words.filter((w) => w.categoryId === id).length;
  if (!confirm(`¿Borrar "${catName(id)}" y sus ${n} palabras?`)) return;
  db.categories = db.categories.filter((c) => c.id !== id);
  db.words = db.words.filter((w) => w.categoryId !== id);
  save(); renderAll();
});

function addWord({ en, es, categoryId, level = 2, example = "" }) {
  en = String(en ?? "").trim(); es = String(es ?? "").trim();
  if (!en || !es || !categoryId) return false;
  if (db.words.some((w) => w.categoryId === categoryId && w.en.toLowerCase() === en.toLowerCase())) return false;
  db.words.push({ id: uid(), en, es, categoryId, level: Number(level) || 2, example: String(example ?? ""), stats: { ok: 0, ko: 0 } });
  return true;
}

$("#word-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!db.categories.length) return toast("Crea primero una categoría");
  const ok = addWord({ en: $("#w-en").value, es: $("#w-es").value, categoryId: $("#w-cat").value, level: $("#w-level").value, example: $("#w-example").value });
  if (!ok) return toast("Palabra vacía o repetida");
  save(); ["#w-en", "#w-es", "#w-example"].forEach((s) => ($(s).value = "")); $("#w-en").focus();
  renderAll(); toast("Palabra añadida");
});

$("#bulk-add").addEventListener("click", () => {
  const cat = $("#w-cat").value; if (!cat) return toast("Crea primero una categoría");
  let n = 0;
  $("#bulk").value.split("\n").forEach((line) => {
    const [en, es] = line.split(/[;\t]|\s-\s/);
    if (addWord({ en, es, categoryId: cat, level: $("#w-level").value })) n++;
  });
  save(); $("#bulk").value = ""; renderAll(); toast(`${n} palabras añadidas`);
});

$("#word-list").addEventListener("click", (e) => {
  const id = e.target.dataset.delWord; if (!id) return;
  db.words = db.words.filter((w) => w.id !== id); save(); renderAll();
});
$("#filter-cat").addEventListener("change", renderWords);
$("#search").addEventListener("input", renderWords);

const wordsFor = (cat) => (cat === "__all" ? db.words : db.words.filter((w) => w.categoryId === cat));

// ===== Tarjetas =====
const fc = { list: [], i: 0, dir: "en" };
$("#fc-start").addEventListener("click", () => {
  fc.list = shuffle(wordsFor($("#fc-cat").value));
  if (!fc.list.length) return toast("No hay palabras en esa categoría");
  fc.i = 0; fc.dir = $("#fc-dir").value; $("#fc-area").classList.remove("hidden"); showCard();
});
function showCard() {
  const w = fc.list[fc.i], card = $("#fc-card");
  const wasFlipped = card.classList.contains("flipped");
  card.classList.remove("flipped");
  setTimeout(() => {
    $("#fc-front").textContent = fc.dir === "en" ? w.en : w.es;
    $("#fc-back").textContent = fc.dir === "en" ? w.es : w.en;
    $("#fc-example").textContent = w.example || "";
  }, wasFlipped ? 250 : 0);
  $("#fc-progress").textContent = `${fc.i + 1} / ${fc.list.length} · ${catName(w.categoryId)}`;
}
$("#fc-card").addEventListener("click", () => $("#fc-card").classList.toggle("flipped"));
const fcMove = (d) => { fc.i = (fc.i + d + fc.list.length) % fc.list.length; showCard(); };
$("#fc-next").addEventListener("click", () => fcMove(1));
$("#fc-prev").addEventListener("click", () => fcMove(-1));
function fcMark(ok) {
  const w = fc.list[fc.i]; w.stats[ok ? "ok" : "ko"]++; save();
  if (!ok) fc.list.push(w); // repetir al final las que fallas
  fcMove(1);
}
$("#fc-right").addEventListener("click", () => fcMark(true));
$("#fc-wrong").addEventListener("click", () => fcMark(false));
document.addEventListener("keydown", (e) => {
  if (!$("#view-cards").classList.contains("active") || $("#fc-area").classList.contains("hidden")) return;
  if (e.key === " ") { e.preventDefault(); $("#fc-card").classList.toggle("flipped"); }
  if (e.key === "ArrowRight") fcMove(1);
  if (e.key === "ArrowLeft") fcMove(-1);
});

// ===== Juego =====
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(to|the|a|an|el|la|los|las|un|una)\s+/, "").replace(/[^\p{L}\p{N} ]/gu, "").trim();
function isCorrect(answer, expected) {
  const a = norm(answer);
  return !!a && expected.split(/[\/,;]/).some((opt) => norm(opt) === a);
}
const MODES = {
  card: { name: "Tarjeta", pts: 5, hint: "Piensa la respuesta, gira la tarjeta y di con sinceridad si la sabías." },
  options: { name: "4 opciones", pts: 10, hint: "Elige la traducción correcta entre 4. En difícil, las opciones se parecen más." },
  letters: { name: "Ordenar letras", pts: 15, hint: "Toca las letras en orden para formar la palabra. En difícil hay letras trampa." },
  write: { name: "Escribir", pts: 20, hint: "Escribe la traducción. No importan los acentos ni el «to» de los verbos." },
};
const DIFF = { easy: { name: "Fácil", time: 0, mult: 1 }, medium: { name: "Media", time: 20, mult: 1.5 }, hard: { name: "Difícil", time: 10, mult: 2 } };
let gMode = localStorage.getItem("vocab-mode") || "card";
function setMode(m) {
  gMode = m; localStorage.setItem("vocab-mode", m);
  document.querySelectorAll("#g-mode button").forEach((b) => b.classList.toggle("active", b.dataset.mode === m));
  $("#g-hint").textContent = MODES[m].hint;
}
$("#g-mode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setMode(b.dataset.mode); });
setMode(gMode);

const g = { qs: [], i: 0, score: 0, hits: 0, timer: null, diff: "easy", cat: "", locked: false, built: [] };
const firstOpt = (s) => s.split(/[\/,;]/)[0].trim();
const show = (id, on) => $(id).classList.toggle("hidden", !on);

$("#g-start").addEventListener("click", () => {
  const cat = $("#g-cat").value, pool = wordsFor(cat), diff = $("#g-diff").value;
  if (pool.length < (gMode === "options" ? 4 : 1)) return toast(gMode === "options" ? "Necesitas al menos 4 palabras en la categoría" : "No hay palabras");
  let sorted = shuffle(pool);
  if (diff === "hard") sorted.sort((a, b) => (b.level + b.stats.ko - b.stats.ok * 0.5) - (a.level + a.stats.ko - a.stats.ok * 0.5));
  const n = Number($("#g-num").value) || pool.length, dirSel = $("#g-dir").value;
  g.qs = shuffle(sorted.slice(0, n)).map((w) => ({ w, dir: dirSel === "mix" ? (Math.random() < 0.5 ? "en" : "es") : dirSel }));
  Object.assign(g, { diff, cat, pool, mode: gMode });
  startRound();
});
function startRound() {
  Object.assign(g, { i: 0, score: 0, hits: 0, missed: [] });
  show("#game-setup", false); show("#game-result", false); show("#game-area", true); show("#g-best-panel", false);
  scrollTo(0, 0); nextQ();
}
$("#g-quit").addEventListener("click", () => {
  if (!confirm("¿Salir de la partida?")) return;
  clearInterval(g.timer); show("#game-area", false); show("#game-setup", true); show("#g-best-panel", true);
});

function nextQ() {
  clearInterval(g.timer); g.locked = false;
  if (g.i >= g.qs.length) return endGame();
  const { w, dir } = g.qs[g.i];
  const q = dir === "en" ? w.en : w.es, answer = dir === "en" ? w.es : w.en;
  $("#g-progress").textContent = `${g.i + 1}/${g.qs.length}`;
  $("#g-score").textContent = `⭐ ${g.score}`;
  $("#g-bar").style.width = `${(g.i / g.qs.length) * 100}%`;
  $("#g-feedback").textContent = ""; $("#g-timer").textContent = "";
  $("#g-question").textContent = q;
  show("#g-question", g.mode !== "card");
  show("#g-card-mode", g.mode === "card"); show("#g-letters-mode", g.mode === "letters"); show("#g-type", g.mode === "write");
  $("#g-options").innerHTML = "";

  if (g.mode === "card") {
    const card = $("#g-card"); card.classList.remove("flipped"); show("#g-card-btns", false);
    $("#g-card-front").textContent = q;
    setTimeout(() => { $("#g-card-back").textContent = answer; $("#g-card-example").textContent = w.example || ""; }, 250);
  } else if (g.mode === "options") {
    let cands = g.pool.filter((x) => x.id !== w.id);
    if (g.diff === "hard") { // distractores parecidos: misma categoría y longitud similar
      const len = answer.length;
      cands = shuffle(cands).sort((a, b) => (a.categoryId !== w.categoryId) - (b.categoryId !== w.categoryId) ||
        Math.abs((dir === "en" ? a.es : a.en).length - len) - Math.abs((dir === "en" ? b.es : b.en).length - len));
    } else cands = shuffle(cands);
    const others = cands.slice(0, 3).map((x) => (dir === "en" ? x.es : x.en));
    $("#g-options").innerHTML = shuffle([answer, ...others]).map((o) => `<button>${esc(o)}</button>`).join("");
  } else if (g.mode === "letters") {
    g.target = firstOpt(answer);
    const letters = [...g.target.replace(/\s/g, "")];
    if (g.diff === "hard") { const abc = "abcdefghilmnoprstu"; for (let k = 0; k < 3; k++) letters.push(abc[Math.floor(Math.random() * abc.length)]); }
    let tiles = shuffle(letters);
    if (tiles.join("") === letters.join("") && tiles.length > 1) tiles = tiles.reverse();
    g.tiles = tiles.map((ch, id) => ({ ch, id, used: false })); g.built = [];
    renderLetters();
  } else {
    $("#g-answer").value = ""; setTimeout(() => $("#g-answer").focus(), 50);
  }

  const t0 = DIFF[g.diff].time;
  if (t0 && g.mode !== "card") {
    let t = t0; $("#g-timer").textContent = `⏱ ${t}`;
    g.timer = setInterval(() => { t--; $("#g-timer").textContent = `⏱ ${t}`; if (t <= 0) answerQ(null); }, 1000);
  }
  g.start = Date.now();
}

// --- Ordenar letras ---
function renderLetters() {
  // Muestra huecos respetando los espacios de la respuesta
  let k = 0;
  $("#g-built").innerHTML = [...g.target].map((c) => {
    if (/\s/.test(c)) return `<span class="gap"></span>`;
    const t = g.built[k++]; return `<span class="slot ${t ? "filled" : ""}">${t ? esc(t.ch) : ""}</span>`;
  }).join("");
  $("#g-tiles").innerHTML = g.tiles.map((t) => `<button class="tile" data-id="${t.id}" ${t.used ? "disabled" : ""}>${esc(t.ch)}</button>`).join("");
}
$("#g-tiles").addEventListener("click", (e) => {
  const b = e.target.closest(".tile"); if (!b || g.locked) return;
  const t = g.tiles[b.dataset.id]; t.used = true; g.built.push(t); renderLetters();
  const need = g.target.replace(/\s/g, "").length;
  if (g.built.length === need) {
    const word = g.built.map((x) => x.ch).join("");
    answerQ(word.toLowerCase() === g.target.replace(/\s/g, "").toLowerCase() ? g.target : word);
  }
});
$("#g-undo").addEventListener("click", () => { if (g.locked) return; const t = g.built.pop(); if (t) { t.used = false; renderLetters(); } });
$("#g-clear").addEventListener("click", () => { if (g.locked) return; g.built.forEach((t) => (t.used = false)); g.built = []; renderLetters(); });

// --- Tarjeta ---
$("#g-card").addEventListener("click", () => {
  if (g.locked) return;
  $("#g-card").classList.add("flipped"); show("#g-card-btns", true);
});
$("#g-card-ok").addEventListener("click", () => answerQ(true));
$("#g-card-ko").addEventListener("click", () => answerQ(false));

function answerQ(given, btn) {
  if (g.locked) return; g.locked = true; clearInterval(g.timer);
  const { w, dir } = g.qs[g.i];
  const expected = dir === "en" ? w.es : w.en;
  const ok = typeof given === "boolean" ? given : given !== null && isCorrect(given, expected);
  w.stats[ok ? "ok" : "ko"]++; save();
  if (!ok) g.missed.push({ w, dir, given: typeof given === "string" ? given : given === null ? "⏰ sin responder" : "" });
  if (ok) {
    g.hits++;
    const t0 = DIFF[g.diff].time;
    const bonus = t0 && g.mode !== "card" ? Math.max(0, t0 - Math.floor((Date.now() - g.start) / 1000)) : 0;
    g.score += Math.round(MODES[g.mode].pts * DIFF[g.diff].mult) + bonus;
  }
  if (navigator.vibrate) navigator.vibrate(ok ? 30 : [60, 40, 60]);
  if (g.mode !== "card") {
    $("#g-feedback").innerHTML = ok ? "✅ ¡Correcto!" : `${given === null ? "⏰ ¡Tiempo! " : "❌ "}Era: <b>${esc(expected)}</b>`;
    $("#g-feedback").style.color = ok ? "var(--good)" : "var(--bad)";
  }
  document.querySelectorAll("#g-options button").forEach((b) => {
    if (b.textContent === expected) b.classList.add("correct"); else if (b === btn) b.classList.add("wrong");
  });
  if (g.mode === "letters") $("#g-built").classList.add(ok ? "ok" : "ko");
  $("#g-score").textContent = `⭐ ${g.score}`;
  g.i++;
  setTimeout(() => { $("#g-built").classList.remove("ok", "ko"); nextQ(); }, g.mode === "card" ? 300 : ok ? 900 : 2000);
}

$("#g-options").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) answerQ(b.textContent, b); });
$("#g-type").addEventListener("submit", (e) => { e.preventDefault(); answerQ($("#g-answer").value); });

function endGame() {
  $("#game-area").classList.add("hidden");
  const pct = Math.round((g.hits / g.qs.length) * 100);
  const diffName = `${MODES[g.mode].name} · ${DIFF[g.diff].name}`;
  db.scores.push({ date: new Date().toISOString(), score: g.score, pct, n: g.qs.length, diff: diffName, cat: g.cat === "__all" ? "Aleatorio" : catName(g.cat) });
  db.scores = db.scores.sort((a, b) => b.score - a.score).slice(0, 10); save();
  const msg = pct === 100 ? "🏆 ¡Perfecto!" : pct >= 80 ? "🎉 ¡Muy bien!" : pct >= 50 ? "👍 Vas bien" : "💪 ¡A seguir practicando!";
  const missed = g.missed;
  const review = missed.length ? `<div class="missed">
      <h3>📝 Para repasar (${missed.length})</h3>
      <ul>${missed.map(({ w, dir, given }) => `<li>
        <div class="m-pair"><b>${esc(w.en)}</b> <span>→</span> <b>${esc(w.es)}</b></div>
        ${given ? `<div class="m-given">Tu respuesta: ${esc(given)}</div>` : ""}
        ${w.example ? `<div class="m-ex">“${esc(w.example)}”</div>` : ""}
      </li>`).join("")}</ul>
      <button id="g-retry">🔁 Repetir solo las falladas</button>
      <button id="g-retry-card" class="secondary">🃏 Repasarlas con tarjetas</button>
    </div>` : "";
  $("#game-result").innerHTML = `<p class="big">${pct}%</p><h2>${msg}</h2><p>${g.hits}/${g.qs.length} aciertos · ⭐ ${g.score} puntos</p>
    ${review}
    <button id="g-again" class="${missed.length ? "secondary" : ""}">Jugar otra vez</button>`;
  $("#g-bar").style.width = "100%"; show("#g-best-panel", true); scrollTo(0, 0);
  $("#game-result").classList.remove("hidden");
  $("#g-again").onclick = () => { $("#game-result").classList.add("hidden"); $("#game-setup").classList.remove("hidden"); };
  const retry = (mode) => {
    g.qs = shuffle(missed.map(({ w, dir }) => ({ w, dir })));
    if (mode) g.mode = mode;
    startRound();
  };
  if (missed.length) { $("#g-retry").onclick = () => retry(); $("#g-retry-card").onclick = () => retry("card"); }
  renderBest();
}
function renderBest() {
  $("#g-best").innerHTML = db.scores.map((s) =>
    `<li>⭐ ${s.score} · ${s.pct}% de ${s.n} · ${esc(s.cat)} · ${s.diff} <span class="muted">${new Date(s.date).toLocaleDateString("es")}</span></li>`).join("") ||
    `<li class="muted">Aún no hay partidas.</li>`;
}

// ===== IA (varios proveedores) =====
const PROVIDERS = {
  gemini: {
    name: "Gemini", model: "gemini-flash-latest", placeholder: "AIza...",
    help: 'Clave gratis en <b>aistudio.google.com</b> → "Get API key". En el plan gratis Google puede usar lo que envías para mejorar sus modelos.',
  },
  groq: {
    name: "Groq", model: "llama-3.3-70b-versatile", placeholder: "gsk_...",
    help: 'Clave gratis en <b>console.groq.com</b> → "API Keys". Modelos disponibles en su web (Models).',
  },
  openrouter: {
    name: "OpenRouter", model: "meta-llama/llama-3.3-70b-instruct:free", placeholder: "sk-or-...",
    help: 'Clave gratis en <b>openrouter.ai</b> → "Keys". Usa modelos que acaben en <code>:free</code> (la lista cambia; búscalos en openrouter.ai/models).',
  },
  claude: {
    name: "Claude", model: "claude-opus-5-5", placeholder: "sk-ant-...",
    help: 'Clave en <b>console.anthropic.com</b> → "API Keys". De pago por uso.',
  },
};
const AI_KEY = "vocab-ai-v1";
const aiCfg = JSON.parse(localStorage.getItem(AI_KEY) || "null") || { provider: "gemini", keys: {}, models: {} };
if (localStorage.getItem("vocab-api-key") && !aiCfg.keys.claude) { // migrar la clave antigua
  aiCfg.keys.claude = localStorage.getItem("vocab-api-key");
  aiCfg.models.claude = localStorage.getItem("vocab-api-model") || "";
  aiCfg.provider = "claude";
  localStorage.setItem(AI_KEY, JSON.stringify(aiCfg));
}
const modelOf = (p) => aiCfg.models[p] || PROVIDERS[p].model;

function showProvider() {
  const p = $("#ai-provider").value, info = PROVIDERS[p];
  $("#ai-provider-help").innerHTML = info.help;
  $("#api-key").value = aiCfg.keys[p] || "";
  $("#api-key").placeholder = info.placeholder;
  $("#api-model").value = aiCfg.models[p] || "";
  $("#api-model").placeholder = info.model;
}
function updateGenLabel() {
  const p = aiCfg.provider;
  $("#ai-gen").textContent = `✨ Generar con ${PROVIDERS[p].name}${aiCfg.keys[p] ? "" : " (falta clave)"}`;
}
$("#ai-provider").value = aiCfg.provider;
showProvider(); updateGenLabel();
$("#ai-provider").addEventListener("change", showProvider);
$("#save-key").addEventListener("click", () => {
  const p = $("#ai-provider").value;
  aiCfg.provider = p;
  aiCfg.keys[p] = $("#api-key").value.trim();
  aiCfg.models[p] = $("#api-model").value.trim();
  localStorage.setItem(AI_KEY, JSON.stringify(aiCfg));
  updateGenLabel();
  toast(`Guardado: usarás ${PROVIDERS[p].name}`);
});

function buildPrompt(forApi = false) {
  const cat = catName($("#ai-cat").value);
  const existing = db.words.filter((w) => w.categoryId === $("#ai-cat").value).map((w) => w.en);
  const extra = $("#ai-extra").value.trim();
  return `Genera ${$("#ai-num").value} palabras o expresiones de vocabulario en inglés para un hispanohablante, sobre la categoría "${cat}", nivel ${$("#ai-level").value}.${extra ? ` Indicaciones: ${extra}.` : ""}
${existing.length ? `No repitas estas, que ya las tengo: ${existing.join(", ")}.` : ""}
Para cada una da: "en" (inglés; verbos con "to"), "es" (traducción al español; si hay varias, sepáralas con " / "), "level" (1 fácil, 2 media, 3 difícil) y "example" (una frase corta de ejemplo en inglés).
${forApi ? 'Responde solo con un objeto JSON: {"words":[{"en":"...","es":"...","level":1,"example":"..."}]}' : 'Responde solo con un array JSON: [{"en":"...","es":"...","level":1,"example":"..."}]'}`;
}

const SCHEMA = {
  type: "object",
  properties: {
    words: {
      type: "array",
      items: {
        type: "object",
        properties: { en: { type: "string" }, es: { type: "string" }, level: { type: "integer" }, example: { type: "string" } },
        required: ["en", "es", "level", "example"],
        additionalProperties: false,
      },
    },
  },
  required: ["words"],
  additionalProperties: false,
};

let pending = [];
function showPreview(items) {
  pending = items.filter((x) => x && x.en && x.es);
  if (!pending.length) { $("#ai-preview").innerHTML = ""; return toast("No se encontraron palabras válidas"); }
  $("#ai-preview").innerHTML = `<table><tbody>${pending.map((w, i) =>
    `<tr><td><input type="checkbox" checked data-i="${i}"></td><td>${esc(w.en)}</td><td>${esc(w.es)}</td><td class="muted">${esc(w.example)}</td></tr>`).join("")}</tbody></table>
    <button id="ai-save">💾 Guardar seleccionadas en "${esc(catName($("#ai-cat").value))}"</button>`;
  $("#ai-status").textContent = `✅ ${pending.length} palabras listas. Revisa y pulsa «Guardar» para añadirlas.`;
  $("#ai-save").scrollIntoView({ behavior: "smooth", block: "center" });
  $("#ai-save").onclick = () => {
    const cat = $("#ai-cat").value; let n = 0;
    document.querySelectorAll("#ai-preview input[type=checkbox]").forEach((cb) => {
      if (cb.checked && addWord({ ...pending[cb.dataset.i], categoryId: cat })) n++;
    });
    save(); renderAll(); $("#ai-preview").innerHTML = "";
    const skipped = pending.length - n;
    $("#ai-status").textContent = `✅ ${n} palabras guardadas${skipped ? ` (${skipped} ya existían o no marcadas)` : ""}.`;
    toast(`${n} palabras guardadas`);
  };
}

// Saca la lista de palabras de lo que devuelva la IA o pegue el usuario.
// Acepta array, {words:[...]}, objetos sueltos, comillas tipográficas, comas finales,
// claves en inglés/español y, si no hay JSON, líneas "inglés ; español" o "inglés - español".
const KEY_ALIASES = {
  en: ["en", "english", "ingles", "inglés", "word", "term", "palabra"],
  es: ["es", "spanish", "espanol", "español", "translation", "traduccion", "traducción", "meaning", "significado"],
  level: ["level", "nivel", "difficulty", "dificultad"],
  example: ["example", "ejemplo", "sentence", "frase"],
};
function normWord(o) {
  if (!o || typeof o !== "object") return null;
  const low = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase().trim(), v]));
  const pick = (f) => { for (const k of KEY_ALIASES[f]) if (low[k] != null && low[k] !== "") return low[k]; };
  const w = { en: pick("en"), es: pick("es"), level: Number(pick("level")) || 2, example: pick("example") || "" };
  if (Array.isArray(w.es)) w.es = w.es.join(" / ");
  return w.en && w.es ? { ...w, en: String(w.en).trim(), es: String(w.es).trim(), example: String(w.example) } : null;
}
function tryJSON(t) {
  const fixed = t.replace(/,\s*([\]}])/g, "$1"); // comas finales
  try { return JSON.parse(fixed); } catch { return undefined; }
}
function parseWords(text) {
  const clean = String(text)
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u00AB\u00BB]/g, '"') // “ ” „ « »
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")              // ‘ ’
    .replace(/\u00A0/g, " ")
    .replace(/```[a-z]*/gi, "").trim();
  let data = tryJSON(clean);
  if (data === undefined) { // buscar el array o el objeto dentro del texto
    const a = clean.indexOf("["), b = clean.lastIndexOf("]");
    for (let i = a; data === undefined && i !== -1 && i < b; i = clean.indexOf("[", i + 1)) data = tryJSON(clean.slice(i, b + 1));
    if (data === undefined) { const c = clean.indexOf("{"), d = clean.lastIndexOf("}"); if (c !== -1 && d > c) data = tryJSON(clean.slice(c, d + 1)); }
  }
  if (data === undefined) { // objetos sueltos, uno detrás de otro
    const objs = (clean.match(/\{[^{}]*\}/g) || []).map(tryJSON).filter(Boolean);
    if (objs.length) data = objs;
  }
  let list;
  if (data !== undefined) {
    list = Array.isArray(data) ? data : data.words || data.vocabulary || data.vocabulario || Object.values(data).find(Array.isArray) || [data];
  } else { // texto plano: "inglés ; español" o "inglés - español" por línea
    list = clean.split(/\n+/).map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ""))
      .map((l) => l.split(/\s*(?:;|\t| - | – | — |=|:)\s*/))
      .filter((p) => p.length >= 2 && p[0] && p[1]).map(([en, es, example]) => ({ en, es, example: example || "" }));
  }
  const words = list.map(normWord).filter(Boolean);
  if (!words.length) throw new Error("No encontré palabras. Pega la respuesta tal cual o usa líneas «inglés ; español».");
  return words;
}

async function apiError(res) {
  let msg = `${res.status} ${res.statusText}`;
  try { const j = await res.json(); msg = j.error?.message || j.message || msg; } catch {}
  if (res.status === 401 || res.status === 403) msg = "Clave no válida o sin permiso: " + msg;
  if (res.status === 429) msg = "Límite gratuito alcanzado, prueba en un rato: " + msg;
  if (res.status === 404) msg = "Modelo no encontrado, revisa el nombre en Ajustes: " + msg;
  return new Error(msg);
}

async function generateClaude(key, model, prompt) {
  const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  const res = await client.messages.create({
    model, max_tokens: 8000,
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") throw new Error("La petición fue rechazada");
  if (res.stop_reason === "max_tokens") throw new Error("Respuesta cortada: pide menos palabras");
  return res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

async function generateGemini(key, model, prompt) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) throw await apiError(res);
  const j = await res.json();
  const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  if (!text) throw new Error("Gemini no devolvió texto" + (j.promptFeedback?.blockReason ? ` (${j.promptFeedback.blockReason})` : ""));
  return text;
}

async function generateOpenAICompat(url, key, model, prompt, jsonMode) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw await apiError(res);
  const j = await res.json();
  const text = j.choices?.[0]?.message?.content;
  if (!text) throw new Error("La IA no devolvió texto");
  return text;
}

$("#ai-gen").addEventListener("click", async () => {
  const p = aiCfg.provider, key = aiCfg.keys[p];
  if (!key) return toast(`Pega tu clave de ${PROVIDERS[p].name} en Ajustes (o usa «Copiar prompt»)`);
  if (!$("#ai-cat").value) return toast("Crea primero una categoría");
  const btn = $("#ai-gen");
  btn.disabled = true;
  $("#ai-preview").innerHTML = "";
  $("#ai-status").textContent = `⏳ Generando con ${PROVIDERS[p].name}...`;
  try {
    const prompt = buildPrompt(true), model = modelOf(p);
    let text;
    if (p === "claude") text = await generateClaude(key, model, prompt);
    else if (p === "gemini") text = await generateGemini(key, model, prompt);
    else if (p === "groq") text = await generateOpenAICompat("https://api.groq.com/openai/v1/chat/completions", key, model, prompt, true);
    else text = await generateOpenAICompat("https://openrouter.ai/api/v1/chat/completions", key, model, prompt, false);
    showPreview(parseWords(text));
    $("#ai-status").textContent = "Revisa y guarda las que quieras:";
  } catch (err) {
    $("#ai-status").textContent = "❌ " + (err?.message || err);
  } finally {
    btn.disabled = false;
  }
});

$("#ai-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(buildPrompt());
  toast("Prompt copiado: pégalo en tu chat de IA");
});
$("#ai-import").addEventListener("click", () => {
  const txt = $("#ai-paste").value;
  if (!txt.trim()) return toast("Pega primero la respuesta del chat");
  if (!$("#ai-cat").value) return toast("Crea primero una categoría");
  try { showPreview(parseWords(txt)); $("#ai-paste").value = ""; }
  catch (e) { $("#ai-status").textContent = "❌ " + e.message; $("#ai-preview").innerHTML = ""; }
});

// ===== Copia de seguridad =====
$("#export").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }));
  a.download = `vocabulario-${new Date().toISOString().slice(0, 10)}.json`; a.click();
});
$("#import").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.categories) || !Array.isArray(data.words)) throw 0;
    if (!confirm("¿Reemplazar todos tus datos por los del archivo?")) return;
    db = { scores: [], ...data }; save(); renderAll(); toast("Importado");
  } catch { toast("Archivo no válido"); }
  e.target.value = "";
});
$("#reset").addEventListener("click", () => {
  if (!confirm("¿Borrar TODO el vocabulario y puntuaciones?")) return;
  db = { categories: [], words: [], scores: [] }; save(); renderAll();
});

renderAll();

// ===== Modo app (offline) =====
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
