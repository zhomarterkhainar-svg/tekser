import { useState } from 'preact/hooks';
import { MainButton, TextButton } from '../components/Buttons';
import { Choices } from '../components/Choices';
import { dataset } from '../data';
import { meetingTime, type T } from '../locales';
import { bookMeeting, buildBooking, matchMentors, questionKeys } from '../logic';
import type { Answers, Booking, Lang } from '../types';

interface MentorsProps {
  answers: Answers;
  lang: Lang;
  t: T;
  /** Неотправленная запись: повтор должен уйти с тем же кодом. */
  pending: { current: Booking | null };
  onSent: (booking: Booking, joinUrl: string | null) => void;
  onBack: () => void;
  onOtherReason: () => void;
}

type Status = 'idle' | 'sending' | 'rejected' | 'failed';

/** Выбор человека, времени и вопроса, затем отправка записи. */
export function Mentors({ answers, lang, t, pending, onSent, onBack, onOtherReason }: MentorsProps) {
  const matches = matchMentors(answers, dataset, new Date());
  const options = matches.flatMap((match) => match.slots.map((slot) => ({ match, slot })));
  const questions = questionKeys(answers.reason);

  const [slotId, setSlotId] = useState(options[0]?.slot.id);
  const [questionKey, setQuestionKey] = useState(questions[0]!);
  const [status, setStatus] = useState<Status>('idle');
  const sending = status === 'sending';
  const chosen = options.find((option) => option.slot.id === slotId) ?? options[0];

  async function book() {
    if (!chosen) return;
    const old = pending.current;
    const same = old && old.slotId === chosen.slot.id && old.questionKey === questionKey;
    const booking = same ? old : buildBooking(chosen.slot, questionKey, lang);
    pending.current = booking;

    setStatus('sending');
    const { result, joinUrl } = await bookMeeting(booking);
    if (result === 'failed') return setStatus('failed');
    pending.current = null;
    if (result === 'rejected') return setStatus('rejected');
    onSent(booking, joinUrl);
  }

  const title = (
    <h1 tabIndex={-1} class="text-[28px] font-bold leading-tight">
      {t('mentor.title')}
    </h1>
  );

  if (!chosen) {
    return (
      <>
        {title}
        <p class="mt-2">{t('mentor.none')}</p>
        <div class="mt-6">
          <TextButton onClick={onOtherReason}>{t('mentor.otherReason')}</TextButton>
        </div>
      </>
    );
  }

  const slots = options.map(({ match, slot }) => ({
    value: slot.id,
    label: t(match.mentor.titleKey),
    detail: meetingTime(slot.startsAt, lang),
    note: [...match.why.map((why) => t(`match.${why}`)), t('mentor.minutes', { n: slot.minutes })].join('. '),
  }));

  return (
    <>
      {title}
      <p class="mt-2">{t('mentor.group')}</p>
      {options.some((option) => option.match.mentor.isTest) && (
        <p class="mt-2 text-[15px] font-semibold">{t('mentor.test')}</p>
      )}

      <div class="mt-6">
        <Choices items={slots} selected={chosen.slot.id} onPick={(id) => !sending && setSlotId(id)} />
      </div>

      <h2 class="mt-8 text-[20px] font-bold">{t('mentor.question')}</h2>
      <div class="mt-4">
        <Choices
          items={questions.map((key) => ({ value: key, label: t(key) }))}
          selected={questionKey}
          onPick={(key) => !sending && setQuestionKey(key)}
        />
      </div>

      <div class="mt-8">
        {(status === 'rejected' || status === 'failed') && (
          <p role="alert" class="mb-2 font-semibold text-error">
            {t(`mentor.${status}`)}
          </p>
        )}
        <MainButton onClick={book} disabled={sending}>
          {sending ? t('common.sending') : t('mentor.book')}
        </MainButton>
        <div class="mt-2">
          <TextButton onClick={onBack} disabled={sending}>
            {t('common.back')}
          </TextButton>
        </div>
      </div>
    </>
  );
}
