"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export interface HouseholdOption {
  id: string;
  name: string;
  type: string;
}

export function HouseholdSelector({
  households,
  initial,
  onSelect,
  className,
}: {
  households: HouseholdOption[];
  initial: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const [value, setValue] = useState(initial);
  const { messages } = useLocale();
  useEffect(() => setValue(initial), [initial]);

  return (
    <label className={cn("relative inline-flex items-center gap-1 text-sm", className)}>
      <span className="sr-only">{messages.aria.selectHousehold}</span>
      <select
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onSelect?.(e.target.value);
        }}
        className="appearance-none rounded-md border border-border bg-bg-subtle pl-3 pr-8 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        {households.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-fg-muted" aria-hidden />
    </label>
  );
}