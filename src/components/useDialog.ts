"use client";
import { useEffect, useRef, type RefObject } from "react";

/** Escape to close, focus kept inside, page scroll locked, focus returned on close. */
export function useDialog(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  const fn = useRef(close);
  useEffect(() => { fn.current = close; });
  useEffect(() => {
    if (!open) return;
    const from = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const gap = innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    document.body.style.paddingRight = `${gap}px`;
    ref.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return fn.current();
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,select")].filter((e) => e.getClientRects().length);
      if (!f.length) return;
      const a = document.activeElement;
      if (e.shiftKey && (a === f[0] || a === ref.current)) { e.preventDefault(); f.at(-1)!.focus(); }
      else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      root.style.overflow = ""; document.body.style.paddingRight = "";
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [open, ref]);
}
