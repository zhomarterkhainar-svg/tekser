import { useState } from 'preact/hooks';
import { MainButton, TextButton } from '../components/Buttons';
import { Choices } from '../components/Choices';
import { SourceNote } from '../components/SourceNote';
import { dataset } from '../data';
import type { T } from '../locales';
import { askKeys, sendOrQueue, type ReportResult } from '../logic';
import type { Answers, ReportKind } from '../types';

const KINDS: ReportKind[] = ['noAnswer', 'rude', 'unsafe', 'other'];

interface ContactProps {
  answers: Answers;
  t: T;
  onBack: () => void;
  onRestart: () => void;
}

/** Настоящее действие: студент сам звонит в карьерный центр Семея с готовыми вопросами. */
export function Contact({ answers, t, onBack, onRestart }: ContactProps) {
  const { contact } = dataset;
  const field = t(`field.${answers.field}`);

  return (
    <>
      <h1 tabIndex={-1} class="text-[28px] font-bold leading-tight">
        {t('contact.title')}
      </h1>
      <p class="mt-2">{t('contact.about')}</p>

      <section class="card mt-6 overflow-hidden">
        <div class="on-home bg-home p-4 text-white">
          <h2 class="text-[20px] font-bold leading-tight">{t(contact.nameKey)}</h2>
          <p class="mt-2">{t(contact.addressKey)}</p>
          <a
            class="press mt-4 flex min-h-[52px] items-center justify-center rounded-xl bg-white px-4 text-[20px] font-bold tabular-nums text-home"
            href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
          >
            <span class="sr-only">{t('contact.call')} </span>
            {contact.phone}
          </a>
        </div>
        <div class="p-4">
          <h3 class="text-[15px]">{t('contact.say')}</h3>
          <p class="mt-1 font-semibold">{t('contact.hello')}</p>
          <h3 class="mt-4 text-[15px]">{t('contact.askList')}</h3>
          <ol class="mt-1 list-decimal space-y-2 pl-5 font-semibold">
            {askKeys(answers.reason).map((key) => (
              <li key={key}>{t(key, { field })}</li>
            ))}
          </ol>
        </div>
      </section>

      <p class="mt-4 text-[15px]">{t('contact.honest')}</p>
      <div class="mt-2">
        <SourceNote sources={[contact.source]} t={t} />
      </div>

      <div class="mt-8">
        <MainButton onClick={onRestart}>{t('contact.restart')}</MainButton>
        <div class="mt-2">
          <TextButton onClick={onBack}>{t('common.back')}</TextButton>
        </div>
        <ReportForm t={t} />
      </div>
    </>
  );
}

/** Жалоба уходит координатору команды: без имени и без свободного текста. */
function ReportForm({ t }: { t: T }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>();
  const [status, setStatus] = useState<'idle' | 'sending' | ReportResult>('idle');

  async function report(value: string) {
    if (status === 'sending') return;
    setKind(value);
    setStatus('sending');
    setStatus(await sendOrQueue({ kind: value as ReportKind }));
  }

  return (
    <div>
      <TextButton onClick={() => setOpen(!open)}>{t('report.open')}</TextButton>
      {open && (
        <div class="mt-2">
          <Choices items={KINDS.map((value) => ({ value, label: t(`report.${value}`) }))} selected={kind} onPick={report} />
        </div>
      )}
      <p role="status" class={`mt-2 font-semibold ${status === 'failed' ? 'text-error' : ''}`}>
        {status === 'sending' && t('common.sending')}
        {status === 'sent' && t('report.sent')}
        {status === 'queued' && t('report.queued')}
        {status === 'failed' && t('report.failed')}
      </p>
    </div>
  );
}
