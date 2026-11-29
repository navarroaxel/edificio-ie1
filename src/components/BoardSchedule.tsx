import { PHASE_COLOR, RCD_TRIP_MS, boardCircuits, circuitLabel, boardModules, connectedVA, type BoardSpec, type Phase } from "@/data/electrical";
import { BoardRail, type RailItem } from "./BoardRail";
import { IndustrialBoard } from "./IndustrialBoard";

const fmt = (n: number) => String(n).replace(".", ",");

/** Las fases de un diferencial: las de las térmicas que cuelgan de él, en el orden R, S, T. */
const phasesOf = (circuits: readonly { phases: readonly Phase[] }[]) => (["R", "S", "T"] as const).filter(p => circuits.some(c => c.phases.includes(p)));
/** Las letras de las fases, cada una en su color. */
function PhaseTags({ list }: { list: readonly Phase[] }) {
  return <>{list.map(p => <span key={p} style={{ color: PHASE_COLOR[p] }} className="mr-1 font-bold">{p}</span>)}</>;
}

type HeadRowProps = { tag: string; name: string; phases: readonly Phase[]; poles: number; ratingA: number; curve: string; cable: string; power: string; protection: string };
/** Fila de una térmica de cabecera (la del TPUF o la general del TSUF). */
function HeadRow({ tag, name, phases, poles, ratingA, curve, cable, power, protection }: HeadRowProps) {
  return (
    <tr className="border-b ul-row-head">
      <td className="px-2 py-1 font-semibold">{tag}</td><td className="px-2 py-1">{name}</td>
      <td className="px-2 py-1"><PhaseTags list={phases} /></td><td className="px-2 py-1">{poles}</td><td className="px-2 py-1">{ratingA} A</td><td className="px-2 py-1">{curve}</td>
      <td className="px-2 py-1">{cable}</td><td className="px-2 py-1">{power}</td><td className="px-2 py-1">{protection}</td>
    </tr>
  );
}

