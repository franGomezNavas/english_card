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

const g = { qs: [], i: 0, score: 0, hits: 0, timer: null, diff: "easy", cat: "", locked: false };
$("#g-start").addEventListener("click", () => {
  const cat = $("#g-cat").value, pool = wordsFor(cat);
  const diff = $("#g-diff").value;
  if (pool.length < (diff === "easy" ? 4 : 1)) return toast(diff === "easy" ? "Necesitas al menos 4 palabras" : "No hay palabras");
  // En difícil prioriza palabras de nivel alto y las más falladas
  let sorted = shuffle(pool);
  if (diff === "hard") sorted.sort((a, b) => (b.level + b.stats.ko - b.stats.ok * 0.5) - (a.level + a.stats.ko - a.stats.ok * 0.5));
  const n = Number($("#g-num").value) || pool.length;
  const dirSel = $("#g-dir").value;
  g.qs = shuffle(sorted.slice(0, n)).map((w) => ({ w, dir: dirSel === "mix" ? (Math.random() < 0.5 ? "en" : "es") : dirSel }));
  Object.assign(g, { i: 0, score: 0, hits: 0, diff, cat, pool });
  $("#game-setup").classList.add("hidden"); $("#game-result").classList.add("hidden"); $("#game-area").classList.remove("hidden");
  nextQ();
});

function nextQ() {
  clearInterval(g.timer); g.locked = false;
  if (g.i >= g.qs.length) return endGame();
  const { w, dir } = g.qs[g.i];
  const answer = dir === "en" ? w.es : w.en;
  $("#g-progress").textContent = `Pregunta ${g.i + 1}/${g.qs.length}`;
  $("#g-score").textContent = `⭐ ${g.score}`;
  $("#g-question").textContent = dir === "en" ? w.en : w.es;
  $("#g-feedback").textContent = "";
  if (g.diff === "easy") {
    $("#g-type").classList.add("hidden");
    const others = shuffle(g.pool.filter((x) => x.id !== w.id)).slice(0, 3).map((x) => (dir === "en" ? x.es : x.en));
    $("#g-options").innerHTML = shuffle([answer, ...others]).map((o) => `<button>${esc(o)}</button>`).join("");
  } else {
    $("#g-options").innerHTML = "";
    $("#g-type").classList.remove("hidden");
    $("#g-answer").value = ""; $("#g-answer").focus();
  }
  $("#g-timer").textContent = "";
  if (g.diff === "hard") {
    let t = 10; $("#g-timer").textContent = `⏱ ${t}`;
    g.timer = setInterval(() => { t--; $("#g-timer").textContent = `⏱ ${t}`; if (t <= 0) answerQ(""); }, 1000);
  }
  g.start = Date.now();
}

function answerQ(given, btn) {
  if (g.locked) return; g.locked = true; clearInterval(g.timer);
  const { w, dir } = g.qs[g.i];
  const expected = dir === "en" ? w.es : w.en;
  const ok = isCorrect(given, expected);
  w.stats[ok ? "ok" : "ko"]++; save();
  if (ok) {
    g.hits++;
    const base = { easy: 10, medium: 20, hard: 30 }[g.diff];
    const bonus = g.diff === "hard" ? Math.max(0, 10 - Math.floor((Date.now() - g.start) / 1000)) : 0;
    g.score += base + bonus;
  }
  $("#g-feedback").innerHTML = ok ? "✅ ¡Correcto!" : `❌ Era: <b>${esc(expected)}</b>`;
  $("#g-feedback").style.color = ok ? "var(--good)" : "var(--bad)";
  document.querySelectorAll("#g-options button").forEach((b) => {
    if (isCorrect(b.textContent, expected)) b.classList.add("correct");
    else if (b === btn) b.classList.add("wrong");
  });
  $("#g-score").textContent = `⭐ ${g.score}`;
  g.i++; setTimeout(nextQ, ok ? 900 : 1800);
}

$("#g-options").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") answerQ(e.target.textContent, e.target); });
$("#g-type").addEventListener("submit", (e) => { e.preventDefault(); answerQ($("#g-answer").value); });

