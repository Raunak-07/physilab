const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const dark = () => matchMedia("(prefers-color-scheme: dark)").matches;

const mouse = { x: innerWidth / 2, y: innerHeight / 2, active: false };
addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });
document.addEventListener("pointerleave", () => { mouse.active = false; });

function background() {
  const c = document.createElement("canvas");
  c.id = "fx-bg";
  c.setAttribute("aria-hidden", "true");
  document.body.prepend(c);
  const ctx = c.getContext("2d")!;
  let w = 0, h = 0, dpr = 1;
  type P = { x: number; y: number; vx: number; vy: number; r: number; q: number };
  let ps: P[] = [];
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (w * h) / 16000));
    ps = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: 1 + Math.random() * 1.8, q: Math.random() < 0.5 ? 1 : -1,
    }));
  };
  resize();
  addEventListener("resize", resize);

  let t = 0;
  const frame = () => {
    t += 0.004;
    const d = dark();
    ctx.clearRect(0, 0, w, h);

    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      const amp = 26 + k * 14, freq = 0.004 + k * 0.0016, base = h * (0.3 + k * 0.22);
      for (let x = 0; x <= w; x += 8) {
        const y = base + Math.sin(x * freq + t * (2 + k)) * amp + Math.sin(x * freq * 0.5 - t * 1.3) * amp * 0.6;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = d ? `rgba(34,211,238,${0.07 - k * 0.015})` : `rgba(29,78,216,${0.08 - k * 0.018})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const p of ps) {
      if (mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 160 && dist > 0.1) {
          const f = (1 - dist / 160) * 0.6;
          p.x += (dx / dist) * f * p.q; p.y += (dy / dist) * f * p.q;
        }
      }
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }

    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j], dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 120) {
          ctx.strokeStyle = d ? `rgba(103,232,249,${(1 - dist / 120) * 0.22})` : `rgba(37,99,235,${(1 - dist / 120) * 0.2})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (const p of ps) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.q > 0 ? (d ? "rgba(34,211,238,.75)" : "rgba(8,145,178,.6)") : (d ? "rgba(96,165,250,.7)" : "rgba(29,78,216,.55)");
      ctx.fill();
    }

    if (mouse.active) {
      const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 220);
      g.addColorStop(0, d ? "rgba(34,211,238,.10)" : "rgba(37,99,235,.08)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(mouse.x - 220, mouse.y - 220, 440, 440);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function cursor() {
  document.documentElement.classList.add("fx-cursor");
  const dot = document.createElement("div"), ring = document.createElement("div"), orbit = document.createElement("div");
  dot.className = "fx-dot"; ring.className = "fx-ring"; orbit.className = "fx-orbit";
  ring.appendChild(orbit);
  [dot, ring].forEach(el => { el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); });

  const trail: HTMLDivElement[] = Array.from({ length: 8 }, (_, i) => {
    const s = document.createElement("div");
    s.className = "fx-trail";
    s.style.opacity = String(0.45 - i * 0.05);
    s.style.width = s.style.height = `${6 - i * 0.5}px`;
    s.setAttribute("aria-hidden", "true");
    document.body.appendChild(s);
    return s;
  });
  const tp = trail.map(() => ({ x: mouse.x, y: mouse.y }));

  let rx = mouse.x, ry = mouse.y;
  const interactive = "a,button,summary,select,label,input[type=range],input[type=checkbox],input[type=radio],[role=button]";
  addEventListener("pointerover", e => {
    const el = (e.target as Element).closest?.(interactive);
    const text = (e.target as Element).closest?.("input:not([type=range]):not([type=checkbox]):not([type=radio]),textarea");
    ring.classList.toggle("hover", !!el);
    ring.classList.toggle("text", !!text);
    dot.classList.toggle("text", !!text);
  });
  addEventListener("pointerdown", e => {
    ring.classList.add("down");
    const r = document.createElement("div");
    r.className = "fx-ripple";
    r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
    r.setAttribute("aria-hidden", "true");
    document.body.appendChild(r);
    r.addEventListener("animationend", () => r.remove());
  });
  addEventListener("pointerup", () => ring.classList.remove("down"));
  document.addEventListener("pointerleave", () => document.documentElement.classList.add("fx-out"));
  document.addEventListener("pointerenter", () => document.documentElement.classList.remove("fx-out"));

  const loop = () => {
    rx += (mouse.x - rx) * 0.18; ry += (mouse.y - ry) * 0.18;
    dot.style.transform = `translate3d(${mouse.x}px,${mouse.y}px,0)`;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    let px = mouse.x, py = mouse.y;
    tp.forEach((p, i) => {
      p.x += (px - p.x) * 0.35; p.y += (py - p.y) * 0.35;
      trail[i].style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
      px = p.x; py = p.y;
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (!reduce) background();
if (fine && !reduce) cursor();
