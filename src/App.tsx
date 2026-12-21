import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Shuffle,
  Snowflake,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { AnswerDeck } from './components/AnswerDeck';
import { BombChassis } from './components/BombChassis';
import { CertificateCard } from './components/CertificateCard';
import { FxCanvas, FxEvent } from './components/FxCanvas';
import { ReviewLedger } from './components/ReviewLedger';
import { DIFFICULTIES, DIFFICULTY_ORDER, QUIZ_QUESTIONS } from './data/questions';
import {
  ActiveWire,
  DifficultyId,
  GameScreen,
  QuestionLampStatus,
  QuizQuestion,
  RecordsByDifficulty,
  RoundRecord,
} from './types/game';

const STORAGE_KEY = 'cat_bom_ecommerce_records_v2';
const NAME_STORAGE_KEY = 'cat_bom_ecommerce_player_name_v1';
const WIRE_COLORS: ActiveWire['colorKey'][] = ['red', 'amber', 'sky', 'emerald'];
const SLOT_KEYS: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
const FREEZE_DURATION = 5;

const DEFAULT_RECORDS: RecordsByDifficulty = {
  easy: { bestScore: 0, bestStreak: 0, bestDefused: 0, fastestSec: null },
  normal: { bestScore: 0, bestStreak: 0, bestDefused: 0, fastestSec: null },
  hard: { bestScore: 0, bestStreak: 0, bestDefused: 0, fastestSec: null },
};

function loadRecords(): RecordsByDifficulty {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RECORDS;
    const parsed = JSON.parse(raw) as Partial<RecordsByDifficulty>;
    return {
      easy: { ...DEFAULT_RECORDS.easy, ...(parsed.easy || {}) },
      normal: { ...DEFAULT_RECORDS.normal, ...(parsed.normal || {}) },
      hard: { ...DEFAULT_RECORDS.hard, ...(parsed.hard || {}) },
    };
  } catch {
    return DEFAULT_RECORDS;
  }
}

