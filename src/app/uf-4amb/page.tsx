import { FloorRangePicker } from "@/components/FloorRangePicker";

export const metadata = { title: "UF 4 Ambientes (GDE Superior)" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-0">
      <FloorRangePicker supply="tri" />
    </main>
  );
}
