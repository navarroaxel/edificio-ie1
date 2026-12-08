/**
 * Instalación eléctrica del edificio: datos de los unifilares y tableros.
 *
 * Los valores que no son dato de la consigna son decisiones de proyecto (AEA 90364, 220/380 V).
 * La caída de tensión sigue la planilla `caida.xlsx` del proyecto: resistencia y reactancia
 * tabuladas por sección, cos φ 0,85, longitud = medidor→montante + 3 m por piso + montante→TSUF,
 * y verificación de alimentador + circuito (≤ 3 % en iluminación, ≤ 5 % en el resto).
 */
export type Phase = 'R' | 'S' | 'T'
export const PHASE_COLOR: Record<Phase, string> = { R: 'var(--ph-r)', S: 'var(--ph-s)', T: 'var(--ph-t)' }

export type CircuitKind = 'lights' | 'outlets' | 'ac' | 'motor' | 'other'

export type Circuit = {
  tag: string
  name: string
  kind: CircuitKind
  /** Fases a las que está conectado: una (+N), o las tres. */
  phases: readonly Phase[]
  /** Polos del interruptor termomagnético. */
  poles: 2 | 3 | 4
  ratingA: number
  curve: 'B' | 'C' | 'D'
  cableMm2: number
  /** Potencia conectada, VA (dato de proyecto). */
  loadVA?: number
  /** Potencia activa, W, si el plano la da en W (motores): loadVA es la aparente, activeW / cosPhi. */
  activeW?: number
  /** Potencia reactiva, VAr (banco de capacitores): no suma a la demanda. */
  reactiveVAr?: number
  /** Cantidad de bocas del circuito. */
  bocas?: number
  /** Longitud del circuito desde el tablero hasta su última boca, m (planilla). */
  lengthM?: number
  /** Corriente con la que la planilla calcula la caída de tensión del circuito, A (si no está, VA sobre la tensión). */
  calcA?: number
  /** Modelo de la térmica, si no es el del tablero. */
  model?: string
  /** Poder de corte de la térmica del circuito, kA, si no es el del tablero (6 kA). */
  breakingKA?: number
  /** Para motores: protección y maniobra propias. */
  motor?: string
}

export type Rcd = { tag: string; poles: 2 | 4; ratingA: number; mA: number; type: 'A' | 'AC' | 'B'; /** Modelo, si no es el del tablero. */ model?: string }
export type Group = { rcd: Rcd | null; circuits: readonly Circuit[] }
/** Térmica: polos, corriente, curva y poder de corte. */
export type Protection = { poles: 2 | 4; ratingA: number; curve: 'B' | 'C' | 'D'; breakingKA: number; /** Modelo, si no es el del tablero. */ model?: string }

/** Un aparato del gabinete industrial: su rótulo en el esquema de montaje, el circuito o diferencial del unifilar que es, y sus módulos. */
export type PanelItem = { code: string; ref?: string; poles: number; kind: 'rcd' | 'breaker' | 'main' | 'fuse' | 'meter' }
export type PanelRow = { label: string; polesTotal: number; groups: readonly { caption: string; items: readonly PanelItem[] }[] }
/** Gabinete industrial (esquema de montaje): filas de aparatos, lo que no es riel y los materiales. */
export type IndustrialPanel = { rows: readonly PanelRow[]; extras: readonly string[]; legend: readonly string[]; notes: readonly string[] }

export type BoardSpec = {
  id: string
  tag: string
  title: string
  subtitle: string
  supply: 'monofásica 220 V' | 'trifásica 380/220 V'
  /** Alimentador desde el medidor, en texto para el cartel. */
  feeder: string
  feederMm2: number
  main: Protection
  /** Diferencial principal del TSUF, en serie con la térmica general (los circuitos cuelgan de la barra, sin diferencial propio). */
  mainRcd?: Rcd
  /** TPUF: tablero de protección de la unidad funcional, junto al medidor en PB, con térmica y diferencial. */
  tpuf?: { main: Protection; rcd: Rcd }
  /** Marcas de los aparatos (térmicas y diferenciales) y del cable, para los carteles. */
  models?: { itm: string; rcd: string; cable?: string }
  /** Origen del alimentador por encima del medidor: de dónde viene y la toma de energía. */
  source?: { from: string; cable: string; tap: string }
  /** Disposición en el gabinete industrial, en lugar de las filas de riel genéricas. */
  industrial?: IndustrialPanel
  /** Dibuja la caja del tablero (con sus rótulos) aunque no haya TPUF. */
  boxed?: boolean
  /** Capacidad de las barras (por ejemplo '2x6 80A'), para el cartel. */
  bus?: { primary?: string; secondary?: string }
  /** Diámetro de la cañería del alimentador, mm. */
  conduitMm?: number
  /** Caída de tensión del alimentador, % (para sumarla a la de cada circuito). */
  feederDropPct?: number
  /** Corriente de diseño y largo del alimentador, para el cartel. */
  feederA?: number
  feederLengthM?: number
  /** Módulos de 18 mm que ocupa el tablero (referencial) y por fila. */
  modulesPerRow: number
  groups: readonly Group[]
  notes: readonly string[]
}

