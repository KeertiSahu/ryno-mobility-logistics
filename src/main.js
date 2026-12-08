import {
  services, steps, periods, kpiMeta, hourly, fleet, fails, mini, regions, hubs, routes, faqs,
} from "./data.js";
import { initControl } from "./control.js";
import { enhanceSelect } from "./ui.js";

const $ = (s, r = document) => r.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n) => n.toLocaleString("en-IN");
const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(0) + "K" : String(n));

const icons = {
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8" />',
  truck: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19a2 2 0 100-4 2 2 0 000 4zM18 19a2 2 0 100-4 2 2 0 000 4z"/>',
  warehouse: '<path d="M3 21V9l9-5 9 5v12M7 21v-7h10v7M7 17h10"/>',
  snow: '<path d="M12 2v20M4.9 6l14.2 12M19.1 6L4.9 18M9 3l3 2 3-2M9 21l3-2 3 2"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  return: '<path d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3"/>',
};

/* ---------- nav ---------- */
const nav = $("#nav");
addEventListener("scroll", () => nav.classList.toggle("is-scrolled", scrollY > 8), { passive: true });
const burger = $("#burger"), links = $("#navLinks");
burger.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
});
links.addEventListener("click", () => { links.classList.remove("open"); burger.setAttribute("aria-expanded", false); });

/* scroll-spy: highlight the nav link for the section crossing the middle of the viewport */
const spyLinks = new Map([...links.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a]));
const setActiveLink = (id) => spyLinks.forEach((a, k) => (k === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
const spyIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) setActiveLink(en.target.id);
    else if (spyLinks.get(en.target.id)?.hasAttribute("aria-current")) setActiveLink(null);
  });
}, { rootMargin: "-45% 0px -54% 0px" });
spyLinks.forEach((_, id) => { const sec = document.getElementById(id); if (sec) spyIO.observe(sec); });

/* ---------- hero route map ---------- */
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  parent?.appendChild(n);
  return n;
}
function drawMap(svg, { animate = true, labels = true } = {}) {
  svg.innerHTML = "";
  const g = el("g", {}, svg);
  // faint grid
  for (let x = 0; x <= 600; x += 40) el("line", { x1: x, y1: 0, x2: x, y2: 460, stroke: "#ffffff", "stroke-opacity": 0.05 }, g);
  for (let y = 0; y <= 460; y += 40) el("line", { x1: 0, y1: y, x2: 600, y2: y, stroke: "#ffffff", "stroke-opacity": 0.05 }, g);

  routes.forEach(([a, b], i) => {
    const A = hubs[a], B = hubs[b];
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - 30;
    const d = `M${A.x},${A.y} Q${mx},${my} ${B.x},${B.y}`;
    const p = el("path", { d, fill: "none", stroke: "#2c4a70", "stroke-width": 1.6 }, g);
    if (animate && !reduce) {
      const c = el("circle", { r: 3.6, fill: i % 3 === 0 ? "#14B8A6" : "#FF6B1A" }, g);
      const m = el("animateMotion", { dur: `${5 + (i % 4)}s`, repeatCount: "indefinite", begin: `${-i * 0.9}s`, path: d }, c);
    }
  });
  hubs.forEach((h) => {
    if (h.main) el("circle", { cx: h.x, cy: h.y, r: 16, fill: "#FF6B1A", "fill-opacity": 0.18 }, g);
    el("circle", { cx: h.x, cy: h.y, r: h.main ? 7 : 5, fill: h.main ? "#FF6B1A" : "#fff", stroke: "#0B1F3A", "stroke-width": 2 }, g);
    if (labels) {
      const t = el("text", { x: h.x + 11, y: h.y + 4, fill: "#c4d2e6", "font-size": 11, "font-family": "JetBrains Mono, monospace" }, g);
      t.textContent = h.name;
    }
  });
}
drawMap($("#routeMap"));
const hubSvg = el("svg", { viewBox: "0 0 600 460", role: "img", "aria-label": "Hub-and-spoke network map" }, $("#hubs"));
drawMap(hubSvg, { animate: false });

