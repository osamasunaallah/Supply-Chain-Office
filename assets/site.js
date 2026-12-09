/* AI Supply Chain Office, project website: page script.
   Builds the team list, drives the 3D camera from the scroll, opens one colleague at a time. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- the five colleagues */
  const AGENTS = [
    { id: "email", code: "01", name: "Omar, Executive Secretary", tag: "Inbox and messages",
      lede: "Omar runs the front desk. He reads my work inbox, gives each email to the right colleague and brings me what needs my answer.",
      does: ["Checks the inbox every hour, 8 to 5 on working days", "Sorts mail into PR, PO, invoice, delivery and quotation", "Hands each email over once, never twice", "Takes my written notes to the right colleague"],
      ins: ["Work inbox", "My notes to Omar"], outs: ["Colleagues 02–05", "My approval tray"] },
    { id: "procurement", code: "02", name: "Document Controller", tag: "PR and PO documents",
      lede: "Keeps the paperwork in order: every purchase request and order lands in its folder and in the trackers.",
      does: ["Saves new PR and PO PDFs with the house naming", "Never overwrites a file that already exists", "Runs the workbook's import, after a backup, then checks it", "Proposes PO revisions for my approval"],
      ins: ["PR and PO emails"], outs: ["PR and PO folders", "Excel trackers"] },
    { id: "invoices", code: "03", name: "Invoice Controller", tag: "Scanned invoices",
      lede: "Files every scan. A scanned invoice is in its supplier's folder within a minute, named by its number.",
      does: ["Watches the scanner folder during working hours", "Reads the scan to find the supplier and the invoice number", "Not sure of the number: files it under the scan's name and asks me", "Leaves the matching of invoices to me"],
      ins: ["Scanner folder"], outs: ["Supplier folders", "A note when unsure"] },
    { id: "audit", code: "04", name: "Procurement Auditor", tag: "Quantities, dates, prices",
      lede: "Checks the numbers: what was requested against what was ordered, and every delivery date.",
      does: ["Compares every PR line with its PO quantity", "Lists late deliveries, and never calls a PO late before its due date", "Every two weeks, checks agreement prices against true equivalents", "Reports differences to me; he changes nothing himself"],
      ins: ["PR tracker", "PO tracker", "Price lists"], outs: ["Findings for me"] },
    { id: "reporting", code: "05", name: "Reporting Analyst", tag: "Daily and weekly reports",
      lede: "Writes the reports. The daily one is on my desk at 5 PM, ready to approve and send.",
      does: ["Prepares the daily report at 5 PM on working days", "Invoice-pending report on Thursdays, open POs once a month", "Checks the report date so nothing goes out twice", "Sends only after I press Approve and send"],
      ins: ["Master workbook"], outs: ["Outlook, on my OK", "Report log"] },
  ];

  const list = $("#agents");
  list.innerHTML = AGENTS.map((a, i) => `
    <article class="agent" data-id="${a.id}" style="--i:${i}">
      <button class="agent-head" type="button" aria-expanded="false" aria-controls="ag-${a.id}">
        <span class="code">${a.code}</span>
        <span class="name">${a.name}</span>
        <span class="tag">${a.tag}</span>
        <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
      </button>
      <div class="agent-body" id="ag-${a.id}" role="region" aria-label="${a.name}">
        <div class="agent-inner">
          <p class="agent-lede">${a.lede}</p>
          <ul class="does">${a.does.map((d) => `<li>${d}</li>`).join("")}</ul>
          <div class="links" aria-label="What ${a.name} is connected to">
            <svg class="wires" aria-hidden="true"></svg>
            <ul class="ins">${a.ins.map((x) => `<li class="pill">${x}</li>`).join("")}</ul>
            <span class="node" aria-hidden="true">${a.code}</span>
            <ul class="outs">${a.outs.map((x) => `<li class="pill">${x}</li>`).join("")}</ul>
          </div>
        </div>
      </div>
    </article>`).join("");

  /* wires: soft curves from each pill to the colleague, with a pulse running along each */
  function drawWires(art) {
    const box = $(".links", art), svg = $(".wires", art), node = $(".node", art);
    if (!box || !box.offsetWidth) return;
    const R = box.getBoundingClientRect(), N = node.getBoundingClientRect();
    const nx = N.left - R.left, ny = N.top - R.top + N.height / 2, nr = N.left - R.left + N.width;
    svg.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`);
    let html = "", k = 0;
    for (const p of $$(".ins .pill", art)) {
      const r = p.getBoundingClientRect(), x = r.right - R.left + 6, y = r.top - R.top + r.height / 2;
      const d = `M${x},${y} C${(x + nx) / 2},${y} ${(x + nx) / 2},${ny} ${nx - 4},${ny}`;
      html += `<path class="w" d="${d}"/>` + (reduce ? "" : `<circle r="2.6" class="pulse"><animateMotion dur="2.8s" begin="${(k++ * .7).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`);
    }
    for (const p of $$(".outs .pill", art)) {
      const r = p.getBoundingClientRect(), x = r.left - R.left - 6, y = r.top - R.top + r.height / 2;
      const d = `M${nr + 4},${ny} C${(nr + x) / 2},${ny} ${(nr + x) / 2},${y} ${x},${y}`;
      html += `<path class="w" d="${d}"/>` + (reduce ? "" : `<circle r="2.6" class="pulse"><animateMotion dur="2.8s" begin="${(1.4 + k++ * .7).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`);
    }
    svg.innerHTML = html;
  }

  let current = null;
  function openAgent(id) {
    if (id === current) return;
    current = id;
    for (const art of $$(".agent", list)) {
      const on = art.dataset.id === id;
      art.classList.toggle("open", on);
      $(".agent-head", art).setAttribute("aria-expanded", on);
      if (on) setTimeout(() => drawWires(art), 30), setTimeout(() => { fitCards(); drawWires(art); }, 760);
    }
    window.Office && window.Office.focus(id);
  }
  addEventListener("resize", () => { const a = $(".agent.open"); if (a) drawWires(a); });

  /* ---------------- one section per scroll
     A wheel turn, an arrow key or Page Down glides to the next stop: every stop is a place the camera
     rests (the door, each section, each desk). Phones use the browser's own snap points (site.css). */
  const fineQ = matchMedia("(pointer: fine)");   // read live: a window can change between mouse and touch
  let glide = null, glideTarget = 0, lastWheel = 0, gestureDir = 0;
  const easeIO = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function glideTo(yTo, dur = reduce ? 0 : 950) {
    const y0 = scrollY, dy = yTo - y0, t0 = performance.now();
    if (glide) cancelAnimationFrame(glide);
    glideTarget = yTo;
    document.documentElement.classList.add("stepping");
    const tick = (now) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      scrollTo(0, y0 + dy * easeIO(k));
      if (k < 1) glide = requestAnimationFrame(tick);
      else { glide = null; document.documentElement.classList.toggle("stepping", false); }
    };
    glide = requestAnimationFrame(tick);
  }
  const stops = () => {
    const max = document.documentElement.scrollHeight - innerHeight, out = [];
    for (const a of anchors) { const v = Math.min(max, Math.round(a.at)); if (!out.length || v - out[out.length - 1] > 40) out.push(v); }
    return out;
  };
  function step(dir) {
    const s = stops(), y = glide ? glideTarget : scrollY;
    if (!s.length) return;
    let to = null;
    if (dir > 0) to = s.find((v) => v > y + 8);
    else for (let k = s.length - 1; k >= 0; k--) if (s[k] < y - 8) { to = s[k]; break; }
    if (to != null) glideTo(to);
  }
  const canScroll = (el, dy) => {             // a panel with its own scroll (the team list) keeps the wheel until its end
    for (let n = el; n instanceof Element && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 2) {
        if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 2 : n.scrollTop > 2) return true;
      }
    }
    return false;
  };
  {
    addEventListener("wheel", (e) => {
      if (!fineQ.matches) return;
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (diving) { e.preventDefault(); return; }
      e.preventDefault();
      // one gesture, one section: a new gesture (a pause in the wheel, or a change of direction) always moves on,
      // even while the last glide is still running; the trailing events of one flick or trackpad swipe do not
      const now = performance.now(), dir = Math.sign(e.deltaY), gap = now - lastWheel;
      lastWheel = now;
      if (Math.abs(e.deltaY) < 2) return;
      if (gap < 160 && dir === gestureDir) return;
      gestureDir = dir;
      step(dir);
    }, { passive: false });
  }
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey && e.target === document.body);
    const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey && e.target === document.body);
    if (down || up) { e.preventDefault(); if (!glide) step(down ? 1 : -1); }
    else if (e.key === "Home") { e.preventDefault(); glideTo(0); }
    else if (e.key === "End") { e.preventDefault(); const s = stops(); glideTo(s[s.length - 1]); }
  });
  function goTo(target) {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    const a = anchors.find((x) => x.el === el);
    const y = a ? a.at : el.getBoundingClientRect().top + scrollY;
    if (fineQ.matches) glideTo(Math.round(y), reduce ? 0 : 1600);
    else scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }
  for (const a of $$('a[href^="#"]')) a.addEventListener("click", (e) => { const id = a.getAttribute("href"); if (id.length > 1 && $(id)) { e.preventDefault(); goTo(id); history.replaceState(null, "", id); } });
  for (const art of $$(".agent", list)) {
    $(".agent-head", art).addEventListener("click", () => goTo($(`.step[data-agent="${art.dataset.id}"]`)));
  }

  /* ---------------- scroll: which shot, which colleague */
  let anchors = [], diving = false;
  // every card fits its screen: on a short window it is scaled down, never given its own scroll,
  // so a wheel turn always moves to the next section
  function fitCards() {
    for (const c of $$(".team-card, .panel .card")) {
      c.style.zoom = ""; c.style.maxHeight = "none";
      const room = innerHeight - (c.classList.contains("team-card") ? 112 : 128);
      const need = c.scrollHeight + 2;
      if (need > room) c.style.zoom = Math.max(.6, room / need).toFixed(3);
    }
  }
  addEventListener("resize", fitCards);
  function measure() {
    anchors = $$("[data-shot]").map((el) => {
      const r = el.getBoundingClientRect(), top = r.top + scrollY;
      const at = el.classList.contains("step") ? top : top + r.height / 2 - innerHeight / 2;
      return { el, shot: el.dataset.shot, at: Math.max(0, at), agent: el.dataset.agent };
    }).sort((a, b) => a.at - b.at);
  }
  const nav = $("#nav"), veil = $("#veil"), bar = $("#teamBar"), team = $("#team");
  let lastBlend = "";
  function onScroll() {
    const y = scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 40);
    document.body.classList.toggle("at-top", y < innerHeight * .35);
    if (!anchors.length) return;
    let i = 0;
    while (i < anchors.length - 1 && anchors[i + 1].at <= y) i++;
    const A = anchors[i], B = anchors[Math.min(i + 1, anchors.length - 1)];
    let t = B.at > A.at ? (y - A.at) / (B.at - A.at) : 0;
    t = Math.max(0, Math.min(1, (t - .22) / .56));           // rest at each shot, travel in between
    const key = A.shot + B.shot + t.toFixed(3);
    if (key !== lastBlend && window.Office && !diving) { window.Office.blend(A.shot, B.shot, t); lastBlend = key; }
    // the colleague whose desk is nearest
    const tr = team.getBoundingClientRect();
    const inTeam = tr.top < innerHeight * .5 && tr.bottom > innerHeight * .5;
    document.body.classList.toggle("in-team", inTeam);
    if (inTeam) {
      const steps = anchors.filter((a) => a.agent);
      let best = steps[0];
      for (const s of steps) if (y >= s.at - innerHeight * .5) best = s;
      openAgent(best.agent);
      const p = (y - steps[0].at) / Math.max(1, steps[steps.length - 1].at - steps[0].at);
      bar.style.transform = `scaleY(${Math.max(0, Math.min(1, p)) * .8 + .2})`;
    } else if (current && window.Office) { current = null; for (const a of $$(".agent", list)) a.classList.remove("open"); window.Office.focus(null); }
    // the room steps back behind the long reading sections
    const read = $$(".panel").some((p) => { const r = p.getBoundingClientRect(); return r.top < innerHeight * .55 && r.bottom > innerHeight * .45; });
    veil.style.opacity = read ? 1 : 0;
  }
  // one update per frame: phones fire scroll far more often than they paint
  let scrollQueued = false;
  addEventListener("scroll", () => { if (scrollQueued) return; scrollQueued = true; requestAnimationFrame(() => { scrollQueued = false; onScroll(); }); }, { passive: true });
  addEventListener("resize", () => { measure(); onScroll(); });

  /* ---------------- the title writes in once, letter by letter */
  const title = $(".title");
  if (title && !reduce) {
    let n = 0;
    for (const w of $$(".w", title)) {
      const word = w.textContent; w.textContent = "";
      for (const ch of word) { const s = document.createElement("span"); s.className = "ch"; s.textContent = ch; s.style.setProperty("--d", (n++ * 45 + 220) + "ms"); w.append(s); }
    }
  }
  requestAnimationFrame(() => document.body.classList.add("ready"));

  /* ---------------- the 3D office */
  function startOffice() {
    if (!window.Office || startOffice.done) return;
    startOffice.done = true;
    try {
      window.Office.init($("#stage"), { onSelect: (id) => goTo($(`.step[data-agent="${id}"]`)) });
    } catch (e) { document.body.classList.add("no-3d"); return; }
    measure(); onScroll();
  }
  addEventListener("office-ready", startOffice);

  /* ---------------- the two links on the last screen: into my monitor, then out to the page
     The camera flies over my shoulder into the curved screen, the screen's light fills the page, then the link opens.
     Coming back (the browser's Back button) the light fades and the camera pulls back out to the last screen. */
  const dive = $("#dive");
  const anim = (ms, fn) => new Promise((done) => { const t0 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(tick) : done(); }; requestAnimationFrame(tick); });
  const smooth = (x) => x * x * (3 - 2 * x);
  const closeStop = () => { const a = anchors.find((x) => x.shot === "close"); return a ? Math.round(a.at) : document.documentElement.scrollHeight; };
  async function diveOut(url) {
    if (diving) return;
    diving = true; sessionStorage.setItem("office-dive", "1"); document.body.classList.add("diving");
    if (!window.Office || reduce) { location.href = url; return; }
    if (Math.abs(scrollY - closeStop()) > 4) { glideTo(closeStop(), 500); await anim(520, () => {}); }
    window.Office.rate(4.5);
    await anim(1100, (k) => window.Office.blend("close", "dive1", smooth(k)));
    dive.classList.add("on");
    await anim(800, (k) => window.Office.blend("dive1", "dive2", smooth(k)));
    await anim(250, () => {});
    location.href = url;
  }
  async function diveBack() {
    if (!sessionStorage.getItem("office-dive")) return;
    sessionStorage.removeItem("office-dive");
    diving = true; dive.classList.add("on", "instant"); measure();
    scrollTo(0, closeStop());
    const go = async () => {
      window.Office.blend("dive2", "dive2", 0); window.Office.snap(); window.Office.rate(4.5);
      document.body.classList.add("diving");
      requestAnimationFrame(() => { dive.classList.remove("instant"); dive.classList.remove("on"); });
      await anim(700, (k) => window.Office.blend("dive2", "dive1", smooth(k)));
      await anim(1200, (k) => window.Office.blend("dive1", "close", smooth(k)));
      window.Office.rate(); diving = false; lastBlend = ""; onScroll(); document.body.classList.remove("diving");
    };
    if (window.Office && startOffice.done) go(); else addEventListener("office-ready", () => setTimeout(go, 0), { once: true });
  }
  for (const a of $$("#close .actions a")) a.addEventListener("click", (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab stays a new tab
    e.preventDefault(); diveOut(a.href);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) { diving = false; document.body.classList.remove("diving"); diveBack(); } });
  addEventListener("load", () => { fitCards(); measure(); onScroll(); startOffice(); diveBack(); });
  document.fonts && document.fonts.ready.then(() => { measure(); onScroll(); });
  document.addEventListener("visibilitychange", () => window.Office && window.Office.setActive(!document.hidden));
  /* ---------------- phones: each reading card fades in, a little slower, once its section arrives */
  if ((matchMedia("(pointer: coarse)").matches || innerWidth <= 760) && "IntersectionObserver" in window) {
    document.documentElement.classList.add("touch");
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("seen", e.isIntersecting)), { threshold: .3 });
    for (const el of $$(".panel")) io.observe(el);
  }
  measure(); onScroll();
})();
