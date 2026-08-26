/**
 * Analytics service — pure functions on ReadingRow[].
 *
 * No I/O, no React. Every public function returns a deterministic
 * derivation so we can unit-test in isolation and reason about state
 * transitions in the dashboard, simulator and crisis mode.
 */
import type { ReadingRow } from "@/lib/db/client";

export interface DailyTotal {
  date: string; // YYYY-MM-DD
  kwh: number;
  bdt: number;
}

export interface HourlyTotal {
  hour: number; // 0..23
  kwh: number;
}

export interface WeeklyTotal {
  weekStart: string; // YYYY-MM-DD
  kwh: number;
}

export interface MonthlyTotal {
  month: string; // YYYY-MM
  kwh: number;
}

export interface PeakWindow {
  hour: number;
  averageKwh: number;
  share: number; // 0..1
}

export interface PeakStatus {
  status: "low" | "moderate" | "high";
  currentKwh: number;
  medianKwh: number;
  ratio: number;
}

export interface DashboardSummary {
  today: { kwh: number; bdt: number };
  tomorrowForecast: { kwh: number; low: number; high: number };
  monthToDate: { kwh: number; bdt: number };
  estimatedCost30d: number;
  savingPotential: { kwh: number; bdt: number };
  crisisRisk: "low" | "moderate" | "high";
  peakWindow: PeakWindow | null;
  recent7: DailyTotal[];
  recentHourlyToday: HourlyTotal[];
  peakStatus: PeakStatus | null;
}

const MS_DAY = 86_400_000;

function parseTs(ts: string): Date {
  // DB stores naive ISO-ish strings; treat as local for display purposes.
  return new Date(ts.replace(" ", "T") + (ts.includes("Z") ? "" : "Z"));
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function isoMonth(d: Date): string {
  return d.toISOString().slice(0, 7);
}

function startOfWeek(d: Date): Date {
  const out = new Date(d);
  const day = (out.getUTCDay() + 6) % 7; // Mon=0
  out.setUTCDate(out.getUTCDate() - day);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

export function dailyTotals(rows: ReadingRow[]): DailyTotal[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const d = isoDate(parseTs(r.ts));
    map.set(d, (map.get(d) ?? 0) + r.kwh);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, kwh]) => ({ date, kwh, bdt: kwh * 0 })); // bdt filled in by caller
}

export function weeklyTotals(rows: ReadingRow[]): WeeklyTotal[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const ws = isoDate(startOfWeek(parseTs(r.ts)));
    map.set(ws, (map.get(ws) ?? 0) + r.kwh);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([weekStart, kwh]) => ({ weekStart, kwh }));
}

export function monthlyTotals(rows: ReadingRow[]): MonthlyTotal[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const m = isoMonth(parseTs(r.ts));
    map.set(m, (map.get(m) ?? 0) + r.kwh);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([month, kwh]) => ({ month, kwh }));
}

export function hourlyAverage(rows: ReadingRow[]): HourlyTotal[] {
  const sums: { sum: number; n: number }[] = Array.from({ length: 24 }, () => ({ sum: 0, n: 0 }));
  for (const r of rows) {
    const h = parseTs(r.ts).getUTCHours();
    sums[h].sum += r.kwh;
    sums[h].n += 1;
  }
  return sums.map((s, hour) => ({ hour, kwh: s.n > 0 ? s.sum / s.n : 0 }));
}

export function peakWindowFromHourly(hourly: HourlyTotal[]): PeakWindow | null {
  const nonzero = hourly.filter((h) => h.kwh > 0);
  if (!nonzero.length) return null;
  const total = nonzero.reduce((s, h) => s + h.kwh, 0);
  const best = nonzero.reduce((a, b) => (b.kwh > a.kwh ? b : a));
  return {
    hour: best.hour,
    averageKwh: best.kwh,
    share: best.kwh / Math.max(total, 1e-9),
  };
}

