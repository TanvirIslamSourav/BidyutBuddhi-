import { describe, it, expect } from "vitest";
import { formatBdt, formatKwh, formatPct, formatHour, formatNumber } from "@/lib/services/format";

describe("format helpers", () => {
  it("formatBdt uses ৳ for bn", () => {
    expect(formatBdt(123.4, "bn")).toContain("৳");
    expect(formatBdt(123.4, "en")).toContain("৳");
  });
  it("formatKwh appends kWh", () => {
    expect(formatKwh(12.3, "en")).toMatch(/kWh/);
  });
  it("formatPct includes percent", () => {
    expect(formatPct(0.18, "en")).toContain("%");
  });
  it("formatHour converts bn digits", () => {
    const out = formatHour(20, "bn");
    expect(out).toMatch(/^[০-৯]+:00$/);
    expect(out).toContain("২০");
  });
  it("formatNumber handles bn digit conversion", () => {
    const out = formatNumber(1234, "bn");
    expect(out).toMatch(/[০-৯]/);
  });
});