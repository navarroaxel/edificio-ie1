"use client";

import { useState } from "react";
import { BoardView } from "./BoardView";
import { MONO_BANDS, TRI_BANDS, monoBoard, triBoard } from "@/data/electrical";

/**
 * El unifilar de cada tipo de UF es el mismo en todos los pisos: lo único que cambia es la sección del alimentador del TPUF al TSUF
 * (y con ella la cañería y la caída de tensión). Se elige el rango de pisos y cambian los rótulos.
 */
export function FloorRangePicker({ supply }: { supply: "mono" | "tri" }) {
  const bands = supply === "mono" ? MONO_BANDS : TRI_BANDS;
  const [mm2, setMm2] = useState<number>(bands[0].mm2);
  const board = supply === "mono" ? monoBoard(mm2) : triBoard(mm2);
  return (
    <>
      {bands.length > 1 && <div role="group" aria-label="Rango de pisos" className="workspace-switcher no-print">
        {bands.map(band => {
          const on = band.mm2 === mm2;
          return (
            <button key={band.mm2} type="button" aria-pressed={on} onClick={() => setMm2(band.mm2)}>
              {band.from === band.to ? `Piso ${band.from}` : `Pisos ${band.from} a ${band.to}`}
              <span>{band.mm2} mm²</span>
            </button>
          );
        })}
      </div>}
      <BoardView board={board} />
    </>
  );
}
