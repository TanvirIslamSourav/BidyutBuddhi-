import { Settings as SettingsIcon } from "lucide-react";
import { getT } from "@/lib/i18n/getT";
import { Card, Section } from "@/components/ui";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { t } = await getT();

  return (
    <>
      <Section title={t.settings.title} subtitle={t.settings.subtitle} />

      <Card>
        <Section title={t.settings.language}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-fg-muted">{t.settings.languageDesc}</p>
            <LanguageSwitcher />
          </div>
        </Section>
      </Card>

      <Card>
        <Section title={t.settings.theme}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-fg-muted">{t.settings.themeDesc}</p>
            <ThemeToggle />
          </div>
        </Section>
      </Card>

      <Card>
        <Section title={t.settings.about}>
          <p className="text-sm text-fg-muted">{t.settings.aboutText}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
            <SettingsIcon className="h-4 w-4" aria-hidden />
            {t.settings.version}
          </div>
        </Section>
      </Card>
    </>
  );
}