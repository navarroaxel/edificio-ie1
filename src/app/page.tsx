import Link from "next/link";
import { BUILDING, DROP, UF_LABEL, MONO_BANDS, TRI_BANDS, checkFeeder, floorsList, minimumSectionAt, sectionAt } from "@/data/electrical";

const pct = (n: number) => n.toFixed(2).replace(".", ",") + " %";
const amp = (n: number) => n.toFixed(1).replace(".", ",");

function FeederTable({ supply, sections }: { supply: "mono" | "tri"; sections: number[] }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="px-2 py-1">Piso</th><th className="px-2 py-1">I (A)</th><th className="px-2 py-1">L (m)</th>
            {sections.map(s => <th key={s} className="px-2 py-1">ΔV {s} mm²</th>)}
            <th className="px-2 py-1">Adoptado</th><th className="px-2 py-1">Mínimo que verifica</th>
          </tr>
        </thead>
        <tbody>
          {floorsList.map(f => {
            const chosen = sectionAt(f, supply);
            const first = checkFeeder(f, chosen, supply);
            return (
              <tr key={f} className="border-b">
                <td className="px-2 py-1">{f}</td><td className="px-2 py-1">{amp(first.currentA)}</td><td className="px-2 py-1">{first.lengthM}</td>
                {sections.map(s => { const r = checkFeeder(f, s, supply); return <td key={s} className={"px-2 py-1 " + (r.ok ? "" : "opacity-40 line-through")}>{pct(r.feederPct)}</td>; })}
                <td className="px-2 py-1 font-semibold">{chosen} mm²</td><td className="px-2 py-1 opacity-75">{minimumSectionAt(f, supply)} mm²</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-0"><div className="max-w-4xl">
      <h1 className="text-2xl font-semibold">Resumen de la instalación</h1>
      <p className="mt-1 text-sm opacity-75">
        PB + {BUILDING.floors} pisos · por piso {BUILDING.monoPerFloor} UF de 3 ambientes y {BUILDING.triPerFloor} UF de 4 ambientes · sala de medidores en PB. GDE: grado de electrificación.
      </p>

      <h2 className="mt-6 text-lg font-semibold">Unifilares y tableros</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li><Link className="underline" href="/uf-3amb">{UF_LABEL.mono}</Link> — alimentador de {MONO_BANDS.map(b => `${b.mm2} mm² (pisos ${b.from} a ${b.to})`).join(", ")}; se elige el rango de pisos</li>
        <li><Link className="underline" href="/uf-4amb">{UF_LABEL.tri}</Link> — alimentador de {TRI_BANDS.map(b => `${b.mm2} mm² (pisos ${b.from} a ${b.to})`).join(", ")}</li>
        <li><Link className="underline" href="/caida-de-tension">Caída de tensión interactiva</Link> — cambiá los parámetros y mirá qué sección verifica en cada piso</li>
        <li><Link className="underline" href="/conductores">Ficha del conductor</Link> — cables Prysmian elegidos, datos de la guía y sección por piso</li>
        <li><Link className="underline" href="/decisiones">Decisiones de diseño</Link> — preguntas y respuestas para estudiar la presentación</li>
        <li><Link className="underline" href="/montantes">Esquema de montantes</Link> — de la sala de medidores a cada piso</li>
        <li><Link className="underline" href="/servicios-generales">Servicios generales</Link> — bombas, ascensores, áreas comunes</li>
      </ul>
      <p className="mt-3 text-sm"><Link className="underline" href="/informe">Informe completo</Link> — memoria técnica del proyecto con sus anexos</p>

      <h2 className="mt-8 text-lg font-semibold">Cómo empezar a dimensionar</h2>
      <p className="mt-2 text-sm opacity-75">El orden en que se hizo el proyecto: cada paso usa el resultado del anterior.</p>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
        <li><strong>Relevar el plano de planta.</strong> Medí los m² de cada ambiente y de cada unidad funcional. La superficie de la UF (cubierta más el 50 % de la semicubierta) define el grado de electrificación según la Tabla 770.7.I: mínimo hasta 60 m², medio hasta 130 m², elevado hasta 200 m² y superior por encima de 200 m². En este proyecto la UF de 4 ambientes se trata como superior porque es totalmente eléctrica y lleva circuito ACU.</li>
        <li><strong>Ubicar las bocas y armar los circuitos.</strong> Ubicá las bocas de iluminación (IUG) y los tomacorrientes (TUG/TUE) de cada ambiente con los mínimos de la Tabla 770.7.III, que dependen del tipo de ambiente, de su superficie y del grado de electrificación, y respetá el número mínimo de circuitos de la Tabla 770.7.II. Cada circuito admite como máximo 15 bocas (IUG, TUG y TUE, 770.6), con protección de hasta 16 A en IUG, 20 A en TUG y 32 A en TUE. Trazá las cañerías, agrupá las bocas en circuitos y medí el largo del circuito más largo de cada tipo: lo vas a necesitar para la caída de tensión. Si con esos máximos te hacen falta más circuitos que el mínimo del grado, conviene adoptar el grado siguiente: la norma define el grado solo por superficie (770.7.3) y los mínimos son pisos, no techos, así que subirlo es un criterio de proyecto.</li>
        <li><strong>Calcular la DPMS.</strong> Sumá la demanda mínima de cada circuito (Tabla 770.8.I), aplicá el coeficiente de simultaneidad según la cantidad de circuitos (Tabla 770.8.II) y sacá la corriente de proyecto. Con ese valor se define si la UF es monofásica o trifásica: la norma recomienda pedir suministro trifásico cuando la carga supera 7 kVA o 32 A (770.8.3.3). Ver <Link className="underline" href="/informe#anexo-ii-analisis-de-demanda-de-potencia-maxima-simultanea">Anexo II</Link>.</li>
        <li><strong>Dimensionar el alimentador.</strong> Desde el medidor hasta el tablero de la UF, para cada piso: la sección tiene que soportar la corriente de proyecto según la guía del fabricante (columna de 2 o de 3 conductores cargados, según sea mono o trifásico, y según el método de instalación: caño embutido o bandeja) y cumplir la caída de tensión total, que es la del alimentador más la del circuito más largo (IUG menor que 3 %, tomas menor que 5 %). Se verifica piso por piso porque el cable crece con la altura (<Link className="underline" href="/caida-de-tension">caída de tensión</Link>, <Link className="underline" href="/conductores">ficha del conductor</Link> y <Link className="underline" href="/informe#anexo-iii-detalle-de-alimentadores-y-verificacion-de-caida-de-tension">Anexo III</Link>).</li>
        <li><strong>Elegir las protecciones.</strong> Termomagnética coordinada con el cable (Ib ≤ In ≤ Iz), diferencial de 30 mA, poder de corte frente a la corriente de cortocircuito y puesta a tierra. Después se dibuja el unifilar de cada tablero.</li>
        <li><strong>Diseñar los servicios generales.</strong> Con las cargas comunes (ascensores, bomba, iluminación) armá la planilla de cargas y el tablero principal (<Link className="underline" href="/servicios-generales">servicios generales</Link>), y calculá el banco de capacitores si hace falta corregir el factor de potencia.</li>
        <li><strong>Cerrar el edificio completo.</strong> Sumá todas las UF con el coeficiente de simultaneidad del conjunto, repartí las cargas entre fases y dimensioná los bancos de medidores, las montantes y la acometida (<Link className="underline" href="/montantes">montantes</Link>).</li>
      </ol>

      <h2 className="mt-8 text-lg font-semibold">Descripción de la instalación</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        <li>Edificio residencial de {BUILDING.floors} pisos y {BUILDING.floors * 4} unidades funcionales: por piso, dos deptos de 3 ambientes (monofásicos, grado de electrificación mínimo) y dos de 4 ambientes (trifásicos, totalmente eléctricos, grado superior), más servicios generales (ascensores, bombeo, iluminación común).</li>
        <li>Acometida de EDENOR S.A. a la sala de medidores (PB): {BUILDING.floors * BUILDING.monoPerFloor} medidores monofásicos, {BUILDING.floors * BUILDING.triPerFloor} trifásicos (para no pasar a T2, más de 10 kW) y un trifásico para el tablero principal de servicios generales (TPSG).</li>
        <li>Montantes verticales en dos columnas (conductores IRAM 2178) desde la sala de medidores hasta el TSUF de cada unidad; interior embutido en caño de acero rígido liviano (RL) con cobre IRAM NM 247-3 (Prysmian Superastic Flex).</li>
        <li>Demanda (AEA 90364-7-770): 3 amb, 3 300 VA con coeficiente 1 y 15 A de proyecto; 4 amb, 10 980 VA (18 300 VA × 0,6).</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">Caída de tensión del alimentador</h2>
      <p className="mt-1 text-sm opacity-75">
        ΔU = K·I·L·(R cos φ + X sen φ), K = 2 (mono) o 1,73 (tri), cos φ {DROP.cosPhi}, R (a 70 °C) y X de la guía Prysmian. L = {DROP.meterToRiserM} m (medidor → montante) + {BUILDING.floorHeightM} m × piso + {DROP.riserToTsufMono} m (montante → TSUF; {DROP.riserToTsufTri} m en 4 ambientes). I = {DROP.designMonoA} A (mono) y {DROP.designTriA} A (tri). Iadm con 2 conductores cargados en monofásico y con 3 en trifásico. Límites AEA: alimentador &lt; {DROP.limitLightsPct} % y alimentador + circuito &lt; {DROP.limitLightsPct} % (luces) / {DROP.limitOthersPct} % (resto). Tachado = no verifica.
        La sección adoptada es la de la planilla (3 ambientes: 4 mm² hasta el piso 5, 6 mm² hasta el 9 y 10 mm² desde el 10; 4 ambientes: 6 mm² en todos los pisos, porque con 3 conductores cargados 4 mm² admite 25 A y el alimentador lleva 27,27 A).
      </p>
      <h3 className="mt-4 font-semibold">{UF_LABEL.mono}</h3>
      <FeederTable supply="mono" sections={[4, 6, 10]} />
      <h3 className="mt-4 font-semibold">{UF_LABEL.tri}</h3>
      <FeederTable supply="tri" sections={[4, 6, 10]} />
      <p className="mt-3 text-xs opacity-70">Los datos y el cálculo están en <code>src/data/electrical.ts</code>.</p>
    </div></main>
  );
}
