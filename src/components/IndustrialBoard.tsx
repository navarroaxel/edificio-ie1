import { ModuleIcon, type RailItem } from "./BoardRail";
import { METER_FUSE, type BoardSpec, type Circuit, type Rcd } from "@/data/electrical";

const MODULE_W = 18, DEVICE_H = 80, MODULE_PX = 26;

/**
 * El tablero industrial del esquema de montaje (tabsg.pdf): la cabecera con el principal, los fusibles y el medidor MA1, y tres filas de
 * 22 polos con cada diferencial y las térmicas que cuelgan de él. Cada aparato se rotula como en el esquema (Q y D), con el circuito del unifilar al que corresponde.
 */
export function IndustrialBoard({ board }: { board: BoardSpec }) {
  const panel = board.industrial!;
  const circuits = new Map<string, Circuit>(board.groups.flatMap(g => g.circuits).map(c => [c.tag, c]));
  const rcds = new Map<string, Rcd>(board.groups.flatMap(g => (g.rcd ? [g.rcd] : [])).map(r => [r.tag, r]));
  const toItem = (it: (typeof panel.rows)[number]["groups"][number]["items"][number]): RailItem => {
    const c = it.ref ? circuits.get(it.ref) : undefined;
    const r = it.ref ? rcds.get(it.ref) : undefined;
    const rating = it.kind === "main" ? `${board.main.curve}${board.main.ratingA}` : it.kind === "fuse" ? `${METER_FUSE.ratingA}A` : it.kind === "rcd" ? `${r?.mA ?? 30} mA` : c ? `${c.curve}${c.ratingA}` : "";
    return { tag: it.code, poles: it.poles, rcd: it.kind === "rcd", rating, phase: c && c.phases.length === 1 ? c.phases[0] : undefined, kind: it.kind === "fuse" || it.kind === "meter" ? it.kind : undefined };
  };
  const mapping = panel.rows.flatMap(row => row.groups.flatMap(g => g.items.filter(i => i.kind === "breaker" && i.ref).map(i => ({ code: i.code, c: circuits.get(i.ref!)! }))));
  return (
    <div className="flex flex-col gap-3">
      {panel.rows.map(row => {
        let at = 0;
        const used = row.groups.reduce((sum, g) => sum + g.items.reduce((s, i) => s + i.poles, 0), 0);
        const H = DEVICE_H + 40;
        return (
          <div key={row.label} className="grid items-center gap-2 text-[10px]" style={{ gridTemplateColumns: "92px minmax(0, 1fr)" }}>
            <span className="opacity-75">{row.label}</span>
            <div className="ul-scroll">
              <svg className="ul-rail" style={{ width: row.polesTotal * MODULE_PX, maxWidth: "100%" }} viewBox={`0 0 ${row.polesTotal * MODULE_W} ${H}`} role="img" aria-label={`${row.label}: ${row.groups.map(g => g.caption).join(", ")}`}>
                {row.groups.map(g => {
                  const start = at;
                  const els = g.items.map(it => { const x = at * MODULE_W; at += it.poles; return <ModuleIcon key={it.code} x={x} item={toItem(it)} />; });
                  const width = at - start;
                  return (
                    <g key={g.caption}>
                      {els}
                      <text x={(start + width / 2) * MODULE_W} y={DEVICE_H + 26} textAnchor="middle" fontSize={7.5} fill="currentColor" fillOpacity={0.85} fontWeight={600}>{g.caption}</text>
                      <path d={`M${start * MODULE_W + 2} ${DEVICE_H + 15}H${at * MODULE_W - 2}`} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.8} />
                    </g>
                  );
                })}
                {used < row.polesTotal && (
                  <g>
                    <rect x={used * MODULE_W + 1} y={1} width={(row.polesTotal - used) * MODULE_W - 2} height={DEVICE_H - 2} rx={2.5} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
                    <text x={(used + (row.polesTotal - used) / 2) * MODULE_W} y={DEVICE_H / 2 + 3} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.75}>{row.polesTotal - used} libres</text>
                  </g>
                )}
              </svg>
            </div>
          </div>
        );
      })}

      <div className="mt-1 grid gap-x-8 gap-y-1 text-xs sm:grid-cols-2">
        <div>
          <h4 className="mb-1 font-semibold">Correspondencia con el unifilar</h4>
          <ul className="grid grid-cols-1 gap-y-0.5">
            {mapping.map(m => <li key={m.code}><strong>{m.code}</strong> = {m.c.tag} · {m.c.name}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="mb-1 font-semibold">Materiales y otros equipos</h4>
          <ul className="list-none space-y-0.5">
            {panel.legend.map(l => <li key={l}>{l}</li>)}
            {panel.extras.map(l => <li key={l}>{l}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
