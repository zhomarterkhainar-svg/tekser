interface BridgeProps {
  /** -1 это Семей, 0 середина, 1 Астана. null: сравнить нечего, метки нет. */
  gap: number | null;
  homeLabel: string;
  cityLabel: string;
  description: string;
}

const MIDDLE = 180;
const HALF_SPAN = 120;

/** Высота троса в точке x: та же кривая, что и в path ниже. */
function cableY(x: number): number {
  const part = (x - 60) / 240;
  return 24 + 240 * part * (1 - part);
}

const HANGERS = [90, 120, 150, 180, 210, 240, 270];

/** Подвесной мост через Иртыш. Метка показывает, где с выбранной причиной лучше. */
export function Bridge({ gap, homeLabel, cityLabel, description }: BridgeProps) {
  const shift = gap === null ? 0 : Math.max(-1, Math.min(1, gap)) * HALF_SPAN;

  return (
    <figure>
      <svg viewBox="0 0 360 140" role="img" aria-label={description} class="block w-full">
        <g fill="none" stroke="#1B6B7F" stroke-width="1.5">
          <path d="M60 24V120M300 24V120" stroke-width="4" />
          <path d="M4 96L60 24Q180 144 300 24L356 96" />
          {HANGERS.map((x) => (
            <path key={x} d={`M${x} ${cableY(x)}V96`} stroke-width="1" />
          ))}
          <path d="M0 96H360" stroke-width="3" />
          <path d="M16 122H120M160 122H262M290 122H344M70 134H206M236 134H310" stroke-width="1" />
        </g>
        {gap !== null && (
          <g class="marker" style={{ transform: `translateX(${shift}px)` }}>
            <circle cx={MIDDLE} cy="96" r="10" fill="#F2B61D" stroke="#12323B" stroke-width="2.5" />
          </g>
        )}
      </svg>
      <figcaption class="flex justify-between text-[15px] font-semibold">
        <span>{homeLabel}</span>
        <span>{cityLabel}</span>
      </figcaption>
    </figure>
  );
}
