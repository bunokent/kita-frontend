import { Link } from "react-router";
import { FileText, Receipt, Sprout } from "lucide-react";
import { KitaLogo } from "../components/KitaLogo";
import {
  SCHOOL_ADDRESS,
  SCHOOL_NAME,
  SCHOOL_PHONE,
} from "../components/PrintHeader";

const LEDGER_FEATURES = [
  {
    icon: Receipt,
    title: "Record every peso",
    copy: "Vegetable sales, other income and expenses stay in one school-year ledger.",
  },
  {
    icon: Sprout,
    title: "Follow each planting",
    copy: "Track each plot from planted to growing, harvesting, finished or failed — with a note whenever a crop fails.",
  },
  {
    icon: FileText,
    title: "Share the report",
    copy: "Print or download the summary, monthly income, sales by vegetable and planting status forms for your records.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-8">
        <Link to="/welcome" className="flex items-center gap-3" aria-label="KITA home">
          <KitaLogo size={42} />
          <div>
            <p className="font-display text-[1.35rem] font-bold leading-none tracking-tight">
              KITA
            </p>
            <p className="mt-1 text-[11px] font-medium text-ink-soft">
              Gulayan ng Paaralan
            </p>
          </div>
        </Link>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center justify-center rounded-control bg-pechay px-5 text-sm font-semibold text-white transition-colors hover:bg-pechay-dark"
        >
          Sign in
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-6 md:grid-cols-[1.06fr_0.94fr] md:gap-14 md:px-8 md:pb-24 md:pt-12">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <img
              src="/assets/pcpgmhs.jpg"
              alt="President Carlos P. Garcia Memorial High School seal"
              className="h-12 w-12 rounded-full object-cover ring-1 ring-rule"
            />
            <p className="max-w-[18rem] text-sm font-medium leading-snug text-ink-soft">
              {SCHOOL_NAME}
            </p>
          </div>

          <h1 className="mt-7 max-w-[12ch] font-display text-[clamp(2.8rem,7.2vw,5.4rem)] font-bold leading-[0.92] tracking-[-0.045em] text-ink">
            Every harvest,
            <span className="block text-pechay">accounted for.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[1.0625rem] leading-8 text-ink-soft">
            Keep vegetable sales, school income and expenses in one dependable
            record. Follow every planting and prepare school reports without
            starting over.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/login"
              className="inline-flex min-h-12 items-center justify-center rounded-control bg-pechay px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pechay-dark"
            >
              Open KITA
            </Link>
            <p className="text-sm text-ink-soft">Sign in to open the garden ledger.</p>
          </div>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[26px] bg-pechay-tint/85 sm:-inset-4"
          />
          <div className="relative rounded-sheet border border-rule bg-surface p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 border-b border-rule pb-4">
              <div className="flex items-center gap-2.5">
                <KitaLogo size={32} />
                <div>
                  <p className="text-xs text-ink-soft">S.Y. 2026–2027</p>
                  <p className="font-display text-[1.05rem] font-bold leading-tight">
                    Garden ledger
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                Sample page
              </span>
            </div>

            <div className="mt-5">
              <p className="text-[13px] font-medium text-ink-soft">Cash in bank</p>
              <p className="mt-1.5 whitespace-nowrap font-display text-[clamp(2.15rem,5vw,3.25rem)] font-bold leading-none tracking-[-0.03em] text-talong tabular-nums">
                ₱16,706.42
              </p>
            </div>

            <dl className="mt-6 border-y border-rule text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-rule py-3">
                <dt className="text-ink-soft">Income</dt>
                <dd className="font-medium tabular-nums text-pechay">₱27,330.00</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-ink-soft">Expenses</dt>
                <dd className="font-medium tabular-nums text-sili">−₱10,623.58</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-center justify-between gap-3 text-xs text-ink-soft">
              <span>Income less expenses</span>
              <span className="font-semibold tabular-nums text-ink">₱16,706.42</span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-rule bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:px-8 md:py-24">
          <div>
            <h2 className="max-w-md font-display text-[clamp(2rem,4.2vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
              From seedbed to school report.
            </h2>
            <p className="mt-5 max-w-md leading-7 text-ink-soft">
              One school year, one clear record — so the garden's books are
              always ready for the next meeting or report.
            </p>
          </div>

          <ul className="flex flex-col">
            {LEDGER_FEATURES.map(({ icon: Icon, title, copy }) => (
              <li
                key={title}
                className="flex gap-4 border-b border-rule py-6 first:pt-0 last:border-b-0 last:pb-0"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-pechay-tint text-pechay">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-title font-semibold">{title}</h3>
                  <p className="mt-1 max-w-md leading-relaxed text-ink-soft">{copy}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="bg-ink px-5 py-10 text-white md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <KitaLogo size={36} tone="light" />
              <div>
                <p className="font-display text-title font-bold leading-none">KITA</p>
                <p className="mt-1 text-xs text-white/60">Gulayan ng Paaralan</p>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              GPP income and expense tracker for {SCHOOL_NAME}.
            </p>
          </div>
          <div className="text-sm leading-6 text-white/65 sm:text-right">
            <p className="font-medium text-white/85">{SCHOOL_NAME}</p>
            <p>{SCHOOL_ADDRESS}</p>
            <p>{SCHOOL_PHONE}</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
