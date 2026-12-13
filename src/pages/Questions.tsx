import { TextButton } from '../components/Buttons';
import { Choices } from '../components/Choices';
import { CityName } from '../components/City';
import type { T } from '../locales';
import type { Answers, FieldId, Housing, ReasonId } from '../types';

export type QuestionId = keyof Answers;

export const QUESTION_ORDER: QuestionId[] = ['reason', 'field', 'housing'];

const OPTIONS: Record<QuestionId, string[]> = {
  reason: ['growth', 'jobs', 'salary', 'bigCity', 'infrastructure'] satisfies ReasonId[],
  field: ['it', 'health', 'education', 'engineering'] satisfies FieldId[],
  housing: ['rent', 'shared'] satisfies Housing[],
};

interface QuestionsProps {
  id: QuestionId;
  answers: Partial<Answers>;
  t: T;
  onAnswer: (id: QuestionId, value: string) => void;
  onBack: () => void;
}

/** Один вопрос на экране. Нажатие на ответ сразу ведёт дальше. */
export function Questions({ id, answers, t, onAnswer, onBack }: QuestionsProps) {
  const number = QUESTION_ORDER.indexOf(id) + 1;
  const items = OPTIONS[id].map((value) => ({ value, label: t(`${id}.${value}`) }));

  return (
    <>
      <p class="text-[15px]">{t('questions.progress', { n: number })}</p>
      <div class="mt-2 grid grid-cols-3 gap-2" aria-hidden="true">
        {QUESTION_ORDER.map((question, i) => (
          <span key={question} class={`h-1.5 rounded-full ${i < number ? 'bg-ink' : 'bg-track'}`} />
        ))}
      </div>
      <h1 tabIndex={-1} class="mt-6 text-[28px] font-bold leading-tight">
        {t(`questions.${id}`)}
      </h1>
      {id === 'reason' && (
        <>
          <p class="mt-2">{t('questions.subtitle')}</p>
          <div class="mt-4 flex gap-6">
            <CityName name={t('place.home')} tone="home" />
            <CityName name={t('place.city')} tone="city" />
          </div>
        </>
      )}

      <div class="mt-6">
        <Choices items={items} selected={answers[id]} onPick={(value) => onAnswer(id, value)} isStep />
      </div>

      {number > 1 && (
        <div class="mt-6">
          <TextButton onClick={onBack}>{t('common.back')}</TextButton>
        </div>
      )}
    </>
  );
}
