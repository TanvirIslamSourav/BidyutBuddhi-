"use client";

import { useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { messages } = useLocale();
  return (
    <div className="flex min-h-dvh">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setOpen(true)} />
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">{children}</div>
        </main>
        <footer className="border-t border-border px-4 py-4 text-center text-xs text-fg-muted md:px-6">
          {messages.footer.copyright(new Date().getFullYear())}
        </footer>
      </div>
    </div>
  );
}