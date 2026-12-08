import { BUILDING, floorsList, sectionAt } from "@/data/electrical";

/**
 * Esquema de montantes (montante.pdf): de la sala de medidores en PB a cada piso. Tres grupos: la montante de alimentación a las
 * unidades funcionales (dos conductos por piso: A y B monofásicos, C y D trifásicos), la de servicios generales (TGSER, tablero de
 * bombas y de ascensores) y la de iluminación de paliers, caja de escalera, cuarto de incinerador y azotea. Las secciones y las
 * cantidades de conductos salen de `data/electrical.ts`.
 */
const W = 1580, FLOOR_H = 58, TOP_H = 70, PB_H = 270, HEAD = 60;
const FONT = "var(--font-inter), Inter, Arial, sans-serif";

const F = BUILDING.floors;
const floorTop = (n: number) => HEAD + TOP_H + (F - n) * FLOOR_H;
const floorMid = (n: number) => floorTop(n) + FLOOR_H / 2;
const pbTop = HEAD + TOP_H + F * FLOOR_H;
const H = pbTop + PB_H + 20;

function T({ x, y, children, anchor = "start", bold = false, size = 9 }: { x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; bold?: boolean; size?: number }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontSize={size} fontWeight={bold ? 600 : 400} fill="currentColor" fillOpacity={bold ? 1 : 0.85}>{children}</text>;
}
/** Cuadro con el texto de un conducto o cable, como los cuadros verdes del esquema. */
function Label({ x, y, lines }: { x: number; y: number; lines: string[] }) {
  const w = Math.max(...lines.map(l => l.length)) * 5.1 + 12;
  return (
    <g>
      <rect x={x} y={y} width={w} height={lines.length * 12 + 4} className="ul-label" />
      {lines.map((l, i) => <T key={i} x={x + 5} y={y + 12 + i * 12} size={8.5}>{l}</T>)}
    </g>
  );
}
const Tick = ({ x, y }: { x: number; y: number }) => <path className="ul-pe-tick" d={`M${x - 5} ${y + 4}L${x + 5} ${y - 4}`} />;
const Wire = ({ d }: { d: string }) => <g className="ul-wire"><path d={d} /></g>;
/** Tablero seccional: caja con la diagonal, como en el esquema. */
const Board = ({ x, y, w = 34, h = 14, label }: { x: number; y: number; w?: number; h?: number; label: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} className="ul-board" />
    <path d={`M${x} ${y + h}L${x + w} ${y}`} className="ul-line" strokeWidth={1.2} />
    <T x={x + w / 2} y={y + h + 11} anchor="middle" size={8.5}>{label}</T>
  </g>
);
const Lamp = ({ x, y }: { x: number; y: number }) => (
  <g className="ul-line" fill="none">
    <circle cx={x} cy={y} r={7} className="ul-node" />
    <path d={`M${x - 5} ${y - 5}L${x + 5} ${y + 5}M${x + 5} ${y - 5}L${x - 5} ${y + 5}`} />
  </g>
);
const JBox = ({ x, y }: { x: number; y: number }) => <rect x={x - 4} y={y - 6} width={8} height={12} className="ul-node" />;
/** Toma de energía: cuadrado con la cruz. */
const Tap = ({ x, y }: { x: number; y: number }) => (
  <g className="ul-line" fill="none"><rect x={x - 10} y={y - 10} width={20} height={20} className="ul-node" /><path d={`M${x - 10} ${y - 10}L${x + 10} ${y + 10}M${x + 10} ${y - 10}L${x - 10} ${y + 10}`} /></g>
);
/** Caja del medidor (símbolo de Tapalque). */
const MeterBox = ({ x, y, label }: { x: number; y: number; label?: string }) => (
  <g>
    <g transform={`translate(${x} ${y}) scale(.6) translate(-50 -107)`} className="ul-line" style={{ strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" }}>
      <path d="M32 165V125A18 18 0 0 1 68 125V165Z" className="ul-node" style={{ strokeWidth: 2.5 }} /><path d="M42 157V133L50 148L58 133V157" />
    </g>
    {label && <T x={x} y={y + 46} anchor="middle" size={8.5}>{label}</T>}
  </g>
);
/** Banco de medidores: columnas × filas de celdas, cada una con su piso y su depto. */
function MeterBank({ x, y, cols, labels }: { x: number; y: number; cols: number; labels: string[][] }) {
  const CW = 22, CH = 18;
  return (
    <g>
      <rect x={x} y={y} width={cols * CW} height={labels.length * CH + 8} className="ul-bank" />
      {labels.flatMap((row, r) => row.map((l, c) => (
        <g key={`${r}-${c}`}><rect x={x + c * CW + 2} y={y + 4 + r * CH} width={CW - 4} height={CH - 3} className="ul-cell-m" /><T x={x + c * CW + CW / 2} y={y + 4 + r * CH + 11} anchor="middle" size={6.5}>{l}</T></g>
      )))}
    </g>
  );
}

export function Montante() {
  const monoX = 620, triX = 645, labelX = 665;
  const mono = floorsList.map(n => ({ n, mm2: sectionAt(n, "mono") }));
  const tri = floorsList.map(n => ({ n, mm2: sectionAt(n, "tri") }));
  const count = (list: { mm2: number }[], mm2: number) => list.filter(i => i.mm2 === mm2).length * 2;
  const monoSections = [...new Set(mono.map(i => i.mm2))], triSections = [...new Set(tri.map(i => i.mm2))];
  // Medidores monofásicos en dos bancos de 4 columnas (A y B); los que no entran en las dos primeras filas van en la tercera.
  const PER_ROW = 4, monoA = floorsList.map(n => `${n}A`), monoB = floorsList.map(n => `${n}B`);
  const rest = floorsList.filter(n => n > 2 * PER_ROW).flatMap(n => [`${n}A`, `${n}B`]), restHalf = Math.ceil(rest.length / 2);
  const pad = (row: string[]) => [...row, ...Array(Math.max(0, PER_ROW - row.length)).fill("")];
  const monoW = PER_ROW * 22, mono1X = 120, mono2X = mono1X + monoW + 14, triBankX = mono2X + monoW + 60;
  const tomaX = mono1X + monoW + 7, internaX = triBankX + (F * 22) / 2;
  const triC = floorsList.map(n => `${n}C`), triD = floorsList.map(n => `${n}D`);
  const sgX = 980, sgR = 1004, palX = 1230, escX = 1400, azX = 1510;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ul-svg" style={{ minWidth: 1100 }} role="img" aria-label="Esquema de montantes">
      <title>Esquema de montantes</title>

      {/* títulos y separaciones */}
      <T x={110} y={24} bold size={11}>MONTANTE DE ALIMENTACIÓN</T><T x={110} y={38} bold size={11}>A UNIDADES FUNCIONALES</T>
      <T x={930} y={24} bold size={11}>MONTANTE DE ALIMENTACIÓN</T><T x={930} y={38} bold size={11}>DE SERVICIOS GENERALES</T>
      <T x={1180} y={24} bold size={11}>MONTANTE DE ILUMINACIÓN DE PALIERES,</T><T x={1180} y={38} bold size={11}>CAJA ESCALERA, CUARTO INCINERADOR Y AZOTEA</T>
      <path d={`M910 ${HEAD - 10}V${H - 10}M1160 ${HEAD - 10}V${H - 10}`} className="ul-sep" />
      {[HEAD, HEAD + TOP_H, ...floorsList.map(n => floorTop(n) + FLOOR_H), ].map(y => <path key={y} d={`M10 ${y}H${W - 10}`} className="ul-floor" />)}
      <T x={20} y={HEAD + 40} bold>AZOTEA / SALA</T><T x={20} y={HEAD + 52} bold>DE MÁQUINAS</T>
      {floorsList.map(n => <T key={n} x={20} y={floorMid(n) + 4} bold>{n}° PISO</T>)}
      <T x={20} y={pbTop + 20} bold>PLANTA BAJA</T>
      <path d={`M105 ${HEAD}V${H - 10}`} className="ul-floor" />

      {/* ---- montante de unidades funcionales ---- */}
      <Wire d={`M${monoX} ${floorMid(F) - 14}V${pbTop + 40}M${triX} ${floorMid(F) - 14}V${pbTop + 60}`} />
      {floorsList.map(n => {
        const y = floorMid(n) - 14, m = sectionAt(n, "mono"), t = sectionAt(n, "tri");
        return (
          <g key={n}>
            <Wire d={`M165 ${y}H490M${490} ${y}H${triX}`} />
            {["A", "B", "C", "D"].map((l, i) => <g key={l}><Wire d={`M${182 + i * 70} ${y}V${y + 12}`} /><Board x={165 + i * 70} y={y + 12} label={`TS ${n}°${l}`} /></g>)}
            <JBox x={490} y={y} />
            <circle cx={monoX} cy={y} r={2.6} className="ul-dot" /><circle cx={triX} cy={y} r={2.6} className="ul-dot" />
            <Tick x={monoX - 12} y={y} />
            <Label x={labelX} y={y - 14} lines={[`2 Ø 25RL-A${n} a B${n} (2x${m})+PE`, `2 Ø 25RL-C${n} a D${n} (4x${t})+PE`]} />
          </g>
        );
      })}

      {/* planta baja: bancos de medidores y tomas */}
      <Label x={labelX} y={pbTop + 12} lines={triSections.map(s => `${count(tri, s)} Ø 25RL-(4x${s})+PE`)} />
      <Label x={labelX} y={pbTop + 56} lines={monoSections.map(s => `${count(mono, s)} Ø 25RL-(2x${s})+PE`)} />
      <MeterBank x={mono1X} y={pbTop + 90} cols={PER_ROW} labels={[monoA.slice(0, PER_ROW), monoB.slice(0, PER_ROW), pad(rest.slice(0, restHalf))]} />
      <MeterBank x={mono2X} y={pbTop + 90} cols={PER_ROW} labels={[monoA.slice(PER_ROW, 2 * PER_ROW), monoB.slice(PER_ROW, 2 * PER_ROW), pad(rest.slice(restHalf))]} />
      <MeterBank x={triBankX} y={pbTop + 90} cols={F} labels={[triC, triD]} />
      <T x={mono1X} y={pbTop + 80} size={8.5}>Medidores monofásicos (A y B)</T><T x={triBankX} y={pbTop + 80} size={8.5}>Medidores trifásicos (C y D)</T>
      <Wire d={`M${mono1X + monoW / 2} ${pbTop + 90}V${pbTop + 40}H${monoX}M${mono2X + monoW / 2} ${pbTop + 90}V${pbTop + 40}M${triBankX + (F * 22) / 2} ${pbTop + 90}V${pbTop + 60}H${triX}`} />
      <Wire d={`M${mono1X + monoW / 2} ${pbTop + 152}V${pbTop + 175}H${mono2X + monoW / 2}V${pbTop + 152}`} />
      <Tap x={tomaX} y={pbTop + 205} /><T x={tomaX + 16} y={pbTop + 202} size={8.5}>TOMA DE ENERGÍA 2ª UF.</T><T x={tomaX + 16} y={pbTop + 213} size={8.5}>TRIFÁSICAS (3x400)A</T>
      <Wire d={`M${tomaX} ${pbTop + 175}V${pbTop + 195}`} />
      <Tap x={tomaX} y={pbTop + 250} /><T x={tomaX + 16} y={pbTop + 247} size={8.5}>TOMA DE ENTRADA EXTERNA DEL EDIFICIO</T>
      <Wire d={`M${tomaX} ${pbTop + 240}V${pbTop + 215}M60 ${pbTop + 250}H${tomaX - 10}`} />
      <path d={`M60 ${pbTop + 244}L72 ${pbTop + 250}L60 ${pbTop + 256}Z`} fill="currentColor" /><T x={20} y={pbTop + 243} size={8.5}>DE CÍA.</T><T x={20} y={pbTop + 262} size={8.5}>EDENOR</T>
      <T x={tomaX + 6} y={pbTop + 232} size={8}>Sx 4x(1x70)</T>
      <Tap x={internaX} y={pbTop + 235} /><T x={internaX + 16} y={pbTop + 232} size={8.5}>TOMA DE ENERGÍA</T><T x={internaX + 16} y={pbTop + 243} size={8.5}>INTERNA (3x200)A</T>
      <Wire d={`M${tomaX + 10} ${pbTop + 250}H${internaX}V${pbTop + 245}M${internaX} ${pbTop + 225}V${pbTop + 140}`} />
      <T x={(tomaX + internaX) / 2} y={pbTop + 262} size={8}>Sx 1(3x70/35)</T><T x={internaX + 6} y={pbTop + 185} size={8}>Sx 1(3x50/25)</T>

      {/* ---- montante de servicios generales ---- */}
      <Wire d={`M${sgX} ${HEAD + 30}V${pbTop + 60}M${sgR} ${HEAD + 50}V${pbTop + 60}`} />
      {floorsList.map(n => <g key={n}><JBox x={sgX + 12} y={floorMid(n)} />{n % 3 === 0 && <Tick x={sgX} y={floorMid(n) - 10} />}</g>)}
      <Label x={sgR + 24} y={floorMid(Math.ceil(F / 2)) - 24} lines={["1 Ø 16RL-C12 (2x2,5)+PE", "1 Ø 16RL-aux (2x1,5)+PE"]} />
      <Wire d={`M${sgX - 70} ${HEAD + 48}H${sgX}M${sgX - 40} ${HEAD + 38}H${sgX}`} />
      <Board x={sgX + 40} y={HEAD + 24} w={30} h={13} label="TS Asc." />
      <Wire d={`M${sgX + 52} ${HEAD + 37}V${HEAD + 55}H${sgR}`} />
      <Label x={sgX + 80} y={HEAD + 4} lines={["1 Ø 16RL-(2x1,5)+PE", "1 Ø 16RL-(2x1,5)+PE"]} />
      <Label x={sgX + 80} y={HEAD + 40} lines={["1 Ø 32RL-C1 (4x10)+PE", "1 Ø 32RL-C2 (4x10)+PE"]} />
      <g className="ul-line" fill="none"><rect x={sgX - 78} y={HEAD + 44} width={12} height={12} className="ul-node" /><path d={`M${sgX - 78} ${HEAD + 44}L${sgX - 66} ${HEAD + 56}M${sgX - 66} ${HEAD + 44}L${sgX - 78} ${HEAD + 56}`} /></g><T x={sgX - 84} y={HEAD + 68} size={8.5}>Aut. BBA</T>
      <Lamp x={sgX - 36} y={HEAD + 38} /><T x={sgX - 44} y={HEAD + 24} size={8.5}>Baliza</T>
      <Label x={sgR + 24} y={floorMid(1) - 18} lines={["1 Ø 32RL-C1 (4x10)+PE", "1 Ø 32RL-C2 (4x10)+PE", "1 Ø 16RL-(2x1,5)+PE", "1 Ø 16RL-(2x1,5)+PE"]} />
      <Board x={sgX - 15} y={pbTop + 48} w={44} h={14} label="TGSER" />
      <Board x={sgX + 100} y={pbTop + 70} w={34} h={14} label="TS BBA" />
      <Wire d={`M${sgX + 29} ${pbTop + 55}H${sgX + 100}V${pbTop + 70}`} />
      <Label x={sgX + 40} y={pbTop + 100} lines={["1 Ø 19RL-C15 (4x2,5)+PE"]} />
      <MeterBox x={sgX - 100} y={pbTop + 150} />
      <T x={sgX - 100} y={pbTop + 118} anchor="middle" size={8.5}>M 3Ø</T>
      <Wire d={`M${sgX - 100} ${pbTop + 150 - 14}V${pbTop + 55}H${sgX - 15}`} />
      <Label x={sgX - 90} y={pbTop + 118} lines={["Bandeja perforada 3x25/16+PE"]} />
      <Tap x={sgX - 100} y={pbTop + 205} /><T x={sgX - 84} y={pbTop + 202} size={8.5}>TOMA DE ENERGÍA</T><T x={sgX - 84} y={pbTop + 213} size={8.5}>SERV. GRALES. (3x100)A</T>
      <Wire d={`M${sgX - 100} ${pbTop + 185}V${pbTop + 195}M${sgX - 100} ${pbTop + 215}V${pbTop + 235}H${internaX + 10}`} />
      <T x={700} y={pbTop + 232} size={8}>Sx 1(3x25/16)</T>
      <Label x={sgX + 110} y={pbTop + 128} lines={["1 Ø 16RL-C10 (3x1,5)+PE", "1 Ø 16RL-C9 (2x2,5)+PE"]} />

      {/* ---- montante de paliers, escalera y azotea ---- */}
      <Wire d={`M${sgX + 117} ${pbTop + 70}V${pbTop + 40}H${palX}V${floorMid(F)}M${sgX + 117} ${pbTop + 70}V${pbTop + 52}H${escX}V${floorMid(F)}M${sgX + 117} ${pbTop + 70}V${pbTop + 64}H${azX}V${floorMid(F)}`} />
      <T x={palX + 8} y={pbTop + 34} size={8}>RL16 · 3x1,5+PE</T><T x={escX + 8} y={pbTop + 46} size={8}>RL16 · 2x1,5+PE</T><T x={azX + 8} y={pbTop + 58} size={8}>RL16 · 2x1,5+PE</T>
      {floorsList.map(n => {
        const y = floorMid(n);
        return (
          <g key={n}>
            <JBox x={palX} y={y} /><Wire d={`M${palX} ${y}H${palX + 60}`} /><Lamp x={palX + 60} y={y} /><Wire d={`M${palX + 67} ${y}H${palX + 120}`} /><JBox x={palX + 120} y={y} />
            <Lamp x={escX} y={y} />
            <JBox x={azX} y={y} /><Wire d={`M${azX} ${y}H${azX + 24}`} /><Lamp x={azX + 30} y={y} />
          </g>
        );
      })}
      <T x={palX + 8} y={floorMid(F) - 10} size={8}>RL16 · 3x1,5+PE</T><T x={palX + 130} y={floorMid(F) - 10} size={8}>RL16 · 2x1,5+PE</T>
      <Lamp x={azX - 40} y={HEAD + 40} /><Wire d={`M${azX} ${floorMid(F)}V${HEAD + 40}H${azX - 33}M${azX} ${HEAD + 40}H${azX + 30}`} /><Lamp x={azX + 30} y={HEAD + 40} />
      <T x={azX - 52} y={HEAD + 62} size={8}>Azotea · RL16 · 2x1,5+PE</T>
    </svg>
  );
}
