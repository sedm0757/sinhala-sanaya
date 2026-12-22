const $ = (s) => document.querySelector(s);
const DAY = 864e5;
const PROFILE_NAME = "Amaya";
const STORAGE_KEY = "si_Amaya";
const S = Object.assign({ name: PROFILE_NAME, rate: 0.9, done: {}, srs: {}, streak: 0, lastDay: "" }, JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a) => a[(Math.random() * a.length) | 0];
const dayStart = () => new Date().setHours(0, 0, 0, 0);
const PRAISE = ["සුන්දර!", "හොඳයි!", "එලකිරි!", "හරි!", "ස්තූතියි!"];

// ---------- Audio out ----------
let voices = [], playToken = 0, AUD = [];
const pickVoices = () => {
  const v = speechSynthesis.getVoices().filter((v) => /^si/i.test(v.lang));
  voices = [...v.filter((x) => /natural|online|google/i.test(x.name)), ...v.filter((x) => !/natural|online|google/i.test(x.name))];
};
if (window.speechSynthesis) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }

function say(text, slow, alt = 0) {
  text = text.replace(/\.\.\.|…|'/g, "");
  const rate = slow ? 0.6 : S.rate;
  return new Promise((res) => {
    if (voices.length) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voices[alt % voices.length]; u.lang = u.voice.lang; u.rate = rate;
      u.onend = u.onerror = res;
      speechSynthesis.speak(u);
    } else {
      const a = new Audio("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=si&q=" + encodeURIComponent(text));
      a.playbackRate = rate; a.onended = a.onerror = res; a.play().catch(res);
    }
  });
}
const aud = (text) => AUD.push(text) - 1;
const sayIdx = (i, slow) => { playToken++; say(AUD[i], slow); };
const playBtns = (text) => { const i = aud(text); return `<button class="play" onclick="sayIdx(${i})" title="Play">🔊</button><button class="play" onclick="sayIdx(${i},1)" title="Slow">🐢</button>`; };

// ---------- Speech in ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const SINHALA_NORM = { "aa": "ā", "ae": "æ", "ae": "ǣ", "ii": "ī", "uu": "ū", "th": "t", "dh": "d", "ph": "p", "bh": "b", "ch": "c", "kh": "k", "gh": "g", "sh": "s", "zh": "z" };
const norm = (s) => {
  let t = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  Object.entries(SINHALA_NORM).forEach(([k, v]) => { t = t.replaceAll(k, v); });
  return t;
};
function sim(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return 0;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}
const hear = () => new Promise((res, rej) => {
  const r = new SR();
  r.lang = "si-LK"; r.maxAlternatives = 5;
  r.onresult = (e) => res([...e.results[0]].map((a) => a.transcript));
  r.onerror = (e) => rej(e.error);
  r.onend = () => res([]);
  r.start();
});

// ---------- Home ----------
const dueCount = () => Object.values(S.srs).filter((c) => c.due <= Date.now()).length;
const unlocked = (i) => i === 0 || S.done[i - 1];

