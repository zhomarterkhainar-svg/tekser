import type { Report, SendResult } from '../types';

// На медленном 3G ответ может идти долго, но ждать бесконечно нельзя.
const TIMEOUT_MS = 20_000;

export async function sendReport(report: Report): Promise<SendResult> {
  // AbortSignal.timeout нет в старых Android, поэтому таймер свой.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      signal: controller.signal,
    });
    return response.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
