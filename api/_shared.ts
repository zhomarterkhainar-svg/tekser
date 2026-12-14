// Файлы с подчёркиванием Vercel не превращает в функции.

export const CODE_PATTERN = /^TKS-[2-9A-HJKMNP-Z]{4}$/;

const reply = (status: number, extra: object = {}) =>
  Response.json({ ok: status === 200, ...extra }, { status });

const LIMIT = 10;
const WINDOW_MS = 60_000;
const counts = new Map<string, number>();
let windowStart = 0;

/**
 * Не больше 10 сообщений в минуту с одного адреса, чтобы чат не засыпали.
 * Адрес живёт только в памяти и стирается с началом новой минуты.
 * У каждой копии функции свой счётчик, поэтому это защита от шутника, а не от большой атаки.
 */
function tooMany(request: Request): boolean {
  if (Date.now() - windowStart >= WINDOW_MS) {
    counts.clear();
    windowStart = Date.now();
  }
  const ip = request.headers.get('x-forwarded-for') ?? '';
  const count = (counts.get(ip) ?? 0) + 1;
  counts.set(ip, count);
  return count > LIMIT;
}

// Обычно Telegram отвечает быстрее секунды. Зависший запрос бросаем и пробуем заново:
// вместе не дольше 9 секунд, браузер ждёт 20.
const ATTEMPTS = 3;
const ATTEMPT_MS = 3000;

async function sendToTelegram(text: string): Promise<number> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('Не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID');
    return 503;
  }
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(ATTEMPT_MS),
      });
      if (response.ok) return 200;
      // Telegram ответил отказом: повтор не поможет. Адрес запроса не логируем: в нём токен.
      console.error('Telegram ответил', response.status);
      return 502;
    } catch {
      console.error('Telegram недоступен, попытка', attempt);
    }
  }
  return 502;
}

type Body = Record<string, unknown>;

/**
 * toText возвращает null, если в запросе что-то не так.
 * toExtra добавляет поля в успешный ответ, null значит «сервер не настроен».
 */
export function telegramHandler(
  toText: (body: Body) => string | null,
  toExtra: (body: Body) => object | null = () => ({}),
) {
  return {
    async fetch(request: Request): Promise<Response> {
      if (request.method !== 'POST') return reply(405);
      // Чужой сайт не сможет слать записи браузерами своих посетителей: JSON без нашего разрешения браузер не пропустит.
      if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
      const body: unknown = await request.json().catch(() => null);
      if (typeof body !== 'object' || body === null) return reply(400);
      const text = toText(body as Body);
      if (text === null) return reply(400);
      const extra = toExtra(body as Body);
      if (extra === null) {
        console.error('Не задан MEETING_URL');
        return reply(503);
      }
      if (tooMany(request)) return reply(429);
      const status = await sendToTelegram(text);
      return reply(status, status === 200 ? extra : {});
    },
  };
}
