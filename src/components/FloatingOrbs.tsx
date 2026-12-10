"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  fadeSpeed: number;
  fadingIn: boolean;
  type: "orb" | "star";
  rotation: number;
  rotationSpeed: number;
}

const FRAME_INTERVAL = 1000 / 30; // ~30fps cuts compositor/backdrop redraws in half

function createStarSprite(): HTMLCanvasElement {
  const size = 64;
  const offscreen = document.createElement("canvas");
  offscreen.width = size;
  offscreen.height = size;
  const octx = offscreen.getContext("2d");
  if (!octx) return offscreen;

  const half = size / 2;
  const r = half * 0.85;

  octx.translate(half, half);
  octx.beginPath();
  octx.moveTo(0, -r);
  octx.quadraticCurveTo(0, 0, r, 0);
  octx.quadraticCurveTo(0, 0, 0, r);
  octx.quadraticCurveTo(0, 0, -r, 0);
  octx.quadraticCurveTo(0, 0, 0, -r);
  octx.closePath();
  octx.fillStyle = "#ffffff";
  octx.fill();

  octx.beginPath();
  octx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  octx.fillStyle = "#ffffff";
  octx.fill();

  return offscreen;
}

export const FloatingOrbs = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const starSprite = createStarSprite();

    let animationFrameId = 0;
    let particles: Particle[] = [];
    const maxParticles = window.innerWidth < 768 ? 32 : 55;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const createParticle = (initRandomY = false): Particle => {
      const type = Math.random() > 0.65 ? "star" : "orb";
      const radius = type === "star" ? 2.5 + Math.random() * 4.5 : 0.6 + Math.random() * 1.8;

      return {
        x: Math.random() * canvas.width,
        y: initRandomY ? Math.random() * canvas.height : canvas.height + 10,
        vx: (Math.random() - 0.5) * 0.1,
        vy: -0.05 - Math.random() * 0.2,
        radius,
        alpha: Math.random() * 0.5,
        fadeSpeed: 0.001 + Math.random() * 0.003,
        fadingIn: Math.random() > 0.5,
        type,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.002,
      };
    };

    const initParticles = () => {
      particles = [];
      for (let i = 0; i < maxParticles; i++) {
        particles.push(createParticle(true));
      }
    };

    const drawParticles = (dtFactor: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (dtFactor > 0) {
          p.x += p.vx * dtFactor;
          p.y += p.vy * dtFactor;

          if (p.fadingIn) {
            p.alpha += p.fadeSpeed * dtFactor;
            if (p.alpha >= 0.7) {
              p.alpha = 0.7;
              p.fadingIn = false;
            }
          } else {
            p.alpha -= p.fadeSpeed * dtFactor;
            if (p.alpha <= 0.02) {
              p.alpha = 0.02;
              p.fadingIn = true;
            }
          }
        }

        ctx.globalAlpha = p.alpha;

        if (p.type === "star") {
          const drawSize = p.radius * 2.35;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.drawImage(starSprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          ctx.restore();

          if (dtFactor > 0) {
            p.rotation += p.rotationSpeed * dtFactor;
          }
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (p.y < -20 || p.x < -20 || p.x > canvas.width + 20) {
          particles[i] = createParticle(false);
        }
      }

      ctx.globalAlpha = 1;
    };

    window.addEventListener("resize", resizeCanvas, { passive: true });
    resizeCanvas();
    initParticles();

    if (prefersReducedMotion) {
      drawParticles(0);
      return () => {
        window.removeEventListener("resize", resizeCanvas);
      };
    }

    let lastFrameTime = performance.now();

    const loop = (now: number) => {
      if (!document.hidden) {
        const elapsed = now - lastFrameTime;
        if (elapsed >= FRAME_INTERVAL) {
          // Clamp dtFactor to avoid huge jumps when returning from background tab
          const dtFactor = Math.min(elapsed / 16.667, 4);
          lastFrameTime = now;
          drawParticles(dtFactor);
        }
      }
      animationFrameId = requestAnimationFrame(loop);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastFrameTime = performance.now();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    animationFrameId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -2,
        pointerEvents: "none",
      }}
    />
  );
};
