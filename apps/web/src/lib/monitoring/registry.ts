// Lightweight in-process metrics registry (Prometheus exposition compatible).
// Process is single-instance on Vercel; safe to keep state on globalThis.

export type MetricKind = "counter" | "gauge";

export interface MetricMeta {
  name: string;
  kind: MetricKind;
  help: string;
}

export interface Sample {
  value: number;
  labels: Record<string, string>;
}

interface MetricSeries {
  meta: MetricMeta;
  samples: Sample[];
}

const REGISTRY = new Map<string, MetricSeries>();

function register(meta: MetricMeta): MetricSeries {
  let s = REGISTRY.get(meta.name);
  if (!s) {
    s = { meta, samples: [] };
    REGISTRY.set(meta.name, s);
  }
  return s;
}

function labelsKey(labels: Record<string, string>): string {
  return Object.keys(labels)
    .sort()
    .map((k) => `${k}=${labels[k]}`)
    .join("|");
}

export function inc(name: string, help: string, labels: Record<string, string> = {}, by = 1): void {
  const s = register({ name, kind: "counter", help });
  const k = labelsKey(labels);
  const existing = s.samples.find((x) => labelsKey(x.labels) === k);
  if (existing) existing.value += by;
  else s.samples.push({ value: by, labels });
}

export function set(name: string, help: string, value: number, labels: Record<string, string> = {}): void {
  const s = register({ name, kind: "gauge", help });
  const k = labelsKey(labels);
  const existing = s.samples.find((x) => labelsKey(x.labels) === k);
  if (existing) existing.value = value;
  else s.samples.push({ value, labels });
}

function escapeLabelValue(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/"/g, '\\"');
}

function renderLabels(labels: Record<string, string>): string {
  const keys = Object.keys(labels);
  if (keys.length === 0) return "";
  const parts = keys
    .sort()
    .map((k) => `${k}="${escapeLabelValue(String(labels[k] ?? ""))}"`)
    .join(",");
  return `{${parts}}`;
}

export function renderPrometheus(): string {
  const lines: string[] = [];
  for (const series of REGISTRY.values()) {
    lines.push(`# HELP ${series.meta.name} ${series.meta.help}`);
    lines.push(`# TYPE ${series.meta.name} ${series.meta.kind}`);
    for (const sample of series.samples) {
      lines.push(`${series.meta.name}${renderLabels(sample.labels)} ${sample.value}`);
    }
  }
  return lines.join("\n") + "\n";
}

export function resetForTests(): void {
  REGISTRY.clear();
}