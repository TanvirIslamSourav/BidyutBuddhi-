import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getT } from "@/lib/i18n/getT";

export default async function HomePage() {
  const { t } = await getT();
  const steps = t.landing.flow;
  const flowKeys = ["understand", "measure", "forecast", "detect", "simulate", "optimize", "save"] as const;

  return (
    <>
      <section className="card flex flex-col gap-4 p-6 md:p-10">
        <p className="text-sm uppercase tracking-wide text-brand-500">BidyutBuddhi</p>
        <h1 className="font-bengali text-3xl font-semibold leading-tight md:text-5xl">{t.landing.heroTitle}</h1>
        <p className="max-w-2xl text-base text-fg-muted md:text-lg">{t.landing.heroSubtitle}</p>
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-md bg-brand-400 px-4 py-2 text-sm font-medium text-black hover:bg-brand-300"
          >
            {t.landing.heroCta}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ol className="mt-6 flex flex-wrap gap-2 text-xs">
          {flowKeys.map((k, i) => (
            <li key={k} className="flex items-center gap-2">
              <span className="rounded-full bg-brand-200/20 px-2.5 py-1 font-medium text-brand-700 dark:text-brand-200">
                {steps[k]}
              </span>
              {i < flowKeys.length - 1 ? <ArrowRight className="h-3 w-3 text-fg-muted" aria-hidden /> : null}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{t.landing.featuresTitle}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.landing.features.map((f) => (
            <article key={f.title} className="card p-5">
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-fg-muted">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}