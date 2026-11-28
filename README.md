# Edificio · instalación eléctrica

Unifilares, tableros y esquema de montantes de un edificio residencial de **PB + 11 pisos y 44 unidades funcionales**
(trabajo de Integración Eléctrica I, UTN FRBA). Es un sitio Next.js estático, con el estilo y la paleta de
Tapalque (t3-designer), de donde vienen los símbolos IRAM del interruptor y del diferencial.

## Qué hay en el sitio

| Página | Contenido |
| --- | --- |
| `/` | Resumen: descripción de la instalación (Anexo I), demanda (Anexo II) y tablas de caída de tensión del alimentador. |
| `/uf-3amb` | **UF 3 ambientes (GDE Mínimo, alimentación monofásica).** Unifilar, tablero TPUF + TSUF y tabla de circuitos. El unifilar es el mismo en todos los pisos; un selector de rango de pisos cambia la sección del alimentador (4, 6 o 10 mm²), la cañería y la caída de tensión. |
| `/uf-4amb` | **UF 4 ambientes (GDE Superior, alimentación trifásica).** Lo mismo, con alimentador de 4 o 6 mm². |
| `/servicios-generales` | **TPSG**: unifilar de `sg.pdf` (16 circuitos: ascensores, bomba, iluminación y tomas comunes) y tablero industrial de `tabsg.pdf`. |
| `/caida-de-tension` | **Cálculo interactivo de la caída de tensión**, a partir de la planilla: se editan la geometría del edificio, los límites, los conductores (R, X, Iadm) y los circuitos (I, L, sección), con los parámetros del Anexo III o de la planilla, y se ve en cada piso si verifica y cuál es la sección mínima. |
| `/montantes` | Esquema de montantes: sala de medidores (PB), alimentación a las UF, servicios generales y paliers. |

GDE = grado de electrificación. TPUF = tablero de protección de la unidad funcional (junto al medidor, en PB);
TSUF = tablero seccional de la unidad funcional.

## Cómo correrlo

Requiere **Node.js 26** (`.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de producción
npm run lint
```

Para ver el export estático como queda en GitHub Pages:

```bash
STATIC_EXPORT=1 BASE_PATH=/edificio-ie1 npm run build   # genera ./out
```

## Dónde está cada cosa

- `src/data/electrical.ts` — **todos los datos y el cálculo**: edificio, circuitos de cada tipo de UF y de servicios generales,
  protecciones, secciones adoptadas por piso y caída de tensión. Cambiar un dato (por ejemplo `BUILDING.floors`) actualiza
  todas las páginas.
- `src/components/SingleLine.tsx` — el unifilar (SVG), parametrizado por un `BoardSpec`.
- `src/components/BoardRail.tsx`, `BoardSchedule.tsx`, `IndustrialBoard.tsx` — vistas del tablero (aparatos en el riel,
  tabla de cargas y gabinete industrial).
- `src/components/Montante.tsx` — esquema de montantes.
- `src/lib/caida.ts` y `src/components/CaidaCalculator.tsx` — el cálculo de caída de tensión como funciones puras con
  parámetros editables, y la página interactiva que lo usa (con los valores por defecto de `src/data/electrical.ts`).
- `src/app/globals.css` — paleta (claro y oscuro), encabezado, botonera y estilos de los diagramas.

## Caída de tensión

Método de la planilla `caida.xlsx` y del Anexo III:

- ΔU = K · I · L · (R cos φ + X sen φ), K = 2 (monofásico) o √3 (trifásico), cos φ 0,85, R y X por sección del Anexo III.
- L = 8 m (medidor → montante) + 3 m × piso + 4 m (montante → TSUF).
- Corriente de proyecto del alimentador (Anexo II): 15 A en monofásico y 27,3 A en trifásico.
- Límites AEA: alimentador < 3 % y alimentador + circuito < 3 % (iluminación) o < 5 % (resto).
- La sección **adoptada** por piso es la del Anexo III (monofásico 4 mm² hasta el piso 5, 6 mm² hasta el 9 y 10 mm² desde el 10;
  trifásico 4 mm² hasta el 6 y 6 mm² desde el 7). Con los R y X de ese mismo anexo la mínima que verifica es menor; las
  tablas del resumen muestran las dos.

## Documentos de origen

Los datos salen de `unif-mono.pdf`, `unif-trif.pdf`, `sg.pdf`, `tabsg.pdf`, `montante.pdf`, `caida.xlsx` y los tres anexos
(`Anexo I`, `II` y `III`, en Word). Los PDF, los Word y la planilla **no se versionan** (están en `.gitignore`); se guardan en local.

## Publicación en GitHub Pages

El workflow `.github/workflows/pages.yml` construye el sitio como export estático y lo publica en cada push a `main`
(o a mano desde la pestaña *Actions*). Para activarlo: en el repositorio, **Settings → Pages → Source: GitHub Actions**.
El sitio queda en <https://navarroaxel.github.io/edificio-ie1/>; el `basePath` sale del nombre del repositorio.

En el export estático no hay servidor, así que no se usan las redirecciones de `next.config.ts` (`/monofasico` y `/trifasico`
hacia las URL nuevas) ni `cacheComponents`; esas opciones solo valen para `npm run dev` y `npm run build` normales.

## Puntos abiertos

- **C7 de UF 4 ambientes** (carga única de 6 000 VA): el unifilar la dibuja trifásica (4x25A), pero los corchetes R/S/T del
  PDF sugieren una carga monofásica sobre T. Define el reparto de fases.
- **Anexo II:** el criterio de simultaneidad dice 0,7 para GDE Superior pero el cálculo usa 0,6.
- **Tramo trifásico, piso 7:** el esquema de montantes lo dibuja a 4x4 mm² y el Anexo III dice 6 mm² desde el 7. Se siguió el anexo.
- **TPSG:** el banco de capacitores (C16) tiene una térmica de 25 A con cable de 2,5 mm²; C11 lleva un dispositivo «Aut.» que
  no está dibujado; el esquema de montaje rotula dos veces Q1 y Q8 (el último de la fila 2 se tomó como Q16).
- **Barras «2x4 80A» / «2x6 80A»** de los unifilares: se copiaron del PDF y hoy son fijas; falta confirmar si la sección
  sigue la del alimentador.

Todos los valores que no son dato de la consigna son decisiones de proyecto (AEA 90364, 220/380 V).
