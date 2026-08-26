"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { formatKwh, formatNumber, formatShortDate } from "@/lib/services/format";

interface SeriesPoint {
  label: string;
  value: number;
  value2?: number;
}

interface AreaSeriesProps {
  data: SeriesPoint[];
  height?: number;
  color?: string;
  valueLabel?: string;
}

export function AreaSeries({ data, height = 220, color = "#f59e0b", valueLabel = "kWh" }: AreaSeriesProps) {
  const { locale } = useLocale();
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="bb-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,127,127,0.15)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" />
          <YAxis tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" />
          <Tooltip
            contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => [`${formatNumber(v, locale, { maximumFractionDigits: 2 })} ${valueLabel}`, valueLabel]}
            labelFormatter={(label) => label}
          />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill="url(#bb-grad)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyTrend({ data }: { data: { date: string; kwh: number }[] }) {
  const { locale } = useLocale();
  const series = data.map((d) => ({ label: formatShortDate(d.date, locale), value: d.kwh }));
  return <AreaSeries data={series} valueLabel={locale === "bn" ? "kWh" : "kWh"} />;
}

export function HourlyBars({ data }: { data: { hour: number; kwh: number }[] }) {
  const { locale, messages } = useLocale();
  const series = data.map((h) => ({ label: `${h.hour}`, value: h.kwh }));
  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer>
        <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,127,127,0.15)" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="rgba(127,127,127,0.6)" />
          <YAxis tick={{ fontSize: 10 }} stroke="rgba(127,127,127,0.6)" />
          <Tooltip
            contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => [formatKwh(v, locale), ""]}
            labelFormatter={(l) => `${messages.units.h === "ঘণ্টা" ? "ঘণ্টা" : "Hour"} ${l}`}
          />
          <Bar dataKey="value" fill="#fbbf24" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ForecastChart({ data }: { data: { label: string; value: number; value2?: number }[] }) {
  const { locale } = useLocale();
  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,127,127,0.15)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" />
          <YAxis tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" />
          <Tooltip
            contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => formatKwh(v, locale)}
          />
          <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} dot={false} />
          {data.some((d) => d.value2 !== undefined) ? (
            <Line type="monotone" dataKey="value2" stroke="#10b981" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PeakOffChart({ peak, offPeak }: { peak: number[]; offPeak: number[] }) {
  const { locale } = useLocale();
  const data = new Array(24).fill(0).map((_, hour) => ({
    label: hour.toString(),
    value: peak[hour] ?? 0,
    value2: offPeak[hour] ?? 0,
  }));
  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,127,127,0.15)" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="rgba(127,127,127,0.6)" />
          <YAxis tick={{ fontSize: 10 }} stroke="rgba(127,127,127,0.6)" />
          <Tooltip
            contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number, n: string) => [formatKwh(v, locale), n === "value" ? "Peak" : "Off-peak"]}
          />
          <Bar dataKey="value" fill="#ef4444" radius={[3, 3, 0, 0]} />
          <Bar dataKey="value2" fill="#10b981" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBars({ data }: { data: { category: string; kwh: number }[] }) {
  const { locale } = useLocale();
  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,127,127,0.15)" />
          <XAxis type="number" tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" />
          <YAxis dataKey="category" type="category" tick={{ fontSize: 11 }} stroke="rgba(127,127,127,0.6)" width={80} />
          <Tooltip
            contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--border))", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => formatKwh(v, locale)}
          />
          <Bar dataKey="kwh" fill="#fbbf24" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}