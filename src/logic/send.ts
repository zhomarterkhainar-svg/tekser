import type { Report, ReportKind, SendResult } from '../types';

// На медленном 3G ответ может идти долго, но ждать бесконечно нельзя.
const TIMEOUT_MS = 20_000;

/** Очередь жалоб без интернета. Храним только вид жалобы, ничего о студенте. */
const QUEUE_KEY = 'tekser-reports';
const MAX_QUEUED = 10;
const KINDS: readonly ReportKind[] = ['unsafe', 'rude', 'noAnswer', 'other'];

/** queued: сети нет, жалоба сохранена в телефоне и уйдёт сама. */
export type ReportResult = SendResult | 'queued';

/** Код ответа сервера или null, если сеть не ответила. */
async function post(report: Report): Promise<number | null> {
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
    return response.status;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const isSent = (status: number | null) => status !== null && status >= 200 && status < 300;

/** Нет сети, лимит частоты или сбой сервера: повтор поможет. На 400 и 415 не поможет. */
const worthRetry = (status: number | null) => status === null || status === 429 || status >= 500;

/** В приватном режиме Safari localStorage может бросать ошибку: тогда очереди нет. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readQueued(): ReportKind[] {
  try {
    const saved: unknown = JSON.parse(storage()?.getItem(QUEUE_KEY) ?? '[]');
    // Берём только известные виды: чужое значение в очередь не попадёт.
    return Array.isArray(saved) ? saved.filter((kind): kind is ReportKind => (KINDS as readonly unknown[]).includes(kind)) : [];
  } catch {
    return [];
  }
}

function writeQueued(kinds: ReportKind[]): void {
  try {
    const store = storage();
    if (kinds.length === 0) store?.removeItem(QUEUE_KEY);
    else store?.setItem(QUEUE_KEY, JSON.stringify(kinds.slice(-MAX_QUEUED)));
  } catch {
    // Память телефона переполнена: жалобу сохранить не вышло.
  }
}

export async function sendReport(report: Report): Promise<SendResult> {
  return isSent(await post(report)) ? 'sent' : 'failed';
}

/** Отправляет жалобу, а без сети сохраняет её в очередь. */
export async function sendOrQueue(report: Report): Promise<ReportResult> {
  const offline = globalThis.navigator?.onLine === false;
  const status = offline ? null : await post(report);
  if (isSent(status)) return 'sent';
  if (!worthRetry(status) || storage() === null) return 'failed';
  writeQueued([...readQueued(), report.kind]);
  return 'queued';
}

let flushing = false;

/** Отправляет сохранённые жалобы по одной. Неотправленные остаются в очереди. */
export async function flushReports(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    const queued = readQueued();
    const left: ReportKind[] = [];
    for (const [i, kind] of queued.entries()) {
      const status = await post({ kind });
      if (status === null) {
        // Сеть пропала: остальные даже не пробуем.
        left.push(...queued.slice(i));
        break;
      }
      if (!isSent(status) && worthRetry(status)) left.push(kind);
    }
    // Пока отправляли, студент мог сохранить новую жалобу: её не теряем.
    writeQueued([...left, ...readQueued().slice(queued.length)]);
  } finally {
    flushing = false;
  }
}

/** При запуске сайта и при появлении сети отправляем то, что ждёт в очереди. */
export function startReportSync(): void {
  if (readQueued().length > 0) void flushReports();
  globalThis.addEventListener?.('online', () => void flushReports());
}
