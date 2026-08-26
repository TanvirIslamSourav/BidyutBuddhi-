/**
 * Scenario + crisis simulation service.
 *
 * Pure functions; same input → same output. Used by /crisis and /simulator.
 * No I/O so they can be unit-tested without the database.
 */
export interface Baseline {
  kwh: number; // baseline daily kwh
  bdt: number; // baseline daily BDT
  tariffBdt: number;
}

export interface ScenarioDelta {
  temperatureDeltaC: number; // -5..+5
  acUsagePct: number; // 0..200 (% of baseline AC)
  lightingPct: number; // 0..200
  peakShiftPct: number; // 0..100 (% of flexible load moved off-peak)
  workingHoursDelta: number; // -8..+8
}

export const DEFAULT_SCENARIO: ScenarioDelta = {
  temperatureDeltaC: 0,
  acUsagePct: 100,
  lightingPct: 100,
  peakShiftPct: 0,
  workingHoursDelta: 0,
};

// Approximate elasticities — pure constants, easy to inspect in tests.
const AC_TEMP_COEFF = 0.04; // per °C, applied to AC share
const AC_BASE_SHARE = 0.45; // 45% of household daily kwh is AC in baseline
const LIGHTING_BASE_SHARE = 0.18;
const PEAK_BASE_SHARE = 0.30; // share of flexible loads
const WORK_HOUR_COEFF = 0.015; // per hour change

export interface ScenarioResult {
  kwh: number;
  bdt: number;
  peakKwh: number;
  savingKwh: number;
  savingPct: number;
  risk: "low" | "moderate" | "high";
}

export function runScenario(baseline: Baseline, delta: ScenarioDelta): ScenarioResult {
  const { kwh, bdt, tariffBdt } = baseline;
  const baseAcKwh = kwh * AC_BASE_SHARE;
  const baseLightKwh = kwh * LIGHTING_BASE_SHARE;
  const basePeakKwh = kwh * PEAK_BASE_SHARE;

  const acAdjust =
    (delta.acUsagePct / 100 - 1) * baseAcKwh + // direct AC usage change
    delta.temperatureDeltaC * AC_TEMP_COEFF * baseAcKwh; // weather coupling
  const lightingAdjust = (delta.lightingPct / 100 - 1) * baseLightKwh;
  const peakAdjust = -(delta.peakShiftPct / 100) * basePeakKwh; // shift reduces peak-hour use
  const workingAdjust = delta.workingHoursDelta * WORK_HOUR_COEFF * kwh;

  const totalKwh = Math.max(0, kwh + acAdjust + lightingAdjust + peakAdjust + workingAdjust);
  const savingKwh = kwh - totalKwh;
  const savingPct = (savingKwh / Math.max(kwh, 1e-9)) * 100;
  const peakKwh = Math.max(0, basePeakKwh + peakAdjust * 0.5);

  // Risk rises if total kwh is higher than baseline OR extreme delta applied.
  const ratio = totalKwh / Math.max(kwh, 1e-9);
  const extremeDelta =
    Math.abs(delta.temperatureDeltaC) > 4 ||
    delta.acUsagePct > 150 ||
    delta.peakShiftPct > 80 ||
    Math.abs(delta.workingHoursDelta) > 6;
  let risk: ScenarioResult["risk"];
  if (ratio > 1.1 || extremeDelta) risk = "high";
  else if (ratio > 0.95) risk = "moderate";
  else risk = "low";

  return {
    kwh: totalKwh,
    bdt: totalKwh * tariffBdt,
    peakKwh,
    savingKwh,
    savingPct,
    risk,
  };
}

export interface CrisisStrategy {
  id: string;
  label_en: string;
  label_bn: string;
  kwhShare: number; // share of baseline daily kwh reduced if applied
  description_en: string;
  description_bn: string;
}

export const CRISIS_STRATEGIES: CrisisStrategy[] = [
  {
    id: "shift_peak",
    label_en: "Shift flexible loads off-peak",
    label_bn: "নমনীয় কাজ পিকের বাইরে সরান",
    kwhShare: 0.12,
    description_en: "Move laundry, cooking and ironing outside 6–10 PM.",
    description_bn: "৬–১০টার বাইরে লন্ড্রি, রান্না ও ইস্ত্রি করুন।",
  },
  {
    id: "reduce_cooling",
    label_en: "Reduce cooling load",
    label_bn: "কুলিং কমান",
    kwhShare: 0.18,
    description_en: "Raise AC by 1 °C and use fans during the day.",
    description_bn: "এসি ১ ডিগ্রি বাড়ান এবং দিনে ফ্যান ব্যবহার করুন।",
  },
  {
    id: "lighting_led",
    label_en: "Switch to LED & turn off unused lights",
    label_bn: "এলইডি ব্যবহার ও অপ্রয়োজনীয় আলো বন্ধ",
    kwhShare: 0.06,
    description_en: "Replace incandescent with LED; switch off empty rooms.",
    description_bn: "ইনক্যান্ডেসেন্টের জায়গায় এলইডি লাগান; খালি ঘরের আলো বন্ধ রাখুন।",
  },
  {
    id: "peak_habit",
    label_en: "Avoid heavy loads during 6–10 PM",
    label_bn: "৬–১০টায় ভারী লোড এড়ান",
    kwhShare: 0.09,
    description_en: "Run washing machines, irons and water heaters earlier or later.",
    description_bn: "ওয়াশিং মেশিন, ইস্ত্রি ও হিটার আগে বা পরে চালান।",
  },
  {
    id: "smart_plug",
    label_en: "Use timers / smart plugs on standby loads",
    label_bn: "স্ট্যান্ডবাই লোডে টাইমার / স্মার্ট প্লাগ",
    kwhShare: 0.04,
    description_en: "Cut phantom load from TVs, decoders and chargers.",
    description_bn: "টিভি, ডিকোডার ও চার্জারের ফ্যান্টম লোড কাটুন।",
  },
];

export interface CrisisPlan {
  baselineKwh: number;
  baselineBdt: number;
  targetPct: number;
  targetKwh: number;
  requiredKwh: number;
  strategies: CrisisStrategy[];
  applied: { strategy: CrisisStrategy; kwh: number; bdt: number }[];
  afterKwh: number;
  afterBdt: number;
  achievedPct: number;
}

export function crisisPlan(baseline: Baseline, targetPct: number, appliedIds: string[]): CrisisPlan {
  const target = baseline.kwh * (1 - targetPct / 100);
  const requiredKwh = Math.max(0, baseline.kwh - target);
  const strategies = CRISIS_STRATEGIES.filter((s) => appliedIds.includes(s.id));

  let remainingKwh = requiredKwh;
  const applied = strategies.map((s) => {
    const cap = baseline.kwh * s.kwhShare;
    const kwh = Math.min(cap, remainingKwh);
    remainingKwh = Math.max(0, remainingKwh - kwh);
    return { strategy: s, kwh, bdt: kwh * baseline.tariffBdt };
  });

  const afterKwh = Math.max(0, baseline.kwh - applied.reduce((s, a) => s + a.kwh, 0));
  const achievedPct = ((baseline.kwh - afterKwh) / Math.max(baseline.kwh, 1e-9)) * 100;

  return {
    baselineKwh: baseline.kwh,
    baselineBdt: baseline.bdt,
    targetPct,
    targetKwh: target,
    requiredKwh,
    strategies,
    applied,
    afterKwh,
    afterBdt: afterKwh * baseline.tariffBdt,
    achievedPct,
  };
}