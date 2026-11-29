/* ============================================================
   CONFIG — edit these values
   ============================================================ */
const CONFIG = {
  // Wedding date & time (local time at the venue)
  weddingDate: "2027-04-03T17:30:00-07:00",
  dateEn: "April 3, 2027",
  dateZh: "二〇二七年四月三日",
  // Guests are asked to reply by this date (shown on the cover, FAQ and form)
  deadlineEn: "December 31, 2026",
  deadlineZh: "2026 年 12 月 31 日",
  // Last day a guest can change a reply with their personal link
  // (keep in sync with EDIT_DEADLINE in google-apps-script.gs)
  editDeadlineEn: "March 1, 2027",
  editDeadlineZh: "2027 年 3 月 1 日",

  // Plated dinner entrée choices shown to each guest (from the Mansion's menu quote).
  entrees: [
    { en: "Prime Rib", zh: "烤牛肋排" },
    { en: "Salmon", zh: "三文鱼" },
    { en: "Vegetarian Napoleon", zh: "素食拿破仑" },
  ],

  // Registry: funds guests can give to through the site. Each fund lists suggested amounts (USD).
  registry: {
    funds: [
      {
        en: "Honeymoon Fund", zh: "蜜月基金",
        desc: "Help us make memories on our first trip as newlyweds.",
        amounts: [
          { usd: 50, en: "Cocktails for two", zh: "两杯鸡尾酒" },
          { usd: 100, en: "A dinner out", zh: "一顿晚餐" },
          { usd: 150, en: "A day excursion", zh: "一日游" },
          { usd: 250, en: "A night's stay", zh: "一晚住宿" },
          { usd: 500, en: "Toward our flights", zh: "机票" },
        ],
      },
      {
        en: "Our First Home", zh: "新家基金",
        desc: "Help us turn our first home together into a cozy one.",
        amounts: [
          { usd: 50, en: "Something for the kitchen", zh: "厨房小物" },
          { usd: 100, en: "Cozy linens", zh: "床品" },
          { usd: 150, en: "Home décor", zh: "家居装饰" },
          { usd: 250, en: "A piece of furniture", zh: "一件家具" },
          { usd: 500, en: "Toward the down payment", zh: "首付的一小步" },
        ],
      },
      {
        en: "Date Nights", zh: "约会基金",
        desc: "Treat us to a night out in our first year of marriage.",
        amounts: [
          { usd: 50, en: "Movie night", zh: "电影之夜" },
          { usd: 100, en: "Dinner date", zh: "晚餐约会" },
          { usd: 150, en: "Concert tickets", zh: "演出门票" },
          { usd: 250, en: "A weekend getaway", zh: "周末小旅行" },
          { usd: 500, en: "An anniversary trip", zh: "周年旅行" },
        ],
      },
    ],
    // How guests send money. "handle" is the Zelle email / Venmo username; "recipient" is the
    // name the app shows (optional). If "handle" is empty the page shows "details coming soon".
    // An optional "url" may use {handle} {amount} {note}.
    payments: [
      { name: "Zelle", handle: "wedding20270403@gmail.com", recipient: "Lunjia Hu", url: "" },
      { name: "Venmo", handle: "@Lunjia-Hu14", recipient: "", url: "https://venmo.com/{handle}?txn=pay&amount={amount}&note={note}" },
    ],
  },

  // Give up on the RSVP server after this long and show the copy-your-answers fallback
  // (Google's servers cannot be reached from mainland China).
  requestTimeoutMs: 15000,

  // Largest party size selectable in the form
  maxGuests: 6,

  // Google Apps Script web app that stores RSVPs in the Google Sheet.
  // Leave empty to test locally (responses are only logged to the console).
  // See README.md (in this folder) for setup.
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycby9_qBddkrS5Fimw-kR2tJ7n2lNt-xatLKWmcCmpZI5_kqvX8sVD2LVDCznve5k93nf/exec",
};

/* ---------- Fill in dates ---------- */
const fills = {
  "date-en": CONFIG.dateEn,
  "date-zh": CONFIG.dateZh,
  "deadline-en": CONFIG.deadlineEn,
  "deadline-zh": CONFIG.deadlineZh,
};
document.querySelectorAll("[data-fill]").forEach((el) => {
  const v = fills[el.dataset.fill];
  if (v) el.textContent = v;
});