/* ---------- tracking demo ---------- */
$("#trackForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#awb").value.trim().toUpperCase();
  const out = $("#trackResult");
  out.hidden = false;
  if (!/^RYN\d{8}$/.test(v)) {
    out.innerHTML = `<b>Check the number.</b><br><small>AWBs look like RYN84210377. Try that one for a demo.</small>`;
    return;
  }
  out.innerHTML = `<b>${v}</b> · Out for delivery<div class="bar"><i></i></div>
    <small>Hyderabad hub → Gachibowli · 7 stops away · ETA 14:20–14:50</small>`;
  requestAnimationFrame(() => requestAnimationFrame(() => ($(".bar i", out).style.width = "78%")));
});

/* ---------- services ---------- */
$("#serviceGrid").innerHTML = services.map((s) => `
  <article class="card svc" data-reveal>
    <div class="svc__ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[s.icon]}</svg></div>
    <h3>${s.title}</h3><p>${s.text}</p><span class="svc__tag">${s.tag}</span>
  </article>`).join("");

/* ---------- lifecycle steps ---------- */
const events = [
  ["Order created", "Rate locked, AWB issued"], ["Pickup scanned", "Weight + piece count"], ["Inbound scan at hub", "Sorted to lane"],
  ["Departed hub", "Geofence milestone"], ["Out for delivery", "Customer notified"], ["Delivered", "OTP + photo captured"],
];
const stepsEl = $("#steps"), detail = $("#stepDetail");
stepsEl.innerHTML = steps.map((s, i) => `<li><button data-i="${i}"><span class="n">${i + 1}</span><span class="t">${s.t}</span></button></li>`).join("");
function showStep(i) {
  stepsEl.querySelectorAll("button").forEach((b, k) => k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  detail.innerHTML = `<div><h3>${steps[i].t}</h3><p>${steps[i].d}</p></div>
    <div class="evt">▸ ${events[i][0]}<br>▸ ${events[i][1]}</div>`;
}
stepsEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { clearInterval(auto); showStep(+b.dataset.i); } });
let cur = 0; showStep(0);
let auto = reduce ? null : setInterval(() => showStep((cur = (cur + 1) % steps.length)), 4500);

/* ---------- KPI dashboard ---------- */
function countUp(node, to, decimals = 0, ms = 900) {
  if (reduce) { node.textContent = decimals ? to.toFixed(decimals) : fmt(to); return; }
  const t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3), v = to * e;
    node.textContent = decimals ? v.toFixed(decimals) : fmt(Math.round(v));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function sparkline(data, color) {
  const w = 96, h = 36, min = Math.min(...data), max = Math.max(...data), r = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 4 - ((v - min) / r) * (h - 8)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3" fill="${color}"/></svg>`;
}
function renderKpis(key) {
  const P = periods[key];
  $("#kpis").innerHTML = Object.entries(P.kpis).map(([id, k]) => {
    const m = kpiMeta[id];
    const good = m.good === "up" ? k.delta >= 0 : k.delta <= 0;
    const arrow = k.delta >= 0 ? "▲" : "▼";
    const big = id === "deliveries";
    return `<article class="card kpi">
      <div class="kpi__name">${m.name}<span class="info" tabindex="0" data-tip="${m.def}" aria-label="${m.def}">i</span></div>
      <div class="kpi__val"><span data-count="${k.value}" data-dec="${m.decimals || 0}">0</span><small>${m.unit}</small></div>
      <div class="kpi__row"><span class="delta ${good ? "delta--good" : "delta--bad"}">${arrow} ${Math.abs(k.delta)}%</span>${sparkline(k.spark, good ? "#0f9d8f" : "#d6453d")}</div>
      <div class="kpi__tgt">${m.target || "vs previous period"}</div>
    </article>`;
  }).join("");
  document.querySelectorAll("[data-count]").forEach((n) => countUp(n, +n.dataset.count, +n.dataset.dec));
  renderOtd(P);
}

