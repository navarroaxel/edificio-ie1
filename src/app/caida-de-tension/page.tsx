import { CaidaCalculator } from "@/components/CaidaCalculator";

export const metadata = { title: "Caída de tensión" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-0">
      <h1 className="text-2xl font-semibold">Caída de tensión del alimentador</h1>
      <p className="mb-4 max-w-3xl text-sm opacity-75">
        Cálculo interactivo, con el método y los parámetros de la planilla caida.xlsx: se pueden cambiar la geometría del edificio, los límites, los conductores y los circuitos, y se ve en cada piso qué sección verifica.
      </p>
      <CaidaCalculator />
    </main>
  );
}
