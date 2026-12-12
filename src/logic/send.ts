import type { Booking, Report, SendResult } from '../types';

// На медленном 3G ответ может идти долго, но ждать бесконечно нельзя.
const TIMEOUT_MS = 20_000;

async function post(url: string, body: Booking | Report): Promise<SendResult> {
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
    if (response.ok) return 'sent';
    return response.status === 400 ? 'rejected' : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}

export const sendBooking = (booking: Booking) => post('/api/booking', booking);
export const sendReport = (report: Report) => post('/api/report', report);
