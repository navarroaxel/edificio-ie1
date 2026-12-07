"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubLink } from "./GitHubLink";
import "./header.css";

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
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Si el foco está dentro del panel, se devuelve al botón antes de desmontarlo.
      if (menuRef.current?.contains(document.activeElement)) toggleRef.current?.focus();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const close = () => setOpen(false);
  return (
    <header className="no-print">
      <div className="app-header">
        <div>
          <span className="eyebrow"><span>Instalación eléctrica I</span> · <span>Ing. en Energía Eléctrica</span> · <span>UTN FRBA</span></span>
          <p className="app-title">Proyecto Instalación Eléctrica en Edificio Residencial <span className="stage-label" aria-label={`Sección: ${current.title}`}>› {current.title}</span></p>
        </div>
        <div className="header-actions">
          <GitHubLink />
          <button ref={toggleRef} type="button" className="menu-toggle" aria-expanded={open} aria-controls="menu-movil" aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen(o => !o)}>
            <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {open ? <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /> : <path d="M2 4h12M2 8h12M2 12h12" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav ref={menuRef} id="menu-movil" className="mobile-menu" aria-label="Secciones">
          {TABS.map(t => isGroup(t)
            ? (
              <div key={t.label} className="mobile-group">
                <span className="mobile-group-label">{t.label}</span>
                {t.views.map(v => (
                  <Link key={v.href} href={v.href} onClick={close} aria-current={v === subView ? "page" : undefined}>
                    {v.label}{v.tag && <span>{v.tag}</span>}
                  </Link>
                ))}
              </div>
            )
            : <Link key={t.href} href={t.href} onClick={close} aria-current={t === current ? "page" : undefined}>{t.label}</Link>)}
        </nav>
      )}
      <nav className="workspace-switcher desktop-nav" aria-label="Secciones">
        {TABS.map(t => isGroup(t)
          ? <Link key={t.label} href={t.views[0].href} aria-current={subView ? "page" : undefined}>{t.label}</Link>
          : <Link key={t.href} href={t.href} aria-current={t === current ? "page" : undefined}>{t.label}</Link>)}
      </nav>
      {subView && (
        <nav className="workspace-switcher sub-switcher desktop-nav" aria-label="Unifilares">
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