function home() {
  R = null;
  const done = Object.keys(S.done).length, cur = LESSONS.findIndex((l) => !S.done[l.idx]), due = dueCount(), learned = Object.keys(S.srs).length;
  const curWeek = cur < 0 ? COURSE.length - 1 : LESSONS[cur].week;
  $("#app").innerHTML = `
  <header><div class="flag"></div><div><h1>සිංහල</h1><small>${PROFILE_NAME} · Sinhala 16 weeks</small></div>
    <button class="icon" onclick="settings()" title="Settings">⚙️</button></header>
  <div class="stats"><div><b>🔥 ${S.streak}</b><small>day streak</small></div><div><b>${done}/${LESSONS.length}</b><small>lessons</small></div><div><b>${learned}</b><small>phrases</small></div></div>
  <div class="bar big"><i style="width:${(done / LESSONS.length) * 100}%"></i></div>
  ${due ? `<button class="btn wide review" onclick="startReview()">🔁 Daily review: ${due} phrase${due > 1 ? "s" : ""} due</button>` : learned ? `<button class="btn wide ghost" onclick="startReview()">🔁 Extra practice (nothing due 🎉)</button>` : ""}
  ${cur >= 0 ? `<button class="btn wide" onclick="startLesson(${cur})">▶ ${done ? "Continue" : "Start"}: Lesson ${cur + 1}, ${esc(LESSONS[cur].title)}</button>` : `<div class="card center">🎉 සුන්දර! You finished the course. Keep doing daily reviews and speak Sinhala every day!</div>`}
  <details class="card"><summary>📖 How this course works</summary>
    <ul>
      <li><b>No grammar drills.</b> Like Rosetta Stone, you learn from pictures, sound and context. Small "Notice" tips point out patterns once you've already heard them.</li>
      <li><b>Chunks, not words.</b> You learn whole phrases people actually say ("Mamā bath kanavā"), the way polyglots do.</li>
      <li><b>Shadowing.</b> Hear it, then say it straight back. Copy the melody, not just the words. Use 🐢 for slow audio.</li>
      <li><b>Speak from day one.</b> The 🎤 checks your pronunciation. Every lesson ends with a real dialogue where you play yourself.</li>
      <li><b>Spaced repetition.</b> Phrases come back just before you'd forget them. <b>Do your daily review first, every day.</b></li>
      <li><b>Rhythm:</b> one lesson a day (~15 min), Monday to Friday. Weekends: reviews plus the week's speaking challenge.</li>
    </ul></details>
  ${COURSE.map((w, wi) => `${w.part ? `<h2 class="part">${esc(w.part)}</h2>` : ""}
  <details class="week" ${wi === curWeek ? "open" : ""}><summary><span class="wk">Week ${wi + 1}</span> ${esc(w.title)} <small>· ${esc(w.en)}</small></summary>
    <div class="tip">👀 <b>Notice</b> ${esc(w.tip)}</div>
    <div class="tip ch">🎯 <b>Speaking challenge</b> ${esc(w.challenge)}</div>
    ${w.lessons.map((l) => `<button class="lesson ${S.done[l.idx] ? "done" : ""}" ${unlocked(l.idx) ? "" : "disabled"} onclick="startLesson(${l.idx})">
      <span class="num">${S.done[l.idx] ? "✓" : unlocked(l.idx) ? l.idx + 1 : "🔒"}</span><span><b>${esc(l.title)}</b><small>${esc(l.en)}</small></span><span class="pic sm">${l.items[0].pic}</span></button>`).join("")}
  </details>`).join("")}`;
}

