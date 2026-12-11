import { describe, expect, it } from 'vitest';
import { matchMentors } from '../src/logic';
import { answers, data } from './fixture';

const ids = (now: string, source = data) =>
  matchMentors(answers, source, new Date(now)).map((m) => m.mentor.id);

describe('matchMentors', () => {
  it('ставит причину выше сферы, а неподходящих и непроверенных не показывает', () => {
    expect(ids('2026-12-19T12:00:00+05:00')).toEqual(['both', 'reason', 'field']);
  });

  it('объясняет, почему подобран наставник', () => {
    const [first] = matchMentors(answers, data, new Date('2026-12-19T12:00:00+05:00'));
    expect(first).toMatchObject({ score: 100, why: ['sameReason', 'sameField'] });
  });

  it('закрывает запись за час до встречи', () => {
    expect(ids('2026-12-20T11:00:00+05:00')).toHaveLength(3);
    expect(ids('2026-12-20T11:00:01+05:00')).toEqual([]);
  });

  it('при равных баллах раньше тот, у кого ближе встреча', () => {
    const twin = { ...data.mentors[0]!, id: 'twin' };
    const slot = { id: 'early', mentorId: 'twin', startsAt: '2026-12-20T09:00:00+05:00', minutes: 20 };
    const source = { ...data, mentors: [...data.mentors, twin], slots: [...data.slots, slot] };
    expect(ids('2026-12-19T12:00:00+05:00', source)).toEqual(['twin', 'both', 'reason']);
  });
});
