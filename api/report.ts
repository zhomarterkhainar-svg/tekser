import type { ReportKind } from '../src/types';
import { CODE_PATTERN, telegramHandler } from './_shared.js';

const KINDS = new Map<unknown, string>(
  Object.entries({
    unsafe: 'небезопасная ситуация',
    rude: 'грубость или давление',
    noShow: 'наставник не пришёл',
    other: 'другое',
  } satisfies Record<ReportKind, string>),
);

export function reportText({ kind, code }: Record<string, unknown>): string | null {
  const label = KINDS.get(kind);
  if (!label) return null;
  if (code === undefined) return `ЖАЛОБА: ${label}\nБез кода записи`;
  if (typeof code !== 'string' || !CODE_PATTERN.test(code)) return null;
  return `ЖАЛОБА: ${label}\nЗапись: ${code}`;
}

export default telegramHandler(reportText);
