"use client";
import { useRef } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import { plate } from "../penGL";
import { RoomLink } from "../PageTransition";

const WIDE = "(min-aspect-ratio: 9/10)";

/** The room is engraved in front of you: outlines, hatching, cross-hatching. Scroll and evening is hatched in around the door. */
export function Opening() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP((_, contextSafe) => {
    const cv = canvas.current!, scene = root.current!.querySelector<HTMLElement>("[data-scene]")!;
    const pen = plate(cv), calm = !matchMedia(MOTION_OK).matches, q = gsap.utils.selector(root);
    if (!pen) return;
    const words = root.current!.querySelector<HTMLElement>("[data-day]")!;
    const s = { drawn: calm ? 1 : 0, night: 0, lamp: 0, mx: -999, my: -999 };
    let ready = false, dirty = true, live = true;
    const mark = () => { dirty = true; };
    const place = () => {
      if (!ready) return;
      const wide = matchMedia(WIDE).matches, a = scene.getBoundingClientRect(), b = cv.getBoundingClientRect();
      pen.fit(Math.min(devicePixelRatio, 2));
      const range = document.createRange(); range.selectNodeContents(words.querySelector("h1")!);
      const h = range.getBoundingClientRect(), btn = words.querySelector("a")!.getBoundingClientRect();
      pen.set({ words: [h.left - b.left, h.top - b.top, h.right - b.left, btn.bottom - b.top], box: [a.left - b.left, a.top - b.top, a.width, a.height], clear: wide ? a.top - b.top + a.height * 0.186 - 46 : words.getBoundingClientRect().bottom - b.top - 6, door: wide ? [0.63, 0.55] : [0.612, 0.62] });
      mark();
    };
    const paint = () => { if (!dirty || !ready) return; dirty = false; pen.draw({ drawn: s.drawn, night: s.night, lamp: s.lamp, mouse: [s.mx, s.my] }); };
    gsap.ticker.add(paint);
    const start = contextSafe!(() => { ready = true; place(); if (!calm) gsap.to(s, { drawn: 1, duration: 3.4, ease: "power1.out", onUpdate: mark }); });
    let shown = "";
    const load = () => {
      const src = `/images/ink-room-${matchMedia(WIDE).matches ? "wide" : "tall"}.webp`;
      if (src === shown) return place();
      shown = src;
      const img = new Image(), mask = new Image();
      mask.src = src.replace(".webp", "-accent.webp");
      img.onload = async () => { await mask.decode().catch(() => {}); if (!live || src !== shown) return; pen.image(img); if (mask.naturalWidth) pen.image(mask, 1, "mask"); if (ready) place(); else start(); };
      img.src = src;
    };
    load();
    const ro = new ResizeObserver(load); ro.observe(cv);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || calm) return;
      const r = cv.getBoundingClientRect();
      if (s.lamp < 0.02) { s.mx = e.clientX - r.left; s.my = e.clientY - r.top; }
      gsap.to(s, { mx: e.clientX - r.left, my: e.clientY - r.top, lamp: 1, duration: 0.6, ease: "power3.out", overwrite: "auto", onUpdate: mark });
    };
    const leave = () => gsap.to(s, { lamp: 0, duration: 0.8, onUpdate: mark });
    cv.parentElement!.addEventListener("pointermove", move); cv.parentElement!.addEventListener("pointerleave", leave);

    if (!calm) {
      const split = SplitText.create(q("[data-print]"), { type: "lines", mask: "lines", aria: "auto" });
      gsap.set(split.masks, { paddingBlock: "0.2em", marginTop: "-0.2em", marginBottom: (i: number, _: Element, all: Element[]) => (i === all.length - 1 ? "-0.2em" : "-0.4em") });
      gsap.from(split.lines, { yPercent: 130, duration: 1.3, stagger: 0.12, ease: "power3.out", delay: 0.1, onComplete: () => { split.revert(); place(); } });
      gsap.from(q("[data-pen]"), { clipPath: "inset(-20% 100% -20% -5%)", duration: 1.7, ease: "power1.inOut", delay: 0.8, clearProps: "clipPath" });
      gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.4 } })
        .to(q("[data-day]"), { autoAlpha: 0, y: -40, duration: 0.2, ease: "none" }, 0)
        .to(s, { night: 0.72, duration: 0.62, ease: "none", onUpdate: mark }, 0.02)
        .fromTo(q("[data-dusk]"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: "none" }, matchMedia(WIDE).matches ? 0.34 : 0.54)
        .to(q("[data-dusk]"), { autoAlpha: 0, duration: 0.08, ease: "none" }, 0.86)
        .to(s, { night: 1, duration: 0.2, ease: "none", onUpdate: mark }, 0.8);
    }
    return () => { live = false; gsap.ticker.remove(paint); ro.disconnect(); cv.parentElement?.removeEventListener("pointermove", move); cv.parentElement?.removeEventListener("pointerleave", leave); };
  }, { scope: root });

  return (
    <section ref={root} className="relative motion-safe:h-[260svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-paper">
        <div data-scene aria-hidden className="scene invisible" />
        <canvas ref={canvas} role="img" aria-label="Engraving of a room: a daybed with printed cushions and a checked throw, a tiled floor, and a pointed doorway hung with curtains, looking out to domes and a low sun." className="absolute inset-0 h-full w-full" />
        <div data-day className="gutter relative pt-[min(5.5rem,11svh)] md:pt-32 [@media(min-aspect-ratio:9/10)]:pt-[21svh]">
          <h1 className="text-[clamp(2.6rem,min(12vw,6.6svh),5.75rem)] [@media(min-aspect-ratio:9/10)]:text-[clamp(2.1rem,min(4.8vw,11.5svh),6.75rem)]"><span data-print className="block">Cloth for the</span> <span data-pen className="hand block w-fit pr-[0.3em] text-[0.74em] whitespace-nowrap">rooms you live in</span></h1>
          <div className="mt-6 md:mt-9"><RoomLink href="/shop" label="Every design" className="hatch-solid inline-block px-7 py-3 md:px-9 md:py-3.5">Shop all</RoomLink></div>
        </div>
        <p data-dusk className="gutter invisible absolute inset-x-0 top-[24svh] font-display text-[clamp(1.9rem,3.6vw,4rem)] leading-[1.08] tracking-tight text-paper motion-reduce:hidden"><span className="block max-w-[13ch]">Dehri is Hindi for doorstep. <span className="hand mt-1 block text-[0.76em]">Everything past it is cloth.</span></span></p>
      </div>
    </section>
  );
}
