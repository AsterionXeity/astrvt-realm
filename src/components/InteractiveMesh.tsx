"use client";

import { useEffect, useRef } from "react";

// Triangulation line coordinates from /public/images/mesh-bg.svg (viewBox 0 0 1200 500)
const MESH_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0, 1200, 0],
  [1200, 0, 1200, 500],
  [1200, 500, 0, 500],
  [0, 500, 0, 0],
  [0, 0, 50, 380],
  [0, 0, 100, 150],
  [200, 0, 100, 150],
  [200, 0, 350, 100],
  [100, 150, 50, 380],
  [100, 150, 250, 300],
  [100, 150, 350, 100],
  [50, 380, 0, 500],
  [50, 380, 180, 420],
  [50, 380, 250, 300],
  [180, 420, 0, 500],
  [180, 420, 200, 500],
  [180, 420, 250, 300],
  [180, 420, 450, 450],
  [250, 300, 350, 100],
  [250, 300, 500, 200],
  [250, 300, 450, 450],
  [350, 100, 400, 0],
  [350, 100, 600, 100],
  [350, 100, 500, 200],
  [400, 0, 600, 0],
  [400, 0, 600, 100],
  [500, 200, 600, 100],
  [500, 200, 700, 350],
  [500, 200, 450, 450],
  [500, 200, 600, 500],
  [450, 450, 400, 500],
  [450, 450, 600, 500],
  [600, 100, 600, 0],
  [600, 100, 800, 0],
  [600, 100, 780, 120],
  [600, 100, 700, 350],
  [700, 350, 780, 120],
  [700, 350, 900, 280],
  [700, 350, 600, 500],
  [700, 350, 800, 500],
  [780, 120, 800, 0],
  [780, 120, 950, 150],
  [780, 120, 900, 280],
  [900, 280, 950, 150],
  [900, 280, 1050, 80],
  [900, 280, 1100, 380],
  [900, 280, 850, 400],
  [900, 280, 800, 500],
  [850, 400, 800, 500],
  [850, 400, 1000, 500],
  [850, 400, 1100, 380],
  [950, 150, 1000, 0],
  [950, 150, 1050, 80],
  [1050, 80, 1000, 0],
  [1050, 80, 1200, 0],
  [1050, 80, 1200, 150],
  [1050, 80, 1100, 380],
  [1100, 380, 1200, 150],
  [1100, 380, 1200, 500],
  [1100, 380, 1000, 500],
];

const VIEWBOX_W = 1200;
const VIEWBOX_H = 500;
const FRAME_INTERVAL = 1000 / 30; // ~30fps is plenty for slow background drift & spotlight

export const InteractiveMesh = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let mouseX = width / 2;
    let mouseY = height / 2;
    let targetTx = 0;
    let targetTy = 0;
    let currentTx = 0;
    let currentTy = 0;
    let baseOpacity = document.documentElement.getAttribute("data-theme") === "light" ? 0.06 : 0.16;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      if (!hasFinePointer) {
        mouseX = width / 2;
        mouseY = height / 2;
      }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Smoothly interpolate parallax offset
      currentTx += (targetTx - currentTx) * 0.12;
      currentTy += (targetTy - currentTy) * 0.12;

      // Subtle 25s floating cycle matching original float-mesh keyframes
      let floatScale = 1.02;
      let floatAngle = 0;
      let floatDx = 0;
      let floatDy = 0;
      if (!prefersReducedMotion) {
        const phase = (Math.sin((now / 25000) * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
        floatScale = 1.02 + 0.03 * phase;
        floatAngle = (Math.PI / 180) * phase;
        floatDx = 8 * phase;
        floatDy = -8 * phase;
      }

      // Cover scaling from 1200x500 viewBox to current viewport
      const coverScale = Math.max((width + 80) / VIEWBOX_W, (height + 80) / VIEWBOX_H) * floatScale;

      ctx.save();
      ctx.translate(width / 2 + currentTx + floatDx, height / 2 + currentTy + floatDy);
      if (floatAngle !== 0) {
        ctx.rotate(floatAngle);
      }

      // Radial spotlight gradient in canvas screen space mapped around cursor
      const grad = ctx.createRadialGradient(
        mouseX - width / 2 - currentTx - floatDx,
        mouseY - height / 2 - currentTy - floatDy,
        0,
        mouseX - width / 2 - currentTx - floatDx,
        mouseY - height / 2 - currentTy - floatDy,
        350,
      );
      grad.addColorStop(0, `rgba(255, 255, 255, ${baseOpacity})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${baseOpacity * 0.4})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${baseOpacity * 0.12})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < MESH_LINES.length; i++) {
        const [x1, y1, x2, y2] = MESH_LINES[i];
        ctx.moveTo((x1 - VIEWBOX_W / 2) * coverScale, (y1 - VIEWBOX_H / 2) * coverScale);
        ctx.lineTo((x2 - VIEWBOX_W / 2) * coverScale, (y2 - VIEWBOX_H / 2) * coverScale);
      }
      ctx.stroke();
      ctx.restore();
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      const centerX = width * 0.5 || 1;
      const centerY = height * 0.5 || 1;
      targetTx = -((mouseX - centerX) / centerX) * 15;
      targetTy = -((mouseY - centerY) / centerY) * 15;
    };

    const themeObserver = new MutationObserver(() => {
      baseOpacity = document.documentElement.getAttribute("data-theme") === "light" ? 0.06 : 0.16;
      if (prefersReducedMotion) {
        draw(0);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    resize();
    window.addEventListener("resize", resize, { passive: true });
    if (hasFinePointer) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }

    if (prefersReducedMotion) {
      draw(0);
      return () => {
        window.removeEventListener("resize", resize);
        if (hasFinePointer) {
          window.removeEventListener("pointermove", handlePointerMove);
        }
        themeObserver.disconnect();
      };
    }

    let rafId = 0;
    let lastDraw = 0;

    const tick = (now: number) => {
      if (!document.hidden && now - lastDraw >= FRAME_INTERVAL) {
        lastDraw = now;
        draw(now);
      }
      rafId = requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastDraw = 0;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", resize);
      if (hasFinePointer) {
        window.removeEventListener("pointermove", handlePointerMove);
      }
      themeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="home-mesh-bg-canvas"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none",
      }}
    />
  );
};
