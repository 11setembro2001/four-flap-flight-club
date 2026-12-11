/** Regras do modo carreira: trabalhos, pagamentos e compra de aviões. */

export type JobType = "pax" | "cargo";

export interface Job {
  type: JobType;
  /** Índice do aeroporto de destino. */
  to: number;
  /** Passageiros (pax) ou quilos (cargo). */
  amount: number;
  distKm: number;
  pay: number;
}

export interface Career {
  money: number;
  owned: number[];
  plane: number;
  /** Aeroporto onde o jogador está. */
  at: number;
  done: number;
}

export interface Capacity {
  seats: number;
  cargo: number;
}

/** A carreira começa sem dinheiro, com a avioneta (avião 0), no primeiro aeroporto. */
export function newCareer(): Career {
  return { money: 0, owned: [0], plane: 0, at: 0, done: 0 };
}

export function loadCareer(raw: string | null, planeCount: number, airportCount: number): Career {
  if (!raw) return newCareer();
  try {
    const d = JSON.parse(raw) as Partial<Career>;
    const owned = Array.isArray(d.owned)
      ? d.owned.filter((i) => Number.isInteger(i) && i >= 0 && i < planeCount)
      : [];
    if (!owned.includes(0)) owned.unshift(0);
    const plane = typeof d.plane === "number" && owned.includes(d.plane) ? d.plane : 0;
    const at =
      typeof d.at === "number" && Number.isInteger(d.at) && d.at >= 0 && d.at < airportCount
        ? d.at
        : 0;
    return {
      money: typeof d.money === "number" && d.money > 0 ? Math.floor(d.money) : 0,
      owned,
      plane,
      at,
      done: typeof d.done === "number" && d.done > 0 ? Math.floor(d.done) : 0,
    };
  } catch {
    return newCareer();
  }
}

/** Pagamento base: cresce com a distância e com a carga (100 kg valem um passageiro). */
export function jobPay(type: JobType, amount: number, distKm: number): number {
  const units = type === "pax" ? amount : amount / 100;
  return Math.round((300 + distKm * Math.pow(units, 0.75) * 60) / 10) * 10;
}

/**
 * Pagamento final: aterragem perfeita (<1,5 m/s) dá +25%, suave (<3 m/s) +10%;
 * cada acidente tira 20% do pagamento base.
 */
export function finalPay(base: number, landingSpeed: number, crashes: number): number {
  const bonus = landingSpeed < 1.5 ? 0.25 : landingSpeed < 3 ? 0.1 : 0;
  return Math.max(0, Math.round(base * (1 + bonus - 0.2 * crashes)));
}

export function makeJobs(
  from: number,
  airports: readonly { x: number; z: number }[],
  cap: Capacity,
  rnd: () => number = Math.random,
  count = 4,
): Job[] {
  const origin = airports[from];
  const others = airports.map((_, i) => i).filter((i) => i !== from);
  const types: JobType[] = [];
  if (cap.seats > 0) types.push("pax");
  if (cap.cargo > 0) types.push("cargo");
  if (!origin || others.length === 0 || types.length === 0) return [];
  const start = Math.floor(rnd() * others.length);
  const jobs: Job[] = [];
  for (let k = 0; k < count; k++) {
    const to = others[(start + k) % others.length];
    const type = types[Math.min(types.length - 1, Math.floor(rnd() * types.length))];
    const dest = to === undefined ? undefined : airports[to];
    if (to === undefined || !dest || !type) continue;
    const load = 0.5 + 0.5 * rnd();
    const amount =
      type === "pax"
        ? Math.max(1, Math.min(cap.seats, Math.round(cap.seats * load)))
        : Math.max(10, Math.min(cap.cargo, Math.round((cap.cargo * load) / 10) * 10));
    const distKm = Math.hypot(dest.x - origin.x, dest.z - origin.z) / 1000;
    jobs.push({ type, to, amount, distKm, pay: jobPay(type, amount, distKm) });
  }
  return jobs;
}

/** Compra um avião se houver dinheiro; devolve a carreira inalterada caso contrário. */
export function buyPlane(c: Career, plane: number, price: number): Career {
  if (c.owned.includes(plane) || c.money < price) return c;
  return { ...c, money: c.money - price, owned: [...c.owned, plane], plane };
}
