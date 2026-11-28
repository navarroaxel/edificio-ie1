import { FloorRangePicker } from "@/components/FloorRangePicker";

export const metadata = { title: "UF 3 Ambientes (GDE Mínimo)" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-0">
      <FloorRangePicker supply="mono" />
    </main>
  );
}
