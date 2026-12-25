"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { bag } from "@/lib/bag";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import { strokes, type Pen } from "./penGL";

/**
 * The page transition. Broad pen strokes are laid across the screen until it is solid ink,
 * the route changes underneath, then strokes in the other direction clear it.
 */
type Go = (href: string, label?: string) => void;
const Ctx = createContext<Go>(() => {});
export const useGo = () => useContext(Ctx);

export function PageTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const pen = useRef<Pen | null | undefined>(undefined);
  const state = useRef({ busy: false, covered: false, put: 0, lift: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  const draw = useCallback(() => pen.current?.draw({ put: state.current.put, lift: state.current.lift }), []);

  const open = useCallback(() => {
    clearTimeout(timer.current);
    const s = state.current, el = root.current!;
    if (!s.covered) return;
    s.covered = false;
    const done = () => { s.busy = false; el.style.visibility = "hidden"; pen.current?.clear(); ScrollTrigger.refresh(); };
    if (!pen.current || !matchMedia(MOTION_OK).matches) { gsap.to(el, { opacity: 0, duration: 0.3, onComplete: done }); return; }
    gsap.timeline({ onComplete: done })
      .to(label.current, { yPercent: -115, duration: 0.5, ease: "power3.in" }, 0.05)
      .to(s, { lift: 1, duration: 0.95, ease: "power1.inOut", onUpdate: draw }, 0.2);
  }, [draw]);

  const go = useCallback<Go>((href, text) => {
    const s = state.current, el = root.current!;
    bag.close();
    if (new URL(href, location.href).pathname === location.pathname) { router.push(href); return; }
    if (s.busy) return;
    s.busy = true;
    router.prefetch(href);
    label.current!.textContent = text ?? "Dehri";
    const push = () => { s.covered = true; router.push(href); timer.current = setTimeout(open, 5000); };
    const calm = !matchMedia(MOTION_OK).matches;
    if (!calm && pen.current === undefined) pen.current = strokes(canvas.current!);
    el.style.backgroundColor = "";
    if (calm || !pen.current) {
      el.style.backgroundColor = "var(--color-ink)";
      gsap.set(label.current, { yPercent: 0 });
      gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, onComplete: push });
      return;
    }
    s.put = 0; s.lift = 0;
    pen.current.fit(Math.min(devicePixelRatio, 1.5, 1900 / Math.max(innerWidth, innerHeight)));
    pen.current.set({ seed: Math.floor(Math.random() * 90) });
    draw();
    gsap.set(label.current, { yPercent: 115 });
    gsap.set(el, { autoAlpha: 1 });
    gsap.timeline({ onComplete: push })
      .to(s, { put: 1, duration: 0.9, ease: "power1.in", onUpdate: draw })
      .to(label.current, { yPercent: 0, duration: 0.55, ease: "power3.out" }, 0.55);
  }, [draw, open, router]);

  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    open();
  }, [pathname, open]);

  return (
    <Ctx.Provider value={go}>
      {children}
      <div ref={root} aria-hidden className="invisible fixed inset-0 z-[80] overflow-hidden">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        <p className="absolute inset-0 grid place-items-center px-6 text-center font-display text-[clamp(2.75rem,8vw,7rem)] leading-none tracking-tight text-paper">
          <span className="block overflow-hidden pt-2 pb-[0.24em]"><span ref={label} className="block" /></span>
        </p>
      </div>
    </Ctx.Provider>
  );
}

type Props = ComponentProps<typeof Link> & { href: string; label?: string };
/** next/link that travels under the pen strokes. Modified clicks and new tabs behave as normal. */
export function RoomLink({ label, href, onNavigate, ...rest }: Props) {
  const go = useGo();
  return <Link href={href} {...rest} onNavigate={(e) => { onNavigate?.(e); e.preventDefault(); go(href, label); }} />;
}