/* ---------- Countdown ---------- */
(function countdown() {
  const el = document.getElementById("countdown");
  const target = new Date(CONFIG.weddingDate);
  const days = Math.ceil((target - new Date()) / 86400000);
  if (days > 1) el.textContent = `${days} days to go · 还有 ${days} 天`;
  else if (days === 1) el.textContent = "Tomorrow · 明天";
  else if (days === 0) el.textContent = "Today · 就是今天";
})();

/* ---------- Navigation ---------- */
const nav = document.getElementById("nav");
const toggle = nav.querySelector(".nav-toggle");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
nav.querySelectorAll(".nav-links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

/* ---------- Registry (gift funds) ---------- */
(function registry() {
  const wrap = document.getElementById("funds");
  const payList = document.getElementById("pay-list");
  const choiceEl = document.getElementById("gift-choice");
  if (!wrap || !CONFIG.registry) return;
  let choice = null; // { fund, usd }  (usd null = other amount)

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function renderPayments() {
    payList.replaceChildren();
    CONFIG.registry.payments.forEach((p) => {
      const li = make("li");
      li.append(make("span", "pay-name", p.name));
      if (!p.handle) {
        li.append(make("span", "pay-pending", "Details coming soon · 即将更新"));
      } else {
        li.append(make("span", "pay-handle", p.recipient ? `${p.handle} (${p.recipient})` : p.handle));
        if (p.url) {
          const note = choice ? `Wedding gift - ${choice.fund.en}` : "Wedding gift";
          const a = make("a", "btn btn-outline", `Open ${p.name}`);
          a.href = p.url
            .replace("{handle}", encodeURIComponent(p.handle.replace(/^@/, "")))
            .replace("{amount}", choice && choice.usd ? String(choice.usd) : "")
            .replace("{note}", encodeURIComponent(note));
          a.target = "_blank"; a.rel = "noopener";
          li.append(a);
        }
      }
      payList.append(li);
    });
  }

  function select(fund, usd, btn) {
    choice = { fund, usd };
    wrap.querySelectorAll(".amount").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    choiceEl.textContent = usd
      ? `${fund.en} · $${usd} — thank you! · ${fund.zh} ${usd} 美元，感谢您的心意！`
      : `${fund.en} · any amount — thank you! · ${fund.zh}，金额随意，感谢您的心意！`;
    choiceEl.hidden = false;
    renderPayments();
  }

  CONFIG.registry.funds.forEach((fund) => {
    const card = make("article", "card fund");
    card.append(make("h3", "", fund.en), make("p", "zh", fund.zh), make("p", "muted", fund.desc));
    const list = make("div", "amounts");
    const add = (usd, en, zh) => {
      const b = make("button", "amount");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.append(make("strong", "", usd ? `$${usd}` : "Other"), make("span", "", en), make("span", "zh", zh));
      b.addEventListener("click", () => select(fund, usd, b));
      list.append(b);
    };
    fund.amounts.forEach((a) => add(a.usd, a.en, a.zh));
    add(null, "Any amount", "其他金额");
    card.append(list);
    wrap.append(card);
  });
  renderPayments();
})();

/* ---------- Reveal on scroll ---------- */
const revealTargets = document.querySelectorAll(
  ".section .title, .section .flourish, .welcome p, .timeline li, .card, .faq details, .rsvp-card"
);
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealTargets.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}

/* ---------- RSVP form ---------- */
const form = document.getElementById("rsvp-form");
const attendingBlock = form.querySelector(".if-attending");
const guestsSelect = form.elements.guests;
const guestList = document.getElementById("guest-list");
const errorEl = form.querySelector(".form-error");
const submitBtn = form.querySelector("button[type=submit]");
const statusEl = document.querySelector(".rsvp-status");
const thanks = document.querySelector(".thanks");
const editBox = thanks.querySelector(".edit-box");
const editLinkInput = document.getElementById("edit-link");

const isAppsScript = /^https:\/\/script\.google\.com\//.test(CONFIG.rsvpEndpoint);
const CODE_KEY = "yl_rsvp_code";
let editingCode = null;

