import type { ReportKind } from '../src/types';
import { telegramHandler } from './_shared.js';

const KINDS = new Map<unknown, string>(
  Object.entries({
    unsafe: 'небезопасная ситуация',
    rude: 'грубость или давление',
    noAnswer: 'не дозвонился',
    other: 'другое',
  } satisfies Record<ReportKind, string>),
);

/** Текст собираем сами: ничего, кроме вида жалобы, в чат не попадёт. */
export function reportText({ kind }: Record<string, unknown>): string | null {
  const label = KINDS.get(kind);
  return label ? `ЖАЛОБА на контакт в «Тексере»: ${label}` : null;
}

export default telegramHandler(reportText);
