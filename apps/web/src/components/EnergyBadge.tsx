import { AlertTriangle, ArrowDown, ArrowUp, CircleDot } from "lucide-react";
import { useT } from "@/lib/i18n/LocaleProvider";
import type { PeakStatus as PeakStatusT } from "@/lib/services/analytics";
import { cn } from "@/lib/cn";

interface EnergyBadgeProps {
  status: PeakStatusT | null;
  className?: string;
}

export function EnergyBadge({ status, className }: EnergyBadgeProps) {
  const m = useT();
  if (!status) {
    return (
      <span
        role="status"
        aria-live="polite"
        aria-label={m.status.idle}
        className={cn("chip bg-bg-subtle text-fg-muted", className)}
      >
        <CircleDot className="h-3 w-3" aria-hidden />
        {m.status.idle}
      </span>
    );
  }
  const meta = {
    low: { tone: "low" as const, icon: ArrowDown, label: m.status.low },
    moderate: { tone: "moderate" as const, icon: AlertTriangle, label: m.status.moderate },
    high: { tone: "high" as const, icon: ArrowUp, label: m.status.high },
  }[status.status];
  const Icon = meta.icon;
  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={`${meta.label}, ${status.currentKwh.toFixed(2)} ${m.units.kwh}`}
      className={cn(
        "chip",
        meta.tone === "low" && "bg-energy-low/15 text-energy-low",
        meta.tone === "moderate" && "bg-energy-moderate/15 text-energy-moderate",
        meta.tone === "high" && "bg-energy-high/15 text-energy-high",
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {meta.label}
    </span>
  );
}