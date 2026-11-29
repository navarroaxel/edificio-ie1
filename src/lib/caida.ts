/**
 * Caída de tensión como en la planilla (caida.xlsx), con funciones puras y parámetros editables.
 * - Alimentador (medidor → montante → TSUF): ΔU = K · I · L · (R cos φ + X sen φ), K = 2 (monofásico) o 1,73 (trifásico), L en km.
 * - Circuitos de la UF: ΔU = GDC · I · L / 1000, con el gradiente de caída (GDC) del cable, en V/(A·km).
 * - Se verifica I < Iadm, la caída del alimentador, y la caída total (circuito + alimentador) contra el límite de cada circuito.
 */
export type Supply = "mono" | "tri";
/** Cobre en cañería (Guía Técnica Prysmian 2016). `iadm`: 2 conductores cargados + PE; `iadm3`: 3 conductores cargados + PE. R y X solo para los alimentadores. */
export type Conductor = { iadm: number; iadm3: number; gdc: number; r?: number; x?: number };
export type Params = {
  floors: number;
  floorHeightM: number;
  /** Medidor → montante, m. */
  lh1M: number;
  /** Montante → TSUF, m. */
  lh2M: number;
  cosPhi: number;
  /** Corriente de proyecto del alimentador, A. */
  designA: number;
  limitFeederPct: number;
  limitLightsPct: number;
  limitOthersPct: number;
  conductors: Record<number, Conductor>;
};
export type CircuitIn = { tag: string; name: string; lights: boolean; threePhase: boolean; currentA: number; lengthM: number; mm2: number };

export const V_PHASE = 220;
export const V_LINE = 380;
/** K de la planilla para el trifásico (≈ √3). */
export const K_TRI = 1.73;

const k = (supply: Supply) => (supply === "mono" ? 2 : K_TRI);
/** sen φ redondeado a 2 decimales, como la planilla (cos φ = 0,85 → sen φ = 0,53). */
const sinPhi = (cosPhi: number) => Math.round(Math.sqrt(1 - cosPhi ** 2) * 100) / 100;
const feederVolts = (supply: Supply, currentA: number, lengthM: number, c: Conductor, cosPhi: number) =>
  k(supply) * currentA * (lengthM / 1000) * ((c.r ?? 0) * cosPhi + (c.x ?? 0) * sinPhi(cosPhi));
const feederPct = (supply: Supply, v: number) => (v / (supply === "mono" ? V_PHASE : V_LINE)) * 100;

export const feederLengthM = (p: Params, floor: number) => p.lh1M + floor * p.floorHeightM + p.lh2M;
/** Corriente admisible del alimentador según el tipo de UF: monofásico, 2 conductores cargados; trifásico, 3. */
export const feederIadm = (c: Conductor, supply: Supply) => (supply === "tri" ? c.iadm3 : c.iadm);

export type CircuitResult = { circuit: CircuitIn; dropPct: number; totalPct: number; limit: number; ok: boolean; currentOk: boolean };
export type FloorResult = {
  floor: number;
  mm2: number;
  lengthM: number;
  currentA: number;
  iadm: number;
  dropV: number;
  dropPct: number;
  currentOk: boolean;
  feederOk: boolean;
  circuits: CircuitResult[];
  worst: CircuitResult | undefined;
  ok: boolean;
};

export function computeFloor(p: Params, supply: Supply, floor: number, mm2: number, circuits: readonly CircuitIn[]): FloorResult {
  const cond = p.conductors[mm2];
  const lengthM = feederLengthM(p, floor);
  const dropV = feederVolts(supply, p.designA, lengthM, cond, p.cosPhi);
  const fPct = feederPct(supply, dropV);
  const results = circuits.map<CircuitResult>(circuit => {
    const cc = p.conductors[circuit.mm2];
    const own = ((cc.gdc * circuit.currentA * (circuit.lengthM / 1000)) / V_PHASE) * 100;
    const limit = circuit.lights ? p.limitLightsPct : p.limitOthersPct;
    const total = fPct + own;
    const currentOk = circuit.currentA < feederIadm(cc, circuit.threePhase ? "tri" : "mono");
    return { circuit, dropPct: own, totalPct: total, limit, ok: total < limit && currentOk, currentOk };
  });
  const worst = results.length ? results.reduce((a, b) => (b.totalPct - b.limit > a.totalPct - a.limit ? b : a)) : undefined;
  const iadm = feederIadm(cond, supply);
  const currentOk = p.designA < iadm;
  const feederOk = fPct < p.limitFeederPct;
  return { floor, mm2, lengthM, currentA: p.designA, iadm, dropV, dropPct: fPct, currentOk, feederOk, circuits: results, worst, ok: currentOk && feederOk && results.every(r => r.ok) };
}

/** La menor sección disponible con R y X (4 mm² en adelante) que verifica en ese piso; si ninguna, la mayor. */
export function minimumSection(p: Params, supply: Supply, floor: number, circuits: readonly CircuitIn[]): number {
  const sections = Object.entries(p.conductors).filter(([, c]) => c.r !== undefined && c.x !== undefined).map(([s]) => Number(s)).sort((a, b) => a - b);
  return sections.find(s => computeFloor(p, supply, floor, s, circuits).ok) ?? sections.at(-1)!;
}
