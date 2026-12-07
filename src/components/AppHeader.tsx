"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubLink } from "./GitHubLink";

type View = { href: string; title: string; label: string; tag?: string };
type Group = { label: string; views: readonly View[] };

/** Los tres unifilares van agrupados: una sola pestaña arriba y una segunda barra adentro. */
const UNIFILARES: Group = {
  label: "Unifilares",
  views: [
    { href: "/uf-3amb", title: "UF 3 ambientes", label: "3 ambientes", tag: "GDE mín." },
    { href: "/uf-4amb", title: "UF 4 ambientes", label: "4 ambientes", tag: "GDE sup." },
    { href: "/servicios-generales", title: "Servicios generales", label: "Servicios generales" },
  ],
};

const TABS: readonly (View | Group)[] = [
  { href: "/", title: "Resumen", label: "Resumen" },
  { href: "/informe", title: "Informe", label: "Informe" },
  UNIFILARES,
  { href: "/montantes", title: "Montantes", label: "Montantes" },
  { href: "/caida-de-tension", title: "Caída de tensión", label: "Caída de tensión" },
  { href: "/conductores", title: "Ficha del conductor", label: "Conductores" },
  { href: "/decisiones", title: "Decisiones de diseño", label: "Decisiones" },
];

const isGroup = (t: View | Group): t is Group => "views" in t;
const matches = (v: View, path: string) => (v.href === "/" ? path === "/" : path.startsWith(v.href));

/** Encabezado y barra de pestañas, como el de Tapalque: etiqueta chica arriba, título con la sección actual y la botonera. */
export function AppHeader() {
  const path = usePathname();
  const subView = UNIFILARES.views.find(v => matches(v, path));
  const current = subView ?? TABS.filter((t): t is View => !isGroup(t)).find(v => matches(v, path)) ?? TABS[0] as View;
  return (
    <header className="no-print">
      <div className="app-header">
        <div>
          <span className="eyebrow"><span>Instalación eléctrica I</span> · <span>Ing. en Energía Eléctrica</span> · <span>UTN FRBA</span></span>
          <p className="app-title">Proyecto Instalación Eléctrica en Edificio Residencial <span className="stage-label" aria-label={`Sección: ${current.title}`}>› {current.title}</span></p>
        </div>
        <GitHubLink />
      </div>
      <nav className="workspace-switcher" aria-label="Secciones">
        {TABS.map(t => isGroup(t)
          ? <Link key={t.label} href={t.views[0].href} aria-current={subView ? "page" : undefined}>{t.label}</Link>
          : <Link key={t.href} href={t.href} aria-current={t === current ? "page" : undefined}>{t.label}</Link>)}
      </nav>
      {subView && (
        <nav className="workspace-switcher sub-switcher" aria-label="Unifilares">
          {UNIFILARES.views.map(v => (
            <Link key={v.href} href={v.href} aria-current={v === subView ? "page" : undefined}>
              {v.label}
              {v.tag && <span>{v.tag}</span>}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
