export const KENYAN_PHONE_ERROR = 'Enter 10 digits starting with 01 or 07, or a valid 254 Kenyan mobile number.';

export function formatKenyanPhoneNumber(value: string): string | null {
  const phone = value.trim().replace(/[\s()-]/g, '');
  const digits = phone.startsWith('+') ? phone.slice(1) : phone;

  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

export function getKenyanPhoneNumberError(value: string): string {
  return value.trim() && !formatKenyanPhoneNumber(value) ? KENYAN_PHONE_ERROR : '';
}

export function requireKenyanPhoneNumber(value: string): string {
  const formatted = formatKenyanPhoneNumber(value);
  if (!formatted) throw new Error(KENYAN_PHONE_ERROR);
  return formatted;
}
