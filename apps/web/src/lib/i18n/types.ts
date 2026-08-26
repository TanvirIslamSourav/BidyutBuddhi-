export type Locale = "bn" | "en";

export interface Messages {
  meta: { title: string; description: string };
  nav: {
    home: string;
    dashboard: string;
    consumption: string;
    forecast: string;
    crisis: string;
    simulator: string;
    recommendations: string;
    experiments: string;
    settings: string;
    language: string;
    theme: string;
  };
  landing: {
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    flow: { understand: string; measure: string; forecast: string; detect: string; simulate: string; optimize: string; save: string };
    featuresTitle: string;
    features: { title: string; desc: string }[];
  };
  dashboard: {
    title: string;
    subtitle: string;
    today: string;
    tomorrow: string;
    monthToDate: string;
    estimatedCost: string;
    peakWindow: string;
    savingPotential: string;
    crisisRisk: string;
    recentActivity: string;
    lastDays: string;
    forecastConfidence: string;
    noData: string;
    modelVersion: string;
    kwh: string;
    bdt: string;
    lastThirtyDays: string;
    peakShareHint: string;
    modelAlgo: string;
    modelVersionHint: (model: string, mae: string) => string;
  };
  consumption: {
    title: string;
    subtitle: string;
    daily: string;
    weekly: string;
    monthly: string;
    hourly: string;
    peakOff: string;
    category: string;
    weeksCount: (n: number) => string;
    monthsCount: (n: number) => string;
  };
  forecast: {
    title: string;
    subtitle: string;
    horizon: string;
    nextDay: string;
    nextWeek: string;
    band: string;
    metrics: string;
    bandHint: string;
    horizonDays: string;
    algorithmHint: string;
    metricLabel: string;
    metricValue: string;
  };
  crisis: {
    title: string;
    subtitle: string;
    targetReduction: string;
    requiredReduction: string;
    strategies: string;
    before: string;
    after: string;
    simulationBanner: string;
    apply: string;
    potentialPerDay: (kwh: string) => string;
  };
  simulator: {
    title: string;
    subtitle: string;
    temperature: string;
    acUsage: string;
    lighting: string;
    peakShift: string;
    workingHours: string;
    predicted: string;
    cost: string;
    peak: string;
    saving: string;
    risk: string;
    variables: string;
    comparison: string;
    baseline: string;
    scenario: string;
    potentialPerDay: (kwh: string) => string;
  };
  recommendations: {
    title: string;
    subtitle: string;
    severity: { info: string; warning: string; critical: string };
    why: string;
    estSavings: string;
    noRecs: string;
    empty: string;
    emptyDesc: string;
    household: (id: string) => string;
    perDay: string;
  };
  experiments: {
    title: string;
    subtitle: string;
    model: string;
    version: string;
    mae: string;
    rmse: string;
    mape: string;
    trained: string;
    runs: string;
    bestModel: string;
    headers: { model: string; mae: string; rmse: string; mape: string; notes: string };
    bestLabels: { mae: string; rmse: string; mape: string };
  };
  settings: {
    title: string;
    subtitle: string;
    language: string;
    currency: string;
    theme: string;
    crisisTarget: string;
    saved: string;
    languageDesc: string;
    themeDesc: string;
    about: string;
    aboutText: string;
    version: string;
  };
  status: { low: string; moderate: string; high: string; idle: string };
  units: { kwh: string; bdt: string; pct: string; h: string };
  common: { loading: string; error: string; retry: string; empty: string; simulation: string };
  theme: { dark: string; light: string; toggleToDark: string; toggleToLight: string };
  lang: { switchToEn: string; switchToBn: string };
  aria: {
    primaryNav: string;
    openNav: string;
    closeNav: string;
    selectHousehold: string;
  };
  footer: {
    copyright: (year: number) => string;
  };
  layout: {
    titleBnSubtitle: string;
  };
}

export type MessageKey = keyof Messages;