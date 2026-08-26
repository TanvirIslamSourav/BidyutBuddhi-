"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/cn";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: keyof React.JSX.IntrinsicElements;
}

export function Card({ className, ...rest }: CardProps) {
  return <div className={cn("card p-5", className)} {...rest} />;
}

interface StatCardProps {
  title: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "default" | "low" | "moderate" | "high";
  loading?: boolean;
}

export function StatCard({ title, value, hint, icon, tone = "default", loading }: StatCardProps) {
  const toneClasses =
    tone === "low" ? "border-energy-low/40" : tone === "moderate" ? "border-energy-moderate/40" : tone === "high" ? "border-energy-high/40" : "";
  return (
    <div className={cn("stat-card", toneClasses)}>
      <div className="flex items-center justify-between text-fg-muted">
        <span className="text-xs font-medium uppercase tracking-wide">{title}</span>
        {icon}
      </div>
      <div className="text-2xl font-semibold tabular-nums">{loading ? <span className="skeleton inline-block h-7 w-24" /> : value}</div>
      {hint ? <div className="text-xs text-fg-muted">{hint}</div> : null}
    </div>
  );
}

export function Section({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle ? <p className="text-sm text-fg-muted">{subtitle}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Chip({
  tone = "default",
  children,
  icon,
}: {
  tone?: "default" | "low" | "moderate" | "high" | "warning";
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    default: "bg-bg-subtle text-fg-muted",
    low: "bg-energy-low/15 text-energy-low",
    moderate: "bg-energy-moderate/15 text-energy-moderate",
    high: "bg-energy-high/15 text-energy-high",
    warning: "bg-brand-200/30 text-brand-700 dark:text-brand-200",
  };
  return <span className={cn("chip", tones[tone])}>{icon}{children}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-4 w-full", className)} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { messages } = useLocale();
  return (
    <div className="card flex flex-col items-center gap-3 p-6 text-center">
      <p className="text-sm text-fg-muted">{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="rounded-md border border-border px-3 py-1 text-sm hover:bg-bg-subtle">
          {messages.common.retry}
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
}: {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  message?: string;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 p-8 text-center text-sm text-fg-muted">
      {icon}
      {title ? <p className="font-medium text-fg">{title}</p> : null}
      {description ? <p>{description}</p> : null}
    </div>
  );
}