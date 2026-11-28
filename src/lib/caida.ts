/**
 * Caída de tensión como en la planilla (caida.xlsx), con funciones puras y parámetros editables:
 * ΔU = K · I · L · (R cos φ + X sen φ), K = 2 (monofásico) o √3 (trifásico), con L en km.
 * El alimentador (medidor → montante → TSUF) y cada circuito se verifican por separado y en suma.
 */
export type Supply = "mono" | "tri";
/** Cobre en cañería: corriente admisible (A), resistencia y reactancia (Ω/km). */
export type Conductor = { iadm: number; r: number; x: number };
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

const k = (supply: Supply) => (supply === "mono" ? 2 : Math.sqrt(3));
const volts = (supply: Supply, currentA: number, lengthM: number, c: Conductor, cosPhi: number) =>
  k(supply) * currentA * (lengthM / 1000) * (c.r * cosPhi + c.x * Math.sqrt(1 - cosPhi ** 2));
const pct = (supply: Supply, v: number) => (v / (supply === "mono" ? V_PHASE : V_LINE)) * 100;

export const feederLengthM = (p: Params, floor: number) => p.lh1M + floor * p.floorHeightM + p.lh2M;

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
  const dropV = volts(supply, p.designA, lengthM, cond, p.cosPhi);
  const feederPct = pct(supply, dropV);
  const results = circuits.map<CircuitResult>(circuit => {
    const cc = p.conductors[circuit.mm2];
    const s: Supply = circuit.threePhase ? "tri" : "mono";
    const own = pct(s, volts(s, circuit.currentA, circuit.lengthM, cc, p.cosPhi));
    const limit = circuit.lights ? p.limitLightsPct : p.limitOthersPct;
    const total = feederPct + own;
    const currentOk = circuit.currentA < cc.iadm;
    return { circuit, dropPct: own, totalPct: total, limit, ok: total < limit && currentOk, currentOk };
  });
  const worst = results.length ? results.reduce((a, b) => (b.totalPct - b.limit > a.totalPct - a.limit ? b : a)) : undefined;
  const currentOk = p.designA < cond.iadm;
  const feederOk = feederPct < p.limitFeederPct;
  return { floor, mm2, lengthM, currentA: p.designA, iadm: cond.iadm, dropV, dropPct: feederPct, currentOk, feederOk, circuits: results, worst, ok: currentOk && feederOk && results.every(r => r.ok) };
}

/** La menor sección disponible (de 4 mm² en adelante) que verifica en ese piso; si ninguna, la mayor. */
export function minimumSection(p: Params, supply: Supply, floor: number, circuits: readonly CircuitIn[]): number {
  const sections = Object.keys(p.conductors).map(Number).filter(s => s >= 4).sort((a, b) => a - b);
  return sections.find(s => computeFloor(p, supply, floor, s, circuits).ok) ?? sections.at(-1)!;
}

/** Parámetros de la planilla `caida.xlsx` (10 m al montante; 4 m al TSUF en monofásico y 8 m en trifásico; R y X de sus tablas). */
export const SHEET_CONDUCTORS: Record<number, Conductor> = {
  1.5: { iadm: 13, r: 14.8, x: 0.2 },
  2.5: { iadm: 21, r: 8.87, x: 0.19 },
  4: { iadm: 28, r: 5.92, x: 0.189 },
  6: { iadm: 36, r: 3.95, x: 0.18 },
  10: { iadm: 50, r: 2.29, x: 0.179 },
  16: { iadm: 66, r: 1.45, x: 0.162 },
  25: { iadm: 88, r: 0.933, x: 0.154 },
};
