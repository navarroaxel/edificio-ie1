# Edificio · instalación eléctrica

Unifilares, tableros y esquema de montantes de un edificio residencial de **PB + 11 pisos y 44 unidades funcionales**
(trabajo de Integración Eléctrica I, UTN FRBA). Es un sitio Next.js estático, con el estilo y la paleta de
Tapalque (t3-designer), de donde vienen los símbolos IRAM del interruptor y del diferencial.

## Qué hay en el sitio

| Página | Contenido |
| --- | --- |
| `/` | Resumen: descripción de la instalación (Anexo I), demanda (Anexo II) y tablas de caída de tensión del alimentador. |
| `/uf-3amb` | **UF 3 ambientes (GDE Mínimo, alimentación monofásica).** Unifilar, tablero TPUF + TSUF y tabla de circuitos. El unifilar es el mismo en todos los pisos; un selector de rango de pisos cambia la sección del alimentador (4, 6 o 10 mm²), la cañería y la caída de tensión. |
| `/uf-4amb` | **UF 4 ambientes (GDE Superior, alimentación trifásica).** Lo mismo, con alimentador de 6 mm² en todos los pisos. |
| `/servicios-generales` | **TPSG**: unifilar de servicios generales (16 circuitos: ascensores, bomba, banco de capacitores, iluminación y tomas comunes) y tablero industrial. |
| `/caida-de-tension` | **Cálculo interactivo de la caída de tensión**, con los datos de la planilla: se editan la geometría del edificio, los límites, los conductores (Iadm con 2 y 3 conductores cargados, GDC, R y X) y los circuitos (I, L, sección), y se ve en cada piso si verifica y cuál es la sección mínima. |
| `/conductores` | **Ficha del conductor elegido**: Superastic Jet/Flex (circuitos) y Sintenax Valio (alimentadores), con las tablas de la guía Prysmian, la sección de cada tramo y qué valor usa cada cálculo. |
| `/decisiones` | **Decisiones de diseño**: preguntas y respuestas para estudiar la presentación, con filtros por tema y estado (definida o abierta) y búsqueda. |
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
- `src/data/conductores.ts` — datos de las fichas de los cables (guía Prysmian, con las páginas); `src/data/decisiones.ts` — las preguntas y
  respuestas de `/decisiones`, con los números calculados desde los mismos datos del resto del sitio.
- `src/app/globals.css` — paleta (claro y oscuro), encabezado, botonera y estilos de los diagramas.

## Caída de tensión

Método y parámetros de la planilla `caida.xlsx` (datos de la Guía Técnica Prysmian 2016):

- **Alimentador** (medidor → TSUF): ΔU = K · I · L · (R cos φ + X sen φ), K = 2 (monofásico) o 1,73 (trifásico), cos φ 0,85,
  R a 70 °C y X del cable Sintenax Valio (IRAM 2178); el porcentaje se refiere a 220 V (monofásico) o 380 V (trifásico).
- **Circuitos de la UF:** ΔU = GDC · I · L / 1000, con el gradiente de caída del cable Superastic (26, 15 y 6,5 V/A·km para 1,5, 2,5 y 6 mm²).
- L = 10 m (medidor → montante) + 3 m × piso + 4 m (montante → TSUF; 8 m en 4 ambientes).
- Corriente de proyecto del alimentador: 15 A en monofásico y 27,27 A en trifásico (la de la fase T: el circuito ACU, monofásico, 6.000 VA / 220 V).
- Límites AEA: alimentador < 3 % y alimentador + circuito < 3 % (iluminación) o < 5 % (resto); además I < Iadm.
- **Iadm según los conductores cargados** (guía, página 7): monofásico, 2 conductores cargados + PE (28 / 36 / 50 A para 4 / 6 / 10 mm²);
  trifásico, 3 conductores cargados + PE (25 / 32 / 44 A).
- **Secciones adoptadas:** 3 ambientes, 4 mm² hasta el piso 5, 6 mm² hasta el 9 y 10 mm² desde el 10 (manda la caída de tensión);
  4 ambientes, 6 mm² en todos los pisos (manda la corriente admisible: con 3 conductores cargados 4 mm² admite 25 A y el alimentador lleva 27,27 A).
