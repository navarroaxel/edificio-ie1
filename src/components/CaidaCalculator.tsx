"use client";

import { useMemo, useState } from "react";
import { COPPER, DROP, BUILDING, UF_LABEL, circuitCurrentA, monoBoard, triBoard, sectionAt } from "@/data/electrical";
import { SHEET_CONDUCTORS, computeFloor, minimumSection, type CircuitIn, type Conductor, type Params, type Supply } from "@/lib/caida";

const fmt = (n: number, d = 2) => n.toFixed(d).replace(".", ",");

const circuitsOf = (supply: Supply): CircuitIn[] =>
  (supply === "mono" ? monoBoard(4) : triBoard(4)).groups.flatMap(g =>
    g.circuits.map(c => ({ tag: c.tag, name: c.name, lights: c.kind === "lights", threePhase: c.phases.length === 3, currentA: Math.round(circuitCurrentA(c) * 100) / 100, lengthM: c.lengthM ?? 0, mm2: c.cableMm2 })),
  );

/** Anexo III: los parámetros que usa el sitio (8 m al montante, 4 m al TSUF, R y X del anexo). */
const annex = (supply: Supply): Params => ({
  floors: BUILDING.floors, floorHeightM: BUILDING.floorHeightM, lh1M: DROP.meterToRiserM, lh2M: DROP.riserToTsufMono, cosPhi: DROP.cosPhi,
  designA: supply === "mono" ? DROP.designMonoA : DROP.designTriA,
  limitFeederPct: DROP.limitLightsPct, limitLightsPct: DROP.limitLightsPct, limitOthersPct: DROP.limitOthersPct,
  conductors: Object.fromEntries(Object.entries(COPPER).map(([s, c]) => [Number(s), { ...c }])),
});
const sheet = (supply: Supply): Params => ({ ...annex(supply), lh1M: 10, lh2M: supply === "mono" ? 4 : 8, conductors: Object.fromEntries(Object.entries(SHEET_CONDUCTORS).map(([s, c]) => [Number(s), { ...c }])) });

function Num({ label, value, onChange, step = "any", unit }: { label: string; value: number; onChange: (n: number) => void; step?: string; unit?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="opacity-75">{label}{unit ? ` (${unit})` : ""}</span>
      <input type="number" step={step} value={Number.isFinite(value) ? value : ""} onChange={e => onChange(e.target.value === "" ? NaN : Number(e.target.value))} className="w-24 rounded border bg-transparent px-2 py-1 text-sm" />
    </label>
  );
}
const Ok = ({ ok }: { ok: boolean }) => <span style={{ color: ok ? "var(--accent)" : "var(--ph-t)", fontWeight: 700 }}>{ok ? "✓" : "✗"}</span>;

