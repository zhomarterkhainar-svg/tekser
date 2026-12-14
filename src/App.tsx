import { useEffect, useRef, useState } from 'preact/hooks';
import { TextButton } from './components/Buttons';
import { CityPhoto, PhotoCredit } from './components/CityPhoto';
import { translator } from './locales';
import { Check } from './pages/Check';
import { Contact } from './pages/Contact';
import { QUESTION_ORDER, Questions, type QuestionId } from './pages/Questions';
import type { Answers, Lang } from './types';

type Screen = QuestionId | 'check' | 'contact';

export function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const [screen, setScreen] = useState<Screen>('reason');
  const [answers, setAnswers] = useState<Partial<Answers>>({});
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
    setScreen('reason');
  }

  function renderScreen() {
    if (screen === 'check') {
      return (
        <Check
          answers={answers as Answers}
          t={t}
          onNext={() => setScreen('contact')}
          onBack={() => setScreen('housing')}
        />
      );
    }
    if (screen === 'contact') {
      return <Contact answers={answers as Answers} t={t} onBack={() => setScreen('check')} onRestart={restart} />;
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

  // Вопросы целиком на цвете Семея, экраны с цифрами и записью на светлом фоне.
  const isQuestion = QUESTION_ORDER.includes(screen as QuestionId);

  return (
    <div class={isQuestion ? 'on-home min-h-screen bg-home text-white' : ''}>
      <header class="on-home bg-home text-white">
        <div class="mx-auto flex max-w-[480px] items-center justify-between px-4 py-2">
          <span class="text-[20px] font-bold">{t('app.title')}</span>
          <TextButton onClick={() => setLang(lang === 'ru' ? 'kk' : 'ru')}>{t('app.switchLang')}</TextButton>
        </div>
      </header>
      {screen === 'reason' && <CityPhoto t={t} />}
      <main class="mx-auto max-w-[480px] px-4 pb-10 pt-4">
        {renderScreen()}
        {screen === 'reason' && <PhotoCredit t={t} />}
      </main>
    </div>
  );
}
