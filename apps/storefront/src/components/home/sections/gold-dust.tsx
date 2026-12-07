'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from './hooks';

/**
 * Gold dust drawn in true 3D on a canvas (no libraries).
 * "ring" is a slowly turning halo; "drift" is dust rising through light.
 * It only animates while on screen and holds still for reduced motion.
 */
export function GoldDust({
  shape,
  count,
  className,
}: {
  shape: 'ring' | 'drift';
  count: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const brush = sprite.getContext('2d');
    if (!canvas || !ctx || !brush) return;

    const glow = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,241,200,1)');
    glow.addColorStop(0.22, 'rgba(236,196,108,0.85)');
    glow.addColorStop(1, 'rgba(201,150,60,0)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 32, 32);

    const TAU = Math.PI * 2;
    const amount = window.innerWidth < 768 ? Math.round(count / 2) : count;
    const points = Array.from({ length: amount }, () => {
      const size = 1.6 + Math.random() ** 4 * 9;
      if (shape === 'drift') {
        return { x: Math.random(), y: Math.random(), z: Math.random(), size };
      }
      const around = Math.random() * TAU;
      const across = Math.random() * TAU;
      const thickness = 0.36 * Math.random() ** 0.8;
      const radius = 1 + thickness * Math.cos(across);
      return {
        x: radius * Math.cos(around),
        y: thickness * Math.sin(across),
        z: radius * Math.sin(around),
        size,
      };
    });

    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = false;
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };

    const draw = (time: number) => {
      eased.x += (pointer.x - eased.x) * 0.04;
      eased.y += (pointer.y - eased.y) * 0.04;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      if (shape === 'drift') {
        for (const p of points) {
          const rise = (((p.y - time * 0.000012 * (0.4 + p.z)) % 1) + 1) % 1;
          const sway = Math.sin(time * 0.0004 + p.x * 20) * 12;
          const x = p.x * width + sway + eased.x * 40 * p.z;
          const size = p.size * (0.5 + p.z);
          ctx.globalAlpha = Math.sin(rise * Math.PI) * (0.2 + p.z * 0.55);
          ctx.drawImage(sprite, x - size / 2, rise * height - size / 2, size, size);
        }
        return;
      }

      const spin = time * 0.00013 + eased.x * 0.5;
      const pitch = -0.5 + eased.y * 0.3;
      const roll = -0.3;
      const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
      const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
      const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
      const scale = Math.min(width, height) * 0.34;

      for (const p of points) {
        const x1 = p.x * cs - p.z * ss;
        const z1 = p.x * ss + p.z * cs;
        const y2 = p.y * cp - z1 * sp;
        const z2 = p.y * sp + z1 * cp;
        const x3 = x1 * cr - y2 * sr;
        const y3 = x1 * sr + y2 * cr;
        const depth = 3.2 / (3.2 + z2);
        const size = p.size * depth * depth;
        ctx.globalAlpha = Math.max(0.08, Math.min(1, 0.55 - z2 * 0.42));
        ctx.drawImage(
          sprite,
          width / 2 + x3 * scale * depth - size / 2,
          height / 2 + y3 * scale * depth - size / 2,
          size,
          size,
        );
      }
    };

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (still) draw(9000);
      else if (visible) frame = requestAnimationFrame(loop);
    };

    const resizer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw(9000);
    });
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    });
    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };

    resizer.observe(canvas);
    watcher.observe(canvas);
    if (!still) window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointer);
    };
  }, [shape, count, still]);

  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none', className)} />;
}