- El sitio se validó contra la planilla: 176 comparaciones (largo, corriente, Iadm, caída del alimentador, caída total de cada circuito
  y verificación) sin diferencias.

## Documentos de origen

Los datos salen de los planos (`planos/`: unifilares de 3 y 4 ambientes, servicios generales, tablero de servicios generales, montante y planta con cableado), `caida.xlsx`, los tres anexos
(`Anexo I`, `II` y `III`, en Word), la guía técnica de Prysmian (`1BT_1_0_Guia_Tecnica_Prysmian_2016.pdf`), el catálogo comercial de ABB (`catalogo/`) y la norma AEA 90364-7-770 (edición 2017). Los PDF, los Word, la planilla,
las carpetas `planos/` y `catalogo/` y la carpeta `informe/` (textos para el informe) **no se versionan** (están en `.gitignore`); se guardan en local.

## Publicación en GitHub Pages

El workflow `.github/workflows/pages.yml` construye el sitio como export estático y lo publica en cada push a `main`
(o a mano desde la pestaña *Actions*). Para activarlo: en el repositorio, **Settings → Pages → Source: GitHub Actions**.
El sitio queda en <https://navarroaxel.github.io/edificio-ie1/>; el `basePath` sale del nombre del repositorio.

En el export estático no hay servidor, así que no se usan las redirecciones de `next.config.ts` (`/monofasico` y `/trifasico`
hacia las URL nuevas) ni `cacheComponents`; esas opciones solo valen para `npm run dev` y `npm run build` normales.

## Puntos abiertos

La lista completa, con la respuesta preparada para cada pregunta, está en la página `/decisiones` (filtro «Solo abiertas»). Los principales:

- **C7 de UF 4 ambientes** (carga única de 6.000 VA): es monofásico sobre la fase T (27,27 A, cable 2x6 mm², térmica 2x32A y diferencial 2x40A).
  Las fases quedan equilibradas (R 6.100, S 6.200 y T 6.000 VA). `unif-trif.pdf` todavía lo dibuja con térmica 4x25A y diferencial 4x40A y hay que actualizarlo; la térmica y el diferencial son una propuesta a confirmar.
- **Corriente del alimentador trifásico:** se usa 27,27 A (la de la fase T, con el ACU); las fases R y S conectadas llevan 27,7 y 28,2 A. Con la demanda y simultaneidad 0,6 serían unos 16,7 A.
- **Cable del alimentador:** la planilla toma R y X de Sintenax (IRAM 2178) pero la corriente admisible de Superastic (H07V-K).
- **Bocas y circuitos:** la cantidad de bocas difiere entre la planilla, el Anexo II y los unifilares, y el unifilar de 4 ambientes tiene dos
  circuitos TUE contra uno en la planilla.
- **Montante:** el plano tiene que actualizarse: rótulos de conductos por piso (monofásicos 4, 6 y 10 mm²; trifásicos 4x6 mm² en todos los pisos), banco C y D con el piso 11, y cables y tomas según el cálculo del Anexo III, punto 5 (banco trifásico 186 A, toma interna con servicios generales 240 A, acometida 300 A). En servicios generales, caños RL32 (ascensores), RL19 (bomba) y bandeja perforada (alimentador 4x16 mm²).
- **Sin calcular:** cortocircuito y selectividad. La demanda del edificio, la acometida, el reparto de fases y el banco de capacitores (7,5 kVAr, Anexo V) ya están calculados.
- **TPSG:** falta dibujar en el plano el circuito C16 del banco de capacitores (3x16A curva C, cable de 2,5 mm²); C9 y C12 (tomas de uso general) llevan 2,5 mm² y no 1,5 mm²; el alimentador es 4x16 mm² en bandeja perforada; las térmicas de los ascensores se dibujan en curva D y el catálogo ABB de la serie SH200 solo trae curva C; C11 lleva un dispositivo «Aut.» (ABB E232).
- **Barras «2x4 80A» / «2x6 80A»** de los unifilares: se copiaron del PDF y hoy son fijas; falta confirmar si la sección sigue la del alimentador.

Todos los valores que no son dato de la consigna son decisiones de proyecto (AEA 90364, 220/380 V).
