import { BUILDING, COPPER, DROP, MONO_BANDS, TRI_BANDS, checkFeeder } from "@/data/electrical";
import { SINTENAX, SUPERASTIC, type CableSheet } from "@/data/conductores";

export const metadata = { title: "Ficha del conductor" };

const fmt = (n: number | string) => String(n).replace(".", ",");

function Sheet({ cable }: { cable: CableSheet }) {
  return (
    <section className="ul-card flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">{cable.name}</h2>
        <p className="mt-1 text-sm opacity-75">{cable.norm} · {cable.voltage}</p>
      </div>
      <p className="max-w-3xl text-sm">{cable.summary}</p>
      <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[minmax(0,16rem)_1fr]">
        {cable.facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-semibold">{k}</dt>
            <dd className="opacity-90">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-semibold">{cable.tableTitle}</h3>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left">
              {cable.table.columns.map(c => <th key={c} className="px-2 py-1 font-semibold">{c}</th>)}
              <th className="px-2 py-1 font-semibold">Uso en el proyecto</th>
            </tr>
          </thead>
          <tbody>
            {cable.table.rows.map(r => (
              <tr key={r.section} className={"border-b " + (r.used ? "ul-row-head" : "opacity-60")}>
                <td className="px-2 py-1 font-semibold">{fmt(r.section)}</td>
                {r.values.map((v, i) => <td key={i} className="px-2 py-1">{fmt(v)}</td>)}
                <td className="px-2 py-1">{r.used ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs opacity-75">Fuente: {cable.source} Las filas resaltadas son las secciones usadas.</p>
      </div>
    </section>
  );
}

export default function Page() {
  const rows = [
    ...MONO_BANDS.map(b => ({ uf: "UF 3 ambientes (monofásica)", supply: "mono" as const, ...b })),
    ...TRI_BANDS.map(b => ({ uf: "UF 4 ambientes (trifásica)", supply: "tri" as const, ...b })),
  ].map(b => ({ ...b, check: checkFeeder(b.to, b.mm2, b.supply) }));
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-0">
      <h1 className="text-2xl font-semibold">Ficha del conductor elegido</h1>
      <p className="mb-6 max-w-3xl text-sm opacity-75">
        Cables de cobre aislados en PVC de Prysmian. Los circuitos internos de las unidades funcionales van con Superastic Jet/Flex y los alimentadores y montantes con Sintenax Valio. Los datos son los de la guía técnica del fabricante y las filas resaltadas son las secciones que usa el proyecto.
      </p>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">Sección elegida por piso (alimentador del TPUF al TSUF)</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b text-left">
                {["Unidad funcional", "Pisos", "Sección", "I de proyecto (A)", "Iadm (A)", "Conductores cargados", "ΔU alim. en el piso más alto (%)"].map(h => <th key={h} className="px-2 py-1 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.uf + r.mm2} className="border-b">
                  <td className="px-2 py-1">{r.uf}</td>
                  <td className="px-2 py-1">{r.from === r.to ? `Piso ${r.from}` : `${r.from} a ${r.to}`}</td>
                  <td className="px-2 py-1 font-semibold">{r.mm2} mm²</td>
                  <td className="px-2 py-1">{fmt(r.check.currentA.toFixed(2))}</td>
                  <td className="px-2 py-1">{r.check.iadmA}</td>
                  <td className="px-2 py-1">{r.supply === "mono" ? "2 (fase + neutro)" : "3 (R, S y T)"} + PE</td>
                  <td className="px-2 py-1">{fmt(r.check.feederPct.toFixed(2))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs opacity-75">
          Corriente de proyecto: {fmt(DROP.designMonoA)} A en 3 ambientes y {fmt(DROP.designTriA)} A en 4 ambientes (la del circuito ACU, 6.000 VA / 220 V). La longitud va de {DROP.meterToRiserM} m (medidor → montante) más {BUILDING.floorHeightM} m por piso más {DROP.riserToTsufMono} m (montante → TSUF; {DROP.riserToTsufTri} m en 4 ambientes).
        </p>
      </section>

      <div className="flex flex-col gap-6">
        <Sheet cable={SUPERASTIC} />
        <Sheet cable={SINTENAX} />
      </div>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Qué valor de la guía usa cada cálculo</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li><strong>Caída de tensión de los circuitos:</strong> gradiente de caída (GDC) de Superastic: {Object.entries(COPPER).filter(([s]) => [1.5, 2.5, 6].includes(Number(s))).map(([s, c]) => `${fmt(s)} mm² = ${fmt(c.gdc)} V/A·km`).join(", ")}.</li>
          <li><strong>Caída de tensión del alimentador:</strong> R a 70 °C y X de Sintenax Valio (4, 6 y 10 mm²).</li>
          <li><strong>Corriente admisible:</strong> columnas de Superastic, con 2 conductores cargados + PE en monofásico y 3 conductores cargados + PE en trifásico (R, S y T; el neutro solo cuenta si lleva corriente por desequilibrio).</li>
          <li><strong>Excepción en 1,5 mm²:</strong> la guía da 15 A con 2 conductores cargados (14 A con 3), pero la planilla usa 13 A. Se conservó el valor de la planilla, que queda del lado seguro; con la corriente del IUG (5 A) no cambia ningún resultado.</li>
          <li><strong>Resistencia a 20 °C</strong> (Superastic) no se usa en el alimentador: subestima la caída porque el cable trabaja hasta 70 °C. Por eso R sube un 20 % aproximadamente (4,95 → 5,92 Ω/km a 4 mm²).</li>
        </ul>
        <p className="mt-3 max-w-3xl rounded border p-3 text-sm">
          <strong>Punto abierto:</strong> la planilla toma R y X de Sintenax (IRAM 2178) pero la corriente admisible de Superastic (H07V-K). La guía también da la intensidad admisible de Sintenax Valio (página 19, método B2, caño embutido): para 4 mm², 24 A en cable bipolar y 21 A en cable tri o tetrapolar, menor que la de Superastic. Esos valores son de cables multipolares; falta confirmar cuál corresponde a cables unipolares en cañería.
        </p>
      </section>
    </main>
  );
}
