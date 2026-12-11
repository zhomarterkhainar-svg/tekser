import type { Booking, Lang, ReasonId, Slot } from '../types';

const QUESTIONS_PER_REASON = 3;

/** Готовые вопросы вместо свободного текста: так школьник не отправит лишнего о себе. */
export function questionKeys(reason: ReasonId): string[] {
  return Array.from({ length: QUESTIONS_PER_REASON }, (_, i) => `question.${reason}.${i + 1}`);
}

// Без похожих символов 0/O и 1/I/L: код могут продиктовать голосом.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function bookingCode(random: () => number = Math.random): string {
  const chars = Array.from({ length: 4 }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]);
  return `TKS-${chars.join('')}`;
}

export function buildBooking(slot: Slot, questionKey: string, lang: Lang): Booking {
  return { code: bookingCode(), mentorId: slot.mentorId, slotId: slot.id, questionKey, lang };
}
