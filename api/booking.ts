import data from '../src/data/test-data.json' with { type: 'json' };
import ru from '../src/locales/ru.json' with { type: 'json' };
import { MIN_NOTICE_MS } from '../src/logic/match.js';
import { CODE_PATTERN, telegramHandler } from './_shared.js';

const texts: Record<string, string> = ru;

// Казахстан живёт по UTC+5. Знак в названии зоны Etc/GMT обратный.
const time = new Intl.DateTimeFormat('ru', {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Etc/GMT-5',
});

/** Собирает сообщение только из наших справочников: чужой текст в чат не попадёт. */
export function bookingText(body: Record<string, unknown>, now = new Date()): string | null {
  const { code, mentorId, slotId, questionKey, lang } = body;
  const mentor = data.mentors.find((m) => m.id === mentorId && m.verified);
  const slot = data.slots.find((s) => s.id === slotId && s.mentorId === mentorId);

  if (typeof code !== 'string' || !CODE_PATTERN.test(code)) return null;
  if (typeof questionKey !== 'string' || !questionKey.startsWith('question.')) return null;
  if (lang !== 'kk' && lang !== 'ru') return null;
  const question = texts[questionKey];
  if (!mentor || !slot || !question) return null;
  // То же правило, что и на экране: страницу могли открыть давно.
  if (new Date(slot.startsAt).getTime() - now.getTime() < MIN_NOTICE_MS) return null;

  return [
    `Новая запись ${code}${mentor.isTest ? ' (тестовый наставник)' : ''}`,
    `Кто: ${texts[mentor.titleKey]}`,
    `Когда: ${time.format(new Date(slot.startsAt))}`,
    `Вопрос: ${question}`,
    `Язык: ${lang === 'kk' ? 'казахский' : 'русский'}`,
  ].join('\n');
}

/**
 * Ссылку на групповую встречу знает только сервер: в открытом репозитории её увидел бы посторонний.
 * С тестовым наставником встречи не будет, поэтому и ссылки нет.
 * Настоящая встреча без ссылки: null, запись не принимаем, иначе студенту некуда прийти.
 */
export function meetingInfo({ mentorId }: Record<string, unknown>): { joinUrl: string | null } | null {
  const mentor = data.mentors.find((m) => m.id === mentorId);
  if (mentor?.isTest) return { joinUrl: null };
  const joinUrl = process.env.MEETING_URL;
  return joinUrl?.startsWith('https://') ? { joinUrl } : null;
}

export default telegramHandler((body) => bookingText(body), meetingInfo);
