import { BREAKING_KA, METER_FUSE, PHASE_COLOR, RCD_TRIP_MS, circuitCalcA, circuitIcon, earthMm2, totalDropPct, type BoardSpec, type Circuit, type Phase } from "@/data/electrical";

/**
 * Unifilar de un tablero, de arriba hacia abajo: medidor → alimentador → térmica general → barra →
 * diferencial → circuitos (una columna cada uno) → barra PE → tabla con los datos de cada circuito.
 * Los símbolos del interruptor termomagnético y del diferencial son los IRAM del unifilar de t3-designer.
 */
const SL = { col: 100, gap: 40, margin: 24, labels: 120, minTrunk: 250 };
const ROW = 18;
const FONT = "var(--font-sans, Arial), Arial, sans-serif";

const fmt = (n: number) => String(n).replace(".", ",");
const wrap = (label: string, max = 15) =>
  label.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);

const rating = (c: { poles: number; ratingA: number }) => `${c.poles}x${c.ratingA}A`;
const phasesOf = (c: Circuit) => (c.phases.length === 3 ? "R S T" : c.phases.join(" "));
const conductors = (c: Circuit) => (c.phases.length === 3 ? 4 : 2);

function Txt({ x, y, children, anchor = "middle", cls = "sub" }: { x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; cls?: "sub" | "title" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={cls === "title" ? "ul-title" : "ul-sub"} fontFamily={FONT}>
      {children}
    </text>
  );
}