function saveRecords(records: RecordsByDifficulty) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function loadPlayerName(): string {
  try {
    return localStorage.getItem(NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildWiresForQuestion(question: QuizQuestion, shuffleOptions: boolean): ActiveWire[] {
  const opts =
    shuffleOptions && question.allowShuffle ? shuffleArray(question.options) : [...question.options];
  return opts.map((opt, idx) => ({
    slotKey: SLOT_KEYS[idx],
    originalKey: opt.originalKey,
    text: opt.text,
    isCorrect: opt.originalKey === question.correctKey,
    state: 'intact',
    colorKey: WIRE_COLORS[idx % WIRE_COLORS.length],
  }));
}

function createInitialLamps(): Record<number, QuestionLampStatus> {
  const lamps: Record<number, QuestionLampStatus> = {};
  QUIZ_QUESTIONS.forEach((q) => {
    lamps[q.id] = 'pending';
  });
  return lamps;
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [records, setRecords] = useState<RecordsByDifficulty>(() => loadRecords());
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());

  // First-pass + retry queue state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion>(QUIZ_QUESTIONS[0]);
  const [isRetryRound, setIsRetryRound] = useState(false);
  const [retryQueue, setRetryQueue] = useState<QuizQuestion[]>([]);
  const [firstPassWrongIds, setFirstPassWrongIds] = useState<number[]>([]);
  const [lampStatuses, setLampStatuses] = useState<Record<number, QuestionLampStatus>>(
    () => createInitialLamps()
  );

  const [wires, setWires] = useState<ActiveWire[]>(() =>
    buildWiresForQuestion(QUIZ_QUESTIONS[0], true)
  );
  const [cutCoords, setCutCoords] = useState<Record<string, number>>({});
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestRunStreak, setBestRunStreak] = useState(0);
  const [totalExplosions, setTotalExplosions] = useState(0);
  const [probesLeft, setProbesLeft] = useState(DIFFICULTIES.normal.probes);
  const [freezesLeft, setFreezesLeft] = useState(DIFFICULTIES.normal.freezes);

  const [timeRemaining, setTimeRemaining] = useState(DIFFICULTIES.normal.secondsPerBomb);
  const [freezeRemaining, setFreezeRemaining] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'correct' | 'exploded' | 'probe' | 'freeze';
    headline: string;
    detail: string;
    points?: number;
  } | null>(null);

  const [roundRecords, setRoundRecords] = useState<RoundRecord[]>([]);
  const [shakeMode, setShakeMode] = useState<'none' | 'soft' | 'detonate'>('none');
  const [blastFlash, setBlastFlash] = useState(false);
  const [fxEvent, setFxEvent] = useState<FxEvent | null>(null);
  const fxIdRef = useRef(0);

  const lastTickSecRef = useRef<number>(-1);
  const drainWarnPlayedRef = useRef<boolean>(false);
  const prevTickTimeRef = useRef<number>(0);
  const timeRef = useRef<number>(DIFFICULTIES.normal.secondsPerBomb);
  const freezeRef = useRef<number>(0);
  const roundElapsedRef = useRef<number>(0);
  const explodedRef = useRef<boolean>(false);

  const config = DIFFICULTIES[difficulty];

  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // Ignore storage error
    }
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
        soundEngine.playClick();
      }
      return next;
    });
  };

  const triggerShake = useCallback((mode: 'soft' | 'detonate') => {
    setShakeMode('none');
    requestAnimationFrame(() => {
      setShakeMode(mode);
      window.setTimeout(() => setShakeMode('none'), mode === 'detonate' ? 780 : 260);
    });
  }, []);

  const persistRunRecords = useCallback(
    (finalScore: number, runStreak: number, wrongFirstPassCount: number, runLogs: RoundRecord[]) => {
      const defusedLogs = runLogs.filter((r) => !r.exploded);
      const fastest =
        defusedLogs.length > 0 ? Math.min(...defusedLogs.map((r) => r.defuseTimeSec)) : null;
      const firstPassDefused = Math.max(0, QUIZ_QUESTIONS.length - wrongFirstPassCount);

      setRecords((prev) => {
        const current = prev[difficulty];
        const nextFastest =
          fastest === null
            ? current.fastestSec
            : current.fastestSec === null
              ? fastest
              : Math.min(current.fastestSec, fastest);

        const updated: RecordsByDifficulty = {
          ...prev,
          [difficulty]: {
            bestScore: Math.max(current.bestScore, finalScore),
            bestStreak: Math.max(current.bestStreak, runStreak),
            bestDefused: Math.max(current.bestDefused, firstPassDefused),
            fastestSec: nextFastest,
          },
        };
        saveRecords(updated);
        return updated;
      });
    },
    [difficulty]
  );

  const loadBomb = useCallback(
    (question: QuizQuestion, asRetry: boolean) => {
      soundEngine.playBombArm();
      setCurrentQuestion(question);
      setIsRetryRound(asRetry);
      setWires(buildWiresForQuestion(question, shuffleOptions));
      setCutCoords({});
      setHoveredSlot(null);
      setTimeRemaining(config.secondsPerBomb);
      timeRef.current = config.secondsPerBomb;
      setFreezeRemaining(0);
      freezeRef.current = 0;
      setHintVisible(false);
      roundElapsedRef.current = 0;
      setLastFeedback(null);
      explodedRef.current = false;
      drainWarnPlayedRef.current = false;
      lastTickSecRef.current = config.secondsPerBomb;
      prevTickTimeRef.current = performance.now();
      if (asRetry) {
        setLampStatuses((prev) => ({
          ...prev,
          [question.id]: 'retrying',
        }));
      }
      setScreen('PLAYING');
    },
    [shuffleOptions, config.secondsPerBomb]
  );

  const startGame = useCallback(
    (chosenDifficulty: DifficultyId = difficulty) => {
      soundEngine.unlock();
      soundEngine.playBombArm();
      const cfg = DIFFICULTIES[chosenDifficulty];
      const firstQ = QUIZ_QUESTIONS[0];
      setDifficulty(chosenDifficulty);
      setCurrentIndex(0);
      setCurrentQuestion(firstQ);
      setIsRetryRound(false);
      setRetryQueue([]);
      setFirstPassWrongIds([]);
      setLampStatuses(createInitialLamps());
      setWires(buildWiresForQuestion(firstQ, shuffleOptions));
      setCutCoords({});
      setHoveredSlot(null);
      setScore(0);
      setStreak(0);
      setBestRunStreak(0);
      setTotalExplosions(0);
      setProbesLeft(cfg.probes);
      setFreezesLeft(cfg.freezes);
      setTimeRemaining(cfg.secondsPerBomb);
      timeRef.current = cfg.secondsPerBomb;
      setFreezeRemaining(0);
      freezeRef.current = 0;
      setHintVisible(false);
      roundElapsedRef.current = 0;
      setLastFeedback(null);
      setRoundRecords([]);
      setBlastFlash(false);
      explodedRef.current = false;
      drainWarnPlayedRef.current = false;
      lastTickSecRef.current = cfg.secondsPerBomb;
      prevTickTimeRef.current = performance.now();
      setScreen('PLAYING');
    },
    [difficulty, shuffleOptions]
  );

  /** Manual advance after either defusing OR exploding */
  const advanceToNextBomb = useCallback(() => {
    soundEngine.playClick();

    // During initial 10-question pass
    if (!isRetryRound && currentIndex + 1 < QUIZ_QUESTIONS.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      loadBomb(QUIZ_QUESTIONS[nextIdx], false);
      return;
    }

    // Finished initial pass (or in retry round): check retryQueue
    if (retryQueue.length > 0) {
      const [nextRetry, ...rest] = retryQueue;
      setRetryQueue(rest);
      loadBomb(nextRetry, true);
      return;
    }

    // All 10 bombs cleared! Show Certificate + Grand Finale Fireworks if <= 3 wrong!
    soundEngine.playVictory();
    fxIdRef.current += 1;
    setFxEvent({ id: fxIdRef.current, mode: 'finale' });
    persistRunRecords(score, bestRunStreak, firstPassWrongIds.length, roundRecords);
    setScreen('SUMMARY');
  }, [
    isRetryRound,
    currentIndex,
    retryQueue,
    loadBomb,
    score,
    bestRunStreak,
    firstPassWrongIds.length,
    roundRecords,
    persistRunRecords,
  ]);

  const detonateCurrentBomb = useCallback(
    (
      reason: 'wrong' | 'timeout',
      chosenText: string,
      origin?: { x: number; y: number }
    ) => {
      explodedRef.current = true;
      soundEngine.unlock();
      soundEngine.playExplosion();
      fxIdRef.current += 1;
      setFxEvent({ id: fxIdRef.current, mode: 'explode', origin: origin ?? null });
      setBlastFlash(true);
      triggerShake('detonate');
      window.setTimeout(() => setBlastFlash(false), 860);

      setStreak(0);
      setTotalExplosions((prev) => prev + 1);

      // Immediately lock persistent RED MARK ("dấu đỏ") on the bomb strip!
      setLampStatuses((prev) => ({
        ...prev,
        [currentQuestion.id]: 'exploded',
      }));

      // Record first-pass error count (for certificate grading)
      if (!isRetryRound) {
        setFirstPassWrongIds((prev) =>
          prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
        );
      }

      // Queue this failed bomb so it returns after the 10-question pass!
      setRetryQueue((prev) =>
        prev.some((q) => q.id === currentQuestion.id) ? prev : [...prev, currentQuestion]
      );

      const correctOpt = currentQuestion.options.find(
        (o) => o.originalKey === currentQuestion.correctKey
      );
      const record: RoundRecord = {
        questionId: currentQuestion.id,
        question: currentQuestion.question,
        correctText: correctOpt?.text ?? '',
        chosenText,
        exploded: true,
        explosionReason: reason,
        defuseTimeSec: Math.max(0.1, roundElapsedRef.current),
        explanationVi: currentQuestion.explanationVi,
        topic: currentQuestion.topic,
        isRetry: isRetryRound,
      };
      setRoundRecords((prev) => [...prev, record]);

      // IMPORTANT: Do NOT reveal correct answer and do NOT auto-advance!
      setLastFeedback({
        type: 'exploded',
        headline: reason === 'timeout' ? 'Hết giờ! Bom đã phát nổ' : 'Cắt sai dây! Bom đã phát nổ',
        detail: isRetryRound
          ? 'Bom đã bị đánh dấu đỏ và sẽ quay lại ở cuối hàng chờ. Hãy tự bấm chuyển câu khi sẵn sàng.'
          : 'Câu này đã được đánh dấu đỏ và sẽ quay lại sau khi hết 10 câu. Tự bấm chuyển câu khi bạn sẵn sàng.',
      });
      setScreen('EXPLODING');
    },
    [currentQuestion, isRetryRound, triggerShake]
  );

  const handleCutWire = useCallback(
    (slotKey: 'A' | 'B' | 'C' | 'D', cutX?: number, clientOrigin?: { x: number; y: number }) => {
      if (screen !== 'PLAYING' || explodedRef.current) return;
      const target = wires.find((w) => w.slotKey === slotKey);
      if (!target || target.state !== 'intact') return;

      soundEngine.unlock();
      soundEngine.playSnip();
      setHoveredSlot(null);
      if (cutX !== undefined) {
        setCutCoords((prev) => ({ ...prev, [slotKey]: cutX }));
      }

      if (target.isCorrect) {
        soundEngine.playDefuseFizzAndFireworks(3);
        fxIdRef.current += 1;
        setFxEvent({ id: fxIdRef.current, mode: 'defuse', origin: clientOrigin ?? null });
        triggerShake('soft');
        setWires((prev) =>
          prev.map((w) => (w.slotKey === slotKey ? { ...w, state: 'cut_correct' } : w))
        );

        // Update lamp status cleanly (mark green, or green-with-amber-ring if cleared on retry)
        setLampStatuses((prev) => ({
          ...prev,
          [currentQuestion.id]: isRetryRound ? 'cleared_after_retry' : 'defused',
        }));

        const nextStreak = streak + 1;
        const speedBonus = Math.round(timeRemaining * 8);
        const comboBonus = Math.min(nextStreak - 1, 5) * 30;
        const basePoints = isRetryRound ? 60 : 100;
        const earned = Math.round((basePoints + speedBonus + comboBonus) * config.scoreMultiplier);

        setScore((prev) => prev + earned);
        setStreak(nextStreak);
        setBestRunStreak((prev) => Math.max(prev, nextStreak));

        const record: RoundRecord = {
          questionId: currentQuestion.id,
          question: currentQuestion.question,
          correctText: target.text,
          chosenText: target.text,
          exploded: false,
          defuseTimeSec: Math.max(0.1, roundElapsedRef.current),
          explanationVi: currentQuestion.explanationVi,
          topic: currentQuestion.topic,
          isRetry: isRetryRound,
        };
        setRoundRecords((prev) => [...prev, record]);
        setLastFeedback({
          type: 'correct',
          headline: isRetryRound ? 'Đã gỡ lại thành công!' : 'Gỡ bom thành công!',
          detail: currentQuestion.explanationVi,
          points: earned,
        });
        setScreen('ROUND_CLEAR');
      } else {
        setWires((prev) =>
          prev.map((w) => (w.slotKey === slotKey ? { ...w, state: 'cut_wrong' } : w))
        );
        detonateCurrentBomb('wrong', target.text, clientOrigin);
      }
    },
    [
      screen,
      wires,
      isRetryRound,
      streak,
      timeRemaining,
      config.scoreMultiplier,
      currentQuestion,
      triggerShake,
      detonateCurrentBomb,
    ]
  );

  const handleUseProbe = useCallback(() => {
    if (screen !== 'PLAYING' || probesLeft <= 0) return;
    const intactWrong = wires.filter((w) => w.state === 'intact' && !w.isCorrect);
    const countToEliminate = intactWrong.length >= 3 ? 2 : intactWrong.length === 2 ? 1 : 0;
    if (countToEliminate === 0) return;

    const picked = shuffleArray(intactWrong).slice(0, countToEliminate);
    const pickedKeys = new Set(picked.map((w) => w.slotKey));
    soundEngine.unlock();
    soundEngine.playProbe();
    setProbesLeft((prev) => prev - 1);
    setWires((prev) =>
      prev.map((w) => (pickedKeys.has(w.slotKey) ? { ...w, state: 'eliminated' } : w))
    );
    setLastFeedback({
      type: 'probe',
      headline: `Đã loại bỏ ${countToEliminate} cáp nhiễu`,
      detail: `Cáp ${Array.from(pickedKeys).join(', ')} đã được kẹp an toàn.`,
    });
  }, [screen, probesLeft, wires]);

  const handleUseFreeze = useCallback(() => {
    if (screen !== 'PLAYING' || freezesLeft <= 0 || freezeRemaining > 0) return;
    soundEngine.unlock();
    soundEngine.playFreeze();
    setFreezesLeft((prev) => prev - 1);
    freezeRef.current = FREEZE_DURATION;
    setFreezeRemaining(FREEZE_DURATION);
    setLastFeedback({
      type: 'freeze',
      headline: 'Đã đóng băng đồng hồ 5 giây',
      detail: 'Tập trung đọc kỹ đáp án trước khi kéo cắt.',
    });
  }, [screen, freezesLeft, freezeRemaining]);

  const handleUseHint = useCallback(() => {
    if (screen !== 'PLAYING' || hintVisible) return;
    soundEngine.unlock();
    soundEngine.playClick();
    setHintVisible(true);
  }, [screen, hintVisible]);

  // Countdown loop with progressive descending pitch ticks
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    explodedRef.current = false;
    let rafId = 0;
    prevTickTimeRef.current = performance.now();

    const step = (now: number) => {
      if (explodedRef.current) return;
      const dt = Math.min(0.1, (now - prevTickTimeRef.current) / 1000);
      prevTickTimeRef.current = now;

      roundElapsedRef.current += dt;

      if (freezeRef.current > 0) {
        const nextFreeze = Math.max(0, freezeRef.current - dt);
        freezeRef.current = nextFreeze;
        setFreezeRemaining(nextFreeze);
      } else {
        const nextTime = Math.max(0, timeRef.current - dt);
        timeRef.current = nextTime;
        setTimeRemaining(nextTime);
        const whole = Math.ceil(nextTime);
        const ratioRemaining = nextTime / config.secondsPerBomb;

        if (whole <= 5 && !drainWarnPlayedRef.current && nextTime > 0) {
          drainWarnPlayedRef.current = true;
          soundEngine.playTimeDrainWarning();
        }

        if (whole !== lastTickSecRef.current && whole > 0) {
          lastTickSecRef.current = whole;
          soundEngine.playTick(whole <= 8, whole <= 5, ratioRemaining);
          if (whole <= 9) {
            soundEngine.playHeartbeat(whole <= 5 ? 1.25 : 0.85);
          }
        }
        if (nextTime <= 0) {
          detonateCurrentBomb('timeout', '(Hết thời gian)');
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [screen, config.secondsPerBomb, detonateCurrentBomb]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toUpperCase();
      if ((screen === 'ROUND_CLEAR' || screen === 'EXPLODING') && (key === 'ENTER' || key === ' ')) {
        e.preventDefault();
        advanceToNextBomb();
        return;
      }
      if (screen === 'PLAYING') {
        if (key === 'A' || key === '1') {
          e.preventDefault();
          handleCutWire('A');
        } else if (key === 'B' || key === '2') {
          e.preventDefault();
          handleCutWire('B');
        } else if (key === 'C' || key === '3') {
          e.preventDefault();
          handleCutWire('C');
        } else if (key === 'D' || key === '4') {
          e.preventDefault();
          handleCutWire('D');
        } else if (key === 'Q') {
          e.preventDefault();
          handleUseProbe();
        } else if (key === 'W') {
          e.preventDefault();
          handleUseFreeze();
        } else if (key === 'E') {
          e.preventDefault();
          handleUseHint();
        } else if (key === 'ESCAPE' || key === 'P') {
          e.preventDefault();
          setScreen('PAUSED');
        }
      } else if (screen === 'PAUSED' && (key === 'ESCAPE' || key === 'P' || key === 'ENTER')) {
        e.preventDefault();
        prevTickTimeRef.current = performance.now();
        setScreen('PLAYING');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleCutWire, handleUseProbe, handleUseFreeze, handleUseHint, advanceToNextBomb]);

  const currentBest = records[difficulty];
  const defusedCount = useMemo(
    () =>
      Object.values(lampStatuses).filter(
        (s) => s === 'defused' || s === 'cleared_after_retry'
      ).length,
    [lampStatuses]
  );
  const redMarkedCount = useMemo(
    () => Object.values(lampStatuses).filter((s) => s === 'exploded' || s === 'retrying').length,
    [lampStatuses]
  );
  const fastestDefusal = useMemo(() => {
    const defused = roundRecords.filter((r) => !r.exploded);
    return defused.length > 0 ? Math.min(...defused.map((r) => r.defuseTimeSec)) : null;
  }, [roundRecords]);

  const canProbeThisQuestion = useMemo(() => {
    const intactWrong = wires.filter((w) => w.state === 'intact' && !w.isCorrect);
    return intactWrong.length >= 2;
  }, [wires]);

  const isDangerTime = screen === 'PLAYING' && freezeRemaining <= 0 && timeRemaining <= 7;
  const hasMoreAfterThis = isRetryRound
    ? retryQueue.length > 0
    : currentIndex + 1 < QUIZ_QUESTIONS.length || retryQueue.length > 0;

  const nextButtonLabel = !hasMoreAfterThis
    ? 'Nhận giấy chứng nhận'
    : !isRetryRound && currentIndex + 1 >= QUIZ_QUESTIONS.length && retryQueue.length > 0
      ? `Gỡ lại ${retryQueue.length} bom lỗi`
      : 'Chuyển câu kế';

  return (
    <div
      className={`workbench-surface min-h-screen flex flex-col text-slate-100 relative overflow-x-hidden ${
        shakeMode === 'detonate' ? 'animate-shake-detonate' : ''
      }`}
    >
      {/* Dynamic danger edge vignette when time < 7s */}
      {isDangerTime && (
        <div
          className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-200"
          style={{
            boxShadow: 'inset 0 0 140px rgba(220, 38, 38, 0.34)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Bright detonation screen flash */}
      {blastFlash && (
        <div
          className="pointer-events-none fixed inset-0 z-40 animate-blast-screen-flash"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #ffffff 0%, #fde047 22%, #f97316 55%, #7f1d1d 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* 60fps Unified FX Canvas */}
      <FxCanvas event={fxEvent} />

      {/* Clean 3-Zone Top Bar */}
      <header className="w-full border-b border-white/[0.06] bg-[#0a0d10]/85 backdrop-blur-md z-20">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setScreen('TITLE');
            }}
            className="font-display text-2xl font-bold tracking-tight text-slate-50 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cắt Bom E-Commerce
          </button>

          <nav className="flex items-center gap-5 sm:gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScreen('TITLE');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'TITLE' ? 'text-amber-400' : ''
              }`}
            >
              Trang chủ
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScreen('STUDY');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'STUDY' ? 'text-amber-400' : ''
              }`}
            >
              Ôn tập
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Tắt tiếng'}</span>
            </button>
          </nav>

          <div className="shrink-0">
            {screen === 'PLAYING' || screen === 'ROUND_CLEAR' || screen === 'EXPLODING' ? (
              <button
                type="button"
                onClick={() => {
                  if (screen === 'EXPLODING') return;
                  soundEngine.playClick();
                  setScreen('PAUSED');
                }}
                disabled={screen === 'EXPLODING'}
                className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-700 text-slate-100 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Tạm dừng</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Bắt đầu
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-5 py-7 sm:py-9 flex flex-col justify-center z-10">
        {/* TITLE SCREEN */}
        {screen === 'TITLE' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch animate-pop-in">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="text-xs font-medium text-amber-400 tracking-wide mb-3">
                10 quả bom · Digital Markets &amp; E-Commerce
              </div>
              <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-50 leading-[0.98] [text-wrap:balance]">
                Cắt sai là nổ ngay, gỡ hết nhận chứng nhận
              </h1>
              <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
                Câu nào cắt sai sẽ phát nổ và đánh dấu đỏ để cuối lượt quay lại gỡ nốt — không lộ trước đáp án.
                Hoàn thành cả 10 bom để nhận giấy chứng nhận theo đúng thực lực!
              </p>

              {/* Difficulty Selector */}
              <div className="mt-7">
                <div className="text-xs font-medium text-slate-400 mb-2">Chọn độ khó</div>
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#14181d] rounded-xl border border-slate-800">
                  {DIFFICULTY_ORDER.map((id) => {
                    const item = DIFFICULTIES[id];
                    const active = difficulty === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setDifficulty(id);
                        }}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-xs text-slate-400">{config.shortDesc}</p>
              </div>

              {/* Shuffle Option */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShuffleOptions((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-2.5 text-sm text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                      shuffleOptions
                        ? 'bg-amber-500/20 border-amber-400 text-amber-400'
                        : 'bg-slate-900 border-slate-700 text-slate-600'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    Xáo trộn thứ tự đáp án A–D ({shuffleOptions ? 'Đang bật' : 'Theo PDF gốc'})
                  </span>
                </button>
              </div>

              {/* CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => startGame(difficulty)}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-base font-bold rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-[0_6px_24px_-6px_rgba(245,158,11,0.65)] transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Bắt đầu gỡ bom</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setScreen('STUDY');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Xem 10 câu ôn tập</span>
                </button>
              </div>
            </div>

            {/* Right: Upgraded Hardware Preview + Certificate Tier Legend */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="chassis-plate relative rounded-2xl border border-slate-600/60 overflow-hidden flex-1 flex flex-col justify-between">
                <div className="flex h-2 w-full">
                  <div className="hazard-strip w-20 opacity-90" />
                  <div className="flex-1 bg-gradient-to-r from-[#181c22] via-[#2e353e] to-[#181c22]" />
                  <div className="hazard-strip w-20 opacity-90" />
                </div>

                <div className="p-6 flex flex-col gap-5 flex-1 justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                      <span>Bộ đếm chuẩn</span>
                      <span className="font-mono text-amber-400">{config.label}</span>
                    </div>
                    <div className="lcd-well relative rounded-xl py-4 px-5 flex items-baseline justify-center gap-1.5 border border-slate-700/80 overflow-hidden">
                      <div
                        className="pointer-events-none absolute inset-0 opacity-15"
                        style={{ background: 'linear-gradient(125deg, #fff 0%, transparent 42%)' }}
                      />
                      <span className="font-mono text-5xl font-bold tabular-nums text-amber-400 led-glow-amber tracking-wider">
                        {String(config.secondsPerBomb).padStart(2, '0')}.0
                      </span>
                      <span className="font-mono text-sm text-slate-500">s</span>
                    </div>
                  </div>

                  {/* Certificate Tiers */}
                  <div className="divide-y divide-slate-800/80 text-xs">
                    <div className="flex items-center justify-between py-2">
                      <span className="text-amber-300 font-semibold">Gỡ Bom Siêu Cấp</span>
                      <span className="text-slate-400">Đúng hết 10/10</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-emerald-300 font-semibold">Giấy Chứng Nhận Gỡ Bom</span>
                      <span className="text-slate-400">Sai 1–3 câu</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-orange-300 font-semibold">Giấy Chứng Nhận Bom Gỡ</span>
                      <span className="text-slate-400">Sai 4–6 câu</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-red-400 font-semibold">Giấy Chứng Nhận Hủy Diệt</span>
                      <span className="text-slate-400">Sai hơn 6 câu</span>
                    </div>
                  </div>

                  {/* Personal Best Ledger */}
                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/90 text-center">
                    <div>
                      <div className="text-[11px] text-slate-400">Kỷ lục điểm</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-slate-100 mt-0.5">
                        {currentBest.bestScore}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Đúng lần đầu</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-emerald-400 mt-0.5">
                        {currentBest.bestDefused}/10
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Nhanh nhất</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-amber-400 mt-0.5">
                        {currentBest.fastestSec !== null ? `${currentBest.fastestSec.toFixed(1)}s` : '--'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STUDY SCREEN */}
        {screen === 'STUDY' && <ReviewLedger onClose={() => setScreen('TITLE')} />}

        {/* ACTIVE GAMEPLAY / ROUND CLEAR / EXPLODING */}
        {(screen === 'PLAYING' || screen === 'ROUND_CLEAR' || screen === 'EXPLODING') && (
          <div className="flex flex-col gap-4 max-w-4xl w-full mx-auto animate-pop-in">
            {/* Compact HUD Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-1">
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-slate-400 mr-2">Điểm</span>
                  <span className="font-mono text-xl font-bold tabular-nums text-slate-50">
                    {score}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Flame className={`w-4 h-4 ${streak >= 2 ? 'text-amber-400' : 'text-slate-600'}`} />
                  <span className="text-slate-400">Chuỗi</span>
                  <span
                    className={`font-mono text-xl font-bold tabular-nums ${
                      streak >= 2 ? 'text-amber-400' : 'text-slate-300'
                    }`}
                  >
                    {streak}
                  </span>
                </div>
              </div>

              {/* Tactical Tools */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={screen !== 'PLAYING' || probesLeft <= 0 || !canProbeThisQuestion}
                  onClick={handleUseProbe}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-700 bg-[#14181e] text-slate-200 hover:border-amber-400/80 hover:text-amber-300 disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  title="Phím Q: Loại bỏ dây sai"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Dò dây</span>
                  <span className="font-mono tabular-nums text-amber-400">{probesLeft}</span>
                </button>

                <button
                  type="button"
                  disabled={screen !== 'PLAYING' || freezesLeft <= 0 || freezeRemaining > 0}
                  onClick={handleUseFreeze}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-700 bg-[#14181e] text-slate-200 hover:border-sky-400/80 hover:text-sky-300 disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  title="Phím W: Đóng băng đồng hồ 5 giây"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>Đóng băng</span>
                  <span className="font-mono tabular-nums text-sky-400">{freezesLeft}</span>
                </button>

                <button
                  type="button"
                  disabled={screen !== 'PLAYING' || hintVisible}
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-700 bg-[#14181e] text-slate-200 hover:border-amber-400/80 hover:text-amber-300 disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  title="Phím E: Hiện gợi ý tiếng Việt"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Gợi ý</span>
                </button>
              </div>
            </div>

            {/* Bomb Hardware Centerpiece */}
            <BombChassis
              question={currentQuestion}
              questionIndex={currentIndex}
              totalQuestions={QUIZ_QUESTIONS.length}
              lampStatuses={lampStatuses}
              isRetryRound={isRetryRound}
              retryStepLabel={`GỠ LẠI · CÒN ${retryQueue.length + (screen === 'PLAYING' ? 1 : 0)}`}
              wires={wires}
              hoveredSlot={hoveredSlot}
              onHoverSlot={setHoveredSlot}
              onCutWire={handleCutWire}
              timeRemaining={timeRemaining}
              maxTime={config.secondsPerBomb}
              defusedCount={defusedCount}
              explodedCount={redMarkedCount}
              isFrozen={freezeRemaining > 0}
              freezeRemaining={freezeRemaining}
              isExploded={screen === 'EXPLODING'}
              isDefused={screen === 'ROUND_CLEAR'}
              hintVisible={hintVisible}
              shakeMode={shakeMode}
              disabled={screen !== 'PLAYING'}
              cutCoords={cutCoords}
            />

            {/* Answer Deck — NEVER reveals correct answer on explosion! */}
            <AnswerDeck
              wires={wires}
              hoveredSlot={hoveredSlot}
              onHoverSlot={setHoveredSlot}
              onCutWire={(slot, origin) => handleCutWire(slot, undefined, origin)}
              disabled={screen !== 'PLAYING'}
              revealCorrect={false}
            />

            {/* Feedback / Manual Transition Strip */}
            {lastFeedback && (
              <div
                className={`relative rounded-xl border overflow-hidden animate-pop-in ${
                  lastFeedback.type === 'correct'
                    ? 'bg-emerald-950/55 border-emerald-500/60'
                    : lastFeedback.type === 'exploded'
                      ? 'bg-red-950/60 border-red-500/75'
                      : lastFeedback.type === 'freeze'
                        ? 'bg-sky-950/45 border-sky-500/55'
                        : 'bg-[#14191f] border-slate-700'
                }`}
              >
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {lastFeedback.type === 'exploded' && (
                        <Zap className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                      <span
                        className={`text-sm font-bold ${
                          lastFeedback.type === 'correct'
                            ? 'text-emerald-300'
                            : lastFeedback.type === 'exploded'
                              ? 'text-red-300'
                              : lastFeedback.type === 'freeze'
                                ? 'text-sky-300'
                                : 'text-amber-300'
                        }`}
                      >
                        {lastFeedback.headline}
                      </span>
                      {lastFeedback.points !== undefined && (
                        <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                          +{lastFeedback.points} điểm
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                      {lastFeedback.detail}
                    </p>
                  </div>

                  {(screen === 'ROUND_CLEAR' || screen === 'EXPLODING') && (
                    <button
                      type="button"
                      onClick={advanceToNextBomb}
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        screen === 'EXPLODING'
                          ? 'bg-red-500 text-white hover:bg-red-400'
                          : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      }`}
                    >
                      <span>{nextButtonLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {screen === 'PAUSED' && (
          <div className="max-w-md w-full mx-auto chassis-plate rounded-2xl border border-slate-700 p-7 text-center animate-pop-in">
            <h2 className="font-display text-4xl font-bold text-slate-50">Tạm dừng</h2>
            <p className="text-sm text-slate-400 mt-2">
              Đồng hồ giữ ở{' '}
              <span className="font-mono text-amber-400 tabular-nums">{timeRemaining.toFixed(1)}s</span>{' '}
              · Bom #{currentQuestion.id}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  prevTickTimeRef.current = performance.now();
                  setScreen('PLAYING');
                }}
                className="w-full py-3 text-sm font-bold rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Tiếp tục gỡ bom
              </button>
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="w-full py-3 text-sm font-semibold rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Chơi lại từ đầu
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setScreen('TITLE');
                }}
                className="w-full py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        )}

        {/* FINAL CERTIFICATE & SUMMARY */}
        {screen === 'SUMMARY' && (
          <div className="flex flex-col gap-10 max-w-4xl w-full mx-auto animate-pop-in">
            <CertificateCard
              wrongCountFirstPass={firstPassWrongIds.length}
              totalQuestions={QUIZ_QUESTIONS.length}
              score={score}
              fastestSec={fastestDefusal}
              difficultyLabel={config.label}
              playerName={playerName}
              onPlayerNameChange={handlePlayerNameChange}
              totalExplosions={totalExplosions}
            />

            <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setScreen('TITLE');
                }}
                className="px-5 py-3 text-sm font-semibold rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Đổi độ khó
              </button>
            </div>

            <ReviewLedger
              records={roundRecords}
              firstPassWrongIds={firstPassWrongIds}
              title="Tổng kết & giải thích từng câu"
            />
          </div>
        )}
      </main>
    </div>
  );
}