/** Poder de corte de las térmicas ABB SH200 de las UF, kA (catálogo ABB: SH202 C10 6kA, SH204 C32 6kA). */
export const BREAKING_KA = 6
export const RCD_MA = 30

/**
 * Fusibles F1, F2 y F3 del medidor MA1 (uno por fase, en serie con la derivación de tensión). Cálculo por la regla de protección contra
 * sobrecargas (Ib ≤ In ≤ Iz y I2 ≤ 1,45·Iz), con estos supuestos, a confirmar con la hoja de datos del medidor:
 * - Ib: entrada de tensión (≈ 2 VA) más fuente auxiliar del analizador (≈ 10 VA), por fase, a 220 V: 12 VA / 220 V ≈ 0,055 A.
 * - Cable de la derivación: 1,5 mm² (Iz = 13 A, la misma planilla de COPPER).
 * - In: el menor calibre normalizado que cubre Ib con holgura para el arranque de la fuente: 2 A, cartucho cilíndrico 10x38, clase gG.
 * - I2 (corriente convencional de fusión, IEC 60269: 2,1·In para In < 4 A) = 4,2 A ≤ 1,45·13 A = 18,85 A: el cable queda protegido.
 * - Poder de corte: los cartuchos gG 10x38 cortan 20 kA o más a 400 V. PENDIENTE: compararlo con la Icc presunta en el tablero, que aún no está calculada
 *   (los 6 kA de BREAKING_KA son el poder de corte de la térmica SH204, no la Icc).
 */
export const METER_FUSE = { ratingA: 2, cls: 'gG', size: '10x38', burdenVA: 12, cableMm2: 1.5 } as const
/** Tiempo de disparo de los diferenciales, ms: lo fija la norma. */
export const RCD_TRIP_MS = 30

/* ------------------------------------------------------------------ */
/* Edificio                                                            */
/* ------------------------------------------------------------------ */

export const BUILDING = {
  floors: 11, // pisos sobre PB (confirmado: 11, como la planilla, el Anexo III y el esquema de montantes)
  floorHeightM: 3, // altura entre pisos
  monoPerFloor: 2, // 3 ambientes
  triPerFloor: 2, // 4 ambientes
}
/** Nombres de proyecto de las unidades funcionales (GDE: grado de electrificación). */
export const UF_LABEL = {
  mono: 'UF 3 Ambientes (GDE Mínimo - Alimentación Monofásica)',
  tri: 'UF 4 Ambientes (GDE Superior - Alimentación Trifásica)',
} as const
export const floorsList = Array.from({ length: BUILDING.floors }, (_, i) => i + 1)

/* ------------------------------------------------------------------ */
/* Circuitos                                                           */
/* ------------------------------------------------------------------ */

const c = (circuit: Circuit): Circuit => circuit

const monoGroups: readonly Group[] = [
  {
    rcd: null,
    circuits: [
      c({ tag: 'C1', name: 'Iluminación de uso general 1', kind: 'lights', phases: ['R'], poles: 2, ratingA: 10, curve: 'C', cableMm2: 1.5, loadVA: 1300, bocas: 13, lengthM: 16, calcA: 5 }),
      c({ tag: 'C2', name: 'Tomacorrientes de uso general 1', kind: 'outlets', phases: ['R'], poles: 2, ratingA: 16, curve: 'C', cableMm2: 2.5, loadVA: 2200, bocas: 15, lengthM: 22, calcA: 10 }),
    ],
  },
]

