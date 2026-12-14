import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import booking, { bookingText } from '../api/booking';
import report, { reportText } from '../api/report';
import { dataset } from '../src/data';
import { bookMeeting, buildBooking, questionKeys } from '../src/logic';

const now = new Date('2026-12-14T12:00:00+05:00');
const slot = dataset.slots[0]!;
const valid = { ...buildBooking(slot, questionKeys('growth')[0]!, 'kk'), code: 'TKS-2ABC' };

const json = { 'content-type': 'application/json' };
const post = (body: string, headers: Record<string, string> = json) =>
  new Request('http://localhost/api', { method: 'POST', body, headers });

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

  it('закрывает запись за час до встречи, как и экран', () => {
    const start = new Date(slot.startsAt).getTime();
    const hour = 60 * 60 * 1000;
    expect(bookingText({ ...valid }, new Date(start - hour))).not.toBeNull();
    expect(bookingText({ ...valid }, new Date(start - hour + 1))).toBeNull();
    expect(bookingText({ ...valid }, new Date(start))).toBeNull();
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

  it('не принимает запись с чужого сайта: без JSON браузер не спрашивает разрешения', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data']) {
      expect((await booking.fetch(post(JSON.stringify(valid), { 'content-type': type }))).status).toBe(415);
    }
    // Предварительный запрос браузера тоже получает отказ.
    expect((await booking.fetch(new Request('http://localhost/api', { method: 'OPTIONS' }))).status).toBe(405);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('сообщает о сбое, но не пишет токен в лог', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('https://api.telegram.org/botsecret-token')));
    expect((await report.fetch(post('{"kind":"other"}'))).status).toBe(502);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('secret-token');
  });

  it('если Telegram завис, пробует ещё раз тем же сообщением', async () => {
    const telegram = vi.fn()
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockResolvedValueOnce(new Response('{}'));
    vi.stubGlobal('fetch', telegram);
    expect((await booking.fetch(post(JSON.stringify(valid)))).status).toBe(200);
    expect(telegram).toHaveBeenCalledTimes(2);
    expect(telegram.mock.calls[1]![1].body).toBe(telegram.mock.calls[0]![1].body);
  });

  it('сдаётся после трёх зависаний, а отказ Telegram не повторяет', async () => {
    const hung = vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    vi.stubGlobal('fetch', hung);
    expect((await report.fetch(post('{"kind":"other"}'))).status).toBe(502);
    expect(hung).toHaveBeenCalledTimes(3);

    const refused = vi.fn().mockResolvedValue(new Response('', { status: 403 }));
    vi.stubGlobal('fetch', refused);
    expect((await report.fetch(post('{"kind":"other"}'))).status).toBe(502);
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it('без настроек отвечает 503, а не притворяется, что отправил', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    expect((await booking.fetch(post(JSON.stringify(valid)))).status).toBe(503);
  });
});

describe('ограничение частоты', () => {
  const from = (ip: string) => post(JSON.stringify(valid), { ...json, 'x-forwarded-for': ip });

  it('после 10 сообщений в минуту отвечает 429, других не задевает, через минуту пускает снова', async () => {
    const telegram = vi.fn().mockImplementation(async () => new Response('{}'));
    vi.stubGlobal('fetch', telegram);
    vi.setSystemTime(now.getTime() + 10 * 60_000);

    for (let i = 0; i < 10; i++) expect((await booking.fetch(from('1.1.1.1'))).status).toBe(200);
    expect((await booking.fetch(from('1.1.1.1'))).status).toBe(429);
    expect(telegram).toHaveBeenCalledTimes(10);
    expect((await booking.fetch(from('2.2.2.2'))).status).toBe(200);

    vi.setSystemTime(now.getTime() + 11 * 60_000);
    expect((await booking.fetch(from('1.1.1.1'))).status).toBe(200);
  });
});

describe('ссылка на встречу', () => {
  const mentor = dataset.mentors.find((m) => m.id === slot.mentorId)!;
  const book = async () => {
    const response = await booking.fetch(post(JSON.stringify(valid)));
    return { status: response.status, body: await response.json() };
  };

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response('{}')));
    vi.stubEnv('MEETING_URL', 'https://meet.example/room');
  });
  afterEach(() => {
    mentor.isTest = true;
  });

  it('с тестовым наставником ссылки нет: встречи не будет', async () => {
    expect(await book()).toEqual({ status: 200, body: { ok: true, joinUrl: null } });
  });

  it('с настоящим наставником студент получает ссылку', async () => {
    mentor.isTest = false;
    expect(await book()).toEqual({ status: 200, body: { ok: true, joinUrl: 'https://meet.example/room' } });
  });

  it.each(['', 'http://meet.example', 'javascript:alert(1)'])('без правильной ссылки запись не принимается: "%s"', async (url) => {
    mentor.isTest = false;
    vi.stubEnv('MEETING_URL', url);
    expect(await book()).toEqual({ status: 503, body: { ok: false } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('не выдаётся, если сообщение не дошло до координатора', async () => {
    mentor.isTest = false;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })));
    expect(await book()).toEqual({ status: 502, body: { ok: false } });
  });

  it('доходит до браузера', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: true, joinUrl: 'https://meet.example/room' })));
    expect(await bookMeeting(valid)).toEqual({ result: 'sent', joinUrl: 'https://meet.example/room' });
  });
});

describe('bookMeeting в браузере', () => {
  it.each([[200, 'sent'], [400, 'rejected'], [502, 'failed'], [404, 'failed']])('%i: %s', async (status, result) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status })));
    expect((await bookMeeting(valid)).result).toBe(result);
  });
  it('нет сети: failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect((await bookMeeting(valid)).result).toBe('failed');
  });
});
