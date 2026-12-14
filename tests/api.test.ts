import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import report, { reportText } from '../api/report';
import { sendReport } from '../src/logic';

const now = new Date('2026-12-14T12:00:00+05:00');
const valid = { kind: 'other' } as const;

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

describe('жалоба', () => {
  it('понятна координатору, лишние поля в чат не попадают', () => {
    expect(reportText({ kind: 'noAnswer' })).toContain('не дозвонился');
    expect(reportText({ kind: 'rude', text: 'Иван, 87001234567' })).not.toContain('8700');
  });
  it('отклоняет неизвестный вид', () => {
    for (const kind of ['toString', 'noShow', undefined, 1]) expect(reportText({ kind })).toBeNull();
  });
});

describe('обработчик', () => {
  it('отправляет сообщение в нужный чат', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    expect((await report.fetch(post(JSON.stringify(valid)))).status).toBe(200);
    expect(JSON.parse(fetch.mock.calls[0]![1].body)).toMatchObject({ chat_id: '42' });
  });

  it('не обращается к Telegram при плохом запросе', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const body of ['не json', 'null', '[]', '{}']) {
      expect((await report.fetch(post(body))).status).toBe(400);
    }
    expect((await report.fetch(new Request('http://localhost/api'))).status).toBe(405);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('не принимает жалобу с чужого сайта: без JSON браузер не спрашивает разрешения', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data']) {
      expect((await report.fetch(post(JSON.stringify(valid), { 'content-type': type }))).status).toBe(415);
    }
    // Предварительный запрос браузера тоже получает отказ.
    expect((await report.fetch(new Request('http://localhost/api', { method: 'OPTIONS' }))).status).toBe(405);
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
    expect((await report.fetch(post(JSON.stringify(valid)))).status).toBe(200);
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
    expect((await report.fetch(post(JSON.stringify(valid)))).status).toBe(503);
  });
});

describe('ограничение частоты', () => {
  const from = (ip: string) => post(JSON.stringify(valid), { ...json, 'x-forwarded-for': ip });

  it('после 10 сообщений в минуту отвечает 429, других не задевает, через минуту пускает снова', async () => {
    const telegram = vi.fn().mockImplementation(async () => new Response('{}'));
    vi.stubGlobal('fetch', telegram);
    vi.setSystemTime(now.getTime() + 10 * 60_000);

    for (let i = 0; i < 10; i++) expect((await report.fetch(from('1.1.1.1'))).status).toBe(200);
    expect((await report.fetch(from('1.1.1.1'))).status).toBe(429);
    expect(telegram).toHaveBeenCalledTimes(10);
    expect((await report.fetch(from('2.2.2.2'))).status).toBe(200);

    vi.setSystemTime(now.getTime() + 11 * 60_000);
    expect((await report.fetch(from('1.1.1.1'))).status).toBe(200);
  });
});

describe('sendReport в браузере', () => {
  it.each([[200, 'sent'], [400, 'failed'], [502, 'failed']])('%i: %s', async (status, result) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status })));
    expect(await sendReport(valid)).toBe(result);
  });
  it('нет сети: failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await sendReport(valid)).toBe('failed');
  });
});
