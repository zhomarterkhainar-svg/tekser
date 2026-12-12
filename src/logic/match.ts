import type { Answers, Dataset, MatchReason, MentorMatch } from '../types';

/** Причина важнее сферы: разговор нужен, чтобы проверить именно её. */
const WEIGHTS: Record<MatchReason, number> = { sameReason: 60, sameField: 40 };

const MAX_MATCHES = 3;

/** Записаться можно не позже чем за час до встречи. */
export const MIN_NOTICE_MS = 60 * 60 * 1000;

export function matchMentors(answers: Answers, data: Dataset, now: Date): MentorMatch[] {
  const time = (iso: string) => new Date(iso).getTime();

  return data.mentors
    .filter((mentor) => mentor.verified)
    .map((mentor) => {
      const why: MatchReason[] = [];
      if (mentor.reasons.includes(answers.reason)) why.push('sameReason');
      if (mentor.field === answers.field) why.push('sameField');

      const slots = data.slots
        .filter((s) => s.mentorId === mentor.id && time(s.startsAt) - now.getTime() >= MIN_NOTICE_MS)
        .sort((a, b) => time(a.startsAt) - time(b.startsAt));

      return { mentor, slots, why, score: why.reduce((sum, w) => sum + WEIGHTS[w], 0) };
    })
    .filter((match) => match.slots.length > 0 && match.score > 0)
    .sort((a, b) => b.score - a.score || time(a.slots[0]!.startsAt) - time(b.slots[0]!.startsAt))
    .slice(0, MAX_MATCHES);
}
