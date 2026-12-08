import { PHASE_COLOR, type Phase } from "@/data/electrical";

/** Un aparato del riel: térmica o diferencial, con los módulos (polos) que ocupa. */
export type RailItem = { tag: string; poles: number; rcd: boolean; rating: string; phase?: Phase; /** Fusible o analizador, en vez de una térmica o un diferencial. */ kind?: "fuse" | "meter"; /** Grupo al que pertenece (un diferencial y sus térmicas): no se parte entre filas. */ group?: string };

const MODULE_W = 18, DEVICE_H = 80, MODULE_PX = 26;

/**
 * Un aparato como se ve montado en el riel (ModuleIcon de Tapalque): el cuerpo claro con las borneras arriba y abajo, la palanca negra
 * (una barra que cruza los polos si es bipolar o tetrapolar) y la franja del color de la fase. El diferencial es gris, con la palanca
 * azul, el botón de test y la marca N. Los cuerpos mantienen los colores reales del equipo en los dos temas.
 */
export function ModuleIcon({ x, item }: { x: number; item: RailItem }) {
  const { poles: modules, rcd, tag, rating, phase, kind } = item;
  const w = modules * MODULE_W, cx = x + w / 2;
  const poles = Array.from({ length: modules }, (_, pole) => x + (pole + 0.5) * MODULE_W);
  const stripe = phase ? PHASE_COLOR[phase] : rcd ? "var(--ul-ac)" : "#9aa0a6";
  if (kind === "meter" || kind === "fuse") {
    return (
      <g>
        <title>{tag}</title>
        <rect x={x + 0.6} y={0} width={w - 1.2} height={DEVICE_H} rx={2.5} fill="#f4f5f6" stroke="#7d8389" strokeWidth={0.8} />
        {poles.map(px => <circle key={`t${px}`} cx={px} cy={9} r={3.4} fill="#7b8087" stroke="#4a4f55" strokeWidth={0.6} />)}
        {poles.map(px => <circle key={`b${px}`} cx={px} cy={DEVICE_H - 9} r={3.4} fill="#7b8087" stroke="#4a4f55" strokeWidth={0.6} />)}
        {kind === "meter"
          ? <><rect x={x + 3} y={24} width={w - 6} height={32} rx={2} fill="#1f2124" /><text x={cx} y={44} textAnchor="middle" fontSize={9} fill="#4cc26b" fontWeight={600}>{tag}</text></>
          : <><rect x={x + 2} y={28} width={w - 4} height={26} rx={2} fill="#e9ecef" stroke="#7d8389" strokeWidth={0.6} /><rect x={x + 2} y={34} width={w - 4} height={2.5} fill="#c0392b" /><text x={cx} y={45} textAnchor="middle" fontSize={6.2} fill="#2b2f33" fontWeight={600}>{rating}</text><circle cx={cx} cy={49.5} r={2.2} fill="#2d6cb5" /></>}
        <text x={cx} y={DEVICE_H + 11} textAnchor="middle" fontSize={7} fill="currentColor" fontWeight={600}>{kind === "meter" ? "" : tag}</text>
      </g>
    );
  }
  return (
    <g>
      <title>{tag}</title>
      <rect x={x + 0.6} y={0} width={w - 1.2} height={DEVICE_H} rx={2.5} fill={rcd ? "#dfe3e6" : "#f4f5f6"} stroke="#7d8389" strokeWidth={0.8} />
      {poles.map(px => <circle key={`t${px}`} cx={px} cy={9} r={3.4} fill="#7b8087" stroke="#4a4f55" strokeWidth={0.6} />)}
      {poles.map(px => <circle key={`b${px}`} cx={px} cy={DEVICE_H - 9} r={3.4} fill="#7b8087" stroke="#4a4f55" strokeWidth={0.6} />)}
      {!rcd && <rect x={x + 1.2} y={18} width={w - 2.4} height={5} style={{ fill: stripe }} />}
      <text x={cx} y={rcd ? 41 : 33} textAnchor="middle" fontSize={modules > 1 ? 7 : 6.2} fill="#2b2f33" fontWeight={600}>{rating}</text>
      {rcd ? (
        <>
          <circle cx={x + MODULE_W * 0.9} cy={25} r={3.6} fill="#f1e9d2" stroke="#8d8466" strokeWidth={0.6} />
          <text x={x + MODULE_W * 0.9} y={26.6} textAnchor="middle" fontSize={4.4} fill="#4a4636" fontWeight={700}>T</text>
          <text x={x + w - MODULE_W * 0.5} y={20} textAnchor="middle" fontSize={5.5} fill="#2b2f33" fontWeight={700}>N</text>
          <rect x={x + 3.5} y={50} width={Math.min(14, w - 7)} height={17} rx={2} fill="#2d6cb5" />
        </>
      ) : (
        <>
          {poles.map(px => <rect key={`l${px}`} x={px - 5.5} y={44} width={11} height={20} rx={2} fill="#17181a" />)}
          {modules > 1 && <rect x={x + 3.5} y={57} width={w - 7} height={7} rx={1.5} fill="#17181a" />}
        </>
      )}
      <text x={cx} y={DEVICE_H + 11} textAnchor="middle" fontSize={7} fill="currentColor" fontWeight={600}>{tag}</text>
    </g>
  );
}