function settings() {
  const v = voices[0];
  $("#app").innerHTML = `<div class="card form">
    <h2>Settings for ${PROFILE_NAME}</h2>
    <label>Audio speed<select id="rt">${[[0.75, "Slower"], [0.9, "Natural learner speed"], [1, "Native speed"]].map(([r, n]) => `<option value="${r}" ${S.rate == r ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <p class="hint">${v ? `✅ Sinhala voice: ${esc(v.name)}` : "ℹ️ This browser has no built-in Sinhala voice, so audio will stream online. For the best voice use <b>Microsoft Edge</b> on a computer, or Chrome on Android or Safari on iPhone."}<br>
      ${SR ? "✅ Speech recognition available. Allow the microphone when asked." : "ℹ️ Speech recognition isn't available here (try Chrome, Edge or Safari). You'll check yourself instead."}</p>
    <button class="btn wide" onclick="saveSettings()">Save</button>
    <button class="btn wide ghost" onclick="home()">Cancel</button>
    <button class="link" onclick="if(confirm('Reset ${PROFILE_NAME}\'s progress?')){localStorage.removeItem('${STORAGE_KEY}');location.reload()}">Reset ${PROFILE_NAME}'s progress</button>
  </div>`;
}
function saveSettings() {
  S.rate = +$("#rt").value;
  save(); home();
}

// ---------- Session runner ----------
let R = null;

function startLesson(idx) {
  const L = LESSONS[idx], items = L.items;
  const old = Object.keys(S.srs).map((id) => ITEMS[id]).filter((x) => x && !items.includes(x));
  const rev = old.sort((a, b) => S.srs[a.id].due - S.srs[b.id].due).slice(0, 3);
  const intro = items.flatMap((item, i) => [{ type: "intro", item }, ...(i ? [{ type: "listen", item: items[i - 1] }] : [])]);
  const roleplay = L.dialog.map((d, j) => d[0] === "You" && { type: "speak", line: d, ctx: j && L.dialog[j - 1][0] !== "You" ? L.dialog[j - 1] : null }).filter(Boolean);
  R = {
    mode: "lesson", idx, first: {}, i: 0,
    pool: LESSONS.slice(0, idx + 1).flatMap((l) => l.items),
    steps: [
      ...intro, { type: "listen", item: items.at(-1) },
      ...shuffle([...items.map((item) => ({ type: "read", item })), ...rev.map((item) => ({ type: rnd(["listen", "read", "speak"]), item }))]),
      ...shuffle(items.filter((i) => i.si.includes(" ")).map((item) => ({ type: "build", item }))),
      ...shuffle(items).map((item) => ({ type: "speak", item })),
      { type: "dialog", lesson: L }, ...(L.quiz ? [{ type: "quiz", lesson: L }] : []), ...roleplay,
    ],
  };
  render();
}

function startReview() {
  const ids = Object.keys(S.srs).filter((id) => ITEMS[id]);
  let pick = ids.filter((id) => S.srs[id].due <= Date.now()).sort((a, b) => S.srs[a].due - S.srs[b].due).slice(0, 25);
  if (!pick.length) pick = shuffle(ids).sort((a, b) => S.srs[a].iv - S.srs[b].iv).slice(0, 10);
  const items = pick.map((id) => ITEMS[id]);
  R = {
    mode: "review", first: {}, i: 0, pool: ids.map((id) => ITEMS[id]),
    steps: shuffle(items).map((item) => ({ type: rnd(item.si.includes(" ") ? ["listen", "read", "build", "speak", "speak"] : ["listen", "read", "speak"]), item })),
  };
  render();
}

function quit() { if (confirm("Leave this session? Progress in it won't be saved.")) home(); }
function next() { R.i++; render(); }

function render() {
  playToken++; AUD = [];
  if (window.speechSynthesis) speechSynthesis.cancel();
  const st = R.steps[R.i];
  if (!st) return finish();
  STEP[st.type](st);
  scrollTo(0, 0);
}

function screen(body, foot = "") {
  $("#app").innerHTML = `<div class="top"><button class="icon" onclick="quit()">✕</button><div class="bar"><i style="width:${(100 * R.i) / R.steps.length}%"></i></div></div>
    <div class="body">${body}</div><div id="foot" class="foot">${foot}</div>`;
}

function opts(item) {
  const pool = shuffle(R.pool.filter((x) => x.id !== item.id && x.si !== item.si && x.en !== item.en));
  const lesson = item.id.split(".")[0];
  const pick = [...new Set([...pool.filter((x) => x.id.split(".")[0] === lesson), ...pool])].slice(0, 3);
  return (R.o = shuffle([item, ...pick]));
}

const target = (st) => (st.lesson ? st.lesson.quiz[1] : st.line ? st.line[1] : st.item.si);
const gloss = (st) => (st.lesson ? "" : st.line ? st.line[2] : st.item.en);
const translit = (st) => (st.lesson ? "" : st.line ? st.line[3] : st.item.translit);

const STEP = {
  intro(st) {
    const si = st.item.si, tr = st.item.translit;
    screen(`<p class="lbl">New phrase · listen and repeat</p><div class="pic">${st.item.pic}</div><div class="si big">${esc(si)}</div><div class="translit">${esc(tr)}</div>
      <div class="row">${playBtns(si)}</div>
      <button class="reveal" onclick="this.textContent=this.dataset.en" data-en="${esc(st.item.en)}">Guess from the picture, then tap to check the meaning</button>
      ${SR ? `<button class="btn ghost" onclick="shadow(this)">🎤 Say it</button><div id="heard" class="heard"></div>` : `<p class="hint">Say it out loud 3 times. Copy the melody.</p>`}`,
      `<span></span><button class="btn" onclick="next()">Continue</button>`);
    say(si);
  },
  listen(st) {
    const si = st.item.si, tr = st.item.translit;
    screen(`<p class="lbl">What do you hear?</p><div class="row">${playBtns(si)}</div>
      <div class="grid">${opts(st.item).map((x, i) => `<button class="opt card" onclick="choose(${i},this)"><span class="pic sm">${x.pic}</span><span>${esc(x.en)}</span><small class="translit">${esc(x.translit)}</small></button>`).join("")}</div>`);
    say(si);
  },
  read(st) {
    screen(`<p class="lbl">Which one is it?</p><div class="pic">${st.item.pic}</div><div class="en big">${esc(st.item.en)}</div><div class="translit">${esc(st.item.translit)}</div>
      <div class="list">${opts(st.item).map((x, i) => `<button class="opt" onclick="choose(${i},this)"><div class="si">${esc(x.si)}</div><small class="translit">${esc(x.translit)}</small></button>`).join("")}</div>`);
  },
  build(st) {
    const words = st.item.si.split(" ");
    const extra = [...new Map(shuffle(R.pool.filter((x) => x.id !== st.item.id).flatMap((x) => x.si.split(" ")))
      .filter((w) => !words.some((v) => norm(v) === norm(w))).map((w) => [norm(w), w])).values()].slice(0, Math.min(3, words.length));
    R.bank = shuffle([...words, ...extra]).map((w) => ({ w, used: false }));
    R.ans = [];
    screen(`<p class="lbl">Build it in Sinhala</p><div class="pic">${st.item.pic}</div><div class="en big">${esc(st.item.en)}</div><div class="translit">${esc(st.item.translit)}</div>
      <div id="ans" class="tiles ans"></div><div id="bank" class="tiles"></div>`,
      `<span></span><button class="btn" onclick="checkBuild()">Check</button>`);
    drawTiles();
  },
  speak(st) {
    R.tries = 0;
    const ctx = st.ctx ? `<div class="bubble them"><b>${esc(st.ctx[0])}</b> ${esc(st.ctx[1])} ${playBtns(st.ctx[1])}<div class="en sm">${esc(st.ctx[2])}</div></div>` : "";
    screen(`<p class="lbl">${st.line ? "Your turn. Answer in Sinhala" : "Say it in Sinhala"}</p>${ctx}
      <div class="pic">${st.line ? "💬" : st.item.pic}</div><div class="en big">${esc(gloss(st))}</div><div class="translit">${esc(translit(st))}</div>
      <div id="heard" class="heard"></div><div id="shown"></div>
      <div class="row">${SR ? `<button class="btn mic" onclick="speakTry(this)">🎤 Speak</button>` : `<p class="hint">Say it out loud first, then check.</p>`}
      <button class="btn ghost" onclick="reveal()">Show answer</button></div>`);
    if (st.ctx) say(st.ctx[1]);
  },
  quiz(st) {
    const [q, ...ans] = st.lesson.quiz;
    R.o = shuffle(ans);
    screen(`<p class="lbl">Did you understand? (Sinhala only)</p><div class="pic">🧠</div><div class="si big">${esc(q)}</div>
      <div class="row">${playBtns(q)}<button class="btn ghost" onclick="playAll()">▶ Replay conversation</button></div>
      <div class="list">${R.o.map((a, i) => `<button class="opt" onclick="pickQuiz(${i},this)">${esc(a)}</button>`).join("")}</div>`);
    say(q);
  },
  dialog(st) {
    const D = st.lesson.dialog;
    screen(`<p class="lbl">Listen to the conversation</p>
      <div class="dlg">${D.map((d, i) => `<div class="bubble ${d[0] === "You" ? "me" : "them"}" id="b${i}" onclick="sayIdx(${aud(d[1])})">
        <b>${d[0] === "You" ? "You" : esc(d[0])}</b> ${esc(d[1])} ${playBtns(d[1])}<div class="en sm hide">${esc(d[2])}</div></div>`).join("")}</div>
      <div class="row"><button class="btn ghost" onclick="playAll()">▶ Play all</button>
      <button class="btn ghost" onclick="document.querySelectorAll('.dlg .en').forEach(e=>e.classList.toggle('hide'))">Show English</button></div>
      <p class="hint">Listen 2–3 times and try to understand it without English. Then read along out loud (shadowing). Tap a line to replay it.</p>`,
      `<span></span><button class="btn" onclick="next()">I'm ready to play my part →</button>`);
    playAll();
  },
};