export function CaidaCalculator() {
  const [supply, setSupply] = useState<Supply>("mono");
  const [preset, setPreset] = useState<"anexo" | "planilla">("anexo");
  const [params, setParams] = useState<Params>(() => annex("mono"));
  const [circuits, setCircuits] = useState<CircuitIn[]>(() => circuitsOf("mono"));
  const [manual, setManual] = useState<Record<number, number | undefined>>({});

  const load = (s: Supply, p: "anexo" | "planilla") => { setSupply(s); setPreset(p); setParams(p === "anexo" ? annex(s) : sheet(s)); setCircuits(circuitsOf(s)); setManual({}); };
  const set = <K extends keyof Params>(key: K, value: Params[K]) => setParams(p => ({ ...p, [key]: value }));
  const setCond = (mm2: number, key: keyof Conductor, value: number) => setParams(p => ({ ...p, conductors: { ...p.conductors, [mm2]: { ...p.conductors[mm2], [key]: value } } }));
  const setCircuit = (i: number, patch: Partial<CircuitIn>) => setCircuits(list => list.map((c, n) => (n === i ? { ...c, ...patch } : c)));

  const valid = [params.floors, params.floorHeightM, params.lh1M, params.lh2M, params.cosPhi, params.designA].every(Number.isFinite) && params.cosPhi > 0 && params.cosPhi <= 1
    && circuits.every(c => Number.isFinite(c.currentA) && Number.isFinite(c.lengthM))
    && Object.values(params.conductors).every(c => c.iadm > 0 && Number.isFinite(c.r) && Number.isFinite(c.x));
  const floors = Array.from({ length: Math.max(0, Math.min(40, Math.floor(params.floors || 0))) }, (_, i) => i + 1);
  const rows = useMemo(() => (valid ? floors.map(f => {
    const auto = minimumSection(params, supply, f, circuits);
    const chosen = manual[f] ?? auto;
    return { floor: f, auto, chosen, adopted: sectionAt(f, supply), result: computeFloor(params, supply, f, chosen, circuits) };
  }) : []), [valid, floors.length, params, supply, circuits, manual]); // eslint-disable-line react-hooks/exhaustive-deps
  const sections = Object.keys(params.conductors).map(Number).filter(s => s >= 4).sort((a, b) => a - b);
  const tab = (on: boolean) => ({ "aria-pressed": on });

  return (
    <div className="flex flex-col gap-6">
      <div className="workspace-switcher no-print" role="group" aria-label="Tipo de unidad funcional">
        <button type="button" {...tab(supply === "mono")} onClick={() => load("mono", preset)}>{UF_LABEL.mono.split(" (")[0]}<span>monofásica</span></button>
        <button type="button" {...tab(supply === "tri")} onClick={() => load("tri", preset)}>{UF_LABEL.tri.split(" (")[0]}<span>trifásica</span></button>
      </div>

      <section>
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold">Parámetros</h2>
          <div className="workspace-switcher no-print" style={{ margin: 0 }} role="group" aria-label="Conjunto de parámetros">
            <button type="button" {...tab(preset === "anexo")} onClick={() => load(supply, "anexo")}>Anexo III</button>
            <button type="button" {...tab(preset === "planilla")} onClick={() => load(supply, "planilla")}>Planilla (caida.xlsx)</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <Num label="Pisos" value={params.floors} onChange={n => set("floors", n)} step="1" />
          <Num label="Altura entre pisos" unit="m" value={params.floorHeightM} onChange={n => set("floorHeightM", n)} />
          <Num label="Medidor → montante" unit="m" value={params.lh1M} onChange={n => set("lh1M", n)} />
          <Num label="Montante → TSUF" unit="m" value={params.lh2M} onChange={n => set("lh2M", n)} />
          <Num label="cos φ" value={params.cosPhi} onChange={n => set("cosPhi", n)} />
          <Num label="Corriente de proyecto" unit="A" value={params.designA} onChange={n => set("designA", n)} />
          <Num label="Límite alimentador" unit="%" value={params.limitFeederPct} onChange={n => set("limitFeederPct", n)} />
          <Num label="Límite iluminación" unit="%" value={params.limitLightsPct} onChange={n => set("limitLightsPct", n)} />
          <Num label="Límite tomas y otros" unit="%" value={params.limitOthersPct} onChange={n => set("limitOthersPct", n)} />
        </div>
        <p className="mt-2 text-xs opacity-75">
          ΔU = K · I · L · (R cos φ + X sen φ), K = {supply === "mono" ? "2 (monofásico, sobre 220 V)" : "√3 (trifásico, sobre 380 V)"}. L = {fmt(params.lh1M, 0)} m + {fmt(params.floorHeightM, 0)} m × piso + {fmt(params.lh2M, 0)} m.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Conductores (R, X e Iadm)</h2>
        <div className="overflow-x-auto">
          <table className="border-collapse text-sm">
            <thead><tr className="border-b text-left"><th className="px-2 py-1">Sección (mm²)</th><th className="px-2 py-1">R (Ω/km)</th><th className="px-2 py-1">X (Ω/km)</th><th className="px-2 py-1">Iadm (A)</th></tr></thead>
            <tbody>
              {Object.keys(params.conductors).map(Number).sort((a, b) => a - b).map(s => (
                <tr key={s} className="border-b">
                  <td className="px-2 py-1 font-semibold">{fmt(s, s % 1 ? 1 : 0)}</td>
                  {(["r", "x", "iadm"] as const).map(key => (
                    <td key={key} className="px-1 py-0.5"><input type="number" step="any" value={Number.isFinite(params.conductors[s][key]) ? params.conductors[s][key] : ""} onChange={e => setCond(s, key, e.target.value === "" ? NaN : Number(e.target.value))} className="w-24 rounded border bg-transparent px-2 py-0.5 text-sm" /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Circuitos de la UF</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr className="border-b text-left"><th className="px-2 py-1">Circuito</th><th className="px-2 py-1">Destino</th><th className="px-2 py-1">Tipo</th><th className="px-2 py-1">I (A)</th><th className="px-2 py-1">L (m)</th><th className="px-2 py-1">Sección (mm²)</th></tr></thead>
            <tbody>
              {circuits.map((c, i) => (
                <tr key={c.tag} className="border-b">
                  <td className="px-2 py-1 font-semibold">{c.tag}</td>
                  <td className="px-2 py-1">{c.name}</td>
                  <td className="px-2 py-1">{c.lights ? "Iluminación" : "Tomas / otros"}{c.threePhase ? " · trif." : ""}</td>
                  <td className="px-1 py-0.5"><input type="number" step="any" value={Number.isFinite(c.currentA) ? c.currentA : ""} onChange={e => setCircuit(i, { currentA: e.target.value === "" ? NaN : Number(e.target.value) })} className="w-20 rounded border bg-transparent px-2 py-0.5 text-sm" /></td>
                  <td className="px-1 py-0.5"><input type="number" step="any" value={Number.isFinite(c.lengthM) ? c.lengthM : ""} onChange={e => setCircuit(i, { lengthM: e.target.value === "" ? NaN : Number(e.target.value) })} className="w-20 rounded border bg-transparent px-2 py-0.5 text-sm" /></td>
                  <td className="px-1 py-0.5">
                    <select value={c.mm2} onChange={e => setCircuit(i, { mm2: Number(e.target.value) })} className="rounded border bg-transparent px-1 py-0.5 text-sm">
                      {Object.keys(params.conductors).map(Number).sort((a, b) => a - b).map(s => <option key={s} value={s}>{fmt(s, s % 1 ? 1 : 0)}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Alimentador por piso</h2>
        {!valid ? <p className="text-sm" style={{ color: "var(--ph-t)" }}>Completá todos los parámetros con números válidos (cos φ entre 0 y 1).</p> : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b text-left">
                  {["Piso", "L (m)", "I (A)", "Sección", "Iadm", "ΔV (V)", "ΔV alim. (%)", "I < Iadm", "Alim. < límite", "Peor circuito", "Total (%)", "Verifica", "Anexo III", "Mínima"].map(h => <th key={h} className="px-2 py-1 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ floor, auto, adopted, result }) => (
                  <tr key={floor} className="border-b" style={result.ok ? undefined : { background: "color-mix(in srgb, var(--ph-t) 10%, transparent)" }}>
                    <td className="px-2 py-1">{floor}</td>
                    <td className="px-2 py-1">{fmt(result.lengthM, 0)}</td>
                    <td className="px-2 py-1">{fmt(result.currentA, 1)}</td>
                    <td className="px-1 py-0.5">
                      <select value={manual[floor] ?? "auto"} onChange={e => setManual(m => ({ ...m, [floor]: e.target.value === "auto" ? undefined : Number(e.target.value) }))} className="rounded border bg-transparent px-1 py-0.5 text-sm" aria-label={`Sección del piso ${floor}`}>
                        <option value="auto">auto · {fmt(auto, auto % 1 ? 1 : 0)} mm²</option>
                        {sections.map(s => <option key={s} value={s}>{s} mm²</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-1">{fmt(result.iadm, 0)}</td>
                    <td className="px-2 py-1">{fmt(result.dropV)}</td>
                    <td className="px-2 py-1">{fmt(result.dropPct)}</td>
                    <td className="px-2 py-1"><Ok ok={result.currentOk} /></td>
                    <td className="px-2 py-1"><Ok ok={result.feederOk} /></td>
                    <td className="px-2 py-1">{result.worst ? `${result.worst.circuit.tag} (${fmt(result.worst.totalPct)} / ${result.worst.limit} %)` : "—"}</td>
                    <td className="px-2 py-1">{result.worst ? fmt(result.worst.totalPct) : "—"}</td>
                    <td className="px-2 py-1"><Ok ok={result.ok} /> <span className="text-xs opacity-75">{result.ok ? "Sí verifica" : "No verifica"}</span></td>
                    <td className="px-2 py-1 opacity-75">{adopted} mm²</td>
                    <td className="px-2 py-1 opacity-75">{fmt(auto, auto % 1 ? 1 : 0)} mm²</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs opacity-75">
          La planilla calcula la iluminación con 5 A (11 bocas) y los circuitos del proyecto tienen 13 bocas (5,9 A), así que aun con sus parámetros la sección mínima puede diferir de la de la planilla; los datos de cada circuito se pueden editar arriba. «Anexo III» es la sección adoptada en el proyecto; «Mínima» es la menor que verifica con los parámetros de arriba. Los circuitos verifican si la caída del alimentador más la propia es menor que su límite y la corriente es menor que la admisible de su cable.
        </p>
      </section>
    </div>
  );
}
