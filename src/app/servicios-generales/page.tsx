import { BoardPage } from "@/components/BoardPage";
import { servicesBoard } from "@/data/electrical";

export const metadata = { title: "Servicios generales" };

const PLANO = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/planos/plano-tpsg.svg`;

export default function Page() {
  return (
    <BoardPage board={servicesBoard}>
      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold">Plano del tablero (TPSG)</h2>
        <p className="mb-2 text-sm opacity-75">
          Montaje interior del gabinete (1800 × 600 mm) con los rieles, las canaletas, los aparatos rotulados como en el unifilar y las anotaciones 1, 2 y 3.{" "}
          <a className="underline" href={PLANO} target="_blank" rel="noreferrer">Abrir en una pestaña nueva</a> para ampliarlo.
        </p>
        {/* <img> y no next/image: es un SVG estático y en el export estático hay que anteponer el basePath a mano. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PLANO} alt="Plano del tablero principal de servicios generales (TPSG): montaje interior con rieles, canaletas, aparatos y barras" className="mx-auto h-auto w-full max-w-[460px] rounded border bg-white" width={445} height={1100} />
      </section>
    </BoardPage>
  );
}