async function playAll() {
  const tok = ++playToken, D = R.steps[R.i].lesson.dialog;
  for (let i = 0; i < D.length && tok === playToken; i++) {
    document.querySelectorAll(".bubble").forEach((b) => b.classList.remove("on"));
    $("#b" + i)?.classList.add("on");
    await say(D[i][1], false, D[i][0] === "You" ? 1 : 0);
  }
  document.querySelectorAll(".bubble").forEach((b) => b.classList.remove("on"));
}

function choose(i, btn) {
  const st = R.steps[R.i], ok = R.o[i] === st.item;
  btn.classList.add(ok ? "right" : "wrong");
  if (!ok) document.querySelectorAll(".opt")[R.o.indexOf(st.item)].classList.add("right");
  answer(ok);
}

function pickQuiz(i, btn) {
  const st = R.steps[R.i];
  const right = st.lesson.quiz[1];
  const ok = R.o[i] === right;
  btn.classList.add(ok ? "right" : "wrong");
  if (!ok) document.querySelectorAll(".opt")[R.o.indexOf(right)].classList.add("right");
  answer(ok);
}

function drawTiles() {
  $("#ans").innerHTML = R.ans.map((b, i) => `<button class="tile" onclick="untile(${i})">${esc(R.bank[b].w)}</button>`).join("") || `<span class="hint">Tap the words in order</span>`;
  $("#bank").innerHTML = R.bank.map((b, i) => `<button class="tile" ${b.used ? "disabled" : ""} onclick="tile(${i})">${esc(b.w)}</button>`).join("");
}
function tile(i) { R.bank[i].used = true; R.ans.push(i); drawTiles(); }
function untile(i) { R.bank[R.ans[i]].used = false; R.ans.splice(i, 1); drawTiles(); }
function checkBuild() { answer(norm(R.ans.map((i) => R.bank[i].w).join(" ")) === norm(target(R.steps[R.i]))); }