function store(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (_) {} }
function load(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function siteBase() { return location.origin + location.pathname.replace(/index\.html$/, ""); }
function editLink(code) { return `${siteBase()}#rsvp=${code}`; }

// Party-size options
for (let i = 1; i <= CONFIG.maxGuests; i++) {
  guestsSelect.add(new Option(i === 1 ? "1 · Just me 仅本人" : `${i}`, String(i)));
}

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k === "html") n.innerHTML = v;
    else n.setAttribute(k, v);
  }
  children.forEach((c) => n.append(c));
  return n;
}

function guestBlock(i) {
  const id = (f) => `guest_${i}_${f}`;
  const select = el("select", { id: id("entree"), name: id("entree") });
  select.add(new Option("Please select · 请选择", ""));
  CONFIG.entrees.forEach((e) => select.add(new Option(`${e.en} · ${e.zh}`, e.en)));

  const nameField = i === 1
    ? el("p", { class: "guest-self" }, [
        el("span", { class: "guest-self-name", "data-mirror": "name", text: form.elements.name.value || "—" }),
      ])
    : el("div", { class: "field" }, [
        el("label", { for: id("name"), html: 'Name of your partner or child (for name card) <span class="zh">伴侣或孩子的名字（用于桌卡）</span>' }),
        el("input", { id: id("name"), name: id("name"), type: "text", autocomplete: "off" }),
      ]);

  return el("div", { class: "guest", "data-guest": String(i) }, [
    el("p", { class: "guest-title", html: i === 1 ? 'Guest 1 · You <span class="zh">本人</span>' : `Guest ${i} <span class="zh">同行的伴侣或孩子</span>` }),
    nameField,
    el("div", { class: "field" }, [
      el("label", { for: id("entree"), html: 'Entrée <span class="zh">主菜</span>' }),
      select,
    ]),
    el("div", { class: "field" }, [
      el("label", { for: id("dietary"), html: 'Dietary restrictions or allergies <span class="zh">饮食忌口或过敏（没有可留空）</span>' }),
      el("input", { id: id("dietary"), name: id("dietary"), type: "text", placeholder: "e.g. nut allergy, no pork · 如：坚果过敏、不吃猪肉" }),
    ]),
  ]);
}

function mirrorName() {
  guestList.querySelectorAll('[data-mirror="name"]').forEach((s) => (s.textContent = form.elements.name.value || "—"));
}

function renderGuests() {
  const n = Number(guestsSelect.value) || 1;
  // keep what people already typed
  const saved = {};
  guestList.querySelectorAll("input, select").forEach((f) => (saved[f.name] = f.value));
  guestList.replaceChildren(...Array.from({ length: n }, (_, k) => guestBlock(k + 1)));
  guestList.querySelectorAll("input, select").forEach((f) => {
    if (saved[f.name] !== undefined) f.value = saved[f.name];
  });
}
guestsSelect.addEventListener("change", renderGuests);
form.elements.name.addEventListener("input", mirrorName);
renderGuests();

form.querySelectorAll('input[name="attending"]').forEach((r) =>
  r.addEventListener("change", () => {
    attendingBlock.hidden = form.attending.value !== "yes";
  })
);

const childrenBlock = form.querySelector(".if-children");
function syncChildren() { childrenBlock.hidden = form.children.value !== "yes"; }
form.querySelectorAll('input[name="children"]').forEach((r) => r.addEventListener("change", syncChildren));

/* ---------- Status banner (editing / errors) ---------- */
function showStatus(html, actions = []) {
  statusEl.replaceChildren();
  statusEl.append(el("p", { html }));
  if (actions.length) {
    statusEl.append(el("p", { class: "status-actions" }, actions.map((a) => {
      const b = el("button", { type: "button", class: "link-btn", html: a.label });
      b.addEventListener("click", a.onClick);
      return b;
    })));
  }
  statusEl.hidden = false;
}
function hideStatus() { statusEl.hidden = true; statusEl.replaceChildren(); }

function setChecked(name, value) {
  const r = form.querySelector(`input[name="${name}"][value="${value}"]`);
  if (r) r.checked = true;
}

