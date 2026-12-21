import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth page scrolling with Lenis, driven by GSAP's ticker so ScrollTrigger
 * stays perfectly in sync with the virtual scroll position.
 *
 * Reduced motion wins: when the user prefers reduced motion we skip Lenis
 * entirely and keep the browser's native scrolling.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      autoRaf: false, // we drive Lenis from gsap.ticker instead
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Web fonts change layout heights; re-measure triggers once they land.
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);
}