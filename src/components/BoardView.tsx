import { SingleLine } from "./SingleLine";
import { BoardSchedule } from "./BoardSchedule";
import type { BoardSpec } from "@/data/electrical";

/** El contenido de una página de tablero: título, unifilar, tablero y notas. */
export function BoardView({ board, children }: { board: BoardSpec; children?: React.ReactNode }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">{board.title}</h1>
      <p className="mb-4 text-sm opacity-75">{board.subtitle} · {board.supply} · tablero {board.tag}</p>
      <div className="ul-scroll ul-card"><SingleLine board={board} /></div>
      {children}
      <BoardSchedule board={board} />
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Notas</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">{board.notes.map(n => <li key={n}>{n}</li>)}</ul>
        <p className="mt-3 text-xs opacity-70">Secciones, protecciones y curvas: decisiones de proyecto (AEA 90364, 220/380 V). Imprimir en A3 apaisado.</p>
      </section>
    </>
  );
}