function prefill(rsvp) {
  form.reset();
  form.elements.name.value = rsvp.name || "";
  form.elements.email.value = rsvp.email || "";
  setChecked("attending", rsvp.attending);
  attendingBlock.hidden = rsvp.attending !== "yes";
  const guests = rsvp.guests || [];
  guestsSelect.value = String(Math.min(Math.max(guests.length, 1), CONFIG.maxGuests));
  guestList.replaceChildren();
  renderGuests();
  guests.slice(0, CONFIG.maxGuests).forEach((g, k) => {
    const i = k + 1;
    if (i > 1 && form.elements[`guest_${i}_name`]) form.elements[`guest_${i}_name`].value = g.name || "";
    const sel = form.elements[`guest_${i}_entree`];
    if (sel && [...sel.options].some((o) => o.value === g.entree)) sel.value = g.entree; // else guest re-picks
    if (form.elements[`guest_${i}_dietary`]) form.elements[`guest_${i}_dietary`].value = g.dietary || "";
  });
  if (rsvp.lodging) setChecked("lodging", rsvp.lodging);
  if (rsvp.shuttle) setChecked("shuttle", rsvp.shuttle);
  if (rsvp.children) setChecked("children", rsvp.children);
  form.elements.children_detail.value = rsvp.children_detail || "";
  syncChildren();
  form.elements.message.value = rsvp.message || "";
  mirrorName();
}

function showEditingBanner(editable, deadline) {
  if (editable === false) {
    showStatus(
      `Changes closed on ${deadline || CONFIG.editDeadlineEn}. Please contact us directly if anything has changed.<br><span class="zh">修改已于 ${CONFIG.editDeadlineZh} 截止，如有变化请直接联系我们。</span>`,
      [{ label: "Start a new RSVP · 填写新的回复", onClick: startNew }]
    );
    submitBtn.disabled = true;
    return;
  }
  submitBtn.disabled = false;
  showStatus(
    'You are changing your RSVP — submitting will replace your previous reply.<br><span class="zh">您正在修改回复，提交后将替换之前的回复。</span>',
    [{ label: "Not you? Start a new RSVP · 不是您？填写新的回复", onClick: startNew }]
  );
}

