/** home: Семей, city: Астана. Классы записаны целиком, чтобы Tailwind их нашёл. */
export type Tone = 'home' | 'city';

export const TONE: Record<Tone, { text: string; bg: string }> = {
  home: { text: 'text-home', bg: 'bg-home' },
  city: { text: 'text-city', bg: 'bg-city' },
};

/** Название города его цветом и квадрат того же цвета. Цвет без названия не показываем. */
export function CityName({ name, tone }: { name: string; tone: Tone }) {
  return (
    <p class={`flex items-center gap-2 text-[15px] font-semibold ${TONE[tone].text}`}>
      <span class={`h-3 w-3 shrink-0 rounded-sm ${TONE[tone].bg}`} aria-hidden="true" />
      {name}
    </p>
  );
}
