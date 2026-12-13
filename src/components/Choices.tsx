export interface Choice {
  value: string;
  label: string;
  /** Вторая строка, например время встречи. */
  detail?: string;
  /** Третья строка мелко, например длительность встречи. */
  note?: string;
}

interface ChoicesProps {
  items: Choice[];
  selected: string | undefined;
  onPick: (value: string) => void;
  /** Нажатие сразу ведёт дальше: вместо кружка выбора рисуем стрелку. */
  isStep?: boolean;
}

/** Ответы отдельными карточками. Выбранная: тёмная рамка и заполненный кружок. */
export function Choices({ items, selected, onPick, isStep }: ChoicesProps) {
  return (
    <ul class="space-y-3">
      {items.map((item) => {
        const isSelected = item.value === selected;
        return (
          <li key={item.value}>
            <button
              type="button"
              aria-pressed={isSelected}
              class={`card press flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left ${isSelected ? 'card-selected' : ''}`}
              onClick={() => onPick(item.value)}
            >
              <span class="flex-1">
                <span class="block font-semibold">{item.label}</span>
                {item.detail && <span class="block">{item.detail}</span>}
                {item.note && <span class="mt-1 block text-[15px]">{item.note}</span>}
              </span>
              {isStep ? (
                <span class="h-2.5 w-2.5 shrink-0 rotate-45 border-r-2 border-t-2 border-ink" aria-hidden="true" />
              ) : (
                <span
                  class={`h-5 w-5 shrink-0 rounded-full border-ink ${isSelected ? 'border-[6px]' : 'border-2'}`}
                  aria-hidden="true"
                />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