const triGroups: readonly Group[] = [
  {
    rcd: { tag: 'ID-1', poles: 2, ratingA: 40, mA: RCD_MA, type: 'A', model: 'ABB F202' },
    circuits: [
      c({ tag: 'C1', name: 'Iluminación de uso general 1', kind: 'lights', phases: ['R'], poles: 2, ratingA: 10, curve: 'C', cableMm2: 1.5, loadVA: 600, bocas: 6, lengthM: 15, calcA: 2.73, model: 'ABB SH202' }),
      c({ tag: 'C2', name: 'Tomacorrientes de uso general 1', kind: 'outlets', phases: ['R'], poles: 2, ratingA: 16, curve: 'C', cableMm2: 2.5, loadVA: 2200, bocas: 11, lengthM: 20, calcA: 10, model: 'ABB SH202' }),
      c({ tag: 'C3', name: 'Tomacorrientes de uso especial 1', kind: 'outlets', phases: ['R'], poles: 2, ratingA: 16, curve: 'C', cableMm2: 2.5, loadVA: 3300, bocas: 2, lengthM: 25, calcA: 15, model: 'ABB SH202' }),
    ],
  },
  {
    rcd: { tag: 'ID-2', poles: 2, ratingA: 40, mA: RCD_MA, type: 'A', model: 'ABB F202' },
    circuits: [
      c({ tag: 'C4', name: 'Iluminación de uso general 2', kind: 'lights', phases: ['S'], poles: 2, ratingA: 10, curve: 'C', cableMm2: 1.5, loadVA: 700, bocas: 7, lengthM: 18, calcA: 2.73, model: 'ABB SH202' }),
      c({ tag: 'C5', name: 'Tomacorrientes de uso general 2', kind: 'outlets', phases: ['S'], poles: 2, ratingA: 16, curve: 'C', cableMm2: 2.5, loadVA: 2200, bocas: 11, lengthM: 21, calcA: 10, model: 'ABB SH202' }),
      c({ tag: 'C6', name: 'Tomacorrientes de uso especial 2', kind: 'outlets', phases: ['S'], poles: 2, ratingA: 16, curve: 'C', cableMm2: 2.5, loadVA: 3300, bocas: 3, lengthM: 25, calcA: 15, model: 'ABB SH202' }),
    ],
  },
  {
    rcd: { tag: 'ID-3', poles: 2, ratingA: 40, mA: RCD_MA, type: 'A', model: 'ABB F202' },
    circuits: [
      c({ tag: 'C7', name: 'Alimentación de carga única', kind: 'other', phases: ['T'], poles: 2, ratingA: 32, curve: 'C', cableMm2: 6, loadVA: 6000, bocas: 1, lengthM: 8, calcA: 27.27 }),
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Caída de tensión (método de la planilla)                            */
/* ------------------------------------------------------------------ */

/**
 * Cobre, de la planilla caida.xlsx (Guía Técnica Prysmian 2016):
 * - `iadm`: intensidad admisible en cañería con 2 conductores cargados + PE (monofásico); `iadm3`: con 3 conductores cargados + PE (trifásico). Superastic Flex, página 7.
 * - `gdc`: gradiente de caída de tensión, V/(A·km), con el que se calculan los circuitos. Superastic Flex, página 7.
 * - `r` y `x`: resistencia a 70 °C y reactancia a 50 Hz, Ω/km, con los que se calcula el alimentador. Sintenax Valio (IRAM 2178), página 16.
 */
export type Copper = { iadm: number; iadm3: number; gdc: number; r?: number; x?: number }
export const COPPER: Record<number, Copper> = {
  1.5: { iadm: 13, iadm3: 14, gdc: 26 }, // la guía da 15 A (2 conductores cargados); la planilla usa 13 A, del lado seguro
  2.5: { iadm: 21, iadm3: 18, gdc: 15 },
  4: { iadm: 28, iadm3: 25, gdc: 10, r: 5.92, x: 0.189 },
  6: { iadm: 36, iadm3: 32, gdc: 6.5, r: 3.95, x: 0.18 },
  10: { iadm: 50, iadm3: 44, gdc: 3.8, r: 2.29, x: 0.17 },
  16: { iadm: 66, iadm3: 59, gdc: 2.4, r: 1.45, x: 0.162 },
  25: { iadm: 88, iadm3: 77, gdc: 1.6, r: 0.933, x: 0.154 },
}
export const DROP = {
  /** Planilla: medidor → montante 10 m; montante → TSUF 4 m en 3 ambientes y 8 m en 4 ambientes. */
  meterToRiserM: 10,
  riserToTsufMono: 4,
  riserToTsufTri: 8,
  /** Corriente de proyecto del alimentador, A (planilla: 3 300 VA / 220 V = 15 A en monofásico; en trifásico la del circuito ACU, monofásico sobre la fase T: 6 000 VA / 220 V = 27,27 A). */
  designMonoA: 15,
  designTriA: 27.27,
  cosPhi: 0.85,
  sinPhi: 0.53,
  vPhase: 220,
  vLine: 380,
  /** Tope de la caída total (alimentador + circuito): iluminación 3 %, el resto 5 %. */
  limitLightsPct: 3,
  limitOthersPct: 5,
}

type Supply = 'mono' | 'tri'
/** Caída de tensión en %: monofásica ida y vuelta (K = 2, sobre 220 V) o trifásica (K = 1,73 ≈ √3, como en la planilla, sobre 380 V). */
export function dropPct(currentA: number, lengthM: number, mm2: number, supply: Supply): number {
  const { r, x } = COPPER[mm2] as Required<Copper>
  const z = r * DROP.cosPhi + x * DROP.sinPhi
  const volts = (supply === 'mono' ? 2 : 1.73) * currentA * (lengthM / 1000) * z
  return (volts / (supply === 'mono' ? DROP.vPhase : DROP.vLine)) * 100
}

const allCircuits = (groups: readonly Group[]) => groups.flatMap(group => group.circuits)
/** Corriente de un circuito, A: VA sobre 220 V (monofásico) o sobre √3·380 V (trifásico, por fase). */
export const circuitCurrentA = (circuit: Circuit) => ((circuit.loadVA ?? circuit.reactiveVAr) ?? 0) / (circuit.phases.length === 3 ? Math.sqrt(3) * DROP.vLine : DROP.vPhase)
/** Corriente con la que se calcula la caída de tensión de un circuito, A: la de la planilla si está, y si no los VA sobre la tensión. */
/** Emoji del circuito: 💡 en los de iluminación (IUG), 🔌 en los tomacorrientes de uso general (TUG), 🔥 en la carga única (ACU, la cocina eléctrica; Unicode no tiene un emoji de horno), 🛗 en la alimentación de los ascensores, 💧 en la de la bomba de agua y 🔋 en el banco de capacitores. Los de uso especial (TUE) no llevan. */
export const circuitIcon = (circuit: Circuit): string =>
  circuit.kind === 'lights' ? '💡' : circuit.kind === 'outlets' && /uso general|\(TUG\)/i.test(circuit.name) ? '🔌' : /carga única/i.test(circuit.name) ? '🔥' : circuit.kind === 'motor' && /ascensor/i.test(circuit.name) ? '🛗' : circuit.kind === 'motor' && /bomba/i.test(circuit.name) ? '💧' : /capacitores/i.test(circuit.name) ? '🔋' : ''
/** El nombre del circuito con su emoji, si lo tiene. */
export const circuitLabel = (circuit: Circuit): string => (circuitIcon(circuit) ? `${circuitIcon(circuit)} ${circuit.name}` : circuit.name)
export const circuitCalcA = (circuit: Circuit) => circuit.calcA ?? circuitCurrentA(circuit)
/** Corriente de proyecto del alimentador, A (planilla): 15 A en monofásico; en trifásico, la del ACU, que es monofásico sobre la fase T (6 000 VA / 220 V = 27,27 A). */
export const designCurrentA = (_groups: readonly Group[], supply: Supply): number => (supply === 'mono' ? DROP.designMonoA : DROP.designTriA)
export const feederLengthM = (floor: number, supply: Supply) =>
  DROP.meterToRiserM + floor * BUILDING.floorHeightM + (supply === 'mono' ? DROP.riserToTsufMono : DROP.riserToTsufTri)

const limitOf = (circuit: Circuit) => (circuit.kind === 'lights' ? DROP.limitLightsPct : DROP.limitOthersPct)
/** Caída propia de un circuito, %. */
export const circuitDropPct = (circuit: Circuit) =>
  ((COPPER[circuit.cableMm2].gdc * circuitCalcA(circuit) * ((circuit.lengthM ?? 0) / 1000)) / DROP.vPhase) * 100
/** Corriente admisible del cable de un circuito: con 3 conductores cargados si es trifásico. */
const circuitIadm = (circuit: Circuit) => (circuit.phases.length === 3 ? COPPER[circuit.cableMm2].iadm3 : COPPER[circuit.cableMm2].iadm)

const GROUPS: Record<Supply, readonly Group[]> = { mono: monoGroups, tri: triGroups }
const SECTIONS: Record<Supply, readonly number[]> = { mono: [4, 6, 10], tri: [4, 6, 10] }

/** Verificación del alimentador de un piso con una sección: corriente, su caída (< 3 %) y la caída total de cada circuito. */
export function checkFeeder(floor: number, mm2: number, supply: Supply) {
  const groups = GROUPS[supply]
  const currentA = designCurrentA(groups, supply), lengthM = feederLengthM(floor, supply)
  const feederPct = dropPct(currentA, lengthM, mm2, supply)
  const circuits = allCircuits(groups).map(item => ({ circuit: item, totalPct: feederPct + circuitDropPct(item), limit: limitOf(item), currentOk: circuitCalcA(item) < circuitIadm(item) }))
  // Alimentador trifásico: 3 conductores cargados + PE (la columna 2 de la guía); monofásico: 2.
  const iadmA = supply === 'tri' ? COPPER[mm2].iadm3 : COPPER[mm2].iadm
  const ok = currentA < iadmA && feederPct < DROP.limitLightsPct && circuits.every(item => item.totalPct < item.limit && item.currentOk)
  return { floor, mm2, currentA, iadmA, lengthM, feederPct, circuits, ok }
}
/** La menor sección que verifica en ese piso con los parámetros de la planilla (si ninguna, la mayor disponible). */
export const minimumSectionAt = (floor: number, supply: Supply) => SECTIONS[supply].find(mm2 => checkFeeder(floor, mm2, supply).ok) ?? SECTIONS[supply].at(-1)!

/**
 * Secciones adoptadas (planilla caida.xlsx): [sección, hasta qué piso]. En 3 ambientes, 4 mm² hasta el piso 5, 6 mm² hasta el 9 y 10 mm² desde el 10.
 * En 4 ambientes, 6 mm² en todos los pisos: el alimentador trifásico lleva 27,27 A y 4 mm² con 3 conductores cargados admite 25 A.
 */
const ADOPTED: Record<Supply, readonly (readonly [number, number])[]> = {
  mono: [[4, 5], [6, 9], [10, 11]],
  tri: [[6, 11]],
}
export const sectionAt = (floor: number, supply: Supply) => ADOPTED[supply].find(([, upTo]) => floor <= upTo)![0]

/** Tramos de pisos que resultan para cada sección. */
export const bands = (supply: Supply) =>
  SECTIONS[supply].map(mm2 => {
    const floors = floorsList.filter(floor => sectionAt(floor, supply) === mm2)
    return { mm2, floors, from: floors[0], to: floors.at(-1)! }
  }).filter(band => band.floors.length > 0)
export const MONO_BANDS = bands('mono')
export const TRI_BANDS = bands('tri')
export const bandOf = (supply: Supply, mm2: number) => {
  const band = bands(supply).find(item => item.mm2 === mm2)
  if (!band) throw new Error(`Sección sin tramo de pisos: ${mm2} mm²`)
  return band
}
export const floorsLabel = (supply: Supply, mm2: number) => { const { from, to } = bandOf(supply, mm2); return from === to ? `piso ${from}` : `pisos ${from} a ${to}` }
const worstFloor = (supply: Supply, mm2: number) => bandOf(supply, mm2).to

/* ------------------------------------------------------------------ */
/* Tableros de los deptos                                              */
/* ------------------------------------------------------------------ */

const fmtPct = (n: number) => n.toFixed(2).replace('.', ',')
const conduitFor = (mm2: number) => (mm2 >= 10 ? 32 : 25)

export const monoBoard = (mm2: number): BoardSpec => {
  const floor = worstFloor('mono', mm2)
  const check = checkFeeder(floor, mm2, 'mono')
  const main: Protection = { poles: 2, ratingA: 25, curve: 'C', breakingKA: 6 }
  const rcd: Rcd = { tag: 'ID', poles: 2, ratingA: 40, mA: RCD_MA, type: 'A' }
  const conduitMm = conduitFor(mm2)
  return {
    id: `monofasico-${mm2}`,
    tag: 'TSUF',
    title: UF_LABEL.mono,
    subtitle: `${floorsLabel('mono', mm2)} · alimentador de ${mm2} mm² desde la sala de medidores (PB)`,
    supply: 'monofásica 220 V',
    feeder: `2x${mm2} mm² + PE=1x${mm2} mm²`,
    feederMm2: mm2,
    main,
    mainRcd: { ...rcd, tag: 'ID principal' },
    tpuf: { main, rcd },
    models: { itm: 'ABB SH202', rcd: 'ABB F202', cable: 'Prysmian' },
    conduitMm,
    bus: { secondary: '2x4 80A' },
    feederDropPct: check.feederPct,
    feederA: check.currentA,
    feederLengthM: check.lengthM,
    modulesPerRow: 12,
    groups: monoGroups,
    notes: [
      `Alimentador de ${mm2} mm² en Ø${conduitMm} mm para ${floorsLabel('mono', mm2)}. Caso más desfavorable (piso ${floor}): ${fmtFloat(check.currentA)} A, ${check.lengthM} m (${DROP.meterToRiserM} m al montante + ${floor * BUILDING.floorHeightM} m de subida + ${DROP.riserToTsufMono} m al TSUF), caída ${fmtPct(check.feederPct)} %.`,
      `Con el circuito, la caída total es ${check.circuits.map(item => `${item.circuit.tag} ${fmtPct(item.totalPct)} % (máx. ${item.limit} %)`).join(' y ')}. La sección sube con la altura; el resto del unifilar es igual en todos los pisos.`,
      'TPUF (junto al medidor, en PB): térmica 2x25A + diferencial 2x40A 30 mA. TSUF (en el depto): principal 2x25A, diferencial principal 2x40A 30 mA / 30 ms y circuitos C1 y C2 desde la barra secundaria. Total conectado: 3 500 VA.',
    ],
  }
}
const fmtFloat = (n: number) => n.toFixed(1).replace('.', ',')

export const triBoard = (mm2: number): BoardSpec => {
  const floor = worstFloor('tri', mm2)
  const check = checkFeeder(floor, mm2, 'tri')
  const main: Protection = { poles: 4, ratingA: 32, curve: 'C', breakingKA: 6 }
  const conduitMm = mm2 >= 6 ? 40 : 32
  return {
    id: `trifasico-${mm2}`,
    tag: 'TSUF',
    title: UF_LABEL.tri,
    subtitle: `${floorsLabel('tri', mm2)} · alimentador de ${mm2} mm² desde la sala de medidores (PB)`,
    supply: 'trifásica 380/220 V',
    feeder: `4x${mm2} mm² + PE=1x${mm2} mm²`,
    feederMm2: mm2,
    main,
    tpuf: { main, rcd: { tag: 'ID', poles: 4, ratingA: 40, mA: RCD_MA, type: 'A' } },
    models: { itm: 'ABB SH204', rcd: 'ABB F204', cable: 'Prysmian' },
    bus: { primary: '2x6 80A', secondary: '2x6 80A' },
    conduitMm,
    feederDropPct: check.feederPct,
    feederA: check.currentA,
    feederLengthM: check.lengthM,
    modulesPerRow: 18,
    groups: triGroups,
    notes: [
      `Alimentador de ${mm2} mm² en Ø${conduitMm} mm para ${floorsLabel('tri', mm2)}. Caso más desfavorable (piso ${floor}): ${fmtFloat(check.currentA)} A (corriente de proyecto del Anexo II), ${check.lengthM} m, caída ${fmtPct(check.feederPct)} % sobre 380 V.`,
      'La sección es la misma en todos los pisos porque manda la corriente admisible del cable (3 conductores cargados + PE: 25 A con 4 mm², 32 A con 6 mm²) y no la caída de tensión, que con 6 mm² es holgada en todos los pisos.',
      'Desde la barra primaria cuelgan tres ramas, una por fase, cada una con su diferencial de 30 mA / 30 ms: R (C1, C2, C3: 6 100 VA), S (C4, C5, C6: 6 200 VA) y T (C7, la carga única, monofásica de 6 000 VA = 27,27 A: térmica 2x32A y cable 2x6 mm²). Las tres fases quedan equilibradas.',
      `Con el circuito, la caída total es ${check.circuits.map(item => `${item.circuit.tag} ${fmtPct(item.totalPct)} %`).join(', ')} (máx. 3 % en iluminación, 5 % en el resto).`,
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Servicios generales (bombas, ascensores, áreas comunes)             */
/* ------------------------------------------------------------------ */

const RCD_SG = (tag: string, poles: 2 | 4, ratingA: number): Rcd => ({ tag, poles, ratingA, mA: RCD_MA, type: 'A', model: poles === 2 ? 'ABB F202' : 'ABB F204' })
const sg = (tag: string, name: string, kind: CircuitKind, phases: readonly Phase[], poles: 2 | 3 | 4, ratingA: number, curve: 'C' | 'D', cableMm2: number, loadVA: number, bocas: number): Circuit =>
  ({ tag, name, kind, phases, poles, ratingA, curve, cableMm2, loadVA, bocas, breakingKA: 6, model: curve === 'D' ? 'A definir (curva D)' : poles === 2 ? 'ABB SH202' : 'ABB SH203' })
/** Cos φ estimado de los motores de servicios generales (Anexo V). */
const MOTOR_COS_PHI = 0.8
/** Motor trifásico: el plano da la potencia activa en W, y el circuito se calcula con la aparente (W / cos φ). */
const sgMotor = (tag: string, name: string, ratingA: number, curve: 'C' | 'D', cableMm2: number, watts: number): Circuit =>
  ({ ...sg(tag, name, 'motor', ALL, 3, ratingA, curve, cableMm2, watts / MOTOR_COS_PHI, 1), activeW: watts })
const ALL: readonly Phase[] = ['R', 'S', 'T']

/**
 * Servicios generales: el tablero y sus 16 circuitos, del unifilar de servicios generales (planos/servicios-generales.pdf, potencias en W; la
 * bomba de agua, 4 000 W) más el banco de capacitores (C16, 7,5 kVAr, que se agrega al plano). Los aparatos son ABB: térmica general SH204 C63,
 * térmicas de salida SH202 y SH203 de 6 kA y diferenciales F202 A y F204 A de 30 mA, tipo A (catálogo ABB). Cada rama de la barra primaria tiene su
 * diferencial: uno para cada ascensor (4x40A), uno para la bomba y el banco de capacitores (4x40A) y uno de 2x63A para cada fase (R, S y T) con la
 * iluminación y los tomas.
 */
export const servicesBoard: BoardSpec = {
  id: 'servicios-generales',
  tag: 'TSSG',
  title: 'Servicios generales (TSSG)',
  subtitle: 'ascensores, bombeo, iluminación y tomas comunes · medidor trifásico propio en la sala de medidores (PB)',
  supply: 'trifásica 380/220 V',
  feeder: '3x25/16 mm² + PE=1x16 mm² (bandeja perforada)',
  feederMm2: 25,
  boxed: true,
  industrial: {
    rows: [
      { label: 'Cabecera', polesTotal: 22, groups: [{ caption: 'Principal y medición', items: [
        { code: 'QG', ref: 'main', poles: 4, kind: 'main' }, { code: 'F1', poles: 1, kind: 'fuse' }, { code: 'F2', poles: 1, kind: 'fuse' }, { code: 'F3', poles: 1, kind: 'fuse' }, { code: 'MA1', poles: 3, kind: 'meter' },
      ] }] },
      { label: 'Fila 1 · 22 polos', polesTotal: 22, groups: [
        { caption: 'FASE R', items: [{ code: 'D1', ref: 'ID-3', poles: 2, kind: 'rcd' }, { code: 'Q1', ref: 'C3', poles: 2, kind: 'breaker' }, { code: 'Q2', ref: 'C4', poles: 2, kind: 'breaker' }, { code: 'Q3', ref: 'C5', poles: 2, kind: 'breaker' }, { code: 'Q4', ref: 'C6', poles: 2, kind: 'breaker' }] },
        { caption: 'FASE S', items: [{ code: 'D2', ref: 'ID-4', poles: 2, kind: 'rcd' }, { code: 'Q5', ref: 'C7', poles: 2, kind: 'breaker' }, { code: 'Q6', ref: 'C8', poles: 2, kind: 'breaker' }, { code: 'Q7', ref: 'C9', poles: 2, kind: 'breaker' }, { code: 'Q8', ref: 'C10', poles: 2, kind: 'breaker' }] },
      ] },
      { label: 'Fila 2 · 22 polos', polesTotal: 22, groups: [
        { caption: 'FASE T', items: [{ code: 'D3', ref: 'ID-5', poles: 2, kind: 'rcd' }, { code: 'Q9', ref: 'C11', poles: 2, kind: 'breaker' }, { code: 'Q10', ref: 'C12', poles: 2, kind: 'breaker' }, { code: 'Q11', ref: 'C13', poles: 2, kind: 'breaker' }, { code: 'Q12', ref: 'C14', poles: 2, kind: 'breaker' }] },
        { caption: 'BOMBA DE AGUA', items: [{ code: 'D4', ref: 'ID-6', poles: 4, kind: 'rcd' }, { code: 'Q16', ref: 'C15', poles: 4, kind: 'breaker' }] },
      ] },
      { label: 'Fila 3 · 22 polos', polesTotal: 22, groups: [
        { caption: 'ASCENSOR 1', items: [{ code: 'D5', ref: 'ID-1', poles: 4, kind: 'rcd' }, { code: 'Q13', ref: 'C1', poles: 4, kind: 'breaker' }] },
        { caption: 'ASCENSOR 2', items: [{ code: 'D6', ref: 'ID-2', poles: 4, kind: 'rcd' }, { code: 'Q14', ref: 'C2', poles: 4, kind: 'breaker' }] },
        { caption: 'CAPACITORES', items: [{ code: 'Q15', ref: 'C16', poles: 4, kind: 'breaker' }] },
      ] },
    ],
    extras: ['T1, T2 y T3: transformadores de corriente (TI) del medidor MA1, relación 100 A / 5 A = 20: el medidor recibe hasta 5 A y, con esa relación, toma el valor medido como la corriente real de la fase (5 A medidos equivalen a 100 A de fase)', 'Bornera de salida y barra de P.A.T. (③) en la parte superior'],
    legend: ['① Barras de Cu 15x5 mm - 8xØM5 c/aislador ITAL JB20R', '② Distribuidor 412125A (12 salidas)', '③ Barra de Cu 15x5 mm - 14xØM5 (P.A.T.), fija en cabezal'],
    notes: [
      'Gabinete industrial de dos cuerpos con puerta. En el frente, el cuerpo superior tiene 6 polos y 3 polos (MA1) en cabecera y tres filas de 22 polos; el cuerpo inferior, 4 polos y dos filas de 22 polos de reserva.',
      'Canales de cableado CK070-70, CK040-70 y CK030-70 entre las filas.',
      'Ancho de los aparatos: cada polo mide 18 mm hasta 63 A; por encima de 63 A el ancho es de 1,5 polos (27 mm).',
      'Polos por fila: el riel útil es de 400 mm, y 400 mm / 18 mm = 22 polos por fila.',
      'Paso vertical entre filas de térmicas (ITM): 180 mm, medidos del borde superior de un ITM al borde superior del ITM de la fila siguiente. Incluye la altura del aparato más el margen para el cableado, no es el espacio libre entre filas.',
      'El esquema de montaje rotula Q1 tanto al interruptor principal como al primero de la fila 1 (aquí el principal es QG), y Q8 al último de la fila 2, que por la numeración (Q1 a Q15) sería el Q16. Los bloques de los ascensores, la bomba y los capacitores ocupan 4 módulos, aunque el unifilar los dibuja tripolares.',
    ],
  },
  source: { from: 'De acometida EDENOR', cable: '1 Sx(3x25/16) mm²', tap: 'Toma de energía serv. auxiliares (3x100)A' },
  main: { poles: 4, ratingA: 63, curve: 'C', breakingKA: 6, model: 'ABB SH204' },
  models: { itm: 'ABB SH202', rcd: 'ABB F202' },
  modulesPerRow: 24,
  groups: [
    { rcd: RCD_SG('ID-1', 4, 40), circuits: [sgMotor('C1', 'Alimentación ascensor I', 32, 'D', 10, 5150)] },
    { rcd: RCD_SG('ID-2', 4, 40), circuits: [sgMotor('C2', 'Alimentación ascensor II', 32, 'D', 10, 5150)] },
    {
      rcd: RCD_SG('ID-3', 2, 63),
      circuits: [
        sg('C3', 'Luz de cabina ascensor I', 'lights', ['R'], 2, 10, 'C', 1.5, 82.5, 1),
        sg('C4', 'Luz de cabina ascensor II', 'lights', ['R'], 2, 10, 'C', 1.5, 82.5, 1),
        sg('C5', 'Iluminación hall de entrada', 'lights', ['R'], 2, 10, 'C', 1.5, 412.5, 5),
        sg('C6', 'Alimentación balizamiento', 'lights', ['R'], 2, 10, 'C', 1.5, 82.5, 1),
      ],
    },
    {
      rcd: RCD_SG('ID-4', 2, 63),
      circuits: [
        sg('C7', 'Ilum. incinerador, azotea y sala de máquinas', 'lights', ['S'], 2, 10, 'C', 1.5, 1237.5, 15),
        sg('C8', 'Iluminación escalera (PB al 11)', 'lights', ['S'], 2, 10, 'C', 1.5, 990, 12),
        sg('C9', 'Tomacorriente (TUG) portero eléctrico', 'outlets', ['S'], 2, 10, 'C', 2.5, 2200, 1),
        sg('C10', 'Iluminación farolas exteriores', 'lights', ['S'], 2, 16, 'C', 2.5, 247.5, 3),
      ],
    },
    {
      rcd: RCD_SG('ID-5', 2, 63),
      circuits: [
        sg('C11', 'Ilumi. palieres (PB al 11)', 'lights', ['T'], 2, 10, 'C', 1.5, 990, 12),
        sg('C12', 'Tomacorriente (TUG) video cable', 'outlets', ['T'], 2, 10, 'C', 2.5, 2200, 1),
        sg('C13', 'Tomacorriente (TUE) iluminación de emergencia', 'outlets', ['T'], 2, 16, 'C', 2.5, 2750, 1),
        sg('C14', 'Tomacorrientes (TUE) exteriores', 'outlets', ['T'], 2, 16, 'C', 2.5, 2750, 3),
      ],
    },
    {
      rcd: RCD_SG('ID-6', 4, 40),
      circuits: [
        sgMotor('C15', 'Alimentación bomba de agua', 16, 'C', 2.5, 4000),
        { ...sg('C16', 'Banco de capacitores', 'other', ALL, 3, 16, 'C', 2.5, 0, 1), loadVA: undefined, reactiveVAr: 7500, calcA: 11.4 },
      ],
    },
  ],
  notes: [
    'Acometida de EDENOR (1 Sx 3x25/16 mm²) a la toma de energía de servicios auxiliares (3x100)A, medidor trifásico propio y alimentador de 3x25/16 mm² (tres fases de 25 mm² y neutro de 16 mm²) + PE de 16 mm² (según indicó el docente), en bandeja perforada hasta la térmica general ABB SH204 4x63A curva C, 6 kA. Un cable tetrapolar 25/16 mm² en bandeja perforada admite 83 A (Prysmian, Sintenax Valio, método E): 56,8 A ≤ 63 A ≤ 83 A. En caño embutido admitiría 66 A, que también cubre la térmica de 63 A.',
    'De la barra primaria cuelgan seis ramas, cada una con su diferencial de 30 mA / 30 ms (ABB F202 A y F204 A, tipo A): uno por ascensor (4x40A), uno para la bomba de agua y el banco de capacitores (4x40A), y uno de 2x63A por cada fase (R, S y T) con la iluminación y los tomas comunes.',
    'Las térmicas de salida son ABB SH202 (bipolares) y SH203 (tripolares) de 6 kA: los ascensores (3x32A, 4x10 mm²), la bomba (3x16A, 4x2,5 mm²) y el banco de capacitores (3x16A, 4x2,5 mm²) son tripolares; los demás circuitos son bipolares de 10 o 16 A. El unifilar dibuja las térmicas de los ascensores en curva D, pero el catálogo ABB de la serie SH200 solo trae curva C.',
    'Las potencias por fase de los circuitos monofásicos quedan muy desparejas: R 660 W, S 4 675 W y T 8 690 W. Las potencias del plano están en W: ascensores 2 x 5 150 W y bomba de agua 4 000 W; el circuito se calcula con la potencia aparente (cos φ 0,8): 6 437,5 y 5 000 VA, 9,8 y 7,6 A.',
    'El banco de capacitores (C16, 7,5 kVAr en 3 pasos de 2,5 kVAr, Anexo V) no suma potencia activa a la demanda: corriente nominal 11,4 A y de diseño 15,4 A (1,35 · Ic), cable de 2,5 mm² (3 conductores cargados: 18 A) y térmica de 16 A curva C. El plano todavía no lo dibuja.',
    'Los tomacorrientes de uso general C9 y C12 llevan cable de 2,5 mm² (mínimo de la Tabla 770.11.I); el plano los dibuja con 1,5 mm². El dibujo agrega un dispositivo «Aut.» (ABB E232) en serie con C11 (iluminación de palieres). El esquema de montantes llama TGSER a este tablero.',
  ],
}

/* ------------------------------------------------------------------ */
/* Cálculos de tablero                                                 */
/* ------------------------------------------------------------------ */

export const boardCircuits = (board: BoardSpec) => board.groups.flatMap(group => group.circuits)
export const connectedVA = (board: BoardSpec) => boardCircuits(board).reduce((sum, item) => sum + (item.loadVA ?? 0), 0)
/** Módulos de 18 mm: general + diferenciales + circuitos (uno por polo). */
export const boardModules = (board: BoardSpec) =>
  board.main.poles + (board.mainRcd?.poles ?? 0) + board.groups.reduce((sum, group) => sum + (group.rcd?.poles ?? 0) + group.circuits.reduce((s, item) => s + item.poles, 0), 0)
/** Conductor de tierra de un circuito: el de la fase, con 2,5 mm² de mínimo. */
export const earthMm2 = (circuit: Circuit) => Math.max(2.5, circuit.cableMm2)
/** Caída total (alimentador + circuito) de un circuito del tablero, %, o undefined si el tablero no tiene su caída calculada. */
export const totalDropPct = (board: BoardSpec, circuit: Circuit) =>
  board.feederDropPct === undefined ? undefined : board.feederDropPct + circuitDropPct(circuit)