/* line chart with target + tooltip */
function renderOtd(P) {
  const host = $("#otdChart");
  const W = 640, H = 260, m = { l: 36, r: 10, t: 10, b: 24 };
  const data = P.otd, lo = 90, hi = 100;
  const x = (i) => m.l + (i / (data.length - 1)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - (Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * (H - m.t - m.b);
  const line = data.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - m.b} L${x(0)},${H - m.b}Z`;
  const grid = [90, 92, 94, 96, 98, 100].map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e8ef"/><text x="${m.l - 8}" y="${y(v) + 3}" text-anchor="end">${v}</text>`).join("");
  const step = Math.ceil(data.length / 8);
  const xl = P.labels.map((l, i) => (i % step === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${l}</text>` : "")).join("");
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="On-time delivery rate over ${P.label}, ranging ${Math.min(...data)} to ${Math.max(...data)} percent"><g class="axis">${grid}${xl}</g>
    <defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#14B8A6" stop-opacity=".28"/><stop offset="1" stop-color="#14B8A6" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#ga)"/>
    <line x1="${m.l}" x2="${W - m.r}" y1="${y(95)}" y2="${y(95)}" stroke="#FF6B1A" stroke-dasharray="5 4" stroke-width="1.5"/>
    <path id="otdLine" d="${line}" fill="none" stroke="#0f9d8f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle id="hov" r="5" fill="#0f9d8f" stroke="#fff" stroke-width="2" opacity="0"/>
    <rect id="hit" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/></svg><div class="tip" id="otdTip"></div>`;
  const svg = host.querySelector("svg"), tip = $("#otdTip"), hov = $("#hov");
  if (!reduce) { const p = $("#otdLine"), L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset 1.1s ease"; p.style.strokeDashoffset = 0; }
  $("#hit").addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - m.l) / (W - m.l - m.r)) * (data.length - 1));
    const k = Math.max(0, Math.min(data.length - 1, i));
    hov.setAttribute("cx", x(k)); hov.setAttribute("cy", y(data[k])); hov.setAttribute("opacity", 1);
    tip.style.opacity = 1; tip.style.left = (x(k) / W) * r.width + "px"; tip.style.top = (y(data[k]) / H) * r.height + "px";
    tip.textContent = `${P.labels[k]} · ${data[k]}%`;
  });
  $("#hit").addEventListener("pointerleave", () => { hov.setAttribute("opacity", 0); tip.style.opacity = 0; });
}

