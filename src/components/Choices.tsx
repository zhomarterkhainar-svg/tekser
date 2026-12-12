export interface Choice {
  value: string;
  label: string;
  /** Вторая строка под ответом, например длительность встречи. */
  note?: string;
}

interface ChoicesProps {
  items: Choice[];
  selected: string | undefined;
  onPick: (value: string) => void;
}

/** Ответы строками во всю ширину с линией между ними. Выбранная строка жёлтая. */
export function Choices({ items, selected, onPick }: ChoicesProps) {
  return (
    <ul class="border-t border-ice">
      {items.map((item) => {
        const isSelected = item.value === selected;
        return (
          <li key={item.value} class="border-b border-ice">
            <button
              type="button"
              aria-pressed={isSelected}
              class={`press block min-h-[56px] w-full px-3 py-3 text-left ${isSelected ? 'bg-sun font-semibold' : ''}`}
              onClick={() => onPick(item.value)}
            >
              {item.label}
              {item.note && <span class="block text-[15px]">{item.note}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
