// Home page demo: draw a box on the sheet, see what Scopy returns for the problems inside it.
(() => {
  const $ = (id) => document.getElementById(id), sheet = $("sheet"), box = $("box"), out = $("out"), copy = $("copy"), said = $("said");
  const results = JSON.parse($("results").textContent), items = [...sheet.querySelectorAll("li")], seg = [...document.querySelectorAll("[data-fmt]")];
  const [tl, br] = box.querySelectorAll("path");
  let fmt = "text", picked = [1], rect = null, start = null, dragged = false;
  document.documentElement.classList.add("js");

  const draw = (r) => {
    rect = r;
    Object.assign(box.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
    // The two brackets of the Scopy mark, drawn as the corners of the box.
    const a = Math.min(34, r.w / 2.4), b = Math.min(34, r.h / 2.4), c = Math.min(14, a, b), { w, h } = r;
    tl.setAttribute("d", `M${a} 0H${c}A${c} ${c} 0 0 0 0 ${c}V${b}`);
    br.setAttribute("d", `M${w - a} ${h}H${w - c}A${c} ${c} 0 0 0 ${w} ${h - c}V${h - b}`);
  };
  const local = (el) => { const s = sheet.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  const around = (ids) => { const r = ids.map((i) => local(items[i])), x = Math.min(...r.map((q) => q.x)), y = Math.min(...r.map((q) => q.y)); return { x, y, w: Math.max(...r.map((q) => q.x + q.w)) - x, h: Math.max(...r.map((q) => q.y + q.h)) - y }; };
  const show = () => { out.textContent = picked.map((i) => results[i][fmt]).join("\n\n"); out.scrollTop = 0; copy.textContent = fmt === "text" ? "Copy text" : "Copy LaTeX"; };
  const pick = (ids) => { picked = ids; draw(around(ids)); show(); };

  items.forEach((li, i) => li.querySelector(".pick").addEventListener("click", () => { if (!dragged) pick([i]); }));
  $("all").addEventListener("click", () => pick([0, 1, 2]));
  seg.forEach((b) => b.addEventListener("click", () => { fmt = b.dataset.fmt; seg.forEach((x) => x.setAttribute("aria-pressed", x === b)); show(); }));

  // Mouse and pen draw freely. Touch keeps scrolling the page and taps a problem instead.
  const at = (e) => { const s = sheet.getBoundingClientRect(); return { x: Math.max(0, Math.min(s.width, e.clientX - s.left)), y: Math.max(0, Math.min(s.height, e.clientY - s.top)) }; };
  sheet.addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType === "touch" || e.button) return; start = { ...at(e), id: e.pointerId }; });
  addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const p = at(e);
    if (!dragged && Math.hypot(p.x - start.x, p.y - start.y) < 6) return;
    dragged = true; sheet.classList.add("drawing");
    draw({ x: Math.min(p.x, start.x), y: Math.min(p.y, start.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) });
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start = null; sheet.classList.remove("drawing");
    if (!dragged) return;
    const hit = items.map((_, i) => i).filter((i) => { const q = local(items[i]); const ox = Math.min(q.x + q.w, rect.x + rect.w) - Math.max(q.x, rect.x), oy = Math.min(q.y + q.h, rect.y + rect.h) - Math.max(q.y, rect.y); return ox > q.w * .45 && oy > q.h * .5; });
    if (hit.length) { picked = hit; show(); } else pick(picked);
    setTimeout(() => { dragged = false; });
  };
  addEventListener("pointerup", end); addEventListener("pointercancel", end);

  let t;
  copy.addEventListener("click", async () => {
    clearTimeout(t);
    let ok = true; try { await navigator.clipboard.writeText(out.textContent); } catch { ok = false; }
    copy.textContent = ok ? "Copied" : "Copy failed. Select the text instead";
    said.textContent = copy.textContent; t = setTimeout(() => { said.textContent = ""; show(); }, 1800);
  });

  const reset = () => { if (!start) draw(around(picked)); };
  new ResizeObserver(reset).observe(sheet); document.fonts.ready.then(reset); show();
})();
