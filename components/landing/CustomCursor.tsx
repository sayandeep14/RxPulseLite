"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [down, setDown] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);

  const dotX = useSpring(x, { stiffness: 900, damping: 45, mass: 0.3 });
  const dotY = useSpring(y, { stiffness: 900, damping: 45, mass: 0.3 });
  const ringX = useSpring(x, { stiffness: 180, damping: 22, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 180, damping: 22, mass: 0.6 });

  // center the elements on the pointer
  const dotLeft = useTransform(dotX, (v) => v - 4);
  const dotTop = useTransform(dotY, (v) => v - 4);
  const ringLeft = useTransform(ringX, (v) => v - 22);
  const ringTop = useTransform(ringY, (v) => v - 22);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia("(pointer: fine)").matches) return;
    setEnabled(true);
    document.body.classList.add("cursor-none");

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      setHovering(!!el?.closest("a, button, [data-cursor-hover]"));
    };
    const downFn = () => setDown(true);
    const upFn = () => setDown(false);

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseover", over);
    window.addEventListener("mousedown", downFn);
    window.addEventListener("mouseup", upFn);
    return () => {
      document.body.classList.remove("cursor-none");
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
      window.removeEventListener("mousedown", downFn);
      window.removeEventListener("mouseup", upFn);
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <>
      <motion.div
        aria-hidden
        className="cursor-dot"
        style={{ left: dotLeft, top: dotTop }}
        animate={{ scale: down ? 0.6 : hovering ? 0.4 : 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
      <motion.div
        aria-hidden
        className="cursor-ring"
        style={{ left: ringLeft, top: ringTop }}
        animate={{
          scale: hovering ? 1.8 : down ? 0.9 : 1,
          opacity: hovering ? 1 : 0.6,
          borderColor: hovering ? "rgba(94,234,212,0.9)" : "rgba(94,234,212,0.45)",
        }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
      />
    </>
  );
}
