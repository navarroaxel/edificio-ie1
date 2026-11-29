"use client";

import { useMemo, useState } from "react";
import type { Decision } from "@/data/decisiones";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Preguntas y decisiones de diseño para estudiar: se filtran por tema, estado y texto, y cada respuesta se despliega al hacer clic. */
export function DecisionList({ items, topics }: { items: Decision[]; topics: readonly string[] }) {
  const [topic, setTopic] = useState<string>("Todas");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  const shown = useMemo(() => {
    const q = norm(query.trim());
    return items.filter(d => (topic === "Todas" || d.topic === topic) && (!onlyOpen || d.status === "abierta") && (!q || norm([d.question, d.answer, ...(d.why ?? [])].join(" ")).includes(q)));
  }, [items, topic, onlyOpen, query]);
  const toggle = (id: string, value: boolean) => setOpen(prev => { const next = new Set(prev); if (value) next.add(id); else next.delete(id); return next; });
  const openCount = items.filter(d => d.status === "abierta").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center gap-3">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar (por ejemplo: Iadm, 6 mm², capacitores)" aria-label="Buscar" className="w-full max-w-sm rounded border bg-transparent px-3 py-1.5 text-sm" />
        <button type="button" className="rounded-full border px-3 py-1 text-xs" aria-pressed={onlyOpen} style={onlyOpen ? { background: "var(--accent)", color: "var(--background)", borderColor: "var(--accent)" } : undefined} onClick={() => setOnlyOpen(v => !v)}>Solo abiertas ({openCount})</button>
        <button type="button" className="rounded-full border px-3 py-1 text-xs" onClick={() => setOpen(new Set(shown.map(d => d.id)))}>Expandir todas</button>
        <button type="button" className="rounded-full border px-3 py-1 text-xs" onClick={() => setOpen(new Set())}>Contraer todas</button>
      </div>
      <div className="workspace-switcher no-print" style={{ flexWrap: "wrap", margin: 0 }} role="group" aria-label="Tema">
        {["Todas", ...topics].map(t => <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}
      </div>
      <p className="text-xs opacity-75">{shown.length} de {items.length} preguntas.</p>

      <div className="flex flex-col gap-2">
        {shown.map(d => (
          <details key={d.id} open={open.has(d.id)} onToggle={e => toggle(d.id, e.currentTarget.open)} className="rounded border px-3 py-2" style={{ background: "var(--ul-details-bg)" }}>
            <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-1 font-medium">
              <span className="min-w-0 flex-1">{d.question}</span>
              <span className="text-[10px] uppercase tracking-wide opacity-70">{d.topic}</span>
              <span className="rounded-full border px-2 text-[10px] font-semibold uppercase" style={{ color: d.status === "abierta" ? "var(--ul-dc)" : "var(--accent)", borderColor: "currentColor" }}>{d.status === "abierta" ? "Abierta" : "Definida"}</span>
            </summary>
            <div className="mt-2 flex flex-col gap-2 text-sm">
              <p>{d.answer}</p>
              {d.why && <ul className="list-disc space-y-0.5 pl-5">{d.why.map(w => <li key={w}>{w}</li>)}</ul>}
              {d.source && <p className="text-xs opacity-70">Fuente: {d.source}</p>}
            </div>
          </details>
        ))}
        {shown.length === 0 && <p className="text-sm opacity-75">No hay preguntas con ese filtro.</p>}
      </div>
    </div>
  );
}
