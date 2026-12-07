"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const VIEWS = [
  { href: "/", title: "Resumen", label: "Resumen" },
  { href: "/uf-3amb", title: "UF 3 ambientes", label: "UF 3 amb.", tag: "GDE mín." },
  { href: "/uf-4amb", title: "UF 4 ambientes", label: "UF 4 amb.", tag: "GDE sup." },
  { href: "/servicios-generales", title: "Servicios generales", label: "Servicios generales" },
  { href: "/montantes", title: "Montantes", label: "Montantes" },
  { href: "/caida-de-tension", title: "Caída de tensión", label: "Caída de tensión" },
  { href: "/conductores", title: "Ficha del conductor", label: "Conductores" },
  { href: "/decisiones", title: "Decisiones de diseño", label: "Decisiones" },
  { href: "/informe", title: "Informe", label: "Informe" },
] as const;

/** Encabezado y barra de pestañas, como el de Tapalque: etiqueta chica arriba, título con la sección actual y la botonera. */
export function AppHeader() {
  const path = usePathname();
  const current = VIEWS.find(v => (v.href === "/" ? path === "/" : path.startsWith(v.href))) ?? VIEWS[0];
  return (
    <header className="no-print">
      <div className="app-header">
        <div>
          <span className="eyebrow">Instalación eléctrica</span>
          <p className="app-title">Edificio <span className="stage-label">{current.title}</span></p>
        </div>
      </div>
      <nav className="workspace-switcher" aria-label="Secciones">
        {VIEWS.map(view => (
          <Link key={view.href} href={view.href} aria-current={view === current ? "page" : undefined}>
            {view.label}
            {"tag" in view && <span>{view.tag}</span>}
          </Link>
        ))}
      </nav>
    </header>
  );
}
