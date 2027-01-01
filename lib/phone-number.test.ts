import { describe, expect, it } from 'vitest';
import { formatKenyanPhoneNumber } from './phone-number';

describe('formatKenyanPhoneNumber', () => {
  it.each([
    ['0791614036', '254791614036'],
    ['0191614036', '254191614036'],
    ['+254791614036', '254791614036'],
    ['+254 791-614-036', '254791614036'],
    ['254791614036', '254791614036'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatKenyanPhoneNumber(input)).toBe(expected);
  });

  it.each(['071234567', '07916140360', '0681614036', '+25479161403', '254891614036'])(
    'rejects invalid Kenyan mobile number %s',
    input => {
      expect(formatKenyanPhoneNumber(input)).toBeNull();
    },
  );
});
