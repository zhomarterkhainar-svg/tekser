import type { ComponentChildren } from 'preact';

interface ButtonProps {
  children: ComponentChildren;
  onClick: () => void;
  disabled?: boolean;
}

/** Главное действие экрана: одно на экран, во всю ширину. */
export function MainButton({ children, onClick, disabled }: ButtonProps) {
  return (
    <button
      type="button"
      class="press min-h-[52px] w-full rounded-[10px] bg-river px-4 font-semibold text-white disabled:cursor-wait"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

/** Второстепенное действие: просто подчёркнутый текст. */
export function TextButton({ children, onClick, disabled }: ButtonProps) {
  return (
    <button
      type="button"
      class="min-h-[44px] text-left underline underline-offset-4"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
