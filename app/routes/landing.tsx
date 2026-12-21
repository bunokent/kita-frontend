import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import { FileText, Receipt, Sprout } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { KitaLogo } from "../components/KitaLogo";
import {
  SCHOOL_ADDRESS,
  SCHOOL_NAME,
  SCHOOL_PHONE,
} from "../components/PrintHeader";
import { useSmoothScroll } from "../lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

/**
 * Counts a money figure up from zero. The static markup is the fallback:
 * with reduced motion (or no JS) the real number simply stays on screen.
 */
function countUp(
  el: HTMLElement | null,
  target: number,
  opts: { prefix?: string; duration?: number; delay?: number; start?: string } = {},
) {
  if (!el) return;
  const state = { value: 0 };
  const tween = gsap.to(state, {
    value: target,
    duration: opts.duration ?? 1.6,
    ease: "power2.out",
    paused: true,
    onUpdate: () => {
      el.textContent = `${opts.prefix ?? ""}${peso.format(state.value)}`;
    },
    onComplete: () => {
      el.textContent = `${opts.prefix ?? ""}${peso.format(target)}`;
    },
  });
  if (opts.start) {
    ScrollTrigger.create({
      trigger: el,
      start: opts.start,
      once: true,
      onEnter: () => tween.play(),
    });
  } else {
    gsap.delayedCall(opts.delay ?? 0, () => tween.play());
  }
}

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

/* The crops the garden actually grows, named in the project docs. */
const CROPS = ["Talong", "Squash", "Okra", "Sili", "Sikwa", "Upo", "Pechay"];

