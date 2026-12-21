import React from 'react';
import { Award, Flame, Printer, ShieldAlert, ShieldCheck, Skull } from 'lucide-react';

interface CertificateCardProps {
  wrongCountFirstPass: number;
  totalQuestions: number;
  score: number;
  fastestSec: number | null;
  difficultyLabel: string;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  totalExplosions: number;
}

interface TierSpec {
  id: 'supreme' | 'defuser' | 'bombed' | 'destruction';
  title: string;
  subtitle: string;
  ribbonText: string;
  citation: string;
  frameClass: string;
  innerBorderClass: string;
  accentText: string;
  sealBg: string;
  sealStroke: string;
  sealLabel: string;
  icon: React.ReactNode;
}

function getTierSpec(wrongCount: number): TierSpec {
  if (wrongCount === 0) {
    return {
      id: 'supreme',
      title: 'Giấy Chứng Nhận Gỡ Bom Siêu Cấp',
      subtitle: 'Hạng Xuất Sắc · Sai 0/10 câu',
      ribbonText: 'KHÔNG MỘT SAI SÓT',
      citation:
        'Đã bình tĩnh đọc vị mọi mạch điện, cắt chuẩn 100% dây đúng ngay từ lần đầu tiên và bảo toàn nguyên vẹn toàn bộ bàn gỡ bom Digital Markets.',
      frameClass: 'bg-gradient-to-br from-[#231d10] via-[#17130b] to-[#211a0e] border-amber-400/80 shadow-[0_0_60px_-16px_rgba(251,191,36,0.45)]',
      innerBorderClass: 'border-amber-300/45',
      accentText: 'text-amber-300',
      sealBg: 'from-amber-300 via-amber-500 to-yellow-700',
      sealStroke: '#fef08a',
      sealLabel: 'SIÊU CẤP',
      icon: <Award className="w-8 h-8 text-slate-950" />,
    };
  }
  if (wrongCount <= 3) {
    return {
      id: 'defuser',
      title: 'Giấy Chứng Nhận Gỡ Bom',
      subtitle: `Hạng Chuyên Viên · Sai ${wrongCount}/10 câu ở lượt đầu`,
      ribbonText: 'VƯỢT QUA THỬ THÁCH',
      citation:
        'Chứng nhận đã hoàn thành nhiệm vụ gỡ bom với kỹ năng xử lý ổn định, giữ được bình tĩnh trước áp lực thời gian và khắc phục toàn bộ các mạch bị lỗi.',
      frameClass: 'bg-gradient-to-br from-[#0e1d19] via-[#0c1412] to-[#111f1b] border-emerald-400/75 shadow-[0_0_52px_-16px_rgba(16,185,129,0.4)]',
      innerBorderClass: 'border-emerald-300/40',
      accentText: 'text-emerald-300',
      sealBg: 'from-emerald-300 via-emerald-500 to-teal-700',
      sealStroke: '#a7f3d0',
      sealLabel: 'AN TOÀN',
      icon: <ShieldCheck className="w-8 h-8 text-slate-950" />,
    };
  }
  if (wrongCount <= 6) {
    return {
      id: 'bombed',
      title: 'Giấy Chứng Nhận Bom Gỡ',
      subtitle: `Cảnh Báo Nhẹ · Sai ${wrongCount}/10 câu ở lượt đầu`,
      ribbonText: 'BOM GỠ BẠN RỒI',
      citation:
        'Tạm ghi nhận tinh thần dũng cảm không bỏ cuộc! Dù đôi lúc bom hơi chủ động "gỡ ngược" lại người chơi, bạn vẫn kiên trì quay lại xử lý nốt cả 10 câu.',
      frameClass: 'bg-gradient-to-br from-[#231810] via-[#18120e] to-[#20140c] border-orange-400/75 shadow-[0_0_50px_-16px_rgba(249,115,22,0.4)]',
      innerBorderClass: 'border-orange-300/40',
      accentText: 'text-orange-300',
      sealBg: 'from-orange-300 via-orange-500 to-amber-700',
      sealStroke: '#fed7aa',
      sealLabel: 'BOM GỠ',
      icon: <ShieldAlert className="w-8 h-8 text-slate-950" />,
    };
  }
  return {
    id: 'destruction',
    title: 'Giấy Chứng Nhận Hủy Diệt',
    subtitle: `Mức Báo Động Đỏ · Sai ${wrongCount}/10 câu ở lượt đầu`,
    ribbonText: 'CHUYÊN GIA NỔ BOM',
    citation:
      'Trao tặng danh hiệu bậc thầy pháo sáng cho màn trình diễn kích nổ liên hoàn ấn tượng nhất phòng thí nghiệm. Khuyên chân thành: nên đọc lại sổ tay ôn tập trước khi cầm kìm lần sau!',
    frameClass: 'bg-gradient-to-br from-[#240e0e] via-[#140a0a] to-[#1f0b0d] border-red-500/80 shadow-[0_0_56px_-14px_rgba(239,68,68,0.48)]',
    innerBorderClass: 'border-red-400/40',
    accentText: 'text-red-300',
    sealBg: 'from-red-400 via-red-600 to-rose-900',
    sealStroke: '#fecaca',
    sealLabel: 'HỦY DIỆT',
    icon: wrongCount >= 9 ? <Skull className="w-8 h-8 text-white" /> : <Flame className="w-8 h-8 text-white" />,
  };
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  wrongCountFirstPass,
  totalQuestions,
  score,
  fastestSec,
  difficultyLabel,
  playerName,
  onPlayerNameChange,
  totalExplosions,
}) => {
  const tier = getTierSpec(wrongCountFirstPass);
  const firstPassCorrect = Math.max(0, totalQuestions - wrongCountFirstPass);
  const today = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const certCode = `CB-${new Date().getFullYear()}-${String(1000 + score).slice(-4)}`;

  return (
    <div className={`certificate-print-area relative rounded-2xl border-2 p-3 sm:p-4 overflow-hidden ${tier.frameClass}`}>
      {/* Subtle scorched mark for lower tiers */}
      {(tier.id === 'bombed' || tier.id === 'destruction') && (
        <div
          className="pointer-events-none absolute -top-10 -right-10 w-52 h-52 rounded-full opacity-35 blur-2xl"
          style={{
            background:
              tier.id === 'destruction'
                ? 'radial-gradient(circle, #ef4444 0%, #450a0a 55%, transparent 80%)'
                : 'radial-gradient(circle, #f97316 0%, #431407 55%, transparent 80%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Inner ornate border */}
      <div className={`relative rounded-xl border p-6 sm:p-9 ${tier.innerBorderClass}`}>
        {/* Corner decorative SVG brackets */}
        <svg viewBox="0 0 28 28" className={`pointer-events-none absolute top-2.5 left-2.5 w-6 h-6 opacity-70 ${tier.accentText}`} aria-hidden="true">
          <path d="M 2 18 L 2 2 L 18 2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 28 28" className={`pointer-events-none absolute top-2.5 right-2.5 w-6 h-6 opacity-70 rotate-90 ${tier.accentText}`} aria-hidden="true">
          <path d="M 2 18 L 2 2 L 18 2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 28 28" className={`pointer-events-none absolute bottom-2.5 left-2.5 w-6 h-6 opacity-70 -rotate-90 ${tier.accentText}`} aria-hidden="true">
          <path d="M 2 18 L 2 2 L 18 2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 28 28" className={`pointer-events-none absolute bottom-2.5 right-2.5 w-6 h-6 opacity-70 rotate-180 ${tier.accentText}`} aria-hidden="true">
          <path d="M 2 18 L 2 2 L 18 2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
        </svg>

        {/* Top header */}
        <div className="text-center">
          <div className={`font-mono text-xs tracking-[0.22em] font-semibold ${tier.accentText}`}>
            {tier.ribbonText}
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-50 mt-2 leading-tight [text-wrap:balance]">
            {tier.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5">{tier.subtitle}</p>
        </div>

        {/* Recipient Name Line */}
        <div className="mt-7 text-center">
          <div className="text-xs text-slate-400 mb-2">Trân trọng trao tặng cho</div>
          <div className="max-w-sm mx-auto">
            <input
              type="text"
              value={playerName}
              onChange={(e) => onPlayerNameChange(e.target.value)}
              placeholder="Nhập tên của bạn..."
              maxLength={40}
              aria-label="Tên người nhận giấy chứng nhận"
              className="w-full text-center font-display text-3xl sm:text-4xl font-bold tracking-wide bg-transparent border-b border-slate-600 focus:border-amber-400 focus:outline-none text-slate-50 placeholder:text-slate-600 pb-1 transition-colors"
            />
          </div>
          <p className="text-sm text-slate-300 leading-relaxed max-w-xl mx-auto mt-5">
            {tier.citation}
          </p>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-7 pt-5 pb-5 border-y border-white/10 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Đúng lượt đầu</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-emerald-400 mt-0.5">
              {firstPassCorrect}/{totalQuestions}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Sai lượt đầu</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-red-400 mt-0.5">
              {wrongCountFirstPass}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Tổng lần nổ</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-orange-300 mt-0.5">
              {totalExplosions}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Điểm · Nhanh nhất</div>
            <div className="font-mono text-xl font-bold tabular-nums text-amber-300 mt-1">
              {score} · {fastestSec !== null ? `${fastestSec.toFixed(1)}s` : '--'}
            </div>
          </div>
        </div>

        {/* Footer with official Seal & Signature */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left text-xs text-slate-400">
            <div className="font-mono text-slate-300">Mã chứng nhận: {certCode}</div>
            <div className="mt-1">
              Ngày cấp: {today} · Mức độ: {difficultyLabel}
            </div>
          </div>

          {/* Embossed metallic/wax seal */}
          <div className="relative flex flex-col items-center">
            <div
              className={`w-20 h-20 rounded-full bg-gradient-to-br ${tier.sealBg} flex items-center justify-center shadow-lg border-2`}
              style={{ borderColor: tier.sealStroke }}
            >
              <div className="w-16 h-16 rounded-full border border-dashed border-black/35 flex items-center justify-center">
                {tier.icon}
              </div>
            </div>
            <span className={`font-mono text-[10px] font-bold tracking-[0.2em] mt-1.5 ${tier.accentText}`}>
              {tier.sealLabel}
            </span>
          </div>

          <div className="text-center sm:text-right">
            <div className="font-display text-lg font-bold text-slate-200 tracking-wide">
              Ban Kiểm Định Gỡ Bom
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Digital Markets &amp; E-Commerce</div>
            <button
              type="button"
              onClick={() => window.print()}
              className="print:hidden mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / Lưu chứng nhận</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
