import { BoardPage } from "@/components/BoardPage";
import { servicesBoard } from "@/data/electrical";

export default function Page() {
  return <BoardPage board={servicesBoard} />;
}
