// Live control-tower simulation: moving fleet, event feed, exceptions you can act on.
// Pure client-side; all numbers are simulated.
import { hubs, routes } from "./data.js";
import { enhanceSelect } from "./ui.js";

const NS = "http://www.w3.org/2000/svg";
const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => Math.round(n).toLocaleString("en-IN");

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  parent?.appendChild(n);
  return n;
}

const TYPES = [
  { name: "EV Van", cap: 900, cold: false },
  { name: "EV Truck", cap: 7500, cold: false },
  { name: "Cold-chain EV", cap: 2200, cold: true },
  { name: "3W EV", cap: 500, cold: false },
];
const FLEET_SIZE = 16;

export function initControl() {
  const host = $("#ctMap");
  if (!host) return;

  /* ---------- world ---------- */
  const adj = hubs.map(() => []);
  routes.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const ctrl = (a, b) => ({ x: (hubs[a].x + hubs[b].x) / 2, y: (hubs[a].y + hubs[b].y) / 2 - 30 });
  const curve = (a, b) => { const C = ctrl(a, b); return `M${hubs[a].x},${hubs[a].y} Q${C.x},${C.y} ${hubs[b].x},${hubs[b].y}`; };
  const pos = (v) => {
    const A = hubs[v.from], B = hubs[v.to], C = ctrl(v.from, v.to), t = v.t, u = 1 - t;
    return { x: u * u * A.x + 2 * u * t * C.x + t * t * B.x, y: u * u * A.y + 2 * u * t * C.y + t * t * B.y };
  };

  const state = {
    running: true, visible: false, speed: 1, acc: 0,
    clock: Date.now(), delivered: 48210, ot: 96.4, tot: 100, saved: 0, missed: 0,
    nextAlertIn: 5, alertSeq: 0, selected: null,
  };
  const alerts = [];

  const vehicles = Array.from({ length: FLEET_SIZE }, (_, i) => {
    const [a, b] = pick(routes), flip = Math.random() < 0.5;
    const type = TYPES[i % 4 === 3 ? 3 : i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0];
    return {
      id: `RY-${1004 + i * 7}`, type,
      from: flip ? a : b, to: flip ? b : a, t: Math.random() * 0.9,
      speed: rnd(0.035, 0.06), status: "transit", wait: 0,
      battery: ri(48, 96), load: Math.round(type.cap * rnd(0.45, 0.95)),
      alert: null,
    };
  });

  /* ---------- static map ---------- */
  for (let x = 0; x <= 600; x += 40) el("line", { x1: x, y1: 0, x2: x, y2: 460, stroke: "#fff", "stroke-opacity": 0.05 }, host);
  for (let y = 0; y <= 460; y += 40) el("line", { x1: 0, y1: y, x2: 600, y2: y, stroke: "#fff", "stroke-opacity": 0.05 }, host);
  routes.forEach(([a, b]) => el("path", { d: curve(a, b), fill: "none", stroke: "#2c4a70", "stroke-width": 1.6 }, host));
  const selPath = el("path", { fill: "none", stroke: "#FF6B1A", "stroke-width": 2.4, "stroke-dasharray": "6 5", opacity: 0 }, host);
  hubs.forEach((h) => {
    if (h.main) el("circle", { cx: h.x, cy: h.y, r: 16, fill: "#FF6B1A", "fill-opacity": 0.18 }, host);
    el("circle", { cx: h.x, cy: h.y, r: h.main ? 7 : 5, fill: h.main ? "#FF6B1A" : "#fff", stroke: "#0B1F3A", "stroke-width": 2 }, host);
    el("text", { x: h.x + 11, y: h.y + 4, fill: "#c4d2e6", "font-size": 11, "font-family": "JetBrains Mono, monospace" }, host).textContent = h.name;
  });
  const layer = el("g", {}, host);
  vehicles.forEach((v) => {
    const g = el("g", { class: "veh", "data-id": v.id }, layer);
    el("circle", { class: "veh__ring", r: 11, fill: "none" }, g);
    el("circle", { class: "veh__hit", r: 13, fill: "transparent" }, g);
    el("circle", { class: "veh__dot", r: 5 }, g);
    el("title", {}, g).textContent = `${v.id} · ${v.type.name}`;
    v.node = g;
  });

  /* ---------- feed / alerts / panel ---------- */
  const feed = $("#feed");
  const clockStr = () => new Date(state.clock).toTimeString().slice(0, 8);
  // Routine events (ok/info) are queued and released slowly so the feed stays readable.
  // Warnings and criticals show immediately.
  const queue = [];
  let sinceFlush = 0;
  function push(kind, text) {
    const li = document.createElement("li");
    li.className = `ev ev--${kind}`;
    const t = document.createElement("time"); t.textContent = clockStr();
    const s = document.createElement("span"); s.textContent = text;
    li.append(t, s);
    feed.prepend(li);
    while (feed.children.length > 12) feed.lastChild.remove();
  }
  function log(kind, text) {
    if (kind === "warn" || kind === "crit") return push(kind, text);
    queue.push([kind, text]);
    while (queue.length > 3) queue.shift();
  }
  function flushFeed() {
    if (++sinceFlush >= 6 && queue.length) { sinceFlush = 0; push(...queue.shift()); }
  }

  const alertsEl = $("#alerts");
  function renderAlerts() {
    $("#alertCount").textContent = alerts.length;
    $("#alertCount").dataset.n = alerts.length;
    if (!alerts.length) { alertsEl.innerHTML = `<li class="empty">All clear. No open exceptions.</li>`; return; }
    alertsEl.innerHTML = alerts.map((a) => `
      <li class="al al--${a.sev}" data-a="${a.id}">
        <div class="al__top"><span class="al__sev">${a.sev === "crit" ? "Critical" : "Warning"}</span>
          <button class="al__veh" data-v="${a.vid}">${a.vid}</button></div>
        <b>${a.title}</b><p>${a.detail}</p>
        <div class="al__act">${a.actions.map((x, i) => `<button class="chip-btn" data-i="${i}">${x.label}</button>`).join("")}</div>
      </li>`).join("");
  }
  alertsEl.addEventListener("click", (e) => {
    const li = e.target.closest("[data-a]"); if (!li) return;
    const a = alerts.find((x) => x.id === +li.dataset.a); if (!a) return;
    if (e.target.dataset.v) return select(e.target.dataset.v);
    const b = e.target.closest("[data-i]"); if (b) resolve(a, a.actions[+b.dataset.i]);
  });

  const panel = $("#vehPanel"), pick$ = $("#vehPick");
  pick$.innerHTML = `<option value="">Inspect a vehicle…</option>` + vehicles.map((v) => `<option value="${v.id}">${v.id} · ${v.type.name}</option>`).join("");
  pick$.addEventListener("change", () => select(pick$.value || null));
  enhanceSelect(pick$);
  function select(id) {
    state.selected = id; pick$.value = id || "";
    vehicles.forEach((v) => v.node.classList.toggle("is-sel", v.id === id));
    renderPanel();
  }
  host.addEventListener("click", (e) => {
    const g = e.target.closest(".veh"); select(g ? g.dataset.id : null);
  });
  const STATUS = { transit: "In transit", dwell: "Unloading at hub", charging: "Charging" };
  function renderPanel() {
    const v = vehicles.find((x) => x.id === state.selected);
    if (!v) {
      selPath.setAttribute("opacity", 0);
      panel.innerHTML = `<p class="muted">Select a vehicle on the map, or an alert, to see its trip.</p>`; return;
    }
    selPath.setAttribute("d", curve(v.from, v.to)); selPath.setAttribute("opacity", 1);
    const eta = Math.max(0, Math.round(((1 - v.t) / (v.speed * (v.alert ? 0.3 : 1))) * 1.5));
    const bcls = v.battery < 30 ? "low" : v.battery < 55 ? "mid" : "ok";
    panel.innerHTML = `
      <div class="vp__head"><b>${v.id}</b><span class="badge">${v.type.name}</span></div>
      <p class="vp__route">${hubs[v.from].name} → ${hubs[v.to].name}</p>
      <dl class="vp__grid">
        <div><dt>Status</dt><dd>${v.alert ? "Exception" : STATUS[v.status]}</dd></div>
        <div><dt>ETA</dt><dd>${v.status === "transit" ? eta + " min" : "—"}</dd></div>
        <div><dt>Load</dt><dd>${fmt(v.load)} kg</dd></div>
        <div><dt>Battery</dt><dd>${Math.round(v.battery)}%</dd></div>
      </dl>
      <div class="meter"><span>Trip progress</span><i style="--w:${Math.round(v.t * 100)}%"></i></div>
      <div class="meter meter--${bcls}"><span>Battery</span><i style="--w:${Math.round(v.battery)}%"></i></div>
      ${v.alert ? `<p class="vp__alert">⚠ ${v.alert.title}</p>` : ""}`;
  }

  /* ---------- simulation rules ---------- */
  function nextHub(v) {
    const opts = adj[v.to].filter((h) => h !== v.from);
    return pick(opts.length ? opts : adj[v.to]);
  }
  function depart(v) {
    v.from = v.to; v.to = nextHub(v); v.t = 0; v.status = "transit"; v.speed = rnd(0.035, 0.06);
    v.load = Math.round(v.type.cap * rnd(0.45, 0.95));
    if (Math.random() < 0.2) log("info", `${v.id} departed ${hubs[v.from].name} → ${hubs[v.to].name} · ${fmt(v.load)} kg`);
  }
  function arrive(v) {
    const hub = hubs[v.to].name, drops = v.type.cap > 3000 ? ri(90, 220) : ri(25, 110);
    state.delivered += drops; state.tot += 1;
    if (v.alert) {
      state.missed++; closeAlert(v.alert);
      log("crit", `${v.id} reached ${hub} late. SLA missed on ${drops} parcels`);
    } else if (Math.random() < 0.03) {
      log("warn", `${v.id} reached ${hub} 11 min behind plan · ${drops} parcels`);
    } else {
      state.ot += 1;
      log("ok", `${v.id} delivered ${drops} parcels at ${hub}`);
    }
    if (state.tot > 150) { state.ot *= 0.66; state.tot *= 0.66; }
    v.battery -= ri(5, 12);
    if (v.battery < 25) {
      v.status = "charging"; v.wait = rnd(7, 11);
      log("warn", `${v.id} charging at ${hub} (${Math.round(Math.max(v.battery, 4))}%)`);
    } else { v.status = "dwell"; v.wait = rnd(1.5, 3); }
  }

  const KINDS = {
    traffic: (v) => ({
      sev: "warn", title: `Delay on ${hubs[v.from].name} → ${hubs[v.to].name}`,
      detail: `Road closure ahead · est. +${ri(14, 35)} min`,
      actions: [
        { label: "Reroute via bypass", fb: `Rerouted ${v.id} via bypass. ETA recovered` },
        { label: "Notify customers", fb: `Customers notified, ${v.id} slot re-promised` },
      ],
    }),
    battery: (v) => ({
      sev: "warn", title: `Low battery ${Math.round(v.battery)}%`,
      detail: "Below range needed for the remaining leg",
      actions: [
        { label: "Divert to charger", fb: `${v.id} fast-charged en route (+25%)`, fx: () => (v.battery = Math.min(100, v.battery + 25)) },
        { label: "Swap vehicle", fb: `Relief vehicle dispatched, ${v.id} load transferred`, fx: () => (v.battery = ri(80, 95)) },
      ],
    }),
    geofence: (v) => ({
      sev: "warn", title: "Off-route deviation",
      detail: `${(rnd(1, 3.5)).toFixed(1)} km outside the planned corridor`,
      actions: [
        { label: "Call driver", fb: `Driver of ${v.id} confirmed detour, back on route` },
        { label: "Re-sync route", fb: `Route re-synced to ${v.id}` },
      ],
    }),
    temp: (v) => ({
      sev: "crit", title: "Temperature excursion",
      detail: `${(8 + rnd(0.5, 2.5)).toFixed(1)} °C vs 2–8 °C limit`,
      actions: [
        { label: "Boost cooling", fb: `Cooling boosted on ${v.id}, temp back in range` },
        { label: "Escalate to QA", fb: `QA notified, ${v.id} cargo under review` },
      ],
    }),
  };
  function raise() {
    const cands = vehicles.filter((v) => v.status === "transit" && !v.alert && v.t > 0.12 && v.t < 0.7);
    if (!cands.length) return;
    const v = pick(cands), kinds = ["traffic", "traffic", "geofence"];
    if (v.battery < 55) kinds.push("battery", "battery");
    if (v.type.cold) kinds.push("temp", "temp");
    const a = { id: ++state.alertSeq, vid: v.id, age: 0, kind: pick(kinds) };
    Object.assign(a, KINDS[a.kind](v));
    v.alert = a; alerts.push(a);
    log(a.sev === "crit" ? "crit" : "warn", `${v.id}: ${a.title}`);
    renderAlerts(); renderPanel();
  }
  function closeAlert(a) {
    const i = alerts.indexOf(a); if (i > -1) alerts.splice(i, 1);
    const v = vehicles.find((x) => x.id === a.vid); if (v && v.alert === a) v.alert = null;
    renderAlerts();
  }
  function resolve(a, action) {
    action.fx?.();
    closeAlert(a); state.saved++;
    log("ok", `Dispatcher: ${action.fb}`);
    renderPanel(); stats();
  }

  /* ---------- tick / draw ---------- */
  function secondTick() {
    state.clock += 1000;
    alerts.forEach((a) => {
      a.age++;
      if (a.sev === "warn" && a.age >= 14) { a.sev = "crit"; log("crit", `Escalated: ${a.vid} ${a.title.toLowerCase()} unresolved`); renderAlerts(); }
    });
    if (--state.nextAlertIn <= 0) { if (alerts.length < 4) raise(); state.nextAlertIn = ri(11, 17); }
    flushFeed(); stats(); if (state.selected) renderPanel();
  }
  function advance(dt) {
    state.acc += dt;
    for (const v of vehicles) {
      if (v.status === "transit") {
        v.t += v.speed * (v.alert ? 0.3 : 1) * dt;
        if (v.t >= 1) { v.t = 1; arrive(v); }
      } else if ((v.wait -= dt) <= 0) {
        if (v.status === "charging") v.battery = ri(88, 98);
        depart(v);
      }
    }
    while (state.acc >= 1) { state.acc -= 1; secondTick(); }
    draw();
  }
  function draw() {
    for (const v of vehicles) {
      const p = pos(v);
      v.node.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
      const c = v.node.classList;
      c.toggle("is-alert", !!v.alert); c.toggle("is-charging", v.status === "charging" && !v.alert); c.toggle("is-dwell", v.status === "dwell" && !v.alert);
    }
  }
  const st = { del: $("#stDelivered"), tr: $("#stTransit"), otd: $("#stOtd"), al: $("#stAlerts"), saved: $("#stSaved"), clock: $("#ctClock") };
  function stats() {
    const otd = (state.ot / state.tot) * 100;
    st.del.textContent = fmt(state.delivered);
    st.tr.textContent = `${vehicles.filter((v) => v.status === "transit").length}`;
    st.otd.textContent = otd.toFixed(1) + "%";
    st.otd.closest(".ct-stat").classList.toggle("is-bad", otd < 95);
    st.al.textContent = alerts.length;
    st.saved.textContent = `${state.saved} resolved · ${state.missed} SLA missed`;
    st.clock.textContent = clockStr();
  }

  /* ---------- controls ---------- */
  const toggle = $("#simToggle");
  toggle.addEventListener("click", () => {
    state.running = !state.running;
    toggle.textContent = state.running ? "Pause" : "Resume";
    toggle.setAttribute("aria-pressed", !state.running);
  });
  $("#simSpeed").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.speed = +b.dataset.s;
    $("#simSpeed").querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === b));
  });
  const active = () => state.running && state.visible && !document.hidden;
  new IntersectionObserver(([e]) => (state.visible = e.isIntersecting), { threshold: 0.05 }).observe($("#control"));

  /* ---------- boot ---------- */
  push("info", "Control tower online. 16 vehicles reporting");
  renderAlerts(); renderPanel(); draw(); stats();
  if (reduce) {
    setInterval(() => active() && advance(1 * state.speed), 1000);
  } else {
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (active()) advance(dt * state.speed);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