function endGame() {
  $("#game-area").classList.add("hidden");
  const pct = Math.round((g.hits / g.qs.length) * 100);
  const diffName = { easy: "Fácil", medium: "Media", hard: "Difícil" }[g.diff];
  db.scores.push({ date: new Date().toISOString(), score: g.score, pct, n: g.qs.length, diff: diffName, cat: g.cat === "__all" ? "Aleatorio" : catName(g.cat) });
  db.scores = db.scores.sort((a, b) => b.score - a.score).slice(0, 10); save();
  const msg = pct === 100 ? "🏆 ¡Perfecto!" : pct >= 80 ? "🎉 ¡Muy bien!" : pct >= 50 ? "👍 Vas bien" : "💪 ¡A seguir practicando!";
  $("#game-result").innerHTML = `<p class="big">${pct}%</p><h2>${msg}</h2><p>${g.hits}/${g.qs.length} aciertos · ⭐ ${g.score} puntos</p>
    <button id="g-again">Jugar otra vez</button>`;
  $("#game-result").classList.remove("hidden");
  $("#g-again").onclick = () => { $("#game-result").classList.add("hidden"); $("#game-setup").classList.remove("hidden"); };
  renderBest();
}
function renderBest() {
  $("#g-best").innerHTML = db.scores.map((s) =>
    `<li>⭐ ${s.score} · ${s.pct}% de ${s.n} · ${esc(s.cat)} · ${s.diff} <span class="muted">${new Date(s.date).toLocaleDateString("es")}</span></li>`).join("") ||
    `<li class="muted">Aún no hay partidas.</li>`;
}

// ===== IA (Claude) =====
const DEFAULT_MODEL = "claude-opus-5-5";
$("#api-key").value = localStorage.getItem("vocab-api-key") || "";
$("#api-model").value = localStorage.getItem("vocab-api-model") || DEFAULT_MODEL;
$("#save-key").addEventListener("click", () => {
  localStorage.setItem("vocab-api-key", $("#api-key").value.trim());
  localStorage.setItem("vocab-api-model", $("#api-model").value.trim() || DEFAULT_MODEL);
  toast("Guardado");
});

function buildPrompt() {
  const cat = catName($("#ai-cat").value);
  const existing = db.words.filter((w) => w.categoryId === $("#ai-cat").value).map((w) => w.en);
  const extra = $("#ai-extra").value.trim();
  return `Genera ${$("#ai-num").value} palabras o expresiones de vocabulario en inglés para un hispanohablante, sobre la categoría "${cat}", nivel ${$("#ai-level").value}.${extra ? ` Indicaciones: ${extra}.` : ""}
${existing.length ? `No repitas estas, que ya las tengo: ${existing.join(", ")}.` : ""}
Para cada una da: "en" (inglés; verbos con "to"), "es" (traducción al español; si hay varias, sepáralas con " / "), "level" (1 fácil, 2 media, 3 difícil) y "example" (una frase corta de ejemplo en inglés).
Responde solo con un array JSON: [{"en":"...","es":"...","level":1,"example":"..."}]`;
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
    <button id="ai-save">Guardar seleccionadas en "${esc(catName($("#ai-cat").value))}"</button>`;
  $("#ai-save").onclick = () => {
    const cat = $("#ai-cat").value; let n = 0;
    document.querySelectorAll("#ai-preview input[type=checkbox]").forEach((cb) => {
      if (cb.checked && addWord({ ...pending[cb.dataset.i], categoryId: cat })) n++;
    });
    save(); renderAll(); $("#ai-preview").innerHTML = ""; toast(`${n} palabras guardadas`);
  };
}

$("#ai-gen").addEventListener("click", async () => {
  const apiKey = localStorage.getItem("vocab-api-key");
  if (!apiKey) return toast("Añade tu clave API en Ajustes (o usa «Copiar prompt»)");
  if (!$("#ai-cat").value) return toast("Crea primero una categoría");
  $("#ai-status").textContent = "⏳ Generando...";
  try {
    const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
    const res = await client.messages.create({
      model: localStorage.getItem("vocab-api-model") || DEFAULT_MODEL,
      max_tokens: 8000,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: buildPrompt() }],
    });
    if (res.stop_reason === "refusal") throw new Error("La petición fue rechazada");
    if (res.stop_reason === "max_tokens") throw new Error("Respuesta cortada: pide menos palabras");
    const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    showPreview(JSON.parse(text).words);
    $("#ai-status").textContent = "Revisa y guarda las que quieras:";
  } catch (err) {
    $("#ai-status").textContent = "❌ " + (err?.message || err);
  }
});

$("#ai-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(buildPrompt());
  toast("Prompt copiado: pégalo en Claude");
});
$("#ai-import").addEventListener("click", () => {
  const txt = $("#ai-paste").value;
  const m = txt.match(/\[[\s\S]*\]/);
  try { showPreview(JSON.parse(m ? m[0] : txt)); $("#ai-paste").value = ""; }
  catch { toast("JSON no válido"); }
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
