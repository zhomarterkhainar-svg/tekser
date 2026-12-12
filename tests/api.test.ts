import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import booking, { bookingText } from '../api/booking';
import report, { reportText } from '../api/report';
import { dataset } from '../src/data';
import { buildBooking, questionKeys, sendBooking } from '../src/logic';

const now = new Date('2026-12-14T12:00:00+05:00');
const slot = dataset.slots[0]!;
const valid = { ...buildBooking(slot, questionKeys('growth')[0]!, 'kk'), code: 'TKS-2ABC' };

const post = (body: string) => new Request('http://localhost/api', { method: 'POST', body });

beforeEach(() => {
  vi.useFakeTimers({ now, toFake: ['Date'] });
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'secret-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', '42');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('текст записи', () => {
  it('понятен наставнику, время по UTC+5', () => {
    const text = bookingText({ ...valid }, now);
    expect(text).toContain('Новая запись TKS-2ABC (тестовый наставник)');
    expect(text).toContain('20 декабря');
    expect(text).toContain('11:00');
    expect(text).toContain('Вопрос: Как изменилась ваша работа');
    expect(text).toContain('Язык: казахский');
  });

  it('любой код из buildBooking проходит проверку', () => {
    for (let i = 0; i < 500; i++) {
      const fresh = buildBooking(slot, valid.questionKey, 'ru');
      expect(bookingText({ ...fresh }, now), fresh.code).not.toBeNull();
    }
  });

  it('лишние поля не попадают в сообщение', () => {
    expect(bookingText({ ...valid, phone: '+77001234567' }, now)).not.toContain('7700');
  });

  it.each([
    ['код', { code: 'привет' }],
    ['чужой слот', { slotId: 's3' }],
    ['неизвестный наставник', { mentorId: 'x' }],
    ['ключ не вопроса', { questionKey: 'app.title' }],
    ['несуществующий вопрос', { questionKey: 'question.x' }],
    ['язык', { lang: 'en' }],
    ['нет поля', { slotId: undefined }],
  ])('отклоняет: %s', (_, patch) => {
    expect(bookingText({ ...valid, ...patch }, now)).toBeNull();
  });

  it('отклоняет прошедшую встречу', () => {
    expect(bookingText({ ...valid }, new Date(slot.startsAt))).toBeNull();
  });
});

describe('жалоба', () => {
  it('принимается с кодом и без него', () => {
    expect(reportText({ kind: 'unsafe', code: 'TKS-2ABC' })).toContain('TKS-2ABC');
    expect(reportText({ kind: 'noShow' })).toContain('Без кода записи');
  });
  it('отклоняет неизвестный вид и произвольный текст', () => {
    expect(reportText({ kind: 'toString' })).toBeNull();
    expect(reportText({ kind: 'rude', code: 'Иван, 87001234567' })).toBeNull();
  });
});

describe('обработчик', () => {
  it('отправляет сообщение в нужный чат', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    expect((await booking.fetch(post(JSON.stringify(valid)))).status).toBe(200);
    expect(JSON.parse(fetch.mock.calls[0]![1].body)).toMatchObject({ chat_id: '42' });
  });

  it('не обращается к Telegram при плохом запросе', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const body of ['не json', 'null', '[]', '{}']) {
      expect((await booking.fetch(post(body))).status).toBe(400);
    }
    expect((await booking.fetch(new Request('http://localhost/api'))).status).toBe(405);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('сообщает о сбое, но не пишет токен в лог', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('https://api.telegram.org/botsecret-token')));
    expect((await report.fetch(post('{"kind":"other"}'))).status).toBe(502);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('secret-token');
  });

  it('без настроек отвечает 503, а не притворяется, что отправил', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    expect((await booking.fetch(post(JSON.stringify(valid)))).status).toBe(503);
  });
});

describe('sendBooking в браузере', () => {
  it.each([[200, 'sent'], [400, 'rejected'], [502, 'failed'], [404, 'failed']])('%i: %s', async (status, result) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status })));
    expect(await sendBooking(valid)).toBe(result);
  });
  it('нет сети: failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await sendBooking(valid)).toBe('failed');
  });
});
