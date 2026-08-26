"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Beaker,
  FlaskConical,
  Gauge,
  Home,
  Lightbulb,
  LineChart,
  Settings as SettingsIcon,
  Sliders,
  X,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/cn";

const ITEMS = [
  { href: "/", key: "home", Icon: Home },
  { href: "/dashboard", key: "dashboard", Icon: Gauge },
  { href: "/consumption", key: "consumption", Icon: Activity },
  { href: "/forecast", key: "forecast", Icon: LineChart },
  { href: "/crisis", key: "crisis", Icon: AlertTriangle },
  { href: "/simulator", key: "simulator", Icon: Sliders },
  { href: "/recommendations", key: "recommendations", Icon: Lightbulb },
  { href: "/experiments", key: "experiments", Icon: FlaskConical },
  { href: "/settings", key: "settings", Icon: SettingsIcon },
] as const;

export function Sidebar({
  open,
  onClose,
  className,
}: {
  open: boolean;
  onClose: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const { messages } = useLocale();

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-card p-4 transition-transform md:static md:z-auto md:translate-x-0 md:w-60 md:flex-shrink-0",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          className,
        )}
        aria-label={messages.aria.primaryNav}
      >
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2" onClick={onClose}>
            <Beaker className="h-6 w-6 text-brand-400" aria-hidden />
            <span className="font-semibold tracking-tight">BidyutBuddhi</span>
          </Link>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-bg-subtle md:hidden" aria-label={messages.aria.closeNav}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex flex-col gap-1" role="navigation">
          {ITEMS.map(({ href, key, Icon }) => {
            const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
            const label = (messages.nav as Record<string, string>)[key] ?? key;
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  isActive ? "bg-brand-200/20 text-brand-700 dark:text-brand-200" : "text-fg-muted hover:bg-bg-subtle hover:text-fg",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}