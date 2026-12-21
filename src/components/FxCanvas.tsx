import React, { useEffect, useRef } from 'react';

export type FxMode = 'explode' | 'defuse' | 'finale';

export interface FxEvent {
  id: number;
  mode: FxMode;
  origin?: { x: number; y: number } | null;
}

interface FxCanvasProps {
  event: FxEvent | null;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  twinkle?: boolean;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Cloud {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
  ember: boolean;
  peakAlpha: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  lineWidth: number;
  color: string;
  alpha: number;
}

interface Rocket {
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  palette: string[];
  launched: boolean;
  burst: boolean;
  trail: { x: number; y: number }[];
}

const FIREWORK_PALETTES = [
  ['#6ee7b7', '#34d399', '#fef08a', '#ffffff'],
  ['#fde047', '#f59e0b', '#fb923c', '#ffffff'],
  ['#7dd3fc', '#38bdf8', '#e0f2fe', '#ffffff'],
  ['#fda4af', '#fbbf24', '#f8fafc', '#fde68a'],
];

export const FxCanvas: React.FC<FxCanvasProps> = ({ event }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!event || event.id <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = event.origin ? event.origin.x : width / 2;
    const cy = event.origin ? event.origin.y : height * 0.45;

    const sparks: Spark[] = [];
    const shards: Shard[] = [];
    const clouds: Cloud[] = [];
    const waves: Shockwave[] = [];
    const rockets: Rocket[] = [];

    let fireballLife = 0;
    const fireballMax = 0.65;
    let elapsed = 0;

    if (event.mode === 'explode') {
      fireballLife = fireballMax;
      const sparkColors = ['#ffffff', '#fef08a', '#fbbf24', '#f97316', '#ef4444'];
      for (let i = 0; i < 86; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 220 + Math.random() * 720;
        const maxLife = 0.48 + Math.random() * 0.68;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 95,
          life: maxLife,
          maxLife,
          size: 2.2 + Math.random() * 4.5,
          color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
          gravity: 540,
          drag: 0.97,
        });
      }

      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 180 + Math.random() * 540;
        const maxLife = 0.85 + Math.random() * 0.6;
        shards.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 190,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 18,
          w: 6 + Math.random() * 14,
          h: 3 + Math.random() * 7,
          life: maxLife,
          maxLife,
          color: Math.random() > 0.35 ? '#334155' : '#94a3b8',
        });
      }

      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 68;
        const speed = 35 + Math.random() * 145;
        const maxLife = 1.1 + Math.random() * 0.78;
        const s = 18 + Math.floor(Math.random() * 26);
        clouds.push({
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65 - Math.random() * 55,
          radius: 26 + Math.random() * 44,
          grow: 78 + Math.random() * 72,
          life: maxLife,
          maxLife,
          r: s,
          g: s,
          b: s,
          ember: true,
          peakAlpha: 0.58,
        });
      }

      waves.push(
        {
          x: cx,
          y: cy,
          radius: 18,
          maxRadius: Math.max(width, height) * 0.7,
          speed: 1820,
          lineWidth: 24,
          color: 'rgba(255, 244, 195, 1)',
          alpha: 0.94,
        },
        {
          x: cx,
          y: cy,
          radius: 10,
          maxRadius: Math.max(width, height) * 0.54,
          speed: 1220,
          lineWidth: 11,
          color: 'rgba(249, 115, 22, 1)',
          alpha: 0.85,
        }
      );
    }

    if (event.mode === 'defuse') {
      // 1. Pressurized bomb fizz-out steam jets ("bom xì!")
      for (let i = 0; i < 32; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const spreadAngle = (Math.random() - 0.5) * 0.95;
        const angle = (side === -1 ? Math.PI : 0) + spreadAngle;
        const speed = 95 + Math.random() * 280;
        const maxLife = 0.55 + Math.random() * 0.5;
        const tint = Math.random() > 0.35;
        clouds.push({
          x: cx + side * (16 + Math.random() * 42),
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 48 - Math.random() * 50,
          radius: 14 + Math.random() * 20,
          grow: 64 + Math.random() * 52,
          life: maxLife,
          maxLife,
          r: tint ? 210 : 167,
          g: tint ? 245 : 243,
          b: tint ? 235 : 208,
          ember: false,
          peakAlpha: 0.42,
        });
      }

      // Cool mint pressure ring
      waves.push({
        x: cx,
        y: cy,
        radius: 12,
        maxRadius: 240,
        speed: 620,
        lineWidth: 6,
        color: 'rgba(110, 231, 183, 1)',
        alpha: 0.65,
      });

      // Tiny cooling fizz sparks right around cut
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 190;
        const maxLife = 0.3 + Math.random() * 0.25;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: maxLife,
          maxLife,
          size: 2 + Math.random() * 2.2,
          color: '#a7f3d0',
          gravity: 160,
          drag: 0.94,
        });
      }

      // 2. Celebratory fireworks launching right after the fizz-out!
      const positions = [0.24, 0.76, 0.5];
      positions.forEach((ratio, idx) => {
        const startX = width * (ratio + (Math.random() - 0.5) * 0.08);
        const targetY = height * (0.18 + Math.random() * 0.16);
        const travel = height - targetY;
        rockets.push({
          delay: 0.38 + idx * 0.28,
          x: startX,
          y: height * 0.96,
          vx: (Math.random() - 0.5) * 45,
          vy: -Math.min(1080, travel * 2.35),
          targetY,
          palette: FIREWORK_PALETTES[idx % FIREWORK_PALETTES.length],
          launched: false,
          burst: false,
          trail: [],
        });
      });
    }

    if (event.mode === 'finale') {
      const positions = [0.18, 0.82, 0.36, 0.64, 0.5, 0.28];
      positions.forEach((ratio, idx) => {
        const startX = width * (ratio + (Math.random() - 0.5) * 0.08);
        const targetY = height * (0.16 + Math.random() * 0.22);
        const travel = height - targetY;
        rockets.push({
          delay: 0.08 + idx * 0.32,
          x: startX,
          y: height * 0.98,
          vx: (Math.random() - 0.5) * 60,
          vy: -Math.min(1150, travel * 2.4),
          targetY,
          palette: FIREWORK_PALETTES[idx % FIREWORK_PALETTES.length],
          launched: false,
          burst: false,
          trail: [],
        });
      });
    }

    const burstRocket = (r: Rocket) => {
      r.burst = true;
      const count = event.mode === 'finale' ? 68 : 54;
      // Soft halo flash
      waves.push({
        x: r.x,
        y: r.y,
        radius: 6,
        maxRadius: 120,
        speed: 440,
        lineWidth: 4,
        color: r.palette[0].startsWith('#') ? 'rgba(255, 250, 220, 1)' : r.palette[0],
        alpha: 0.55,
      });

      for (let i = 0; i < count; i++) {
        const ringFactor = i % 3 === 0 ? 0.62 : 1;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = (150 + Math.random() * 210) * ringFactor;
        const maxLife = 0.78 + Math.random() * 0.55;
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          size: 2.1 + Math.random() * 2.4,
          color: r.palette[i % r.palette.length],
          gravity: 195,
          drag: 0.955,
          twinkle: i % 4 === 0,
        });
      }
    };

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);
      let active = false;

      // 1. Steam / Smoke clouds
      for (const c of clouds) {
        if (c.life <= 0) continue;
        active = true;
        c.life -= dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.955;
        c.vy *= 0.96;
        c.radius += c.grow * dt;
        const progress = 1 - Math.max(0, c.life) / c.maxLife;
        const alpha = progress < 0.18 ? (progress / 0.18) * c.peakAlpha : (1 - progress) * c.peakAlpha;
        const emberTint = c.ember && progress < 0.35 ? 1 - progress / 0.35 : 0;
        const cr = Math.min(255, Math.floor(c.r + emberTint * 168));
        const cg = Math.min(255, Math.floor(c.g + emberTint * 56));
        const cb = Math.min(255, Math.floor(c.b + emberTint * 10));
        const grad = ctx.createRadialGradient(c.x, c.y, c.radius * 0.1, c.x, c.y, c.radius);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha})`);
        grad.addColorStop(1, `rgba(${c.r}, ${c.g}, ${c.b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Incandescent fireball (explosion only)
      if (fireballLife > 0) {
        active = true;
        fireballLife -= dt;
        const t = 1 - Math.max(0, fireballLife) / fireballMax;
        const r = 75 + t * 305;
        const alpha = (1 - t) * (1 - t * 0.35);
        const grad = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
        grad.addColorStop(0, `rgba(255, 255, 248, ${alpha})`);
        grad.addColorStop(0.26, `rgba(253, 224, 71, ${alpha * 0.94})`);
        grad.addColorStop(0.56, `rgba(249, 115, 22, ${alpha * 0.8})`);
        grad.addColorStop(0.84, `rgba(185, 28, 28, ${alpha * 0.44})`);
        grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Shockwave / Steam / Halo rings
      for (const w of waves) {
        if (w.radius >= w.maxRadius) continue;
        active = true;
        w.radius += w.speed * dt;
        const t = w.radius / w.maxRadius;
        const alpha = Math.max(0, (1 - t) * w.alpha);
        ctx.save();
        ctx.strokeStyle = w.color.replace('1)', `${alpha})`);
        ctx.lineWidth = Math.max(1.5, w.lineWidth * (1 - t));
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Firework launch rockets
      for (const r of rockets) {
        if (r.burst) continue;
        active = true;
        if (elapsed < r.delay) continue;
        r.launched = true;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 420 * dt;

        // Draw golden comet tail
        if (r.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2.8;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let i = 1; i < r.trail.length; i++) {
            ctx.lineTo(r.trail[i].x, r.trail[i].y);
          }
          ctx.lineTo(r.x, r.y);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -40) {
          burstRocket(r);
        }
      }

      // 5. Metallic shrapnel shards (explosion only)
      for (const sh of shards) {
        if (sh.life <= 0) continue;
        active = true;
        sh.life -= dt;
        sh.vy += 680 * dt;
        sh.vx *= 0.985;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.angle += sh.vAngle * dt;
        const alpha = Math.max(0, sh.life / sh.maxLife);
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.angle);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sh.color;
        ctx.fillRect(-sh.w / 2, -sh.h / 2, sh.w, sh.h);
        ctx.restore();
      }

      // 6. Velocity-trailed sparks & firework starbursts
      ctx.save();
      ctx.lineCap = 'round';
      for (const sp of sparks) {
        if (sp.life <= 0) continue;
        active = true;
        const px = sp.x;
        const py = sp.y;
        sp.life -= dt;
        sp.vy += sp.gravity * dt;
        sp.vx *= sp.drag;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const baseAlpha = Math.max(0, sp.life / sp.maxLife);
        const alpha = sp.twinkle && Math.random() > 0.55 ? baseAlpha * 0.25 : baseAlpha;
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = sp.size * (0.4 + baseAlpha * 0.65);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }
      ctx.restore();

      if (active) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [event]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 w-full h-full"
      aria-hidden="true"
    />
  );
};