/** Interruptor termomagnético (símbolo IRAM): hoja a 30° con el pulso térmico y la flecha magnética. */
function Breaker({ cx, cy, lines, title }: { cx: number; cy: number; lines: string[]; title: string }) {
  return (
    <g>
      <title>{title}</title>
      <g transform={`translate(${cx} ${cy}) scale(.68) translate(-40 -90)`}>
        <circle className="ul-node" cx={40} cy={65} r={5} style={{ strokeWidth: 2.2 }} />
        <circle className="ul-node" cx={40} cy={115} r={5} style={{ strokeWidth: 2.2 }} />
        <g className="ul-line" style={{ strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" }} transform="rotate(30 40 115)">
          <path d="M40 108.25V62" style={{ strokeWidth: 3.1 }} />
          <path d="M40 76H48M40 92H45V85H51V92H56" />
          <path d="M64 76L48 72V80Z" style={{ fill: "currentColor", stroke: "none" }} />
        </g>
      </g>
      {lines.map((line, i) => (
        <Txt key={i} x={cx + 30} y={cy - (lines.length - 1) * 6.5 + i * 13 + 3} anchor="start" cls={i === 0 ? "title" : "sub"}>
          {line}
        </Txt>
      ))}
    </g>
  );
}

/** Interruptor diferencial (símbolo IRAM): la hoja y el toroide por el que pasan los conductores. */
function Rcd({ cx, cy, lines, title }: { cx: number; cy: number; lines: string[]; title: string }) {
  return (
    <g>
      <title>{title}</title>
      <g transform={`translate(${cx} ${cy - 16}) scale(.68) translate(-40 -90)`}>
        <circle className="ul-node" cx={40} cy={65} r={5} style={{ strokeWidth: 2.2 }} />
        <circle className="ul-node" cx={40} cy={115} r={5} style={{ strokeWidth: 2.2 }} />
        <g className="ul-line" style={{ strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" }}>
          <path d="M40 121.25V165M50 97.7H58V150" />
          <ellipse cx={40} cy={150} rx={18} ry={5} />
          <path d="M40 108.25V62" transform="rotate(30 40 115)" style={{ strokeWidth: 3.1 }} />
        </g>
      </g>
      {lines.map((line, i) => (
        <Txt key={i} x={cx + 26} y={cy - (lines.length - 1) * 6.5 + i * 13 + 3} anchor="start" cls={i === 0 ? "title" : "sub"}>
          {line}
        </Txt>
      ))}
    </g>
  );
}

/**
 * Seccionador-fusible (IEC 60617-7, 07-21-08): la hoja en diagonal con el fusible sobre ella y el contacto fijo con su tope. Se dibuja en su forma
 * vertical y se gira 90° (la norma lo permite) para la derivación horizontal: el contacto fijo queda hacia el medidor y la articulación hacia el tronco.
 */
function Fuse({ cx, cy, title }: { cx: number; cy: number; title: string }) {
  return (
    <g className="ul-line" fill="none" transform={`translate(${cx} ${cy}) rotate(-90)`}>
      <title>{title}</title>
      <path d="M0 20V6M0 -20V-10M-6 -10H5" />
      <path d="M0 6L-6.5 -11" />
      <rect x={-2.8} y={-6.5} width={5.6} height={13} className="ul-node" transform="translate(-3.2 -2.5) rotate(-20)" />
    </g>
  );
}

/** Transformador de intensidad (IEC 60617-6, 06-13-02, forma 1): círculo sobre el conductor primario y, del lado del secundario, un trazo con una rayita por conductor (la norma pone dos, para un TI; aquí son tres, uno por fase) espejado a la izquierda. */
function CurrentTransformer({ cx, cy, title }: { cx: number; cy: number; title: string }) {
  return (
    <g className="ul-line" fill="none">
      <title>{title}</title>
      <circle cx={cx} cy={cy} r={9} className="ul-node" style={{ fill: "none" }} />
      <path d={`M${cx - 9} ${cy}H${cx - 40}M${cx - 33} ${cy + 4}l6 -8M${cx - 27} ${cy + 4}l6 -8M${cx - 21} ${cy + 4}l6 -8`} />
    </g>
  );
}

/** Lo que cuelga del circuito: lámpara, toma, equipo de aire, motor u otra carga. */
function Load({ cx, cy, kind }: { cx: number; cy: number; kind: Circuit["kind"] }) {
  switch (kind) {
    case "lights":
      return (
        <g className="ul-line" fill="none">
          <circle cx={cx} cy={cy} r={11} className="ul-node" />
          <path d={`M${cx - 7.8} ${cy - 7.8}L${cx + 7.8} ${cy + 7.8}M${cx + 7.8} ${cy - 7.8}L${cx - 7.8} ${cy + 7.8}`} />
        </g>
      );
    case "outlets":
      return (
        <g className="ul-line" fill="none">
          <circle cx={cx} cy={cy} r={11} className="ul-node" />
          <path d={`M${cx - 4} ${cy - 5}V${cy + 5}M${cx + 4} ${cy - 5}V${cy + 5}M${cx - 11} ${cy}H${cx - 4}M${cx + 4} ${cy}H${cx + 11}`} />
        </g>
      );
    case "motor":
      return (
        <g>
          <circle cx={cx} cy={cy} r={13} className="ul-node" />
          <text x={cx} y={cy + 4.5} textAnchor="middle" className="ul-title" fontFamily={FONT}>M</text>
        </g>
      );
    case "ac":
      return (
        <g>
          <rect x={cx - 13} y={cy - 10} width={26} height={20} rx={3} className="ul-node" />
          <text x={cx} y={cy + 4} textAnchor="middle" className="ul-sub" fontFamily={FONT}>AA</text>
        </g>
      );
    default:
      return (
        <g>
          <rect x={cx - 13} y={cy - 10} width={26} height={20} rx={3} className="ul-node" />
          <text x={cx} y={cy + 4} textAnchor="middle" className="ul-sub" fontFamily={FONT}>⏚</text>
        </g>
      );
  }
}

export function SingleLine({ board }: { board: BoardSpec }) {
  const { models, tpuf, mainRcd, source } = board;
  /** Con TPUF o con `boxed`, el tablero se dibuja dentro de su caja y con los rótulos de cada nivel a la izquierda. */
  const boxed = !!(tpuf || board.boxed);
  const hasRcdGroups = board.groups.some(g => g.rcd);
  /* ---- columnas ---- */
  const starts = board.groups.reduce<number[]>((acc, group, i) => {
    acc.push(i === 0 ? SL.margin + SL.labels : acc[i - 1] + board.groups[i - 1].circuits.length * SL.col + SL.gap);
    return acc;
  }, []);
  const at = starts.at(-1)! + board.groups.at(-1)!.circuits.length * SL.col + SL.gap;
  const placed = board.groups.map((group, i) => {
    const first = starts[i] + SL.col / 2;
    const last = first + (group.circuits.length - 1) * SL.col;
    return { group, first, last, centre: (first + last) / 2 };
  });
  const rawTrunk = (placed[0].centre + placed.at(-1)!.centre) / 2;
  const shift = Math.max(0, SL.minTrunk - rawTrunk);
  const trunk0 = (placed[0].centre + placed.at(-1)!.centre) / 2 + shift;
  const cols = placed.map(p => ({ ...p, first: p.first + shift, last: p.last + shift, centre: p.centre + shift }));
  const width = Math.max(at - SL.gap + SL.margin + shift + 90, trunk0 + 330);
  const trunk = (cols[0].centre + cols.at(-1)!.centre) / 2;
  const busL = Math.min(trunk, cols[0].centre), busR = Math.max(trunk, cols.at(-1)!.centre);

  /* ---- alturas: medidor → (TPUF) → alimentador → térmica general → (diferencial principal) → barra → grupos ---- */
  /** Con origen (acometida y toma de energía) hay lugar arriba del medidor. */
  const meterY = 44 + (source ? 100 : 0);
  const tpufTop = meterY + 40, tpufMainY = tpufTop + 46, tpufRcdY = tpufMainY + 92, tpufBottom = tpufRcdY + 56;
  const feederTop = tpuf ? tpufRcdY + 35 : meterY + 18;
  const feederLen = tpuf ? 160 : 132;
  const mainY = feederTop + feederLen + 20;
  const mainRcdY = mainY + 92;
  /** El TSSG lleva, entre la térmica general y la barra, los fusibles F1–F3 y el medidor MA1. */
  const measY = board.industrial && !mainRcd ? 80 : 0;
  const busY = (mainRcd ? mainRcdY + 35 + 36 : mainY + 64) + measY;
  const rcdY = busY + 62, subY = hasRcdGroups ? rcdY + 58 : busY + 40, breakerY = subY + 42, peY = breakerY + 64;
  const boxTop = mainY - 44, boxBottom = peY + 26;
  /** La barra PE va a la altura de los bornes de salida, justo debajo de las térmicas, dentro del tablero; las cargas cuelgan por fuera. */
  const loadY = boxBottom + 34;
  const tableTop = loadY + 32;
  const circuits = cols.flatMap(p => p.group.circuits);
  /** El destino en líneas: el emoji va pegado a la primera palabra. */
  const destLines = (c: Circuit) => { const lines = wrap(c.name); const icon = circuitIcon(c); if (icon) lines[0] = `${icon} ${lines[0]}`; return lines; };
  const maxDest = Math.max(...circuits.map(c => destLines(c).length));
  const hasDrop = board.feederDropPct !== undefined;
  const terminalsOf = (circuit: Circuit) => {
    const n = circuits.indexOf(circuit) + 1;
    return [...circuit.phases.map(p => `${p}${n}`), `N${n}`];
  };
  const maxTerminals = Math.max(...circuits.map(c => terminalsOf(c).length));
  const rowNames = ["Circuito Nº", "Nº de bocas", "Potencia (VA)", "Corriente (A)", ...(circuits.some(c => c.lengthM !== undefined) ? ["Longitud (m)"] : []), "Fase", ...(models?.cable ? ["Cable · tipo"] : []), "Formación (mm²)", "Tierra (mm²)", "Protección", ...(hasDrop ? ["Caída total (%)"] : []), "Bornes de salida", "Destino"];
  const heights = rowNames.map(name => (name === "Destino" ? maxDest * 12 + 8 : name === "Bornes de salida" ? maxTerminals * 11 + 8 : ROW));
  const rowY = (i: number) => tableTop + heights.slice(0, i).reduce((sum, h) => sum + h, 0);
  const height = rowY(heights.length) + 10;
  const itm = (label: string, p: { poles: number; ratingA: number; curve: string; breakingKA: number; model?: string }) => [label, ...(models ? [p.model ?? models.itm] : []), `${rating(p)} ${p.curve}`, `${fmt(p.breakingKA)} kA`];
  const rcdLines = (r: NonNullable<BoardSpec["mainRcd"]>) => [r.tag, ...(models ? [r.model ?? models.rcd] : []), `${r.poles}x${r.ratingA}A`, `ΔI=${r.mA} mA · tipo ${r.type}`, `t=${RCD_TRIP_MS} ms`];
  const ticks = (y: number) => (
    <path className="ul-line" d={Array.from({ length: board.supply.startsWith("tri") ? 4 : 2 }, (_, n) => `M${trunk - 6} ${y + n * 5}l12 -4`).join("")} />
  );
  /** La cañería del alimentador es la línea horizontal que lo cruza; el PE viaja por la misma cañería (como en el PDF y en Tapalque). */
  const yC = (tpuf ? tpufBottom : feederTop) + 40, yJ = yC - 36, PEX = SL.margin + SL.labels - 14, x0 = SL.margin + SL.labels, gx = SL.margin + 16;

  return (
    <svg className="ul-svg" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: Math.min(width, 1700), maxWidth: width, margin: "0 auto" }} role="img" aria-label={`Unifilar ${board.title}`}>
      <title>{`Unifilar · ${board.title}`}</title>

      {/* origen: de la acometida a la toma de energía y de ahí al medidor */}
      {source && (
        <g>
          <path className="ul-line" d={`M${trunk - 230} 24H${trunk}`} style={{ strokeWidth: 2 }} />
          <path className="ul-line" d={`M${trunk - 230} 18L${trunk - 216} 24L${trunk - 230} 30Z`} style={{ fill: "currentColor" }} />
          <Txt x={trunk - 224} y={12} anchor="start">{source.from}</Txt>
          <Txt x={trunk - 90} y={12} anchor="start" cls="title">{source.cable}</Txt>
          <g className="ul-wire"><path d={`M${trunk} 24V50M${trunk} 70V${meterY - 17}`} /></g>
          <g className="ul-line" fill="none"><rect x={trunk - 10} y={50} width={20} height={20} className="ul-node" /><path d={`M${trunk - 10} 50L${trunk + 10} 70M${trunk + 10} 50L${trunk - 10} 70`} /></g>
          <Txt x={trunk + 18} y={64} anchor="start">{source.tap}</Txt>
        </g>
      )}

      {/* medidor */}
      <g>
        {/* Caja del medidor (símbolo IRAM de Tapalque, toma_medidor_iram.svg): caja de remate redondeado con la M. */}
        <g transform={`translate(${trunk} ${meterY - 17}) scale(.6) translate(-50 -107)`} className="ul-line" style={{ strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" }}>
          <title>Medidor</title>
          <path d="M32 165V125A18 18 0 0 1 68 125V165Z" className="ul-node" style={{ strokeWidth: 2.5 }} />
          <path d="M42 157V133L50 148L58 133V157" />
        </g>
        <Txt x={trunk + 26} y={meterY - 2} anchor="start" cls="title">Medidor · {board.supply}</Txt>
        <Txt x={trunk + 26} y={meterY + 12} anchor="start">Sala de medidores, PB</Txt>
      </g>

      {/* TPUF */}
      {tpuf ? (
        <g>
          <g className="ul-wire"><path d={`M${trunk} ${meterY + 18}V${tpufMainY - 20}`} /><path d={`M${trunk} ${tpufMainY + 20}V${tpufRcdY - 36}`} /></g>
          <rect x={trunk - 56} y={tpufTop} width={230} height={tpufBottom - tpufTop} rx={4} className="ul-box" strokeDasharray="10 4 2 4" />
          <Txt x={trunk - 48} y={tpufTop + 16} anchor="start" cls="title">TPUF</Txt>
          <Breaker cx={trunk} cy={tpufMainY} title={`TPUF: térmica ${rating(tpuf.main)} curva ${tpuf.main.curve}`} lines={itm("TM", tpuf.main)} />
          <Rcd cx={trunk} cy={tpufRcdY} title={`TPUF: diferencial ${tpuf.rcd.poles}x${tpuf.rcd.ratingA}A ${tpuf.rcd.mA} mA`} lines={rcdLines(tpuf.rcd)} />
        </g>
      ) : null}

      {/* alimentador: fase y neutro por la cañería, y el PE (punteado, desde la jabalina) por la misma */}
      <g className="ul-wire"><path d={`M${trunk} ${feederTop}V${mainY - 20}`} /></g>
      <path className="ul-line" d={`M${PEX - 12} ${yC}H${trunk + 215}`} style={{ strokeWidth: 1.6 }} />
      <path className="ul-line" d={`M${trunk - 6} ${yC + 4}l12 -8M${PEX - 6} ${yC + 4}l12 -8`} />
      {ticks(yC + 12)}
      <Txt x={trunk + 14} y={yC - 7} anchor="start" cls="title">{board.conduitMm ? `Ø${board.conduitMm} mm / ` : "Alimentador "}{board.feeder}</Txt>
      <Txt x={trunk + 14} y={yC + 14} anchor="start">{board.subtitle.split(" · ")[0]}</Txt>
      {board.feederA !== undefined && <Txt x={trunk + 14} y={yC + 28} anchor="start">{`I=${fmt(Math.round(board.feederA * 10) / 10)} A · L=${board.feederLengthM} m · ΔV=${fmt(Math.round((board.feederDropPct ?? 0) * 100) / 100)} %`}</Txt>}
      {boxed && <Txt x={trunk + 14} y={yC + 42} anchor="start">{board.supply.replace("monofásica ", "").replace("trifásica ", "")} · 50 Hz</Txt>}
      <path className="ul-pe" d={`M${gx} ${yJ}H${PEX}V${peY}H${x0}`} />
      <path className="ul-line" d={`M${gx} ${yJ}V${yJ + 8}M${gx - 8} ${yJ + 8}H${gx + 8}M${gx - 5} ${yJ + 12}H${gx + 5}M${gx - 2} ${yJ + 16}H${gx + 2}`} />
      <Txt x={SL.margin} y={yJ - 14} anchor="start">a jabalina de P.A.T.</Txt>

      {/* TSUF: caja con la térmica general, el diferencial principal, la barra y los circuitos */}
      {boxed && (
        <>
          <rect x={SL.margin + SL.labels - 30} y={boxTop} width={width - SL.margin * 2 - SL.labels + 30} height={boxBottom - boxTop} rx={4} className="ul-box" strokeDasharray="14 4 2 4" />
          <Txt x={SL.margin + SL.labels + 8} y={boxTop + 16} anchor="start" cls="title">{board.tag}</Txt>
        </>
      )}
      {[["Int. principal", mainY], ...(measY > 0 ? [["Medición (MA1)", mainY + 60]] : []), ...(mainRcd ? [["Dif. principal", mainRcdY]] : []), ...(boxed && hasRcdGroups ? [["Barra primaria", busY], ["Dif. principal", rcdY], ["Barra secundaria", subY]] : []), ...(boxed ? [["Térmica de salida", breakerY]] : [])].map(([label, y]) => (
        <Txt key={label as string} x={SL.margin} y={(y as number) + 4} anchor="start">{label as string}</Txt>
      ))}
      <Breaker cx={trunk} cy={mainY} title={`Térmica general ${rating(board.main)} curva ${board.main.curve}`} lines={itm("TM-G", board.main)} />
      {mainRcd ? (
        <>
          <g className="ul-wire"><path d={`M${trunk} ${mainY + 20}V${mainRcdY - 36}`} /><path d={`M${trunk} ${mainRcdY + 35}V${busY}`} /></g>
          <Rcd cx={trunk} cy={mainRcdY} title={`Diferencial principal ${mainRcd.poles}x${mainRcd.ratingA}A ${mainRcd.mA} mA tipo ${mainRcd.type}`} lines={rcdLines(mainRcd)} />
        </>
      ) : (
        <>
          <g className="ul-wire"><path d={`M${trunk} ${mainY + 20}V${busY}`} /></g>
          {measY > 0 && (
            <>
              {/* TI en serie con las fases; el medidor MA1 queda al costado, no en el camino de la carga */}
              <CurrentTransformer cx={trunk} cy={mainY + 96} title="Transformadores de intensidad T1, T2 y T3 (100 A / 5 A), uno por fase" />
              <Txt x={trunk + 16} y={mainY + 93} anchor="start" cls="title">T1 · T2 · T3</Txt>
              <Txt x={trunk + 16} y={mainY + 106} anchor="start">TI 100/5 A</Txt>
              {/* derivación de tensión: fusibles F1, F2 y F3 */}
              <g className="ul-wire"><path d={`M${trunk} ${mainY + 36}H${trunk - 62}M${trunk - 102} ${mainY + 36}H${trunk - 190}V${mainY + 46}`} /></g>
              <circle className="ul-dot" cx={trunk} cy={mainY + 36} r={3} />
              <Fuse cx={trunk - 82} cy={mainY + 36} title="Seccionador-fusible F1, F2 y F3 (uno por fase), IEC 60617-7 07-21-08" />
              <Txt x={trunk - 82} y={mainY + 12} cls="title">F1 · F2 · F3</Txt>
              <Txt x={trunk - 82} y={mainY + 25}>{`3x${METER_FUSE.ratingA}A ${METER_FUSE.cls} · ${METER_FUSE.size}`}</Txt>
              <Txt x={trunk - 82} y={mainY + 54}>tensión</Txt>
              {/* medidor MA1: contador de energía activa (IEC 60617-8, 08-04-03) */}
              <g className="ul-line" fill="none">
                <title>Medidor MA1, contador de energía activa (IEC 60617-8, 08-04-03)</title>
                <rect x={trunk - 205} y={mainY + 44} width={30} height={34} className="ul-node" />
                <path d={`M${trunk - 205} ${mainY + 54}H${trunk - 175}`} />
              </g>
              <Txt x={trunk - 190} y={mainY + 71}>Wh</Txt>
              <Txt x={trunk - 212} y={mainY + 64} anchor="end" cls="title">MA1</Txt>
              {/* secundario de los TI (5 A) al medidor */}
              <path className="ul-line" d={`M${trunk - 40} ${mainY + 96}H${trunk - 190}V${mainY + 78}`} />
              <Txt x={trunk - 112} y={mainY + 90}>corriente (secundario 5 A)</Txt>
            </>
          )}
        </>
      )}

      {/* barra */}
      <g className="ul-wire"><path d={`M${busL} ${busY}H${busR}`} /></g>
      <circle className="ul-dot" cx={trunk} cy={busY} r={3.5} />
      {!(boxed && hasRcdGroups) && <Txt x={SL.margin} y={(hasRcdGroups ? busY : subY) + 4} anchor="start">{hasRcdGroups ? "Barra" : "Barra secundaria"}</Txt>}
      {board.bus?.primary && hasRcdGroups && <Txt x={busL + 4} y={busY - 6} anchor="start">{board.bus.primary}</Txt>}
      {board.bus?.secondary && !hasRcdGroups && <Txt x={cols[0].first - 40} y={subY - 6} anchor="start">{board.bus.secondary}</Txt>}

      {/* grupos */}
      {cols.map(({ group, first, last, centre }) => (
        <g key={group.rcd?.tag ?? "sin-id"}>
          <g className="ul-wire">
            <path d={`M${centre} ${busY}V${group.rcd ? rcdY - 36 : subY}`} />
            {group.rcd && <path d={`M${centre} ${rcdY + 35}V${subY}`} />}
            {group.circuits.length > 1 && <path d={`M${first} ${subY}H${last}`} />}
          </g>
          {group.circuits.length > 1 && <><circle className="ul-dot" cx={first} cy={subY} r={3} /><circle className="ul-dot" cx={last} cy={subY} r={3} /></>}
          <circle className="ul-dot" cx={centre} cy={busY} r={3} />
          {group.rcd && (
            <Rcd cx={centre} cy={rcdY} title={`Diferencial ${group.rcd.poles}x${group.rcd.ratingA}A ${group.rcd.mA} mA tipo ${group.rcd.type}`} lines={models ? rcdLines(group.rcd) : [group.rcd.tag, `${group.rcd.poles}x${group.rcd.ratingA}A`, `${group.rcd.mA} mA · tipo ${group.rcd.type}`]} />
          )}
          {board.bus?.secondary && hasRcdGroups && group.circuits.length > 1 && <Txt x={first - 6} y={subY - 6} anchor="start">{board.bus.secondary}</Txt>}
          {!group.rcd && hasRcdGroups && <Txt x={centre - 70} y={subY - 12} cls="sub">sin diferencial en la rama</Txt>}
          {group.circuits.map((circuit, i) => {
            const x = first + i * SL.col;
            const colour = circuit.phases.length === 1 ? PHASE_COLOR[circuit.phases[0]] : "currentColor";
            const lines = models ? [circuit.tag, circuit.model ?? models.itm, `${rating(circuit)} ${circuit.curve}`, `${fmt(circuit.breakingKA ?? BREAKING_KA)} kA`] : [circuit.tag, `${rating(circuit)} ${circuit.curve}`];
            return (
              <g key={circuit.tag}>
                <g className="ul-wire"><path d={`M${x} ${subY}V${breakerY - 20}`} /></g>
                <Breaker cx={x} cy={breakerY} title={`${circuit.tag}: ${rating(circuit)} curva ${circuit.curve}, ${fmt(circuit.cableMm2)} mm²`} lines={lines} />
                <path d={`M${x} ${breakerY + 20}V${loadY - 13}`} fill="none" stroke={colour} strokeWidth={2.2} />
                <circle cx={x} cy={peY} r={3.5} className="ul-pe-dot" />
                <Txt x={x + 8} y={peY + 16} anchor="start">{circuit.tag.split(" ")[0]}</Txt>
                <path className="ul-line" d={Array.from({ length: conductors(circuit) }, (_, n) => `M${x - 6} ${breakerY + 34 + n * 5}l12 -4`).join("")} />
                <Load cx={x} cy={loadY} kind={circuit.kind} />
              </g>
            );
          })}
        </g>
      ))}

      {/* barra de tierra */}
      <path className="ul-pe" d={`M${SL.margin + SL.labels} ${peY}H${cols.at(-1)!.last}`} />
      <Txt x={SL.margin} y={peY + 4} anchor="start">Barra PE</Txt>

      {/* tabla */}
      {rowNames.map((name, i) => (
        <g key={name}>
          <rect x={SL.margin} y={rowY(i)} width={width - SL.margin * 2} height={heights[i]} className="ul-cell" />
          <Txt x={SL.margin + 6} y={rowY(i) + 12.5} anchor="start" cls="title">{name}</Txt>
        </g>
      ))}
      {circuits.map(c => {
        const x = cols.flatMap(p => p.group.circuits.map((cc, i) => ({ cc, x: p.first + i * SL.col }))).find(item => item.cc === c)!.x;
        const cells: React.ReactNode[] = [
          <Txt key="c" x={x} y={0} cls="title">{c.tag}</Txt>,
          <Txt key="b" x={x} y={0}>{c.bocas ?? "—"}</Txt>,
          <Txt key="p" x={x} y={0}>{c.loadVA !== undefined ? fmt(c.loadVA) : c.reactiveVAr ? `${fmt(c.reactiveVAr / 1000)} kVAr` : "—"}</Txt>,
          <Txt key="i" x={x} y={0}>{c.loadVA || c.reactiveVAr ? fmt(Math.round(circuitCalcA(c) * 100) / 100) : "—"}</Txt>,
          ...(circuits.some(cc => cc.lengthM !== undefined) ? [<Txt key="l" x={x} y={0}>{c.lengthM ?? "—"}</Txt>] : []),
          <text key="f" x={x} y={0} textAnchor="middle" className="ul-sub" fontFamily={FONT}>{c.phases.map(p => <tspan key={p} fill={PHASE_COLOR[p]} fontWeight={700}>{p}{" "}</tspan>)}</text>,
          ...(models?.cable ? [<Txt key="t" x={x} y={0}>{models.cable}</Txt>] : []),
          <Txt key="fo" x={x} y={0}>{`${conductors(c)}x${fmt(c.cableMm2)}`}</Txt>,
          <Txt key="e" x={x} y={0}>{fmt(earthMm2(c))}</Txt>,
          <Txt key="pr" x={x} y={0}>{`${rating(c)} ${c.curve}`}</Txt>,
          ...(hasDrop ? [<Txt key="d" x={x} y={0}>{fmt(Math.round((totalDropPct(board, c) ?? 0) * 100) / 100)}</Txt>] : []),
          <g key="bo">{terminalsOf(c).map((t, n) => <Txt key={t} x={x} y={n * 11 - 1}>{t}</Txt>)}</g>,
        ];
        return (
          <g key={c.tag}>
            <path className="ul-cell" d={`M${x - SL.col / 2} ${tableTop}V${rowY(heights.length)}`} />
            {cells.map((cell, i) => <g key={i} transform={`translate(0 ${rowY(i) + 12.5})`}>{cell}</g>)}
            {destLines(c).map((line, n) => <Txt key={n} x={x} y={rowY(heights.length - 1) + 13 + n * 12}>{line}</Txt>)}
          </g>
        );
      })}
    </svg>
  );
}

export { phasesOf };
export type { Phase };
