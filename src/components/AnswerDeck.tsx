import React from 'react';
import { Ban, Check, X } from 'lucide-react';
import { ActiveWire } from '../types/game';

interface AnswerDeckProps {
  wires: ActiveWire[];
  hoveredSlot: string | null;
  onHoverSlot: (slot: string | null) => void;
  onCutWire: (slotKey: 'A' | 'B' | 'C' | 'D', clientOrigin?: { x: number; y: number }) => void;
  disabled: boolean;
  revealCorrect?: boolean;
}

const SWATCH_META: Record<ActiveWire['colorKey'], { bg: string; label: string }> = {
  red: { bg: 'bg-gradient-to-b from-red-400 to-red-700', label: 'Cáp đỏ' },
  amber: { bg: 'bg-gradient-to-b from-amber-300 to-amber-600', label: 'Cáp vàng' },
  sky: { bg: 'bg-gradient-to-b from-sky-300 to-sky-600', label: 'Cáp xanh dương' },
  emerald: { bg: 'bg-gradient-to-b from-emerald-300 to-emerald-600', label: 'Cáp xanh lá' },
};

export const AnswerDeck: React.FC<AnswerDeckProps> = ({
  wires,
  hoveredSlot,
  onHoverSlot,
  onCutWire,
  disabled,
  revealCorrect = false,
}) => {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
      role="group"
      aria-label="Các lựa chọn cắt dây"
    >
      {wires.map((wire) => {
        const swatch = SWATCH_META[wire.colorKey];
        const isHovered = hoveredSlot === wire.slotKey && wire.state === 'intact' && !disabled;
        const isCorrect = wire.state === 'cut_correct' || (revealCorrect && wire.isCorrect);
        const isWrong = wire.state === 'cut_wrong';
        const isEliminated = wire.state === 'eliminated';
        const canClick = !disabled && wire.state === 'intact';

        let stateBorder = 'border-slate-700/80 text-slate-100';
        let extraStyle = 'key-switch';
        if (isHovered) {
          stateBorder = 'border-amber-400 text-white shadow-[0_0_0_1px_rgba(251,191,36,0.4),0_4px_0_#0a0d10]';
        } else if (isCorrect) {
          extraStyle = 'bg-emerald-950/65 shadow-[0_3px_0_#022c22]';
          stateBorder = 'border-emerald-400/90 text-emerald-50';
        } else if (isWrong) {
          extraStyle = 'bg-red-950/70 shadow-[0_3px_0_#450a0a]';
          stateBorder = 'border-red-500/90 text-red-100';
        } else if (isEliminated) {
          extraStyle = 'bg-slate-900/50 shadow-none';
          stateBorder = 'border-slate-800/80 text-slate-500';
        }

        return (
          <button
            key={wire.slotKey}
            type="button"
            disabled={!canClick}
            onMouseEnter={() => {
              if (canClick) onHoverSlot(wire.slotKey);
            }}
            onMouseLeave={() => {
              if (hoveredSlot === wire.slotKey) onHoverSlot(null);
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              onCutWire(wire.slotKey, {
                x: rect.left + rect.width / 2,
                y: rect.top - 80,
              });
            }}
            className={`group relative flex items-start gap-3.5 text-left rounded-xl border px-4 py-3.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${extraStyle} ${stateBorder} ${
              canClick ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            {/* Mechanical key cap */}
            <div className="flex flex-col items-center gap-1.5 shrink-0 pt-0.5">
              <span
                className={`w-9 h-9 rounded-lg font-mono text-sm font-bold flex items-center justify-center border shadow-inner transition-colors ${
                  isCorrect
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                    : isWrong
                      ? 'bg-red-600 border-red-400 text-white'
                      : isEliminated
                        ? 'bg-slate-900 border-slate-800 text-slate-600'
                        : 'bg-[#0b0e12] border-slate-600/90 text-slate-100 group-hover:border-amber-400 group-hover:text-amber-300'
                }`}
              >
                {isCorrect ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : isWrong ? (
                  <X className="w-4 h-4 stroke-[3]" />
                ) : isEliminated ? (
                  <Ban className="w-4 h-4" />
                ) : (
                  wire.slotKey
                )}
              </span>
              <span
                className={`w-9 h-1.5 rounded-full ${swatch.bg} ${isEliminated ? 'opacity-25' : 'opacity-95'}`}
                aria-hidden="true"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                <span className={isEliminated ? 'text-slate-600' : 'text-slate-400'}>
                  {swatch.label}
                </span>
                {isCorrect && (
                  <span className="font-semibold text-emerald-400 whitespace-nowrap">Đáp án đúng</span>
                )}
                {isWrong && (
                  <span className="font-semibold text-red-400 whitespace-nowrap">Kích nổ</span>
                )}
                {isEliminated && (
                  <span className="font-medium text-amber-400/75 whitespace-nowrap">Đã loại</span>
                )}
              </div>
              <div
                className={`text-sm sm:text-[15px] font-medium leading-snug ${
                  isEliminated ? 'line-through decoration-slate-600' : ''
                }`}
              >
                {wire.text}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