function startNew() {
  editingCode = null;
  store(CODE_KEY, null);
  form.reset();
  guestList.replaceChildren();
  renderGuests();
  attendingBlock.hidden = true;
  syncChildren();
  submitBtn.disabled = false;
  hideStatus();
  errorEl.hidden = true;
  form.querySelector(".offline-box").hidden = true;
  thanks.hidden = true;
  form.hidden = false;
  if (/^#rsvp=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#rsvp");
}

// fetch() that gives up after CONFIG.requestTimeoutMs instead of hanging forever
function fetchT(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CONFIG.requestTimeoutMs);
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

async function loadFromCode(code) {
  showStatus("Loading your RSVP… <span class=\"zh\">正在读取您的回复…</span>");
  try {
    const res = await fetchT(`${CONFIG.rsvpEndpoint}?code=${encodeURIComponent(code)}`);
    const j = await res.json();
    if (j.ok) {
      editingCode = code;
      store(CODE_KEY, code);
      thanks.hidden = true;
      form.hidden = false;
      prefill(j.rsvp);
      showEditingBanner(j.editable, j.deadline);
    } else if (j.error === "replaced") {
      if (load(CODE_KEY) === code) store(CODE_KEY, null);
      showStatus(
        'This link is for an earlier reply that has since been updated. Please use the link in your most recent confirmation email.<br><span class="zh">此链接对应的回复已被更新，请使用最新确认邮件中的链接。</span>',
        [{ label: "Start a new RSVP · 填写新的回复", onClick: startNew }]
      );
    } else {
      if (load(CODE_KEY) === code) store(CODE_KEY, null);
      showStatus("We couldn’t find this RSVP. <span class=\"zh\">未找到该回复。</span>", [{ label: "Start a new RSVP · 填写新的回复", onClick: startNew }]);
    }
  } catch (err) {
    console.error(err);
    showStatus("We couldn’t load your RSVP right now — please try again later.<br><span class=\"zh\">暂时无法读取您的回复，请稍后再试。</span>");
  }
}

/* ---------- Validation & sending ---------- */
function validate() {
  const missing = [];
  form.querySelectorAll(".invalid").forEach((x) => x.classList.remove("invalid"));
  const flag = (field, label) => { field.classList.add("invalid"); if (!missing.includes(label)) missing.push(label); };

  const name = form.elements.name, email = form.elements.email;
  if (!name.value.trim()) flag(name, "name · 姓名");
  if (!email.value.trim() || !email.checkValidity()) flag(email, "email · 邮箱");
  if (!form.attending.value) missing.push("attendance · 是否出席");

  if (form.attending.value === "yes") {
    guestList.querySelectorAll(".guest").forEach((g) => {
      const i = g.dataset.guest;
      const gName = form.elements[`guest_${i}_name`];
      const entree = form.elements[`guest_${i}_entree`];
      if (gName && !gName.value.trim()) flag(gName, "guest names · 宾客姓名");
      if (!entree.value) flag(entree, "entrée for each guest · 每位宾客的主菜");
    });
    if (!form.lodging.value) missing.push("lodging · 是否住宿");
    if (!form.shuttle.value) missing.push("airport ride · 是否需要机场接送");
    if (!form.children.value) missing.push("children · 是否有孩子同行");
  }
  return missing;
}

async function send(data) {
  const url = CONFIG.rsvpEndpoint.trim();
  if (!url) {
    console.info("[RSVP preview] No endpoint configured. Data:", Object.fromEntries(data));
    await new Promise((r) => setTimeout(r, 600));
    return { ok: true, preview: true };
  }
  if (isAppsScript) {
    // Form-encoded body keeps this a "simple" CORS request; Apps Script allows reading the reply.
    const res = await fetchT(url, { method: "POST", body: new URLSearchParams(data) });
    return res.json();
  }
  const res = await fetchT(url, { method: "POST", body: data, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { ok: true };
}

/* ---------- Fallback when the RSVP server cannot be reached ---------- */
const offlineBox = form.querySelector(".offline-box");
const offlineText = document.getElementById("offline-text");
const submitLabel = submitBtn.innerHTML;

function answersAsText(data) {
  const yn = (v) => (v === "yes" ? "Yes 是" : v === "no" ? "No 否" : "—");
  const lines = [
    "Wedding RSVP · 婚礼回复 (Yucheng & Lunjia)",
    `Name 姓名: ${data.get("name") || ""}`,
    `Email 邮箱: ${data.get("email") || ""}`,
    `Attending 出席: ${yn(data.get("attending"))}`,
  ];
  if (data.get("attending") === "yes") {
    const n = Number(data.get("guests")) || 1;
    lines.push(`Guests 人数: ${n}`);
    for (let i = 1; i <= n; i++) {
      const diet = data.get(`guest_${i}_dietary`);
      lines.push(`  ${i}. ${data.get(`guest_${i}_name`) || ""} / ${data.get(`guest_${i}_entree`) || ""}${diet ? ` / ${diet}` : ""}`);
    }
    lines.push(`Room 住宿: ${yn(data.get("lodging"))}`);
    lines.push(`SFO ride 机场接送: ${yn(data.get("shuttle"))}`);
    lines.push(`Children 孩子: ${yn(data.get("children"))}${data.get("children_detail") ? ` (${data.get("children_detail")})` : ""}`);
  }
  if (data.get("message")) lines.push(`Note 留言: ${data.get("message")}`);
  return lines.join("\n");
}

function showOffline(data) {
  offlineText.value = answersAsText(data);
  offlineBox.hidden = false;
  offlineBox.scrollIntoView({ behavior: "smooth", block: "center" });
}

offlineBox.querySelector(".btn-copy-answers").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const label = btn.innerHTML;
  try { await navigator.clipboard.writeText(offlineText.value); }
  catch (_) { offlineText.focus(); offlineText.select(); try { document.execCommand("copy"); } catch (__) {} }
  btn.innerHTML = "Copied <span>已复制</span>";
  setTimeout(() => (btn.innerHTML = label), 2500);
});

const SERVER_ERRORS = {
  invalid: "Please check your name and email. · 请检查姓名和邮箱。",
  closed: `Changes closed on ${CONFIG.editDeadlineEn}. Please contact us directly. · 修改已截止，请直接联系我们。`,
  replaced: "This RSVP link is out of date — please use the link in your latest confirmation email, or start a new RSVP. · 此链接已失效，请使用最新确认邮件中的链接，或填写新的回复。",
  not_found: "We couldn’t find this RSVP — please start a new one. · 未找到该回复，请重新填写。",
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.hidden = true;
  if (form._gotcha.value) return; // bot

  const missing = validate();
  if (missing.length) {
    errorEl.innerHTML = `Please complete: ${missing.map((m) => m.split(" · ")[0]).join(", ")}<br><span class="zh">请填写：${missing.map((m) => m.split(" · ")[1]).join("、")}</span>`;
    errorEl.hidden = false;
    return;
  }

  const data = new FormData(form);
  data.delete("_gotcha");
  if (data.get("attending") === "yes") {
    data.set("guest_1_name", form.elements.name.value.trim());
    if (data.get("children") !== "yes") data.delete("children_detail");
  } else {
    for (const k of [...data.keys()]) {
      if (k.startsWith("guest") || ["lodging", "shuttle", "children", "children_detail"].includes(k)) data.delete(k);
    }
  }
  data.append("submitted_at", new Date().toISOString());
  data.append("edit_base", siteBase());
  if (editingCode) data.append("rsvp_code", editingCode);

  submitBtn.disabled = true;
  submitBtn.innerHTML = "Sending… <span>正在提交，请稍候…</span>";
  offlineBox.hidden = true;
  try {
    const result = await send(data);
    if (!result || !result.ok) {
      errorEl.textContent = SERVER_ERRORS[result && result.error] || "Something went wrong — please try again. · 提交失败，请稍后再试。";
      errorEl.hidden = false;
      return;
    }
    const yes = data.get("attending") === "yes";
    thanks.querySelector(".thanks-msg").innerHTML = yes
      ? "We can’t wait to celebrate with you.<br><span class=\"zh\">期待与您共度这一天。</span>"
      : "You will be missed — thank you for letting us know.<br><span class=\"zh\">我们会想念您，感谢告知。</span>";

    if (result.code) {
      editingCode = result.code;
      store(CODE_KEY, result.code);
      editLinkInput.value = editLink(result.code);
      const email = data.get("email");
      thanks.querySelector(".email-note").innerHTML = result.email_sent
        ? `We’ve emailed a confirmation with this link to <b>${email.replace(/[<>&]/g, "")}</b>.<br><span class="zh">确认邮件（含此链接）已发送至您的邮箱。</span>`
        : 'Please save this link — you can use it to change your reply later.<br><span class="zh">请保存此链接，之后可用它修改回复。</span>';
      editBox.hidden = false;
    } else {
      editBox.hidden = true;
    }
    if (/^#rsvp=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#rsvp");
    hideStatus();
    form.hidden = true;
    thanks.hidden = false;
    thanks.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    console.error(err);
    showOffline(data);
  } finally {
    submitBtn.innerHTML = submitLabel;
    if (statusEl.hidden || !/closed/i.test(statusEl.textContent)) submitBtn.disabled = false;
  }
});

/* ---------- Thank-you actions ---------- */
thanks.querySelector(".btn-copy").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(editLinkInput.value); }
  catch (_) { editLinkInput.select(); document.execCommand("copy"); }
  btn.textContent = "Copied · 已复制";
  setTimeout(() => (btn.textContent = "Copy · 复制"), 2000);
});
thanks.querySelector(".btn-change").addEventListener("click", () => {
  thanks.hidden = true;
  form.hidden = false;
  showEditingBanner(true);
  document.getElementById("rsvp").scrollIntoView({ behavior: "smooth" });
});

/* ---------- Open an edit link / remember this device ---------- */
if (isAppsScript) {
  const m = location.hash.match(/^#rsvp=([A-Za-z0-9]{16,64})$/);
  if (m) {
    loadFromCode(m[1]).then(() => document.getElementById("rsvp").scrollIntoView());
  } else if (load(CODE_KEY)) {
    showStatus(
      'You’ve already replied on this device.<br><span class="zh">您已在此设备上回复过。</span>',
      [{ label: "View or change my RSVP · 查看或修改我的回复", onClick: () => loadFromCode(load(CODE_KEY)) }]
    );
  }
}
