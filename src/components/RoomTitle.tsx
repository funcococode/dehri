"use client";
import { useRef } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";

export function RoomTitle({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const s = SplitText.create(ref.current!, { type: "words", mask: "words", aria: "auto" });
      gsap.set(s.masks, { paddingBlock: "0.24em", marginBlock: "-0.24em" }); // room for tall and low letters
      gsap.from(s.words, { yPercent: 150, duration: 1.1, stagger: 0.1, delay: 0.35, ease: "power3.out", onComplete: () => s.revert() });
    });
  });
  return <h1 ref={ref} className={className}>{children}</h1>;
}
