import type { Booking, Report, SendResult } from '../types';

// На медленном 3G ответ может идти долго, но ждать бесконечно нельзя.
const TIMEOUT_MS = 20_000;

interface Reply {
  result: SendResult;
  /** Ссылка на групповую встречу. null: наставник тестовый или запись не отправлена. */
  joinUrl: string | null;
}

async function post(url: string, body: Booking | Report): Promise<Reply> {
  // AbortSignal.timeout нет в старых Android, поэтому таймер свой.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (response.ok) {
      const reply = await response.json().catch(() => null);
      return { result: 'sent', joinUrl: reply?.joinUrl ?? null };
    }
    return { result: response.status === 400 ? 'rejected' : 'failed', joinUrl: null };
  } catch {
    return { result: 'failed', joinUrl: null };
  } finally {
    clearTimeout(timer);
  }
}

/** Запись вместе со ссылкой на встречу. */
export const bookMeeting = (booking: Booking) => post('/api/booking', booking);
/** То же без ссылки. Можно удалить, когда экраны перейдут на bookMeeting. */
export const sendBooking = async (booking: Booking) => (await bookMeeting(booking)).result;
export const sendReport = async (report: Report) => (await post('/api/report', report)).result;
