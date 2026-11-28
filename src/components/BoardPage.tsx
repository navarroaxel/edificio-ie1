import { BoardView } from "./BoardView";
import type { BoardSpec } from "@/data/electrical";

export function BoardPage({ board, children }: { board: BoardSpec; children?: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-0">
      <BoardView board={board}>{children}</BoardView>
    </main>
  );
}
