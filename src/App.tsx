import { useEffect, useRef, useState } from 'preact/hooks';
import { TextButton } from './components/Buttons';
import { translator } from './locales';
import { Check } from './pages/Check';
import { Mentors } from './pages/Mentors';
import { QUESTION_ORDER, Questions, type QuestionId } from './pages/Questions';
import { Result } from './pages/Result';
import type { Answers, Booking, Lang } from './types';

type Screen = QuestionId | 'check' | 'mentors' | 'result';

export function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const [screen, setScreen] = useState<Screen>('reason');
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [booking, setBooking] = useState<Booking | null>(null);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);
  const pending = useRef<Booking | null>(null);
  const shown = useRef<Screen>(screen);
  const t = translator(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // При смене экрана наверх и фокус на заголовок. На первом показе не трогаем.
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    window.scrollTo(0, 0);
    document.querySelector('h1')?.focus();
  }, [screen]);

  function answer(id: QuestionId, value: string) {
    setAnswers({ ...answers, [id]: value });
    setScreen(QUESTION_ORDER[QUESTION_ORDER.indexOf(id) + 1] ?? 'check');
  }

  function restart() {
    setAnswers({});
    setBooking(null);
    setJoinUrl(null);
    pending.current = null;
    setScreen('reason');
  }

  function renderScreen() {
    if (screen === 'result' && booking) {
      return <Result booking={booking} joinUrl={joinUrl} lang={lang} t={t} onRestart={restart} />;
    }
    if (screen === 'check') {
      return (
        <Check
          answers={answers as Answers}
          t={t}
          onNext={() => setScreen('mentors')}
          onBack={() => setScreen('housing')}
        />
      );
    }
    if (screen === 'mentors') {
      return (
        <Mentors
          answers={answers as Answers}
          lang={lang}
          t={t}
          pending={pending}
          onSent={(sent, url) => {
            setBooking(sent);
            setJoinUrl(url);
            setScreen('result');
          }}
          onBack={() => setScreen('check')}
          onOtherReason={() => setScreen('reason')}
        />
      );
    }
    const id = screen as QuestionId;
    return (
      <Questions
        id={id}
        answers={answers}
        t={t}
        onAnswer={answer}
        onBack={() => setScreen(QUESTION_ORDER[QUESTION_ORDER.indexOf(id) - 1]!)}
      />
    );
  }

  return (
    <div class="mx-auto max-w-[480px] px-4 pb-10">
      <header class="flex items-center justify-between py-2">
        <span class="font-bold">{t('app.title')}</span>
        <TextButton onClick={() => setLang(lang === 'ru' ? 'kk' : 'ru')}>{t('app.switchLang')}</TextButton>
      </header>
      <main class="mt-4">{renderScreen()}</main>
    </div>
  );
}
