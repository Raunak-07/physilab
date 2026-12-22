import React, { useEffect, useState } from "react";
import { api } from "../auth";
import { GRAPHS } from "./config";
import { GraphEngine } from "./GraphEngine";
import { regression } from "./analysis";

export function GraphPage() {
  const [sessions, setSessions] = useState<any[]>([]), [id, setId] = useState(""), [data, setData] = useState<any>(null), [error, setError] = useState("");
  useEffect(() => { api("/sessions").then(s => setSessions(s.filter((x: any) => x.status !== "RESET"))).catch(e => setError(e.message)); }, []);
  useEffect(() => {
    if (!id) return;
    let live = true, last = "";
    setData(null);
    // Poll so the graph follows new readings.
    const load = async () => {
      try {
        const session = await api(`/sessions/${id}`), stamp = JSON.stringify(session.readings);
        if (stamp === last) return;
        const calc = session.readings.length ? await api(`/sessions/${id}/calculate`, "POST") : null;
        if (live) { last = stamp; setData({ session, calc }); setError(""); }
      } catch (e: any) { if (live) setError(e.message); }
    };
    load();
    const t = setInterval(load, 5000);
    return () => { live = false; clearInterval(t); };
  }, [id]);
  const graph = data && GRAPHS[data.session.experimentId];
  const points = graph ? data.session.readings.map((r: any, i: number) => graph.point(r, data.calc?.results[i].value)) : [];
  const usable = graph ? data.session.readings.filter((_: any, i: number) => Number.isFinite(points[i].x) && Number.isFinite(points[i].y)) : [];
  const slope = graph?.derive && regressionSlope(points);
  return <><h1 className="text-2xl font-semibold mb-3">Graphs</h1>
    <select aria-label="Session" className="w-full mb-3 rounded-lg border border-[var(--b)] bg-[var(--c)] px-3 py-2" value={id} onChange={e => setId(e.target.value)}>
      <option value="">{sessions.length ? "Choose a saved session" : "No saved sessions yet"}</option>
      {sessions.map(s => <option key={s.id} value={s.id}>{s.experimentId}, {new Date(s.startedAt).toLocaleString()}</option>)}
    </select>
    <p role="alert">{error}</p>
    {graph && <><GraphEngine key={id} graph={graph} points={points} />
      {slope != null && <p className="mt-2 font-medium">{graph.derive!(slope, usable)}</p>}
      {data.calc && <p className="text-sm mt-2">Calculation layer average: {data.calc.quantity} = {Number(data.calc.mean.toPrecision(5))} {data.calc.unit}</p>}</>}
  </>;
}
const regressionSlope = (p: any[]) => regression(p)?.slope ?? null;
