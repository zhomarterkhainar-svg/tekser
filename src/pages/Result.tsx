import { useState } from 'preact/hooks';
import { MainButton, TextButton } from '../components/Buttons';
import { Choices } from '../components/Choices';
import { dataset } from '../data';
import { meetingTime, type T } from '../locales';
import { sendReport } from '../logic';
import type { Booking, Lang, ReportKind } from '../types';

const KINDS: ReportKind[] = ['unsafe', 'rude', 'noShow', 'other'];

interface ResultProps {
  booking: Booking;
  /** Ссылка на групповую встречу. null, если наставник тестовый. */
  joinUrl: string | null;
  lang: Lang;
  t: T;
  onRestart: () => void;
}

/** Итог после ответа sent: код, время, вопрос и жалоба. */
export function Result({ booking, joinUrl, lang, t, onRestart }: ResultProps) {
  const slot = dataset.slots.find((s) => s.id === booking.slotId)!;
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind>();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  async function report(value: string) {
    if (status === 'sending') return;
    setKind(value as ReportKind);
    setStatus('sending');
    const result = await sendReport({ kind: value as ReportKind, code: booking.code });
    setStatus(result === 'sent' ? 'sent' : 'failed');
  }

  return (
    <>
      <h1 tabIndex={-1} class="text-[28px] font-bold leading-tight">
        {t('result.title')}
      </h1>

      <section class="card mt-6">
        <div class="p-4">
          <p class="text-[15px]">{t('result.code')}</p>
          <p class="mt-2 text-[44px] font-bold leading-none tabular-nums">{booking.code}</p>
          <p class="mt-2 text-[15px]">{t('result.keep')}</p>
        </div>
        <div class="border-t-2 border-dashed border-line p-4">
          <p class="text-[15px]">{t('result.when')}</p>
          <p class="font-semibold">{meetingTime(slot.startsAt, lang)}</p>
          <p class="mt-4 text-[15px]">{t('result.question')}</p>
          <p class="font-semibold">{t(booking.questionKey)}</p>
          {joinUrl && (
            <p class="mt-4">
              <a class="font-semibold underline underline-offset-4" href={joinUrl} target="_blank" rel="noopener noreferrer">
                {t('result.join')}
              </a>
            </p>
          )}
        </div>
      </section>

      <div class="mt-8">
        <MainButton onClick={onRestart}>{t('result.restart')}</MainButton>
      </div>

      <div class="mt-6">
        <TextButton onClick={() => setOpen(!open)}>{t('report.open')}</TextButton>
        {open && (
          <div class="mt-2">
            <Choices
              items={KINDS.map((value) => ({ value, label: t(`report.${value}`) }))}
              selected={kind}
              onPick={report}
            />
          </div>
        )}
        <p role="status" class={`mt-2 font-semibold ${status === 'failed' ? 'text-error' : ''}`}>
          {status === 'sending' && t('common.sending')}
          {status === 'sent' && t('report.sent')}
          {status === 'failed' && t('report.failed')}
        </p>
      </div>
    </>
  );
}