export function peakStatus(rows: ReadingRow[], now: Date = new Date()): PeakStatus | null {
  if (rows.length < 24 * 7) return null;
  const cutoff = now.getTime() - 30 * MS_DAY;
  const recent = rows.filter((r) => parseTs(r.ts).getTime() >= cutoff);
  if (!recent.length) return null;

  const hourBuckets = new Map<number, number[]>();
  for (const r of recent) {
    const h = parseTs(r.ts).getUTCHours();
    if (!hourBuckets.has(h)) hourBuckets.set(h, []);
    hourBuckets.get(h)!.push(r.kwh);
  }

  const medians = new Map<number, number>();
  for (const [h, arr] of hourBuckets) {
    const sorted = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medians.set(h, sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
  }

  const currentHour = now.getUTCHours();
  const median = medians.get(currentHour);
  if (median === undefined || median <= 0) return null;

  // current kwh in the most recent reading for this hour
  const sameHour = recent.filter((r) => parseTs(r.ts).getUTCHours() === currentHour);
  if (!sameHour.length) return null;
  const currentKwh = sameHour[sameHour.length - 1].kwh;
  const ratio = currentKwh / median;
  const status: PeakStatus["status"] = ratio < 0.8 ? "low" : ratio <= 1.2 ? "moderate" : "high";
  return { status, currentKwh, medianKwh: median, ratio };
}

export interface DashboardSummaryInput {
  readings: ReadingRow[];
  tariffBdt: number;
  savingRate?: number; // 0..1 — how much of the recent average could be saved
  crisisTargetPct: number;
}

export function dashboardSummary(input: DashboardSummaryInput): DashboardSummary {
  const { readings, tariffBdt, crisisTargetPct } = input;
  const savingRate = input.savingRate ?? 0.12;

  const sorted = readings.slice().sort((a, b) => (a.ts < b.ts ? -1 : 1));
  if (!sorted.length) {
    return {
      today: { kwh: 0, bdt: 0 },
      tomorrowForecast: { kwh: 0, low: 0, high: 0 },
      monthToDate: { kwh: 0, bdt: 0 },
      estimatedCost30d: 0,
      savingPotential: { kwh: 0, bdt: 0 },
      crisisRisk: "low",
      peakWindow: null,
      recent7: [],
      recentHourlyToday: [],
      peakStatus: null,
    };
  }

  const lastTs = parseTs(sorted[sorted.length - 1].ts);
  const today = isoDate(lastTs);
  const yesterday = isoDate(new Date(lastTs.getTime() - MS_DAY));

  const todayRows = sorted.filter((r) => isoDate(parseTs(r.ts)) === today);
  const yesterdayRows = sorted.filter((r) => isoDate(parseTs(r.ts)) === yesterday);
  const todayKwh = todayRows.reduce((s, r) => s + r.kwh, 0);
  const yesterdayKwh = yesterdayRows.reduce((s, r) => s + r.kwh, 0);

  const monthly = monthlyTotals(sorted);
  const currentMonth = isoMonth(lastTs);
  const monthKwh = monthly.find((m) => m.month === currentMonth)?.kwh ?? todayKwh;

  const daily = dailyTotals(sorted).slice(-7);
  const hourly = hourlyAverage(yesterdayRows.length ? yesterdayRows : sorted);
  const peakWindow = peakWindowFromHourly(hourly);

  // Tomorrow forecast: seasonal-naive fallback (yesterday as proxy) ± 12% band.
  const base = yesterdayKwh || todayKwh;
  const forecast = base;
  const low = forecast * 0.88;
  const high = forecast * 1.12;

  // 30-day cost: rolling avg * 30 * tariff
  const recent30 = sorted.slice(-24 * 30);
  const avgDailyKwh =
    recent30.length / 24 > 0 ? recent30.reduce((s, r) => s + r.kwh, 0) / (recent30.length / 24) : todayKwh;
  const estimatedCost30d = avgDailyKwh * 30 * tariffBdt;
  const savingKwh = avgDailyKwh * 30 * savingRate;
  const savingBdt = savingKwh * tariffBdt;

  // Crisis risk: high when forecast vs 30-day mean ratio is large.
  const ratio = forecast / Math.max(avgDailyKwh, 1e-9);
  const crisisRisk: DashboardSummary["crisisRisk"] = ratio > 1.15 ? "high" : ratio > 1.0 ? "moderate" : "low";

  const peakStatusValue = peakStatus(sorted, lastTs);

  const hourlyToday = new Array(24).fill(0).map((_, h) => {
    const match = todayRows.find((r) => parseTs(r.ts).getUTCHours() === h);
    return { hour: h, kwh: match?.kwh ?? 0 };
  });

  void crisisTargetPct; // reserved for future crisis-aware savings

  return {
    today: { kwh: todayKwh, bdt: todayKwh * tariffBdt },
    tomorrowForecast: { kwh: forecast, low, high },
    monthToDate: { kwh: monthKwh, bdt: monthKwh * tariffBdt },
    estimatedCost30d,
    savingPotential: { kwh: savingKwh, bdt: savingBdt },
    crisisRisk,
    peakWindow,
    recent7: daily,
    recentHourlyToday: hourlyToday,
    peakStatus: peakStatusValue,
  };
}

export function applyTariff(daily: DailyTotal[], tariffBdt: number): DailyTotal[] {
  return daily.map((d) => ({ ...d, bdt: d.kwh * tariffBdt }));
}