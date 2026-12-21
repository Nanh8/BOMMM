import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/questions';
import { RoundRecord } from '../types/game';

interface ReviewLedgerProps {
  records?: RoundRecord[];
  firstPassWrongIds?: number[];
  onClose?: () => void;
  title?: string;
}

export const ReviewLedger: React.FC<ReviewLedgerProps> = ({
  records,
  firstPassWrongIds,
  onClose,
  title = 'Sổ tay ôn tập (10 câu gốc)',
}) => {
  const wrongSet = new Set(firstPassWrongIds || []);
  const latestById = new Map<number, RoundRecord>();
  records?.forEach((r) => latestById.set(r.questionId, r));

  return (
    <div className="w-full max-w-4xl mx-auto animate-pop-in print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
            {title}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Toàn bộ câu hỏi Digital Markets &amp; E-Commerce kèm giải thích tiếng Việt ngắn gọn.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Quay lại
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-800/80 mt-2">
        {QUIZ_QUESTIONS.map((q) => {
          const correctOpt = q.options.find((o) => o.originalKey === q.correctKey);
          const rec = latestById.get(q.id);
          const hadFirstPassError = wrongSet.has(q.id);

          return (
            <article key={q.id} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-amber-400 tabular-nums">
                    {String(q.id).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.topic}</span>
                </div>
                {rec && (
                  <div
                    className={`flex items-center gap-1.5 font-medium ${
                      hadFirstPassError ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {hadFirstPassError ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {hadFirstPassError ? 'Sai lượt đầu · Đã gỡ lại' : 'Đúng ngay lần đầu'} ·{' '}
                      <span className="font-mono tabular-nums">{rec.defuseTimeSec.toFixed(1)}s</span>
                    </span>
                  </div>
                )}
              </div>

              <h3 className="text-base sm:text-lg font-semibold text-slate-100 leading-snug">
                {q.question}
              </h3>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-2 text-sm">
                <span className="font-mono font-semibold text-emerald-400">
                  Đáp án {q.correctKey}:
                </span>
                <span className="text-emerald-300 font-medium">{correctOpt?.text}</span>
              </div>

              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed max-w-3xl">
                {q.explanationVi}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
};