/* hourly bars */
function renderHourly() {
  const W = 480, H = 260, m = { l: 30, r: 6, t: 10, b: 24 }, max = Math.max(...hourly);
  const bw = (W - m.l - m.r) / 24;
  const bars = hourly.map((v, i) => {
    const h = (v / max) * (H - m.t - m.b), peak = v > max * 0.85;
    return `<rect x="${m.l + i * bw + 1.5}" y="${H - m.b - h}" width="${bw - 3}" height="${h}" rx="2.5" fill="${peak ? "#FF6B1A" : "#c9d4e4"}"><title>${String(i).padStart(2, "0")}:00 · ${v}K deliveries</title></rect>`;
  }).join("");
  const xl = [0, 6, 12, 18, 23].map((i) => `<text x="${m.l + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${String(i).padStart(2, "0")}h</text>`).join("");
  const yl = [0, 50, 100, 150].map((v) => { const yy = H - m.b - (v / max) * (H - m.t - m.b); return `<line x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}" stroke="#e3e8ef"/><text x="${m.l - 6}" y="${yy + 3}" text-anchor="end">${v}</text>`; }).join("");
  $("#hourChart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Deliveries (thousands) by hour. Peaks at 10:00 and 15:00."><g class="axis">${yl}${xl}</g>${bars}</svg>`;
}

/* fleet / fails / mini / regions */
function renderStatic() {
  const total = fleet.reduce((a, b) => a + b.value, 0);
  $("#fleet").innerHTML = `<div class="stack" role="img" aria-label="Fleet status breakdown">${fleet.map((f) => `<i class="c-${f.cls}" style="flex:${f.value}" title="${f.label}"></i>`).join("")}</div>
    <ul class="rows">${fleet.map((f) => `<li><i class="c-${f.cls}"></i>${f.label}<b>${f.value} <span class="muted">(${Math.round((f.value / total) * 100)}%)</span></b></li>`).join("")}</ul>
    <p class="muted" style="margin-top:14px">${total} vehicles · utilisation = in transit + loading ÷ available</p>`;
  const fmax = Math.max(...fails.map((f) => f.value));
  $("#fails").innerHTML = `<div class="hbar">${fails.map((f) => `<div><span>${f.label}<b>${f.value}%</b></span><div class="track2"><i data-w="${(f.value / fmax) * 100}"></i></div></div>`).join("")}</div>`;
  $("#mini").innerHTML = mini.map(([n, v, s]) => `<div><dt>${n}<small>${s}</small></dt><dd>${v}</dd></div>`).join("");
  const rag = (v, t, hi = true) => { const d = hi ? v - t : t - v; return d >= 0 ? "g" : d > -2 ? "a" : "r"; };
  const label = { g: "On target", a: "Watch", r: "Off target" };
  $("#regions").innerHTML = `<thead><tr><th>Region</th><th>Deliveries</th><th>OTD</th><th>FADS</th><th>Avg time</th><th>Fleet util.</th><th>Status</th></tr></thead><tbody>${regions.map((r) => {
    const s = rag(r.otd, 95);
    return `<tr><td>${r.name}</td><td data-l="Deliveries">${fmt(r.deliveries)}</td><td data-l="On-time">${r.otd}%</td><td data-l="First-attempt">${r.fads}%</td><td data-l="Avg time">${r.time} min</td><td data-l="Fleet util.">${r.util}%</td><td data-l="Status"><span class="rag rag--${s}"><i></i>${label[s]}</span></td></tr>`;
  }).join("")}</tbody>`;
  requestAnimationFrame(() => document.querySelectorAll("[data-w]").forEach((n) => (n.style.width = n.dataset.w + "%")));
}

/* period toggle */
$("#period").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  $("#period").querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === b));
  renderKpis(b.dataset.p);
});

/* render KPI section when scrolled into view (so count-up is seen) */
let kpiDone = false;
const kpiIO = new IntersectionObserver(([en]) => {
  if (en.isIntersecting && !kpiDone) { kpiDone = true; renderKpis("30d"); renderHourly(); renderStatic(); }
}, { threshold: 0.15 });
kpiIO.observe($("#performance"));

initControl();

/* ---------- FAQ ---------- */
$("#faqList").innerHTML = faqs.map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("");

/* ---------- quote form ---------- */
enhanceSelect($("#load"));
// Quote requests are emailed to the owner via Web3Forms (https://web3forms.com).
// The access key is public by design: it can only deliver mail to the address it was issued for.
const QUOTE_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_KEY = "59d10d60-e175-4ba7-8297-8567b08e5dd3";
// Builds the notification email. Web3Forms renders each key as a labelled row, in this order.
function emailPayload(d) {
  const kg = Number(d["Weight (kg)"]);
  const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  return {
    access_key: WEB3FORMS_KEY,
    subject: `🚚 New quote request: ${d.Pickup} → ${d.Delivery}`,
    from_name: "Ryno Mobility · Website quotes",
    replyto: d.Email,
    "📍 Pickup": d.Pickup,
    "🏁 Delivery": d.Delivery,
    "📦 Load type": d["Load type"],
    "⚖️ Approx. weight": kg ? `${kg.toLocaleString("en-IN")} kg` : "Not specified",
    "✉️ Customer email (hit Reply)": d.Email,
    "🕒 Received (IST)": when,
    "🌐 Sent from": location.hostname,
  };
}
$("#quoteForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, msg = $("#formMsg"), btn = $("#quoteBtn");
  let ok = true;
  f.querySelectorAll("[required]").forEach((i) => {
    const bad = !i.value.trim() || (i.type === "email" && !/^\S+@\S+\.\S+$/.test(i.value));
    i.setAttribute("aria-invalid", bad); if (bad) ok = false;
  });
  const say = (text, color = "") => { msg.style.color = color; msg.textContent = text; };
  if (!ok) return say("Please complete the highlighted fields.", "var(--red)");
  if (f.elements.botcheck.value) return; // honeypot: bots fill hidden fields

  const data = Object.fromEntries(new FormData(f));
  delete data.botcheck;
  btn.disabled = true; btn.textContent = "Sending…"; say("");
  try {
    const res = await fetch(QUOTE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(emailPayload(data)),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.success) throw new Error(out.message || res.status);
    say("Thanks. We'll send your rate and transit time within one business day.", "var(--teal)");
    f.reset();
  } catch (err) {
    say("Sorry, we couldn't send that. Please try again in a moment.", "var(--red)");
  } finally {
    btn.disabled = false; btn.textContent = "Request quote";
  }
});

/* ---------- reveal on scroll ---------- */
const rIO = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); rIO.unobserve(en.target); } }), { threshold: 0.12 });
document.querySelectorAll("[data-reveal]").forEach((n, i) => { n.style.transitionDelay = (i % 3) * 80 + "ms"; rIO.observe(n); });
