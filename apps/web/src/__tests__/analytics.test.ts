import { describe, it, expect } from "vitest";
import {
  dailyTotals,
  weeklyTotals,
  monthlyTotals,
  hourlyAverage,
  peakWindowFromHourly,
  peakStatus,
  applyTariff,
} from "@/lib/services/analytics";
import type { ReadingRow } from "@/lib/db/client";

function row(ts: string, kwh: number): ReadingRow {
  return {
    ts,
    household_id: 1,
    kwh,
    temperature_c: null,
    humidity: null,
    appliance_load: null,
    is_holiday: 0,
    source: null,
  };
}

const readings: ReadingRow[] = [
  row("2024-01-01T00:00:00Z", 0.3),
  row("2024-01-01T01:00:00Z", 0.4),
  row("2024-01-02T00:00:00Z", 0.5),
  row("2024-01-02T20:00:00Z", 1.2), // peak
  row("2024-01-03T00:00:00Z", 0.6),
];

describe("analytics", () => {
  it("dailyTotals sums by date", () => {
    const out = dailyTotals(readings);
    expect(out).toHaveLength(3);
    expect(out[0].kwh).toBeCloseTo(0.7, 5);
    expect(out[1].kwh).toBeCloseTo(1.7, 5);
  });

  it("weeklyTotals groups by ISO week", () => {
    const out = weeklyTotals(readings);
    expect(out.length).toBeGreaterThan(0);
    expect(out[0].kwh).toBeGreaterThan(0);
  });

  it("monthlyTotals groups by YYYY-MM", () => {
    const out = monthlyTotals(readings);
    expect(out[0].month).toBe("2024-01");
    expect(out[0].kwh).toBeCloseTo(3.0, 5);
  });

  it("hourlyAverage returns 24-hour profile", () => {
    const out = hourlyAverage(readings);
    expect(out).toHaveLength(24);
    expect(out[0].hour).toBe(0);
  });

  it("peakWindowFromHourly finds hottest hour", () => {
    const profile = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      kwh: h === 20 ? 1.2 : h === 21 ? 1.0 : h === 22 ? 0.9 : 0.4,
    }));
    const win = peakWindowFromHourly(profile);
    expect(win?.hour).toBe(20);
  });

  it("peakStatus returns null when not enough data", () => {
    expect(peakStatus(readings, new Date("2024-01-05T00:00:00Z"))).toBeNull();
  });

  it("applyTariff multiplies kwh by tariff", () => {
    const daily = dailyTotals(readings);
    const priced = applyTariff(daily, 6.5);
    for (const d of priced) {
      expect(d.bdt).toBeCloseTo(d.kwh * 6.5, 5);
    }
  });
});