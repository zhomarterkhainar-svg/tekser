import type { ReasonId } from '../types';

/** Что спросить в карьерном центре: два общих вопроса и один под причину студента. */
export function askKeys(reason: ReasonId): string[] {
  return ['ask.vacancies', 'ask.graduate', `ask.${reason}`];
}
