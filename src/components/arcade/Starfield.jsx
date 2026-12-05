"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#F5F5F5", "#F9E547", "#00E5FF", "#A855F7"];

/** Animated pixel starfield behind every page. Pauses when the tab is hidden. */
export default function Starfield() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let stars = [];
    let raf = 0;
    const SCALE = 3;
    const resize = () => {
      canvas.width = Math.ceil(window.innerWidth / SCALE);
      canvas.height = Math.ceil(window.innerHeight / SCALE);
      const n = Math.floor((canvas.width * canvas.height) / 900);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        s: Math.random() < 0.15 ? 2 : 1,
        v: 0.02 + Math.random() * 0.08,
        c: COLORS[Math.floor(Math.random() * (Math.random() < 0.8 ? 1 : COLORS.length))],
        p: Math.random() * Math.PI * 2,
      }));
    };
    const frame = (t) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const st of stars) {
        if (!reduce) {
          st.y += st.v;
          if (st.y > canvas.height) st.y = 0;
        }
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + st.p));
        ctx.fillStyle = st.c;
        ctx.fillRect(Math.floor(st.x), Math.floor(st.y), st.s, st.s);
      }
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pixelated pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-70" />;
}