async function listenInto(btn) {
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = "👂 Listening…";
  try {
    const alts = await hear();
    if (!alts.length) { $("#heard").textContent = "Didn't catch anything. Try again, a bit louder."; return null; }
    const score = Math.max(...alts.map((a) => sim(a, target(R.steps[R.i]))));
    $("#heard").innerHTML = `You said: “${esc(alts[0])}” <b>${Math.round(score * 100)}%</b>`;
    return score;
  } catch (e) {
    $("#heard").textContent = e === "not-allowed" ? "Microphone is blocked. Allow it in the browser, or use Show answer." : "Couldn't hear you. Try again.";
    return null;
  } finally { btn.disabled = false; btn.textContent = label; }
}
async function shadow(btn) { const s = await listenInto(btn); if (s != null) $("#heard").innerHTML += s >= 0.75 ? " ✅ සුන්දර!" : " · listen again and copy the sound"; }
async function speakTry(btn) {
  const s = await listenInto(btn);
  if (s == null) return;
  if (s >= 0.75) return answer(true);
  R.tries++;
  $("#heard").innerHTML += R.tries >= 2 ? " · not quite. Tap <b>Show answer</b> to hear it." : " · almost! Try again.";
}
function reveal() {
  const st = R.steps[R.i], si = target(st), tr = translit(st);
  $("#shown").innerHTML = `<div class="si big">${esc(si)}</div><div class="translit">${esc(tr)}</div><div class="row">${playBtns(si)}</div>`;
  say(si);
  $("#foot").innerHTML = `<b>Did you say it right?</b><span><button class="btn ghost" onclick="answer(false)">✗ No</button> <button class="btn" onclick="answer(true)">✓ Yes</button></span>`;
}

function answer(ok) {
  const st = R.steps[R.i], si = target(st), tr = translit(st);
  document.querySelectorAll(".body button:not(.play)").forEach((b) => (b.disabled = true));
  if (st.item) {
    if (!(st.item.id in R.first)) R.first[st.item.id] = ok;
    if (!ok) R.steps.push({ type: st.type === "speak" ? "speak" : "read", item: st.item });
  }
  say(si);
  $("#foot").className = "foot " + (ok ? "ok" : "bad");
  $("#foot").innerHTML = `<div><b>${ok ? rnd(PRAISE) : "Not quite. It's:"}</b><div class="si">${esc(si)} ${playBtns(si)}</div><small>${esc(gloss(st))} · ${esc(tr)}</small></div>
    <button class="btn" onclick="next()">Continue</button>`;
}

function finish() {
  const today = dayStart();
  for (const [id, ok] of Object.entries(R.first)) {
    const c = S.srs[id];
    if (!c) S.srs[id] = { iv: 1, due: today + DAY };
    else { c.iv = ok ? Math.round(c.iv * 2.5) : 1; c.due = today + c.iv * DAY; }
  }
  if (R.mode === "lesson") S.done[R.idx] = true;
  const td = new Date().toDateString(), yd = new Date(Date.now() - DAY).toDateString();
  if (S.lastDay !== td) { S.streak = S.lastDay === yd ? S.streak + 1 : 1; S.lastDay = td; }
  save();
  const vals = Object.values(R.first), right = vals.filter(Boolean).length;
  const w = R.mode === "lesson" ? COURSE[LESSONS[R.idx].week] : null;
  $("#app").innerHTML = `<div class="card center done-screen"><div class="pic">🎉</div>
    <h2>${R.mode === "lesson" ? "පාඩම සම්පූර්ණ!" : "ප්‍රතිපත්ති සම්පූර්ණ!"}</h2><p>${R.mode === "lesson" ? "Lesson complete!" : "Review complete!"} ${right}/${vals.length} right first time · 🔥 ${S.streak} day streak</p>
    ${w ? `<div class="tip ch">🎯 <b>Today's speaking challenge</b> ${esc(w.challenge)}</div>` : ""}
    <p class="hint">These phrases come back in your daily review tomorrow. Come back every day; consistency beats intensity.</p>
    <button class="btn wide" onclick="home()">Done</button></div>`;
}

document.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#foot .btn:last-child:not(:disabled)")?.click(); });
home();