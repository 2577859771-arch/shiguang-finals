import { Flashcard } from '../types';

export type ReviewRating = 1 | 2 | 3 | 4; // 1=忘记, 2=模糊, 3=记得, 4=秒杀

export interface Sm2Preview {
  rating: ReviewRating;
  label: string;
  sublabel: string;
  nextIntervalLabel: string;
  nextDueAt: number;
  nextRepetitions: number;
  nextIntervalDays: number;
  nextEaseFactor: number;
}

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export function computeSm2(card: Flashcard, rating: ReviewRating, now = Date.now()): Sm2Preview {
  let { repetitions, intervalDays, easeFactor } = card;

  // Map 1..4 button to SM-2 quality 0..5
  const qMap: Record<ReviewRating, number> = {
    1: 1, // again / forgot
    2: 3, // hard / fuzzy
    3: 4, // good
    4: 5, // easy / mastered
  };
  const q = qMap[rating];

  if (rating === 1) {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, +(easeFactor - 0.2).toFixed(2));
    return {
      rating,
      label: '忘记',
      sublabel: '10 分钟后重现',
      nextIntervalLabel: '10m',
      nextDueAt: now + 10 * MINUTE,
      nextRepetitions: repetitions,
      nextIntervalDays: intervalDays,
      nextEaseFactor: easeFactor,
    };
  }

  if (rating === 2) {
    const nextDays = repetitions === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, +(easeFactor - 0.14).toFixed(2));
    return {
      rating,
      label: '模糊',
      sublabel: `${nextDays} 天后复习`,
      nextIntervalLabel: `${nextDays}d`,
      nextDueAt: now + nextDays * DAY,
      nextRepetitions: Math.max(1, repetitions),
      nextIntervalDays: nextDays,
      nextEaseFactor: easeFactor,
    };
  }

  // Good (3) or Easy (4)
  if (repetitions === 0) {
    intervalDays = rating === 4 ? 4 : 1;
  } else if (repetitions === 1) {
    intervalDays = rating === 4 ? 8 : 4;
  } else {
    intervalDays = Math.round(intervalDays * easeFactor * (rating === 4 ? 1.3 : 1));
  }
  repetitions += 1;
  easeFactor = Math.max(
    1.3,
    +(easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2),
  );

  const label = rating === 4 ? '秒杀' : '记得';
  const nextIntervalLabel = intervalDays >= 30 ? `${Math.round(intervalDays / 30)}mo` : `${intervalDays}d`;

  return {
    rating,
    label,
    sublabel: `${intervalDays} 天后复习`,
    nextIntervalLabel,
    nextDueAt: now + intervalDays * DAY,
    nextRepetitions: repetitions,
    nextIntervalDays: intervalDays,
    nextEaseFactor: easeFactor,
  };
}

export function applySm2(card: Flashcard, rating: ReviewRating, now = Date.now()): Flashcard {
  const next = computeSm2(card, rating, now);
  return {
    ...card,
    repetitions: next.nextRepetitions,
    intervalDays: next.nextIntervalDays,
    easeFactor: next.nextEaseFactor,
    dueAt: next.nextDueAt,
    lastReviewedAt: now,
  };
}

export function isCardDue(card: Flashcard, now = Date.now()): boolean {
  return card.dueAt <= now;
}
