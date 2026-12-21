export type DifficultyId = 'easy' | 'normal' | 'hard';

export type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_CLEAR'
  | 'EXPLODING'
  | 'SUMMARY'
  | 'STUDY';

export interface QuizOption {
  originalKey: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface QuizQuestion {
  id: number;
  serialCode: string;
  topic: string;
  question: string;
  options: QuizOption[];
  correctKey: 'A' | 'B' | 'C' | 'D';
  allowShuffle: boolean;
  hintVi: string;
  explanationVi: string;
}

export interface ActiveWire {
  slotKey: 'A' | 'B' | 'C' | 'D';
  originalKey: 'A' | 'B' | 'C' | 'D';
  text: string;
  isCorrect: boolean;
  state: 'intact' | 'cut_correct' | 'cut_wrong' | 'eliminated';
  colorKey: 'red' | 'amber' | 'sky' | 'emerald';
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortDesc: string;
  secondsPerBomb: number;
  probes: number;
  freezes: number;
  scoreMultiplier: number;
}

export type QuestionLampStatus = 'pending' | 'defused' | 'exploded' | 'retrying' | 'cleared_after_retry';

export interface RoundRecord {
  questionId: number;
  question: string;
  correctText: string;
  chosenText: string;
  exploded: boolean;
  explosionReason?: 'wrong' | 'timeout';
  defuseTimeSec: number;
  explanationVi: string;
  topic: string;
  isRetry?: boolean;
}

export interface HighScoreEntry {
  bestScore: number;
  bestStreak: number;
  bestDefused: number;
  fastestSec: number | null;
}

export type RecordsByDifficulty = Record<DifficultyId, HighScoreEntry>;
