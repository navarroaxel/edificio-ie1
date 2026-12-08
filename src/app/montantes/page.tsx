import { Montante } from "@/components/Montante";
import { BUILDING } from "@/data/electrical";

export const metadata = { title: "Esquema de montantes" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 pb-6 pt-0">
      <h1 className="text-2xl font-semibold">Esquema de montantes</h1>
      <p className="mb-4 text-sm opacity-75">De la sala de medidores (PB) a cada piso: unidades funcionales, servicios generales y paliers. PB + {BUILDING.floors} pisos, más azotea y sala de máquinas.</p>
      <div className="ul-scroll ul-card"><Montante /></div>
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Notas</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Cada piso tiene dos conductos Ø25 RL: el de los monofásicos A y B (2 conductores + PE, 4, 6 o 10 mm² según el piso) y el de los trifásicos C y D (4 conductores + PE, 6 mm² en todos los pisos). Las secciones son las de la planilla de caída de tensión (caida.xlsx).</li>
          <li>Las cantidades de conductos de PB (por sección) salen de esas secciones: 2 conductos por piso y por tipo de depto.</li>
          <li>La montante de servicios generales sale del tablero TGSER (medidor trifásico propio, alimentador 3x25/16 mm² en bandeja perforada) y lleva el alimentador de los ascensores (4x10 mm² cada uno, en RL32) al tablero TS Asc. de la sala de máquinas, y el del tablero de bombas TS BBA (4x2,5 mm², en RL19).</li>
          <li>Los medidores se muestran agrupados como en el esquema: dos bancos monofásicos (A y B) y uno trifásico (C y D), más el medidor de servicios generales.</li>
          <li>Las tomas de energía están como en el plano: la de 3x400 A (rotulada «UF trifásicas») alimenta los bancos monofásicos A y B y la interna de 3x200 A el banco trifásico C y D y servicios generales. Los rótulos parecen invertidos: con el cálculo del Anexo III los monofásicos llevan 81 A y el trifásico con servicios generales 240 A.</li>
        </ul>
      </section>
    </main>
  );
}
