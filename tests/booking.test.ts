import { describe, expect, it } from 'vitest';
import { bookingCode } from '../src/logic/booking';
import { buildBooking, questionKeys } from '../src/logic';
import { data } from './fixture';

describe('запись', () => {
  it('код в понятном формате на границах случайных чисел', () => {
    expect(bookingCode(() => 0)).toBe('TKS-2222');
    expect(bookingCode(() => 0.999999)).toBe('TKS-ZZZZ');
  });

  it('содержит только разрешённые поля, без персональных данных', () => {
    const booking = buildBooking(data.slots[0]!, questionKeys('salary')[0]!, 'kk');
    expect(Object.keys(booking).sort()).toEqual(['code', 'lang', 'mentorId', 'questionKey', 'slotId']);
  });
});