export default function LandingPage() {
  const root = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const cashRef = useRef<HTMLParagraphElement>(null);
  const incomeRef = useRef<HTMLParagraphElement>(null);
  const expensesRef = useRef<HTMLParagraphElement>(null);

  useSmoothScroll();

  useLayoutEffect(() => {
    // Reduced motion goes straight to the result: no Lenis, no tweens.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      /* Header: settles in, then picks up its paper veil on scroll. */
      gsap.from(headerRef.current, {
        y: -18,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
      });
      ScrollTrigger.create({
        start: 24,
        onEnter: () => headerRef.current?.classList.add("is-scrolled"),
        onLeaveBack: () => headerRef.current?.classList.remove("is-scrolled"),
      });

      /* Hero entrance: eyebrow, masked headline lines, copy, CTA, card. */
      const hero = gsap.timeline({
        defaults: { ease: "power3.out" },
        delay: 0.05,
      });
      hero
        .from(".hero-eyebrow", { y: 22, opacity: 0, duration: 0.6 })
        .from(
          ".hero-line-inner",
          { yPercent: 118, duration: 1.05, ease: "power4.out", stagger: 0.09 },
          "-=0.35",
        )
        .from(".hero-copy", { y: 24, opacity: 0, duration: 0.6 }, "-=0.6")
        .from(".hero-cta", { y: 20, opacity: 0, duration: 0.5 }, "-=0.4")
        .from(
          ".hero-card-enter",
          { y: 46, opacity: 0, scale: 0.975, duration: 0.85 },
          "-=0.55",
        );

      /* Money counts up: the hero figure on load, the rest when seen. */
      countUp(cashRef.current, 16706.42, { duration: 1.9, delay: 0.9 });
      countUp(incomeRef.current, 27330, {
        duration: 1.5,
        start: "top 92%",
      });
      countUp(expensesRef.current, 10623.58, {
        prefix: "−",
        duration: 1.5,
        start: "top 92%",
      });

      /* Depth: the ledger card floats up as the hero leaves; the glow drifts under it. */
      gsap.to(".hero-card-parallax", {
        y: -54,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-section",
          start: "top top",
          end: "bottom 35%",
          scrub: 0.5,
        },
      });
      gsap.to(".hero-glow", {
        y: 60,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-section",
          start: "top top",
          end: "bottom top",
          scrub: 0.8,
        },
      });

      /* Headlines reveal line by line as they come into view. */
      gsap
        .utils.toArray<HTMLElement>(".reveal-lines", root.current)
        .forEach((group) => {
          gsap.from(group.querySelectorAll(".line-inner"), {
            yPercent: 118,
            duration: 0.95,
            ease: "power4.out",
            stagger: 0.08,
            scrollTrigger: { trigger: group, start: "top 86%", once: true },
          });
        });

      /* Feature rows: the rule draws, the icon pops, the words rise. */
      gsap
        .utils.toArray<HTMLElement>(".feature-row", root.current)
        .forEach((row) => {
          const rowTl = gsap.timeline({
            scrollTrigger: { trigger: row, start: "top 88%", once: true },
          });
          const rule = row.querySelector(".feature-rule");
          if (rule) {
            rowTl.from(rule, { scaleX: 0, duration: 0.6, ease: "power2.inOut" });
            rowTl.from(
              row.querySelector(".feature-icon"),
              { scale: 0.4, opacity: 0, duration: 0.5, ease: "back.out(2.2)" },
              "-=0.3",
            );
          } else {
            rowTl.from(row.querySelector(".feature-icon"), {
              scale: 0.4,
              opacity: 0,
              duration: 0.5,
              ease: "back.out(2.2)",
            });
          }
          rowTl.from(
            row.querySelector(".feature-text"),
            { y: 20, opacity: 0, duration: 0.55 },
            "-=0.3",
          );
        });

      /* Closing band. */
      const cta = gsap.timeline({
        scrollTrigger: { trigger: ".cta-panel", start: "top 85%", once: true },
      });
      cta
        .from(".cta-panel", { y: 44, opacity: 0, duration: 0.8 })
        .from(
          ".cta-panel .line-inner",
          { yPercent: 118, duration: 0.9, ease: "power4.out", stagger: 0.08 },
          "-=0.45",
        )
        .from(".cta-copy", { y: 20, opacity: 0, duration: 0.6 }, "-=0.5")
        .from(".cta-action", { y: 18, opacity: 0, duration: 0.5 }, "-=0.4");

      /* Footer lifts in last. */
      gsap.from("footer", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: "footer", start: "top 92%", once: true },
      });
    }, root);

    return () => {
      headerRef.current?.classList.remove("is-scrolled");
      ctx.revert();
    };
  }, []);

  return (
    <main
      ref={root}
      className="relative min-h-screen overflow-x-clip bg-paper text-ink"
    >
      <header
        ref={headerRef}
        className="landing-header sticky top-0 z-40"
      >
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-8">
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
        </div>
      </header>

      <section className="hero-section relative">
        {/* Ledger-paper rules and soft colour blooms behind the hero. */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="landing-rules absolute inset-0" />
          <div className="hero-glow landing-glow absolute -top-44 right-[-12%] h-[36rem] w-[36rem] rounded-full" />
          <div className="landing-glow-warm absolute bottom-[-8rem] left-[-10%] h-[26rem] w-[26rem] rounded-full" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-6 md:grid-cols-[1.06fr_0.94fr] md:gap-14 md:px-8 md:pb-24 md:pt-12">
          <div className="max-w-2xl">
            <div className="hero-eyebrow flex items-center gap-4">
              <span className="school-seal-wrap flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-surface p-1 shadow-sm ring-1 ring-rule sm:h-[4.5rem] sm:w-[4.5rem]">
                <img
                  src="/assets/pcpgmhs.jpg"
                  alt="President Carlos P. Garcia Memorial High School seal"
                  className="school-seal h-full w-full rounded-full object-cover"
                />
              </span>
              <p className="max-w-[19rem] text-[15px] font-semibold leading-[1.35] text-ink sm:text-base">
                {SCHOOL_NAME}
              </p>
            </div>

            <h1 className="mt-7 max-w-[12ch] font-display text-[clamp(2.8rem,7.2vw,5.4rem)] font-bold leading-[0.92] tracking-[-0.045em] text-ink">
              <span className="line">
                <span className="line-inner hero-line-inner">Every harvest,</span>
              </span>
              <span className="line">
                <span className="line-inner hero-line-inner text-pechay">
                  accounted for.
                </span>
              </span>
            </h1>
            <p className="hero-copy mt-6 max-w-xl text-[1.0625rem] leading-8 text-ink-soft">
              Keep vegetable sales, school income and expenses in one dependable
              record. Follow every planting and prepare school reports without
              starting over.
            </p>
            <div className="hero-cta mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-control bg-pechay px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pechay-dark"
              >
                Open KITA
              </Link>
              <p className="text-sm text-ink-soft">
                Sign in to open the garden ledger.
              </p>
            </div>
          </div>

          <div className="hero-card-parallax relative">
            <div className="hero-card-enter relative">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[26px] bg-pechay-tint/85 sm:-inset-4"
              />
              <div className="hero-card relative rounded-sheet border border-rule bg-surface p-5 sm:p-7">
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
                  <p className="text-[13px] font-medium text-ink-soft">
                    Cash in bank
                  </p>
                  <p
                    ref={cashRef}
                    className="mt-1.5 whitespace-nowrap font-display text-[clamp(2.15rem,5vw,3.25rem)] font-bold leading-none tracking-[-0.03em] text-talong tabular-nums"
                  >
                    ₱16,706.42
                  </p>
                </div>

                <dl className="mt-6 border-y border-rule text-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-rule py-3">
                    <dt className="text-ink-soft">Income</dt>
                    <dd className="font-medium tabular-nums text-pechay">
                      <p ref={incomeRef}>₱27,330.00</p>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-ink-soft">Expenses</dt>
                    <dd className="font-medium tabular-nums text-sili">
                      <p ref={expensesRef}>−₱10,623.58</p>
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-ink-soft">
                  <span>Income less expenses</span>
                  <span className="font-semibold tabular-nums text-ink">
                    ₱16,706.42
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crop ticker: the garden's own vocabulary, drifting by. */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track" id="crop-marquee-track">
          {[0, 1, 2, 3].map((copy) => (
            <div className="marquee-group" key={copy} aria-hidden={copy > 0 ? true : undefined}>
              {CROPS.map((crop) => (
                <span className="marquee-item" key={`${copy}-${crop}`}>
                  {crop}
                  <span className="marquee-dot" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="border-b border-rule bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:px-8 md:py-24">
          <div>
            <h2 className="reveal-lines max-w-md font-display text-[clamp(2rem,4.2vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]">
              <span className="line">
                <span className="line-inner">From seedbed</span>
              </span>
              <span className="line">
                <span className="line-inner">to school report.</span>
              </span>
            </h2>
            <p className="mt-5 max-w-md leading-7 text-ink-soft">
              One school year, one clear record — so the garden's books are
              always ready for the next meeting or report.
            </p>
          </div>

          <ul className="flex flex-col">
            {LEDGER_FEATURES.map(({ icon: Icon, title, copy }, index) => (
              <li
                key={title}
                className="feature-row flex gap-4 py-6 first:pt-0 last:pb-0"
              >
                {index > 0 && <span aria-hidden="true" className="feature-rule" />}
                <span className="feature-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-pechay-tint text-pechay">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div className="feature-text">
                  <h3 className="font-display text-title font-semibold">{title}</h3>
                  <p className="mt-1 max-w-md leading-relaxed text-ink-soft">
                    {copy}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closing band */}
      <section className="px-5 py-20 md:px-8 md:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="cta-panel relative overflow-hidden rounded-sheet border border-rule bg-pechay-tint/50 px-6 py-16 text-center md:px-12 md:py-24">
            <div aria-hidden="true" className="landing-rules absolute inset-0 opacity-60" />
            <div
              aria-hidden="true"
              className="landing-glow-warm absolute -right-24 -top-24 h-72 w-72 rounded-full"
            />
            <h2 className="relative font-display text-[clamp(2.1rem,5vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.03em]">
              <span className="line">
                <span className="line-inner">Never type</span>
              </span>
              <span className="line">
                <span className="line-inner">a number twice.</span>
              </span>
            </h2>
            <p className="cta-copy relative mx-auto mt-5 max-w-xl leading-7 text-ink-soft">
              KITA keeps sales, expenses and plantings in one school-year
              ledger — and prints the reports the school already uses.
            </p>
            <div className="cta-action relative mt-8">
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-control bg-pechay px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pechay-dark"
              >
                Open KITA
              </Link>
            </div>
          </div>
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