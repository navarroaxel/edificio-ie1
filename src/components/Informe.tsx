import type { ReactNode } from "react";
import informe from "@/data/informe.json";

type Block =
  | { t: "h1" | "h2" | "h3" | "p" | "formula"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; caption?: string; header: string[]; rows: string[][] }
  | { t: "img"; src: string; alt: string; caption?: string; w: number; h: number };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const blocks = informe.blocks as Block[];

/** Subíndices con la sintaxis `L_{H1}`. */
function rich(s: string): ReactNode[] {
  return s.split(/(_\{[^}]+\})/).map((part, i) => (part.startsWith("_{") ? <sub key={i}>{part.slice(2, -1)}</sub> : part));
}

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const isNumeric = (s: string) => /^[-−]?[\d.,]+( ?(A|VA|kVAr|%))?$/.test(s.trim());

function Table({ b }: { b: Extract<Block, { t: "table" }> }) {
  return (
    <figure className="my-4">
      {b.caption && <figcaption className="mb-1 text-sm font-semibold">{rich(b.caption)}</figcaption>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left">{b.header.map((h, i) => <th key={i} className="px-2 py-1 align-bottom font-semibold">{rich(h)}</th>)}</tr>
          </thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i} className="border-b even:bg-current/[0.06]">
                {r.map((c, k) => <td key={k} className={"px-2 py-1 align-top " + (k > 0 && isNumeric(c) ? "tabular-nums" : "")}>{rich(c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case "h1": return <h2 id={slug(b.text)} className="mt-10 scroll-mt-4 border-b pb-1 text-xl font-semibold">{b.text}</h2>;
    case "h2": return <h3 id={slug(b.text)} className="mt-6 scroll-mt-4 text-lg font-semibold">{b.text}</h3>;
    case "h3": return <h4 className="mt-4 font-semibold">{b.text}</h4>;
    case "p": return <p className="mt-3 text-sm leading-relaxed">{rich(b.text)}</p>;
    case "formula": return <p className="my-3 overflow-x-auto rounded bg-current/[0.06] px-3 py-2 text-center font-mono text-sm">{rich(b.text)}</p>;
    case "ul": return <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">{b.items.map((it, i) => <li key={i}>{rich(it)}</li>)}</ul>;
    case "table": return <Table b={b} />;
    case "img": return (
      <figure className="my-4">
        {/* <img> y no next/image: en el export estático no hay optimizador y hay que anteponer el basePath a mano. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BASE_PATH + b.src} alt={b.alt} width={b.w} height={b.h} className="h-auto max-w-full" />
        {b.caption && <figcaption className="mt-1 text-xs opacity-75">{b.caption}</figcaption>}
      </figure>
    );
  }
}

export function Informe() {
  const toc = blocks.filter((b): b is { t: "h1"; text: string } => b.t === "h1");
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-10 pt-0">
      <div className="max-w-4xl">
        <h1 className="text-2xl font-semibold">{informe.title}</h1>
        <p className="mt-1 text-lg">{informe.subtitle}</p>
        <p className="mt-1 text-sm opacity-75">{informe.meta.join(" · ")}</p>

        <nav aria-label="Índice del informe" className="mt-6">
          <h2 className="text-lg font-semibold">Índice</h2>
          <ul className="mt-2 columns-1 space-y-1 text-sm sm:columns-2">
            {toc.map(h => <li key={h.text}><a className="underline" href={"#" + slug(h.text)}>{h.text}</a></li>)}
          </ul>
        </nav>

        {blocks.map((b, i) => <BlockView key={i} b={b} />)}
      </div>
    </main>
  );
}
