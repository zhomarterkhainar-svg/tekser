import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushReports, sendOrQueue } from '../src/logic';
import { readQueued } from '../src/logic/send';

/** localStorage телефона: в Node его нет, поэтому простая замена на Map. */
function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

const answer = (status: number) => Promise.resolve(new Response('', { status }));
const offline = () => Promise.reject(new TypeError('offline'));

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('жалоба без интернета', () => {
  it('сеть есть: отправлена, очередь пустая', async () => {
    vi.stubGlobal('fetch', vi.fn(() => answer(200)));
    expect(await sendOrQueue({ kind: 'rude' })).toBe('sent');
    expect(readQueued()).toEqual([]);
  });

  it('сети нет: сохранена в очередь', async () => {
    vi.stubGlobal('fetch', vi.fn(offline));
    expect(await sendOrQueue({ kind: 'unsafe' })).toBe('queued');
    expect(readQueued()).toEqual(['unsafe']);
  });

  it('сервер упал или лимит: тоже в очередь, повтор поможет', async () => {
    vi.stubGlobal('fetch', vi.fn(() => answer(502)));
    expect(await sendOrQueue({ kind: 'other' })).toBe('queued');
    vi.stubGlobal('fetch', vi.fn(() => answer(429)));
    expect(await sendOrQueue({ kind: 'rude' })).toBe('queued');
    expect(readQueued()).toEqual(['other', 'rude']);
  });

  it('сервер отклонил запрос: не копим, повтор не поможет', async () => {
    vi.stubGlobal('fetch', vi.fn(() => answer(400)));
    expect(await sendOrQueue({ kind: 'other' })).toBe('failed');
    expect(readQueued()).toEqual([]);
  });

  it('без памяти в телефоне: честно failed, а не «сохранено»', async () => {
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('fetch', vi.fn(offline));
    expect(await sendOrQueue({ kind: 'other' })).toBe('failed');
  });

  it('в очереди только известные виды жалоб', () => {
    localStorage.setItem('tekser-reports', JSON.stringify(['rude', 'мой телефон 8700', 42]));
    expect(readQueued()).toEqual(['rude']);
  });
});

describe('отправка очереди, когда сеть появилась', () => {
  it('всё дошло: очередь пустая, каждая жалоба ушла один раз', async () => {
    vi.stubGlobal('fetch', vi.fn(offline));
    await sendOrQueue({ kind: 'unsafe' });
    await sendOrQueue({ kind: 'noAnswer' });

    const fetch = vi.fn((_url: string, _init: RequestInit) => answer(200));
    vi.stubGlobal('fetch', fetch);
    await flushReports();
    expect(readQueued()).toEqual([]);
    expect(fetch.mock.calls.map(([, init]) => JSON.parse(String(init.body)))).toEqual([
      { kind: 'unsafe' },
      { kind: 'noAnswer' },
    ]);
  });

  it('сеть снова пропала на середине: остаток ждёт дальше', async () => {
    localStorage.setItem('tekser-reports', JSON.stringify(['unsafe', 'rude', 'other']));
    vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(() => answer(200)).mockImplementation(offline));
    await flushReports();
    expect(readQueued()).toEqual(['rude', 'other']);
  });

  it('сервер отклонил одну: её выбрасываем, остальные отправляем', async () => {
    localStorage.setItem('tekser-reports', JSON.stringify(['unsafe', 'rude']));
    vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(() => answer(400)).mockImplementation(() => answer(200)));
    await flushReports();
    expect(readQueued()).toEqual([]);
  });

  it('больше 10 не копим: старые вытесняются', async () => {
    vi.stubGlobal('fetch', vi.fn(offline));
    for (let i = 0; i < 12; i++) await sendOrQueue({ kind: i < 2 ? 'unsafe' : 'other' });
    expect(readQueued()).toHaveLength(10);
    expect(readQueued()).not.toContain('unsafe');
  });
});