/** El tablero: la riel módulo a módulo (18 mm por polo) y la tabla de cargas. */
export function BoardSchedule({ board }: { board: BoardSpec }) {
  const item = (tag: string, poles: number, rcd: boolean, rating: string, phase?: Phase, group?: string): RailItem => ({ tag, poles, rcd, rating, phase, group });
  const items: RailItem[] = [
    item("TM-G", board.main.poles, false, `${board.main.curve}${board.main.ratingA}`),
    ...(board.mainRcd ? [item(board.mainRcd.tag, board.mainRcd.poles, true, `${board.mainRcd.mA} mA`)] : []),
    ...board.groups.flatMap(g => [
      ...(g.rcd ? [item(g.rcd.tag, g.rcd.poles, true, `${g.rcd.mA} mA`, undefined, g.rcd.tag)] : []),
      ...g.circuits.map(c => item(c.tag, c.poles, false, `${c.curve}${c.ratingA}`, c.phases.length === 1 ? c.phases[0] : undefined, g.rcd?.tag)),
    ]),
  ];
  const rows = Math.ceil(items.reduce((sum, i) => sum + i.poles, 0) / board.modulesPerRow);
  const tpufItems: RailItem[] = board.tpuf ? [item("TM", board.tpuf.main.poles, false, `${board.tpuf.main.curve}${board.tpuf.main.ratingA}`), item(board.tpuf.rcd.tag, board.tpuf.rcd.poles, true, `${board.tpuf.rcd.mA} mA`)] : [];
  const total = boardModules(board);
  const circuits = boardCircuits(board);
  /** El cable del alimentador: 2 conductores en monofásico y 4 en trifásico (3 fases + neutro), más el PE. */
  const feederCable = `${board.feeder.replace(/ \+ PE.*/, "")} + PE`;

  return (
    <section className="mt-8 flex flex-col gap-6">
      <div>
        <h2 className="mb-2 text-lg font-semibold">Tablero {board.tag}</h2>
        {board.industrial ? (
          <>
            <p className="mb-3 text-sm opacity-75">Tablero industrial, como en el esquema de montaje: la cabecera y tres filas de 24 polos.</p>
            <IndustrialBoard board={board} />
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs opacity-85">{board.industrial.notes.map(n => <li key={n}>{n}</li>)}</ul>
          </>
        ) : (
          <>
          <p className="mb-3 text-sm opacity-75">
            {total} módulos de 18 mm en {board.modulesPerRow} por fila; conviene una caja de {board.modulesPerRow * Math.max(1, rows)} (reserva ≥ 20 %).
          </p>
          <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
            {board.tpuf && (
              <div>
                <h3 className="mb-2 font-semibold">TPUF <span className="text-xs font-normal opacity-75">junto al medidor, en PB</span></h3>
                <div className="ul-scroll"><BoardRail items={tpufItems} perRow={board.tpuf.main.poles + board.tpuf.rcd.poles} label="Disposición del tablero TPUF" /></div>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="mb-2 font-semibold">{board.tag}{board.tpuf && <span className="text-xs font-normal opacity-75"> en la unidad funcional</span>}</h3>
              <div className="ul-scroll"><BoardRail items={items} perRow={board.modulesPerRow} label={`Disposición del tablero ${board.tag}`} /></div>
            </div>
          </div>
          </>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left">
              {["Tag", "Destino", "Fase", "Polos", "In", "Curva", "Cable", "Potencia", "Protección / maniobra"].map(h => <th key={h} className="px-2 py-1 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {board.tpuf && (
              <>
                <HeadRow tag="TM" name="TPUF: térmica (junto al medidor)" phases={phasesOf(circuits)} poles={board.tpuf.main.poles} ratingA={board.tpuf.main.ratingA} curve={board.tpuf.main.curve} cable={feederCable} power={`${fmt(Math.round(connectedVA(board) / 10) / 100)} kVA`} protection="Cabecera" />
                <tr className="border-b ul-row-head">
                  <td className="px-2 py-1 font-semibold">{board.tpuf.rcd.tag}</td><td className="px-2 py-1">⚡ TPUF: diferencial {board.tpuf.rcd.mA} mA / {RCD_TRIP_MS} ms, tipo {board.tpuf.rcd.type}</td>
                  <td className="px-2 py-1"><PhaseTags list={phasesOf(circuits)} /></td><td className="px-2 py-1">{board.tpuf.rcd.poles}</td><td className="px-2 py-1">{board.tpuf.rcd.ratingA} A</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">Bajo TM</td>
                </tr>
              </>
            )}
            <HeadRow tag="TM-G" name={`Térmica general del ${board.tag}`} phases={phasesOf(circuits)} poles={board.main.poles} ratingA={board.main.ratingA} curve={board.main.curve} cable={feederCable} power={`${fmt(Math.round(connectedVA(board) / 10) / 100)} kVA`} protection={board.tpuf ? "Bajo el TPUF" : "Cabecera"} />
            {board.mainRcd ? (
              <tr className="border-b ul-row-head">
                <td className="px-2 py-1 font-semibold">{board.mainRcd.tag}</td><td className="px-2 py-1">⚡ Diferencial principal {board.mainRcd.mA} mA / {RCD_TRIP_MS} ms, tipo {board.mainRcd.type}</td>
                <td className="px-2 py-1"><PhaseTags list={phasesOf(circuits)} /></td><td className="px-2 py-1">{board.mainRcd.poles}</td><td className="px-2 py-1">{board.mainRcd.ratingA} A</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">Bajo TM-G</td>
              </tr>
            ) : null}
            {board.groups.flatMap(g => [
              ...(g.rcd ? [(
                <tr key={g.rcd.tag} className="border-b ul-row-head">
                  <td className="px-2 py-1 font-semibold">{g.rcd.tag}</td>
                  <td className="px-2 py-1">⚡ Diferencial {g.rcd.mA} mA / {RCD_TRIP_MS} ms, tipo {g.rcd.type}</td>
                  <td className="px-2 py-1"><PhaseTags list={phasesOf(g.circuits)} /></td><td className="px-2 py-1">{g.rcd.poles}</td><td className="px-2 py-1">{g.rcd.ratingA} A</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">—</td><td className="px-2 py-1">Bajo TM-G</td>
                </tr>
              )] : []),
              ...g.circuits.map(c => (
                <tr key={c.tag} className="border-b">
                  <td className="px-2 py-1 font-semibold">{c.tag}</td>
                  <td className="px-2 py-1">{circuitLabel(c)}</td>
                  <td className="px-2 py-1"><PhaseTags list={c.phases} /></td>
                  <td className="px-2 py-1">{c.poles}</td>
                  <td className="px-2 py-1">{c.ratingA} A</td>
                  <td className="px-2 py-1">{c.curve}</td>
                  <td className="px-2 py-1">{c.phases.length === 3 ? 4 : 2}x{fmt(c.cableMm2)} mm²</td>
                  <td className="px-2 py-1">{c.loadVA ? `${fmt(Math.round(c.loadVA / 10) / 100)} kVA` : c.reactiveVAr ? `${fmt(c.reactiveVAr / 1000)} kVAr` : "—"}</td>
                  <td className="px-2 py-1">{c.motor ?? (g.rcd ? `${g.rcd.tag}` : board.mainRcd ? board.mainRcd.tag : "Sin diferencial")}</td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
        <p className="mt-2 text-xs opacity-75">{circuits.length} circuitos · potencia conectada: {fmt(connectedVA(board) / 1000)} kVA (sin factor de simultaneidad).</p>
      </div>
    </section>
  );
}
