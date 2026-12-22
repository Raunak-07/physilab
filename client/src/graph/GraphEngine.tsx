import React, { useEffect, useRef, useState } from "react";
import { ComposedChart, Scatter, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, ReferenceDot, ResponsiveContainer } from "recharts";
import { Point, regression, stats, validate } from "./analysis";
import type { Graph } from "./config";

const btn = "rounded-lg border border-[var(--b)] px-3 py-1 text-sm hover:border-cyan-500";
const num = (v: number) => Number(v.toPrecision(3)).toString();
type View = { x: [number, number]; y: [number, number] };
function fitView(p: Point[]): View {
  const range = (v: number[]): [number, number] => { const a = Math.min(...v), b = Math.max(...v), pad = (b - a || Math.abs(a) || 1) * 0.1; return [a - pad, b + pad]; };
  return p.length ? { x: range(p.map(q => q.x)), y: range(p.map(q => q.y)) } : { x: [0, 1], y: [0, 1] };
}

export function GraphEngine({ graph, points }: { graph: Graph; points: Point[] }) {
  const data = validate(points), key = JSON.stringify(data), fit = graph.fit ? regression(data) : null;
  const [view, setView] = useState(() => fitView(data));
  const [show, setShow] = useState({ points: true, fit: true, average: true });
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => setView(fitView(data)), [key]);
  const zoom = (k: number) => setView(v => {
    const scale = ([a, b]: [number, number]): [number, number] => [(a + b) / 2 - (b - a) * k / 2, (a + b) / 2 + (b - a) * k / 2];
    return { x: scale(v.x), y: scale(v.y) };
  });
  const pan = (fx: number, fy: number) => setView(v => {
    const dx = (v.x[1] - v.x[0]) * fx, dy = (v.y[1] - v.y[0]) * fy;
    return { x: [v.x[0] + dx, v.x[1] + dx], y: [v.y[0] + dy, v.y[1] + dy] };
  });
  const save = (type: "svg" | "png") => {
    const source = box.current?.querySelector("svg");
    if (!source) return;
    const w = source.clientWidth, h = source.clientHeight + 30, svg = source.cloneNode(true) as SVGSVGElement;
    const make = (tag: string, attrs: Record<string, string>) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const body = make("g", { transform: "translate(0,30)" });
    body.append(...Array.from(svg.childNodes));
    const title = make("text", { x: "12", y: "20", "font-size": "15" });
    title.textContent = graph.title;
    svg.append(make("rect", { width: "100%", height: "100%", fill: "white" }), title, body);
    Object.entries({ xmlns: "http://www.w3.org/2000/svg", width: String(w), height: String(h), viewBox: `0 0 ${w} ${h}`, color: "black", "font-family": "sans-serif" }).forEach(([k, v]) => svg.setAttribute(k, v));
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
    const download = (href: string) => { const a = document.createElement("a"); a.href = href; a.download = `graph.${type}`; a.click(); };
    if (type === "svg") return download(url);
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; c.getContext("2d")!.drawImage(img, 0, 0, w * 2, h * 2); download(c.toDataURL("image/png")); URL.revokeObjectURL(url); };
    img.src = url;
  };
  const y = stats(data.map(p => p.y)), low = graph.minimum && y ? data.find(p => p.y === y.min) : null;
  const toggles = (["points", "fit", "average"] as const).filter(k => k === "points" || (k === "fit" ? fit : graph.average));
  const names = { points: "Observations", fit: "Best-fit line", average: "Average" }, colors = { points: "#2563eb", fit: "#06b6d4", average: "#9333ea" };

  if (!data.length) return <p className="p-5">No plottable readings yet.</p>;
  return <section className="bg-[var(--c)] border border-[var(--b)] rounded-xl p-4">
    <h2 className="font-semibold">{graph.title}</h2>
    <div className="flex flex-wrap gap-2 my-2 items-center">
      {toggles.map(k => <label key={k} className="text-sm flex gap-1" style={{ color: colors[k] }}><input type="checkbox" checked={show[k]} onChange={() => setShow({ ...show, [k]: !show[k] })} />{names[k]}</label>)}
      <button className={btn} aria-label="Zoom in" onClick={() => zoom(0.8)}>+</button><button className={btn} aria-label="Zoom out" onClick={() => zoom(1.25)}>−</button>
      {([["←", -0.1, 0], ["→", 0.1, 0], ["↑", 0, 0.1], ["↓", 0, -0.1]] as const).map(([l, fx, fy]) => <button key={l} className={btn} aria-label={"Pan " + l} onClick={() => pan(fx, fy)}>{l}</button>)}
      <button className={btn} onClick={() => setView(fitView(data))}>Reset</button><button className={btn} onClick={() => save("svg")}>SVG</button><button className={btn} onClick={() => save("png")}>PNG</button>
    </div>
    <div ref={box} className="h-80 cursor-move select-none" style={{ touchAction: "none" }}
      onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
      onPointerMove={e => { if (!drag.current) return; pan((drag.current.x - e.clientX) / e.currentTarget.clientWidth, (e.clientY - drag.current.y) / e.currentTarget.clientHeight); drag.current = { x: e.clientX, y: e.clientY }; }}>
      <ResponsiveContainer><ComposedChart margin={{ top: 10, right: 20, bottom: 25, left: 25 }}>
        <CartesianGrid strokeOpacity={0.2} />
        <XAxis type="number" dataKey="x" domain={view.x} allowDataOverflow tickFormatter={num} label={{ value: graph.x, position: "bottom", fill: "currentColor" }} />
        <YAxis type="number" dataKey="y" domain={view.y} allowDataOverflow tickFormatter={num} label={{ value: graph.y, angle: -90, position: "insideLeft", offset: -15, fill: "currentColor", style: { textAnchor: "middle" } }} />
        <Tooltip formatter={(v: number) => num(v)} />
        {show.points && <Scatter name="Observations" data={data} fill={colors.points} line={graph.connect} isAnimationActive={false} />}
        {fit && show.fit && <ReferenceLine ifOverflow="hidden" stroke={colors.fit} strokeWidth={2} segment={view.x.map(x => ({ x, y: fit.slope * x + fit.intercept })) as any} />}
        {graph.average && show.average && y && <ReferenceLine y={y.mean} stroke={colors.average} strokeDasharray="6 4" />}
        {low && show.points && <ReferenceDot x={low.x} y={low.y} r={8} fill="#f59e0b" ifOverflow="hidden" />}
      </ComposedChart></ResponsiveContainer>
    </div>
    <ul className="text-sm mt-2">
      {fit && <li>Slope {num(fit.slope)}, intercept {num(fit.intercept)}{fit.r !== null && `, correlation r ${fit.r.toFixed(4)}`}</li>}
      {y && <li>{graph.y}: minimum {num(y.min)}, maximum {num(y.max)}, average {num(y.mean)}</li>}
      {low && <li>Minimum deviation {num(low.y)}° at incidence {num(low.x)}°</li>}
      <li>{graph.note}</li>
    </ul>
  </section>;
}
