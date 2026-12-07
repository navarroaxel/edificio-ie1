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
          Gabinete de 1800 × 600 mm con vista frontal, disposición de los aparatos sobre el riel y montaje interior, con las anotaciones 1, 2 y 3.{" "}
          <a className="underline" href={PLANO} target="_blank" rel="noreferrer">Abrir en una pestaña nueva</a> para ampliarlo.
        </p>
        {/* <img> y no next/image: es un SVG estático y en el export estático hay que anteponer el basePath a mano. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PLANO} alt="Plano del tablero principal de servicios generales (TPSG): vista frontal, disposición de aparatos y montaje interior" className="mx-auto h-auto max-w-full rounded border bg-white" width={1190} height={1684} />
      </section>
    </BoardPage>
  );
}
