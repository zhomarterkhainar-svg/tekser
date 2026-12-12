// Файлы с подчёркиванием Vercel не превращает в функции.

export const CODE_PATTERN = /^TKS-[2-9A-HJKMNP-Z]{4}$/;

const reply = (status: number) => Response.json({ ok: status === 200 }, { status });

async function sendToTelegram(text: string): Promise<number> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('Не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID');
    return 503;
  }
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return 200;
    // Адрес запроса не логируем: в нём токен.
    console.error('Telegram ответил', response.status);
  } catch {
    console.error('Telegram недоступен');
  }
  return 502;
}

/** toText возвращает null, если в запросе что-то не так. */
export function telegramHandler(toText: (body: Record<string, unknown>) => string | null) {
  return {
    async fetch(request: Request): Promise<Response> {
      if (request.method !== 'POST') return reply(405);
      const body: unknown = await request.json().catch(() => null);
      if (typeof body !== 'object' || body === null) return reply(400);
      const text = toText(body as Record<string, unknown>);
      return reply(text === null ? 400 : await sendToTelegram(text));
    },
  };
}
