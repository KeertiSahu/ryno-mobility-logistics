// Accessible custom dropdown that replaces the native <select> popup so it matches the design.
// The native <select> stays in the DOM (hidden) as the source of truth, so forms and
// `change` listeners keep working.
export function enhanceSelect(sel) {
  if (!sel || sel.dataset.dd) return;
  sel.dataset.dd = "1";

  const wrap = document.createElement("div");
  wrap.className = "dd" + (sel.dataset.size === "sm" ? " dd--sm" : "") + (sel.dataset.align === "end" ? " dd--end" : "");
  sel.parentNode.insertBefore(wrap, sel);
  wrap.appendChild(sel);
  sel.classList.add("dd__native");
  sel.tabIndex = -1;
  sel.setAttribute("aria-hidden", "true");

  const label = sel.id && document.querySelector(`label[for="${sel.id}"]`);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "dd__btn";
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  if (sel.id) btn.id = sel.id + "-btn";
  const txt = document.createElement("span");
  txt.className = "dd__txt";
  txt.id = (sel.id || "dd") + "-txt";
  // Accessible name = field label + current value, so it contains the visible text.
  let labelEl = label;
  if (!labelEl) {
    labelEl = document.createElement("span");
    labelEl.className = "sr";
    labelEl.textContent = sel.getAttribute("aria-label") || "Select";
    wrap.appendChild(labelEl);
  }
  labelEl.id = labelEl.id || (sel.id || "dd") + "-lbl";
  btn.setAttribute("aria-labelledby", `${labelEl.id} ${txt.id}`);
  btn.appendChild(txt);
  btn.insertAdjacentHTML("beforeend", '<svg class="dd__chev" viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');

  const list = document.createElement("ul");
  list.className = "dd__list";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  wrap.append(btn, list);
  label?.addEventListener("click", () => btn.focus());

  let items = [], active = -1;

  function build() {
    list.innerHTML = "";
    items = [...sel.options].map((o, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.className = "dd__opt" + (o.value === "" ? " is-placeholder" : "");
      li.dataset.i = i;
      li.id = `${sel.id || "dd"}-o${i}`;
      li.textContent = o.textContent;
      list.appendChild(li);
      return li;
    });
    sync();
  }
  function sync() {
    const o = sel.options[sel.selectedIndex];
    txt.textContent = o ? o.textContent : "";
    btn.classList.toggle("is-placeholder", !o || o.value === "");
    items.forEach((li, i) => li.setAttribute("aria-selected", i === sel.selectedIndex));
  }
  function setActive(i) {
    active = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((li, k) => li.classList.toggle("is-active", k === active));
    items[active]?.scrollIntoView({ block: "nearest" });
    btn.setAttribute("aria-activedescendant", items[active]?.id || "");
  }
  function open() {
    if (!list.hidden) return;
    list.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    setActive(sel.selectedIndex < 0 ? 0 : sel.selectedIndex);
  }
  function close() {
    list.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.removeAttribute("aria-activedescendant");
  }
  function choose(i) {
    if (sel.selectedIndex !== i) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    sync(); close(); btn.focus();
  }

  btn.addEventListener("click", () => (list.hidden ? open() : close()));
  list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on the button
  list.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) choose(+li.dataset.i); });
  list.addEventListener("mousemove", (e) => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== active) setActive(+li.dataset.i); });
  btn.addEventListener("keydown", (e) => {
    const isOpen = !list.hidden;
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); isOpen ? setActive(active + 1) : open(); break;
      case "ArrowUp": e.preventDefault(); isOpen ? setActive(active - 1) : open(); break;
      case "Home": if (isOpen) { e.preventDefault(); setActive(0); } break;
      case "End": if (isOpen) { e.preventDefault(); setActive(items.length - 1); } break;
      case "Enter": case " ": e.preventDefault(); isOpen ? choose(active) : open(); break;
      case "Escape": if (isOpen) { e.preventDefault(); close(); } break;
      case "Tab": close(); break;
    }
  });
  btn.addEventListener("blur", close);
  document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) close(); });

  // keep in step with programmatic changes
  sel.addEventListener("change", sync);
  sel.form?.addEventListener("reset", () => setTimeout(sync, 0));
  new MutationObserver(() => btn.setAttribute("aria-invalid", sel.getAttribute("aria-invalid") || "false"))
    .observe(sel, { attributes: true, attributeFilter: ["aria-invalid"] });

  build();
}
