import { ArrowRight, BarChart3, Leaf, Sprout } from "lucide-react";
import { Link } from "react-router";
import { KitaLogo } from "../components/KitaLogo";

const SCHOOL_NAME = "President Carlos P. Garcia Memorial High School";

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f2] text-ink">
      <header className="mx-auto flex min-h-20 max-w-7xl items-center justify-between border-b border-rule px-5 py-4 md:px-8">
        <Link to="/welcome" className="flex items-center gap-3" aria-label="KITA home">
          <KitaLogo size={44} />
          <div>
            <p className="font-display text-title font-bold leading-none">KITA</p>
            <p className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-ink-soft">
              GULAYAN NG PAARALAN
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-2" aria-label="Landing navigation">
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-pechay px-5 font-semibold text-white transition-colors hover:bg-[#16482e]"
          >
            Sign in
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.08fr_0.92fr] md:px-8 md:pb-24 md:pt-16">
        <div className="max-w-2xl">
          <div className="mb-6 flex items-center gap-3 border-b border-rule pb-4">
            <img
              src="/assets/pcpgmhs.jpg"
              alt="President Carlos P. Garcia Memorial High School seal"
              className="h-14 w-14 rounded-full object-cover"
            />
            <p className="max-w-[19rem] text-step-0 font-medium leading-snug text-ink-soft">
              {SCHOOL_NAME}
            </p>
          </div>

          <h1 className="max-w-[13ch] font-display text-[clamp(2.8rem,7.5vw,5.7rem)] font-bold leading-[0.9] tracking-[-0.045em]">
            Every harvest,
            <span className="block text-pechay">accounted for.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
            Keep vegetable sales, school income and expenses in one dependable record.
            Follow every planting and prepare school reports without starting over.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/login"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-pechay px-5 font-semibold text-white transition-colors hover:bg-[#16482e]"
            >
              Open KITA
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="relative min-h-[390px] md:min-h-[520px]">
          <div className="absolute inset-0 rounded-[2.5rem] bg-pechay-tint" />
          <div className="absolute bottom-6 left-6 right-6 top-6 overflow-hidden border border-white/70 bg-[#eef3e9] p-5 shadow-[0_24px_60px_rgba(43,33,24,0.12)] sm:left-10 sm:right-10">
            <div className="flex items-center justify-between border-b border-rule pb-4">
              <div>
                <p className="text-step-0 text-ink-soft">S.Y. 2026–2027</p>
                <p className="font-display text-title font-bold">Garden ledger</p>
              </div>
              <Sprout className="text-pechay" size={30} aria-hidden="true" />
            </div>
            <div className="mt-5 border-b border-rule pb-5">
              <p className="text-step-0 text-ink-soft">Cash in bank</p>
              <p className="mt-1 font-display text-[clamp(2rem,6vw,3.5rem)] font-bold text-talong">
                ₱16,706.42
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="border border-rule bg-white p-4">
                <Leaf size={20} className="text-pechay" aria-hidden="true" />
                <p className="mt-5 text-step-0 text-ink-soft">Sales</p>
                <p className="mt-1 font-display text-title font-bold">5,302</p>
              </div>
              <div className="border border-rule bg-white p-4">
                <BarChart3 size={20} className="text-talong" aria-hidden="true" />
                <p className="mt-5 text-step-0 text-ink-soft">Reports</p>
                <p className="mt-1 font-display text-title font-bold">Ready</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-rule bg-white">
        <div className="mx-auto grid max-w-7xl gap-0 px-5 md:grid-cols-3 md:px-8">
          {[
            ["01", "Record", "Sales, income and expenses stay in one complete school-year ledger."],
            ["02", "Grow", "Move planting stakes from planted to growing, harvesting and finished."],
            ["03", "Report", "Print or download the summary and monthly forms for your records."],
          ].map(([number, title, copy]) => (
            <div key={number} className="border-b border-rule py-7 md:border-b-0 md:border-r md:px-7 md:py-10 first:md:pl-0 last:md:border-r-0">
              <p className="text-step-0 font-semibold text-pechay">{number}</p>
              <h2 className="mt-3 font-display text-title font-bold">{title}</h2>
              <p className="mt-2 max-w-sm text-ink-soft">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-ink px-5 py-8 text-white md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-title font-bold">KITA</p>
            <p className="mt-1 text-step-0 text-white/70">GPP income and expense tracker</p>
          </div>
          <address className="not-italic text-step-0 leading-6 text-white/75">
            CPG, San Agustin, 6325 Talibon, Bohol<br />
            (038) 515 0277
          </address>
        </div>
      </footer>
    </main>
  );
}
