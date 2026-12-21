import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Scissors, ShieldCheck, Snowflake, X, Zap } from 'lucide-react';
import { ActiveWire, QuestionLampStatus, QuizQuestion } from '../types/game';

interface SparkBurst {
  id: number;
  x: number;
  y: number;
  color: string;
  particles: { id: number; tx: number; ty: number; size: number }[];
}

interface BombChassisProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  lampStatuses: Record<number, QuestionLampStatus>;
  isRetryRound: boolean;
  retryStepLabel?: string;
  wires: ActiveWire[];
  hoveredSlot: string | null;
  onHoverSlot: (slot: string | null) => void;
  onCutWire: (
    slotKey: 'A' | 'B' | 'C' | 'D',
    cutX?: number,
    clientOrigin?: { x: number; y: number }
  ) => void;
  timeRemaining: number;
  maxTime: number;
  defusedCount: number;
  explodedCount: number;
  isFrozen: boolean;
  freezeRemaining: number;
  isExploded: boolean;
  isDefused: boolean;
  hintVisible: boolean;
  shakeMode: 'none' | 'soft' | 'detonate';
  disabled: boolean;
  cutCoords: Record<string, number>;
}

const WIRE_META: Record<
  ActiveWire['colorKey'],
  { light: string; mid: string; dark: string; glow: string; label: string }
> = {
  red: {
    light: '#f87171',
    mid: '#dc2626',
    dark: '#450a0a',
    glow: 'rgba(239, 68, 68, 0.58)',
    label: 'Đỏ',
  },
  amber: {
    light: '#fde047',
    mid: '#d97706',
    dark: '#451a03',
    glow: 'rgba(245, 158, 11, 0.58)',
    label: 'Vàng',
  },
  sky: {
    light: '#7dd3fc',
    mid: '#0284c7',
    dark: '#082f49',
    glow: 'rgba(14, 165, 233, 0.58)',
    label: 'Xanh dương',
  },
  emerald: {
    light: '#6ee7b7',
    mid: '#059669',
    dark: '#022c22',
    glow: 'rgba(16, 185, 129, 0.58)',
    label: 'Xanh lá',
  },
};

const VIEW_W = 720;
const BAY_LEFT = 96;
const BAY_RIGHT = 624;

