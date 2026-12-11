import { describe, expect, it } from "vitest";
import { buyPlane, finalPay, jobPay, loadCareer, makeJobs, newCareer } from "@/game/career";
import { PLANES } from "@/game/aircraft";

const AP = [
  { x: 0, z: 0 },
  { x: 8000, z: 0 },
  { x: 0, z: 6000 },
  { x: -5000, z: -5000 },
];

describe("carreira", () => {
  it("começa com uma pequena avioneta e sem dinheiro", () => {
    const c = newCareer();
    expect(c).toMatchObject({ money: 0, owned: [0], plane: 0 });
    expect(PLANES[0]?.n).toBe("Cessna 172");
    const seats = PLANES.filter((p) => !p.gun && p.seats > 0).map((p) => p.seats);
    expect(Math.min(...seats)).toBe(PLANES[0]?.seats);
    expect(loadCareer(null, PLANES.length, 7)).toEqual(c);
    expect(loadCareer("lixo{", PLANES.length, 7)).toEqual(c);
  });

  it("os trabalhos dão dinheiro, cabem no avião e vão para outro aeroporto", () => {
    const jobs = makeJobs(0, AP, { seats: 3, cargo: 250 });
    expect(jobs).toHaveLength(4);
    for (const j of jobs) {
      expect(j.to).not.toBe(0);
      expect(j.pay).toBeGreaterThan(0);
      expect(j.amount).toBeLessThanOrEqual(j.type === "pax" ? 3 : 250);
      expect(j.amount).toBeGreaterThan(0);
    }
    expect(new Set(jobs.map((j) => j.type)).size).toBeGreaterThanOrEqual(1);
  });

  it("há trabalhos de passageiros e de mercadoria; um cargueiro só leva mercadoria", () => {
    const seq = [0, 0.1, 0.5, 0.9, 0.5, 0.1, 0.5, 0.9, 0.5];
    let i = 0;
    const jobs = makeJobs(0, AP, { seats: 100, cargo: 10000 }, () => seq[i++ % seq.length] ?? 0);
    expect(jobs.some((j) => j.type === "pax")).toBe(true);
    expect(jobs.some((j) => j.type === "cargo")).toBe(true);
    expect(makeJobs(0, AP, { seats: 0, cargo: 50000 }).every((j) => j.type === "cargo")).toBe(true);
  });

  it("mais carga e mais distância pagam mais", () => {
    expect(jobPay("pax", 100, 8)).toBeGreaterThan(jobPay("pax", 3, 8));
    expect(jobPay("pax", 3, 10)).toBeGreaterThan(jobPay("pax", 3, 5));
    expect(jobPay("cargo", 300, 8)).toBe(jobPay("pax", 3, 8));
  });

  it("aterragem suave dá bónus e acidentes tiram pagamento", () => {
    expect(finalPay(1000, 1, 0)).toBe(1250);
    expect(finalPay(1000, 2, 0)).toBe(1100);
    expect(finalPay(1000, 5, 0)).toBe(1000);
    expect(finalPay(1000, 5, 2)).toBe(600);
    expect(finalPay(1000, 5, 9)).toBe(0);
  });

  it("só se compra um avião com dinheiro suficiente", () => {
    const poor = { ...newCareer(), money: 100 };
    expect(buyPlane(poor, 1, 9000)).toBe(poor);
    const rich = buyPlane({ ...newCareer(), money: 10000 }, 1, 9000);
    expect(rich).toMatchObject({ money: 1000, owned: [0, 1], plane: 1 });
  });
});
