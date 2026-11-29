import { DecisionList } from "@/components/DecisionList";
import { TOPICS, buildDecisiones } from "@/data/decisiones";

export const metadata = { title: "Decisiones de diseño" };

export default function Page() {
  const items = buildDecisiones();
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-0">
      <div className="max-w-[1100px]">
      <h1 className="text-2xl font-semibold">Decisiones de diseño</h1>
      <p className="mb-4 max-w-3xl text-sm opacity-75">
        Las preguntas que puede hacer el profesor, con la decisión que se tomó, su justificación y de dónde sale. Las marcadas como <strong>abiertas</strong> son las que todavía hay que cerrar o preparar mejor. Los números salen de los mismos datos que los unifilares y la planilla.
      </p>
      <DecisionList items={items} topics={TOPICS} />
      </div>
    </main>
  );
}