/** El tablero fila por fila, de izquierda a derecha: un módulo es de 18 mm y cada aparato ocupa tantos como polos tiene. Un diferencial y sus térmicas (un grupo) van siempre en la misma fila. Los módulos libres van punteados. */
export function BoardRail({ items, perRow, label }: { items: readonly RailItem[]; perRow: number; label: string }) {
  // En el orden dado: cada grupo (un diferencial con sus térmicas) pasa entero a la fila siguiente si no entra en la actual.
  const runs: RailItem[][] = [];
  for (const item of items) {
    const last = runs.at(-1);
    if (last && item.group !== undefined && last[0].group === item.group) last.push(item); else runs.push([item]);
  }
  const rows: RailItem[][] = [[]];
  let used = 0;
  for (const run of runs) {
    const size = run.reduce((sum, i) => sum + i.poles, 0);
    if (used > 0 && used + size > perRow) { rows.push([]); used = 0; }
    for (const item of run) {
      if (used > 0 && used + item.poles > perRow) { rows.push([]); used = 0; } // un grupo más ancho que la fila se parte
      rows.at(-1)!.push(item); used += item.poles;
    }
  }
  return (
    <div className="flex flex-col gap-2" role="list" aria-label={label}>
      {rows.map((row, index) => {
        const taken = row.reduce((sum, item) => sum + item.poles, 0);
        let at = 0;
        return (
          <div key={index} className="grid items-center gap-2 text-[10px]" style={{ gridTemplateColumns: "38px minmax(0, 1fr)" }} role="listitem">
            <span className="opacity-75">Fila {index + 1}</span>
            <svg className="ul-rail" style={{ width: perRow * MODULE_PX, maxWidth: "100%" }} viewBox={`0 0 ${perRow * MODULE_W} ${DEVICE_H + 16}`} role="img" aria-label={`Fila ${index + 1}: ${row.map(item => item.tag).join(", ")}`}>
              {row.map(item => { const x = at * MODULE_W; at += item.poles; return <ModuleIcon key={item.tag} x={x} item={item} />; })}
              {taken < perRow && (
                <g>
                  <rect x={taken * MODULE_W + 1} y={1} width={(perRow - taken) * MODULE_W - 2} height={DEVICE_H - 2} rx={2.5} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
                  <text x={(taken + (perRow - taken) / 2) * MODULE_W} y={DEVICE_H / 2 + 3} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.75}>{perRow - taken} libres</text>
                </g>
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
}
