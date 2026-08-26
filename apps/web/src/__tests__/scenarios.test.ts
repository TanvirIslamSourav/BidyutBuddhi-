import { describe, it, expect } from "vitest";
import { runScenario, crisisPlan, CRISIS_STRATEGIES, DEFAULT_SCENARIO } from "@/lib/services/scenarios";

const baseline = { kwh: 12, bdt: 720, tariffBdt: 6.5 };

describe("scenarios", () => {
  it("runScenario returns expected fields", () => {
    const r = runScenario(baseline, DEFAULT_SCENARIO);
    expect(r).toHaveProperty("kwh");
    expect(r).toHaveProperty("bdt");
    expect(r).toHaveProperty("peakKwh");
    expect(r).toHaveProperty("savingKwh");
    expect(r).toHaveProperty("savingPct");
    expect(r).toHaveProperty("risk");
  });

  it("reduce AC usage drops kwh", () => {
    const r = runScenario(baseline, { ...DEFAULT_SCENARIO, acUsagePct: 50 });
    expect(r.kwh).toBeLessThan(baseline.kwh);
    expect(r.savingKwh).toBeGreaterThan(0);
  });

  it("temperature delta drives AC load change", () => {
    // The model: positive temperatureDeltaC ⇒ AC works harder.
    const warmer = runScenario(baseline, { ...DEFAULT_SCENARIO, temperatureDeltaC: 3 });
    const cooler = runScenario(baseline, { ...DEFAULT_SCENARIO, temperatureDeltaC: -3 });
    expect(warmer.kwh).toBeGreaterThan(baseline.kwh);
    expect(cooler.kwh).toBeLessThan(baseline.kwh);
  });

  it("crisis plan totals applied strategies", () => {
    const plan = crisisPlan(baseline, 15, ["shift_peak", "reduce_cooling", "lighting_led"]);
    expect(plan.applied.length).toBe(3);
    expect(plan.achievedPct).toBeGreaterThan(0);
  });

  it("CRISIS_STRATEGIES exposes bilingual labels", () => {
    expect(CRISIS_STRATEGIES.length).toBeGreaterThan(0);
    for (const s of CRISIS_STRATEGIES) {
      expect(s.label_bn).toBeTruthy();
      expect(s.label_en).toBeTruthy();
    }
  });
});