const TorxScrew: React.FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 16 16"
    className={`pointer-events-none absolute w-3.5 h-3.5 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="torx-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="8" r="7" fill="#181c21" stroke="#475569" strokeWidth="1" />
    <circle cx="8" cy="8" r="5.2" fill="url(#torx-grad)" />
    <path
      d="M 8 4.2 L 9.1 6.2 L 11.4 6.2 L 10.1 8 L 11.4 9.8 L 9.1 9.8 L 8 11.8 L 6.9 9.8 L 4.6 9.8 L 5.9 8 L 4.6 6.2 L 6.9 6.2 Z"
      fill="#0d1115"
    />
  </svg>
);

const AnalogGauge: React.FC<{
  pressure: number;
  isDefused: boolean;
  isExploded: boolean;
  isFrozen: boolean;
}> = ({ pressure, isDefused, isExploded, isFrozen }) => {
  // Angle maps 0..1 pressure -> -72deg .. +72deg
  const clamped = Math.max(0, Math.min(1, pressure));
  const angle = isDefused ? -72 : isExploded ? 76 : -72 + clamped * 144;
  const jitter = !isDefused && !isExploded && !isFrozen && clamped > 0.68 ? Math.sin(Date.now() * 0.04) * 3.5 : 0;

  return (
    <div className="hidden sm:flex flex-col items-center shrink-0" aria-hidden="true">
      <svg viewBox="0 0 64 40" className="w-16 h-10">
        <defs>
          <radialGradient id="dial-bg" cx="50%" cy="85%" r="75%">
            <stop offset="0%" stopColor="#1e252d" />
            <stop offset="100%" stopColor="#090b0e" />
          </radialGradient>
        </defs>
        <path
          d="M 6 36 A 26 26 0 0 1 58 36 Z"
          fill="url(#dial-bg)"
          stroke="#475569"
          strokeWidth="1.4"
        />
        {/* Safe arc */}
        <path
          d="M 12 34 A 20 20 0 0 1 28 15"
          fill="none"
          stroke={isDefused ? '#34d399' : '#10b981'}
          strokeWidth="3"
          opacity="0.7"
        />
        {/* Warning arc */}
        <path
          d="M 29 14.8 A 20 20 0 0 1 43 17"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="3"
          opacity="0.8"
        />
        {/* Danger red arc */}
        <path
          d="M 44 17.6 A 20 20 0 0 1 52 34"
          fill="none"
          stroke="#ef4444"
          strokeWidth="3.2"
          opacity="0.92"
        />
        {/* Needle */}
        <g transform={`translate(32, 34) rotate(${angle + jitter})`}>
          <line
            x1="0"
            y1="2"
            x2="0"
            y2="-21"
            stroke={isDefused ? '#34d399' : isFrozen ? '#38bdf8' : '#f87171'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
        <circle cx="32" cy="34" r="3.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1" />
      </svg>
      <span className="font-mono text-[9px] text-slate-400 leading-none -mt-0.5 tracking-wider">
        ÁP SUẤT
      </span>
    </div>
  );
};

export const BombChassis: React.FC<BombChassisProps> = ({
  question,
  questionIndex,
  totalQuestions,
  lampStatuses,
  isRetryRound,
  retryStepLabel,
  wires,
  hoveredSlot,
  onHoverSlot,
  onCutWire,
  timeRemaining,
  maxTime,
  defusedCount,
  explodedCount,
  isFrozen,
  freezeRemaining,
  isExploded,
  isDefused,
  hintVisible,
  shakeMode,
  disabled,
  cutCoords,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [slashPoints, setSlashPoints] = useState<{ x: number; y: number }[]>([]);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const lastSlashPointRef = useRef<{ x: number; y: number } | null>(null);
  const [sparks, setSparks] = useState<SparkBurst[]>([]);
  const sparkIdRef = useRef(0);
  const prevCutStatesRef = useRef<Record<string, ActiveWire['state']>>({});

  const isTwoWire = wires.length === 2;
  const viewH = isTwoWire ? 188 : 268;

  const wirePositions = useMemo(() => {
    const count = wires.length;
    const topPad = isTwoWire ? 56 : 42;
    const bottomPad = isTwoWire ? 56 : 42;
    const usable = viewH - topPad - bottomPad;
    return wires.map((wire, idx) => {
      const y = count === 1 ? viewH / 2 : topPad + (usable / (count - 1)) * idx;
      const sag = isTwoWire ? (idx === 0 ? -12 : 14) : idx % 2 === 0 ? 11 : -10;
      return { wire, y, sag, idx };
    });
  }, [wires, isTwoWire, viewH]);

  const spawnSparks = (x: number, y: number, color: string) => {
    sparkIdRef.current += 1;
    const id = sparkIdRef.current;
    const particles = Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.4;
      const dist = 28 + Math.random() * 58;
      return {
        id: i,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist,
        size: 2.2 + Math.random() * 3.5,
      };
    });
    setSparks((prev) => [...prev.slice(-4), { id, x, y, color, particles }]);
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((b) => b.id !== id));
    }, 520);
  };

  useEffect(() => {
    const prevMap = prevCutStatesRef.current;
    const nextMap: Record<string, ActiveWire['state']> = {};
    for (const pos of wirePositions) {
      const key = `${question.id}-${pos.wire.slotKey}`;
      nextMap[key] = pos.wire.state;
      if (
        prevMap[key] === 'intact' &&
        (pos.wire.state === 'cut_correct' || pos.wire.state === 'cut_wrong') &&
        cutCoords[pos.wire.slotKey] === undefined
      ) {
        spawnSparks(VIEW_W / 2, pos.y + pos.sag, pos.wire.isCorrect ? '#34d399' : '#fb923c');
      }
    }
    prevCutStatesRef.current = nextMap;
  }, [wirePositions, question.id, cutCoords]);

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * viewH,
    };
  };

  const triggerWireCut = (
    wire: ActiveWire,
    x: number,
    y: number,
    clientOrigin?: { x: number; y: number }
  ) => {
    if (disabled || wire.state !== 'intact') return;
    const clampedX = Math.max(BAY_LEFT + 76, Math.min(BAY_RIGHT - 76, x));
    spawnSparks(clampedX, y, wire.isCorrect ? '#34d399' : '#fb923c');
    onCutWire(wire.slotKey, clampedX, clientOrigin);
  };

  const checkSwipeCrossings = (
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    clientOrigin: { x: number; y: number }
  ) => {
    if (disabled) return;
    for (const pos of wirePositions) {
      if (pos.wire.state !== 'intact') continue;
      const midX = (p1.x + p2.x) / 2;
      if (midX < BAY_LEFT + 14 || midX > BAY_RIGHT - 14) continue;
      const t = (midX - BAY_LEFT) / (BAY_RIGHT - BAY_LEFT);
      const wireYAtX = pos.y + 4 * pos.sag * t * (1 - t);
      const minY = Math.min(p1.y, p2.y) - 10;
      const maxY = Math.max(p1.y, p2.y) + 10;
      if (wireYAtX >= minY && wireYAtX <= maxY && Math.abs(p1.y - p2.y) > 4) {
        triggerWireCut(pos.wire, midX, wireYAtX, clientOrigin);
        break;
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    setIsSwiping(true);
    lastSlashPointRef.current = pt;
    setSlashPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (pt) setPointerPos(pt);
    if (!isSwiping || disabled || !pt) return;
    if (lastSlashPointRef.current) {
      checkSwipeCrossings(lastSlashPointRef.current, pt, { x: e.clientX, y: e.clientY });
    }
    lastSlashPointRef.current = pt;
    setSlashPoints((prev) => [...prev.slice(-10), pt]);
  };

  const endSwipe = () => {
    setIsSwiping(false);
    lastSlashPointRef.current = null;
    window.setTimeout(() => setSlashPoints([]), 120);
  };

  const timerRatio = Math.max(0, Math.min(1, timeRemaining / maxTime));
  const pressure = 1 - timerRatio;
  const isCritical = !isFrozen && !isExploded && !isDefused && timeRemaining <= 7;
  const isWarning = !isFrozen && !isCritical && !isExploded && !isDefused && timeRemaining <= 12;

  const formattedTime = useMemo(() => {
    const safe = Math.max(0, timeRemaining);
    const secs = Math.floor(safe);
    const tenths = Math.floor((safe - secs) * 10);
    return `${String(secs).padStart(2, '0')}.${tenths}`;
  }, [timeRemaining]);

  const shakeClass =
    shakeMode === 'detonate'
      ? 'animate-shake-detonate'
      : shakeMode === 'soft'
        ? 'animate-shake-soft'
        : '';

  const strokeWidth = isTwoWire ? 20 : 14;
  const totalBars = 8;
  const litBars = isDefused ? 1 : isExploded ? totalBars : Math.max(1, Math.ceil(pressure * totalBars));

  return (
    <section
      key={`${question.id}-${isRetryRound ? 'r' : 'f'}`}
      className={`chassis-plate relative rounded-2xl border border-slate-600/65 overflow-hidden transition-all duration-200 animate-bomb-deploy ${
        isExploded
          ? 'chassis-exploded'
          : isDefused
            ? 'chassis-safe'
            : isFrozen
              ? 'chassis-frozen'
              : ''
      } ${shakeClass}`}
    >
      {/* Top machined anodized rail with hazard ends & live 10-bomb diode strip (shows persistent red X mark on failed bombs!) */}
      <div className="flex items-center h-7 bg-[#13171c] border-b border-black/70 px-3 gap-3">
        <div className="hazard-strip h-2 w-12 sm:w-20 rounded-xs opacity-90 shrink-0" />
        <div
          className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2"
          aria-label={`Tiến độ ${totalQuestions} quả bom`}
        >
          {Array.from({ length: totalQuestions }, (_, i) => {
            const qId = i + 1;
            const status = lampStatuses[qId] || 'pending';
            const isActive = qId === question.id;

            if (status === 'exploded') {
              return (
                <span
                  key={qId}
                  title={`Bom ${qId}: Đã nổ (sẽ quay lại)`}
                  className={`inline-flex items-center justify-center w-5 h-3.5 rounded-full bg-red-600 border border-red-300 shadow-[0_0_9px_rgba(239,68,68,0.9)] ${
                    isActive ? 'ring-2 ring-amber-300/90' : ''
                  }`}
                >
                  <X className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                </span>
              );
            }
            if (status === 'retrying') {
              return (
                <span
                  key={qId}
                  title={`Bom ${qId}: Đang gỡ lại`}
                  className="inline-flex items-center justify-center w-5 h-3.5 rounded-full bg-red-500 border border-amber-200 animate-beacon-pulse shadow-[0_0_10px_rgba(239,68,68,0.95)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-200" />
                </span>
              );
            }
            if (status === 'defused') {
              return (
                <span
                  key={qId}
                  title={`Bom ${qId}: Đã gỡ thành công`}
                  className="w-5 h-2.5 rounded-full bg-emerald-400 border border-emerald-200 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                />
              );
            }
            if (status === 'cleared_after_retry') {
              return (
                <span
                  key={qId}
                  title={`Bom ${qId}: Đã gỡ lại thành công`}
                  className="w-5 h-2.5 rounded-full bg-emerald-400 border border-amber-300 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
                />
              );
            }
            return (
              <span
                key={qId}
                title={`Bom ${qId}`}
                className={`w-5 h-2 rounded-full border transition-all duration-200 ${
                  isActive
                    ? isCritical
                      ? 'bg-red-500 border-red-200 animate-beacon-pulse shadow-[0_0_10px_rgba(239,68,68,0.9)]'
                      : 'bg-amber-400 border-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.75)]'
                    : 'bg-slate-800 border-slate-700'
                }`}
              />
            );
          })}
        </div>
        <div className="hazard-strip h-2 w-12 sm:w-20 rounded-xs opacity-90 shrink-0" />
      </div>

      {/* Rubberized side grip bumpers */}
      <div className="pointer-events-none hidden md:block absolute left-0 top-16 bottom-16 w-1.5 bg-gradient-to-b from-slate-700/60 via-slate-900 to-slate-700/60 rounded-r" />
      <div className="pointer-events-none hidden md:block absolute right-0 top-16 bottom-16 w-1.5 bg-gradient-to-b from-slate-700/60 via-slate-900 to-slate-700/60 rounded-l" />

      {/* Corner Torx Screws */}
      <TorxScrew className="top-8 left-3.5" />
      <TorxScrew className="top-8 right-3.5" />
      <TorxScrew className="bottom-3.5 left-3.5" />
      <TorxScrew className="bottom-3.5 right-3.5" />

      {/* Subtle venting steam wisps when time is critical (< 7s) */}
      {isCritical && (
        <>
          <div
            className="pointer-events-none absolute top-24 left-12 w-10 h-10 rounded-full bg-slate-200/35 blur-md animate-steam-wisp"
            style={{ '--sx': '-26px' } as React.CSSProperties}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute top-24 right-12 w-10 h-10 rounded-full bg-slate-200/35 blur-md animate-steam-wisp"
            style={{ '--sx': '26px', animationDelay: '0.6s' } as React.CSSProperties}
            aria-hidden="true"
          />
        </>
      )}

      {/* Console Instrument Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-9 pt-4 pb-4 border-b border-black/55 relative">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/[0.06]" />

        {/* Left: Defused / Exploded counts + Armed LED */}
        <div className="flex items-center gap-3.5 min-w-[155px]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-400 leading-none">Đã gỡ</div>
              <div className="font-mono text-base font-bold tabular-nums text-emerald-300 leading-tight mt-0.5">
                {defusedCount}
              </div>
            </div>
          </div>
          <div className="w-px h-7 bg-slate-700/80" />
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-400 leading-none">Nổ</div>
              <div className="font-mono text-base font-bold tabular-nums text-red-300 leading-tight mt-0.5">
                {explodedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Analog Pressure Gauge + Smoked-Glass Timer + Heat Bars */}
        <div className="flex items-center gap-3.5">
          <AnalogGauge
            pressure={pressure}
            isDefused={isDefused}
            isExploded={isExploded}
            isFrozen={isFrozen}
          />

          <div className="flex flex-col items-center">
            <div
              className={`lcd-well relative rounded-xl px-6 py-2 flex items-center gap-2.5 border transition-colors ${
                isExploded
                  ? 'border-red-500/85'
                  : isDefused
                    ? 'border-emerald-400/85'
                    : isFrozen
                      ? 'border-sky-400/75'
                      : isCritical
                        ? 'border-red-500/85'
                        : 'border-slate-700/90'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-0 rounded-xl opacity-15"
                style={{
                  background: 'linear-gradient(125deg, #fff 0%, transparent 42%, transparent 100%)',
                }}
              />
              {isExploded ? (
                <>
                  <Flame className="w-5 h-5 text-red-400 shrink-0" />
                  <span className="font-mono font-bold text-3xl sm:text-4xl tracking-wider text-red-400 led-glow-red leading-none">
                    BOOM
                  </span>
                </>
              ) : isDefused ? (
                <>
                  <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
                  <span className="font-mono font-bold text-3xl sm:text-4xl tracking-wider text-emerald-300 leading-none">
                    SAFE
                  </span>
                </>
              ) : (
                <>
                  {isFrozen ? (
                    <Snowflake className="w-4 h-4 text-sky-300 shrink-0" />
                  ) : isCritical ? (
                    <Flame className="w-4 h-4 text-red-400 animate-beacon-pulse shrink-0" />
                  ) : null}
                  <span
                    className={`font-mono font-bold tabular-nums text-3xl sm:text-4xl tracking-wider leading-none ${
                      isFrozen
                        ? 'text-sky-300 led-glow-sky'
                        : isCritical
                          ? 'text-red-400 led-glow-red'
                          : isWarning
                            ? 'text-amber-300 led-glow-amber'
                            : 'text-amber-400 led-glow-amber'
                    }`}
                  >
                    {formattedTime}
                  </span>
                  <span className="font-mono text-xs text-slate-500 self-end pb-0.5">s</span>
                </>
              )}
            </div>
            {isFrozen && !isExploded && !isDefused && (
              <span className="mt-1 text-xs font-medium text-sky-300 tabular-nums">
                Đóng băng mạch · {freezeRemaining.toFixed(1)}s
              </span>
            )}
          </div>

          {/* Charge/Heat Column */}
          <div className="hidden sm:flex flex-col-reverse gap-1" aria-hidden="true">
            {Array.from({ length: totalBars }, (_, i) => {
              const active = i < litBars;
              const hot = i >= 5;
              return (
                <div
                  key={i}
                  className={`w-2.5 h-1 rounded-[1px] transition-colors duration-150 ${
                    !active
                      ? 'bg-slate-800'
                      : isDefused
                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                        : isFrozen
                          ? 'bg-sky-400/80'
                          : isExploded || hot
                            ? 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]'
                            : 'bg-amber-400/90'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Right: Bomb Module Serial */}
        <div className="text-right min-w-[155px]">
          <div className="font-mono text-sm font-bold tabular-nums text-slate-100">
            {isRetryRound && retryStepLabel
              ? retryStepLabel
              : `BOM ${String(questionIndex + 1).padStart(2, '0')} / ${String(totalQuestions).padStart(2, '0')}`}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">
            {question.serialCode} · {question.topic}
          </div>
        </div>
      </div>

      {/* Slim recessed countdown rail */}
      <div className="h-1.5 w-full bg-[#090c0f] overflow-hidden border-b border-white/[0.04]">
        <div
          className={`h-full transition-[transform,background-color] duration-100 ease-linear origin-left ${
            isExploded
              ? 'bg-red-600'
              : isDefused
                ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.85)]'
                : isFrozen
                  ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]'
                  : isCritical
                    ? 'bg-gradient-to-r from-red-600 to-orange-400 shadow-[0_0_12px_rgba(239,68,68,0.8)]'
                    : 'bg-gradient-to-r from-amber-600 to-amber-300'
          }`}
          style={{ transform: `scaleX(${isExploded || isDefused ? 1 : timerRatio})` }}
        />
      </div>

      {/* Question LCD Module */}
      <div className="px-5 sm:px-8 pt-5 pb-4">
        <div className="lcd-well relative rounded-xl px-5 py-4 border border-slate-800/90 overflow-hidden">
          {isExploded && (
            <svg
              viewBox="0 0 600 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
              aria-hidden="true"
            >
              <path
                d="M 280 0 L 295 36 L 265 62 L 302 120 M 295 36 L 348 52 L 385 42 M 265 62 L 210 76 L 175 104 M 295 36 L 245 18"
                fill="none"
                stroke="#fca5a5"
                strokeWidth="1.2"
              />
            </svg>
          )}
          <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2">
            <span>
              {isRetryRound
                ? 'Vòng gỡ lại · '
                : ''}
              {isTwoWire ? 'Mạch áp cao · 2 cáp đôi' : 'Mạch phân nhánh · 4 cáp bện'}
            </span>
            <span className={isDefused ? 'text-emerald-400 font-medium' : isExploded ? 'text-red-400 font-medium' : 'text-slate-500'}>
              {isDefused
                ? 'Đã xì áp an toàn — chuẩn bị pháo hoa'
                : isExploded
                  ? 'Đã đánh dấu đỏ — bấm chuyển câu khi sẵn sàng'
                  : 'Cắt sai là nổ ngay — đọc kỹ trước khi cắt'}
            </span>
          </div>
          <h2 className="relative text-lg sm:text-xl md:text-[22px] font-semibold leading-snug text-slate-50 [text-wrap:balance]">
            {question.question}
          </h2>
          {hintVisible && !isExploded && !isDefused && (
            <div className="relative mt-3 pt-2.5 border-t border-slate-800/90 text-xs sm:text-sm text-amber-200/95 animate-pop-in">
              Gợi ý: {question.hintVi}
            </div>
          )}
        </div>
      </div>

      {/* Recessed Armored Wire Chamber */}
      <div className="px-5 sm:px-8 pb-6">
        <div
          className="relative rounded-xl border border-slate-800 overflow-hidden select-none touch-none"
          style={{
            background: 'radial-gradient(ellipse 85% 90% at 50% 50%, #141a20 0%, #080b0e 100%)',
            boxShadow: 'inset 0 6px 24px rgba(0,0,0,0.92), 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          {isCritical && (
            <div
              className="pointer-events-none absolute inset-0 animate-beacon-pulse"
              style={{
                background:
                  'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(220,38,38,0.22), transparent 72%)',
              }}
            />
          )}

          {isDefused && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(16,185,129,0.16), transparent 74%)',
              }}
            />
          )}

          {isExploded && (
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(12,6,4,0.82) 0%, rgba(45,14,6,0.55) 45%, rgba(0,0,0,0.45) 100%)',
              }}
            />
          )}

          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${viewH}`}
            className={`relative block w-full h-auto ${disabled ? 'cursor-default' : 'cursor-crosshair'}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endSwipe}
            onPointerLeave={() => {
              setPointerPos(null);
              endSwipe();
            }}
            onPointerCancel={endSwipe}
            role="group"
            aria-label="Khoang dây bom"
          >
            <defs>
              <linearGradient id="rail-metal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#14181d" />
                <stop offset="32%" stopColor="#353e48" />
                <stop offset="68%" stopColor="#1e242b" />
                <stop offset="100%" stopColor="#0f1216" />
              </linearGradient>

              <linearGradient id="copper-bar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="50%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#451a03" />
              </linearGradient>

              <linearGradient id="ferrule" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="45%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#291202" />
              </linearGradient>

              {(['red', 'amber', 'sky', 'emerald'] as const).map((ck) => {
                const m = WIRE_META[ck];
                return (
                  <linearGradient key={ck} id={`wire-grad-${ck}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={m.light} />
                    <stop offset="28%" stopColor={m.mid} />
                    <stop offset="78%" stopColor={m.dark} />
                    <stop offset="100%" stopColor="#050709" />
                  </linearGradient>
                );
              })}

              <pattern id="braid-amber" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
                <rect width="14" height="14" fill="transparent" />
                <rect width="4" height="14" fill="#fef08a" fillOpacity="0.28" />
              </pattern>
              <pattern id="braid-sky" width="16" height="16" patternUnits="userSpaceOnUse">
                <rect width="16" height="16" fill="transparent" />
                <rect x="0" y="0" width="5" height="16" fill="#e0f2fe" fillOpacity="0.22" />
              </pattern>
              <pattern id="braid-emerald" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                <rect width="12" height="12" fill="transparent" />
                <line x1="0" y1="0" x2="0" y2="12" stroke="#d1fae5" strokeOpacity="0.32" strokeWidth="2.4" />
              </pattern>
              <pattern id="braid-red" width="10" height="10" patternUnits="userSpaceOnUse">
                <rect width="10" height="10" fill="transparent" />
                <line x1="0" y1="0" x2="10" y2="10" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.4" />
                <line x1="10" y1="0" x2="0" y2="10" stroke="#fecaca" strokeOpacity="0.2" strokeWidth="1" />
              </pattern>
            </defs>

            {/* Cooling louver vents */}
            {Array.from({ length: 7 }, (_, i) => (
              <rect
                key={i}
                x={148 + i * 70}
                y={16}
                width="6"
                height={viewH - 32}
                rx="3"
                fill="#07090b"
                stroke="#1f252c"
                strokeWidth="0.7"
                opacity="0.75"
              />
            ))}

            {/* Molded left/right steel terminal bulkheads */}
            <rect x="18" y="12" width="78" height={viewH - 24} rx="8" fill="url(#rail-metal)" stroke="#475569" strokeWidth="1.2" />
            <rect x={BAY_RIGHT} y="12" width="78" height={viewH - 24} rx="8" fill="url(#rail-metal)" stroke="#475569" strokeWidth="1.2" />

            {/* Copper inner busbars */}
            <rect x="86" y="20" width="7" height={viewH - 40} rx="2" fill="url(#copper-bar)" opacity="0.9" />
            <rect x={BAY_RIGHT + 3} y="20" width="7" height={viewH - 40} rx="2" fill="url(#copper-bar)" opacity="0.9" />

            {/* Subtle vertical guide */}
            <line
              x1={VIEW_W / 2}
              y1={12}
              x2={VIEW_W / 2}
              y2={viewH - 12}
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="3 7"
              opacity="0.26"
            />

            {/* Live laser guide following cursor */}
            {!disabled && pointerPos && pointerPos.x > BAY_LEFT && pointerPos.x < BAY_RIGHT && (
              <line
                x1={pointerPos.x}
                y1={14}
                x2={pointerPos.x}
                y2={viewH - 14}
                stroke="#fbbf24"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                opacity="0.4"
                pointerEvents="none"
              />
            )}

            {wirePositions.map(({ wire, y, sag, idx }) => {
              const meta = WIRE_META[wire.colorKey];
              const isHovered = hoveredSlot === wire.slotKey && wire.state === 'intact' && !disabled;
              const isCut = wire.state === 'cut_correct' || wire.state === 'cut_wrong';
              const isEliminated = wire.state === 'eliminated';

              const cutX = cutCoords[wire.slotKey] ?? VIEW_W / 2;
              const tCut = (cutX - BAY_LEFT) / (BAY_RIGHT - BAY_LEFT);
              const cutY = y + 4 * sag * tCut * (1 - tCut);

              const fullPath = `M ${BAY_LEFT} ${y} Q ${(BAY_LEFT + BAY_RIGHT) / 2} ${y + sag * 2} ${BAY_RIGHT} ${y}`;

              const leftEndX = Math.max(BAY_LEFT + 38, cutX - 30);
              const leftEndY = cutY + (idx % 2 === 0 ? -22 : 22);
              const leftPath = `M ${BAY_LEFT} ${y} Q ${(BAY_LEFT + leftEndX) / 2} ${y + (leftEndY - y) * 0.22} ${leftEndX} ${leftEndY}`;

              const rightStartX = Math.min(BAY_RIGHT - 38, cutX + 30);
              const rightStartY = cutY + (idx % 2 === 0 ? 22 : -22);
              const rightPath = `M ${rightStartX} ${rightStartY} Q ${(rightStartX + BAY_RIGHT) / 2} ${y + (rightStartY - y) * 0.22} ${BAY_RIGHT} ${y}`;

              const gradUrl = `url(#wire-grad-${wire.colorKey})`;
              const braidUrl = `url(#braid-${wire.colorKey})`;
              const hoverX =
                pointerPos && pointerPos.x > BAY_LEFT + 60 && pointerPos.x < BAY_RIGHT - 60
                  ? pointerPos.x
                  : VIEW_W / 2;
              const tHov = (hoverX - BAY_LEFT) / (BAY_RIGHT - BAY_LEFT);
              const hoverY = y + 4 * sag * tHov * (1 - tHov);

              return (
                <g
                  key={wire.slotKey}
                  className={isHovered ? 'animate-wire-tension' : ''}
                  style={{ opacity: isEliminated ? 0.3 : 1, transition: 'opacity 180ms ease' }}
                >
                  {/* Left Terminal Socket */}
                  <rect
                    x="30"
                    y={y - 17}
                    width="48"
                    height="34"
                    rx="6"
                    fill="#0c1014"
                    stroke={
                      wire.state === 'cut_correct'
                        ? '#10b981'
                        : wire.state === 'cut_wrong'
                          ? '#ef4444'
                          : isHovered
                            ? '#fbbf24'
                            : '#475569'
                    }
                    strokeWidth={isHovered ? 2 : 1.4}
                  />
                  <circle
                    cx="40"
                    cy={y}
                    r="3.2"
                    fill={
                      wire.state === 'cut_correct'
                        ? '#34d399'
                        : wire.state === 'cut_wrong'
                          ? '#f87171'
                          : isEliminated
                            ? '#475569'
                            : meta.mid
                    }
                  />
                  <text
                    x="59"
                    y={y + 5.5}
                    textAnchor="middle"
                    fill={
                      wire.state === 'cut_correct'
                        ? '#6ee7b7'
                        : wire.state === 'cut_wrong'
                          ? '#fca5a5'
                          : '#f8fafc'
                    }
                    fontSize="16"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {wire.slotKey}
                  </text>

                  {/* Right Terminal Socket */}
                  <rect
                    x={BAY_RIGHT + 18}
                    y={y - 14}
                    width="48"
                    height="28"
                    rx="6"
                    fill="#0c1014"
                    stroke={
                      wire.state === 'cut_correct'
                        ? '#10b981'
                        : wire.state === 'cut_wrong'
                          ? '#ef4444'
                          : '#334155'
                    }
                    strokeWidth="1.4"
                  />
                  <text
                    x={BAY_RIGHT + 42}
                    y={y + 4.5}
                    textAnchor="middle"
                    fill={
                      wire.state === 'cut_correct'
                        ? '#34d399'
                        : wire.state === 'cut_wrong'
                          ? '#f87171'
                          : '#94a3b8'
                    }
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {wire.state === 'cut_correct'
                      ? 'SAFE'
                      : wire.state === 'cut_wrong'
                        ? 'FAIL'
                        : isEliminated
                          ? 'OFF'
                          : `CH${idx + 1}`}
                  </text>

                  {/* Crimped brass ferrules */}
                  <rect x={BAY_LEFT - 2} y={y - strokeWidth / 2 - 2} width="12" height={strokeWidth + 4} rx="2" fill="url(#ferrule)" />
                  <rect x={BAY_RIGHT - 10} y={y - strokeWidth / 2 - 2} width="12" height={strokeWidth + 4} rx="2" fill="url(#ferrule)" />

                  {/* Zip-tie harness collars near edges */}
                  <rect x={BAY_LEFT + 34} y={y - strokeWidth / 2 - 1} width="5" height={strokeWidth + 2} rx="1" fill="#0f172a" stroke="#475569" strokeWidth="0.6" />
                  <rect x={BAY_RIGHT - 39} y={y - strokeWidth / 2 - 1} width="5" height={strokeWidth + 2} rx="1" fill="#0f172a" stroke="#475569" strokeWidth="0.6" />

                  {!isCut ? (
                    <>
                      <path
                        d={fullPath}
                        fill="none"
                        stroke="#000000"
                        strokeOpacity="0.8"
                        strokeWidth={strokeWidth + 6}
                        transform="translate(0, 9)"
                      />
                      {isHovered && (
                        <path
                          d={fullPath}
                          fill="none"
                          stroke={meta.glow}
                          strokeWidth={strokeWidth + 14}
                          strokeLinecap="round"
                        />
                      )}
                      <path d={fullPath} fill="none" stroke={gradUrl} strokeWidth={strokeWidth} />
                      <path d={fullPath} fill="none" stroke={braidUrl} strokeWidth={strokeWidth} />
                      <path
                        d={fullPath}
                        fill="none"
                        stroke="#ffffff"
                        strokeOpacity={isHovered ? '0.62' : '0.32'}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        transform={`translate(0, ${-strokeWidth * 0.28})`}
                      />

                      {isEliminated && (
                        <g transform={`translate(${VIEW_W / 2}, ${y + sag})`}>
                          <rect x="-46" y="-12" width="92" height="24" rx="5" fill="#181c21" stroke="#eab308" strokeWidth="1.5" />
                          <text x="0" y="4" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                            ĐÃ LOẠI
                          </text>
                        </g>
                      )}

                      {/* Custom metallic wire-cutter shears perched right on the hovered wire */}
                      {isHovered && (
                        <g transform={`translate(${hoverX}, ${hoverY})`}>
                          <circle r="18" fill="#090c0f" fillOpacity="0.9" stroke="#fbbf24" strokeWidth="1.8" />
                          <g transform="rotate(-18)">
                            {/* Cutter steel jaws */}
                            <path d="M -2 -1 L -12 -7 L -9 -1 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
                            <path d="M -2 1 L -12 7 L -9 1 Z" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
                            {/* Pivot screw */}
                            <circle cx="-1" cy="0" r="2.2" fill="#fbbf24" />
                            {/* Insulated handles */}
                            <path d="M 1 -1.5 L 11 -7" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
                            <path d="M 1 1.5 L 11 7" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
                          </g>
                        </g>
                      )}

                      <path
                        d={fullPath}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="44"
                        className={disabled || isEliminated ? 'cursor-default' : 'cursor-pointer'}
                        onMouseEnter={() => {
                          if (!disabled && wire.state === 'intact') onHoverSlot(wire.slotKey);
                        }}
                        onMouseLeave={() => {
                          if (hoveredSlot === wire.slotKey) onHoverSlot(null);
                        }}
                        onClick={(e) => {
                          if (disabled || wire.state !== 'intact') return;
                          const pt = toSvgCoords(e.clientX, e.clientY);
                          triggerWireCut(
                            wire,
                            pt ? pt.x : VIEW_W / 2,
                            pt ? pt.y : y + sag,
                            { x: e.clientX, y: e.clientY }
                          );
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d={leftPath}
                        fill="none"
                        stroke="#000000"
                        strokeOpacity="0.65"
                        strokeWidth={strokeWidth + 4}
                        transform="translate(0, 7)"
                      />
                      <path
                        d={rightPath}
                        fill="none"
                        stroke="#000000"
                        strokeOpacity="0.65"
                        strokeWidth={strokeWidth + 4}
                        transform="translate(0, 7)"
                      />
                      <path d={leftPath} fill="none" stroke={gradUrl} strokeWidth={strokeWidth} />
                      <path d={leftPath} fill="none" stroke={braidUrl} strokeWidth={strokeWidth} />
                      <circle
                        cx={leftEndX}
                        cy={leftEndY}
                        r={strokeWidth * 0.36}
                        fill={wire.state === 'cut_wrong' ? '#fb923c' : '#34d399'}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <path d={rightPath} fill="none" stroke={gradUrl} strokeWidth={strokeWidth} />
                      <path d={rightPath} fill="none" stroke={braidUrl} strokeWidth={strokeWidth} />
                      <circle
                        cx={rightStartX}
                        cy={rightStartY}
                        r={strokeWidth * 0.36}
                        fill={wire.state === 'cut_wrong' ? '#fb923c' : '#34d399'}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                    </>
                  )}
                </g>
              );
            })}

            {slashPoints.length > 1 && (
              <polyline
                points={slashPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#fef08a"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.95"
              />
            )}

            {sparks.map((burst) => (
              <g key={burst.id} transform={`translate(${burst.x}, ${burst.y})`}>
                {burst.particles.map((p) => (
                  <circle
                    key={p.id}
                    r={p.size}
                    fill={burst.color}
                    className="animate-spark-fly"
                    style={
                      {
                        '--tx': `${p.tx}px`,
                        '--ty': `${p.ty}px`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </g>
            ))}
          </svg>

          <div className="pointer-events-none absolute bottom-2 right-3.5 z-20 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Scissors className="w-3.5 h-3.5" />
            <span>Kéo qua cáp hoặc nhấn phím A–{wires.length === 2 ? 'B' : 'D'}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
