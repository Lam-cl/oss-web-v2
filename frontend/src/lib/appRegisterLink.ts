// App 3.0 opens only links of its own site: https://v3.tonewow.com/dl?link=myapp://v3/<page>.
// On a phone without the app the same address shows that page in the browser, so one link serves everyone.
const APP_LINK = 'https://v3.tonewow.com/dl';
const TOKEN_TEXT = 'tonewow_register_token:';
const QUERY_TEXT = 'tonewow_register:';

export const HQ_CODE = '8937777';

export type Promoter = { prefix: 'TWE' | 'TWP'; code: string };

/** `TWE-<digits>`; punctuation a chat app left behind the link is ignored. */
export function parsePromoterId(value?: string | null): Promoter | null {
  const match = (value || '').trim().match(/^(TWE|TWP)-(\d{1,20})[^0-9A-Za-z]*$/i);
  return match ? { prefix: match[1].toUpperCase() as Promoter['prefix'], code: match[2] } : null;
}

/** The promoter in `twe` / `twp`: the digits alone, or the whole ID. */
export function promoterFromFields(twe?: unknown, twp?: unknown): Promoter | null {
  return parsePromoterId(writtenId('TWP', twp)) || parsePromoterId(writtenId('TWE', twe));
}

/** An ID the link does carry, but that app 3.0 cannot take: its field keeps only the digits, so TWE-123-1 becomes another member. */
export function unreadableId(value?: string | null): string {
  const id = (value || '').trim();
  return !parsePromoterId(id) && /^(TWE|TWP)-(?=[\w-]*\d)[\w-]{1,24}$/i.test(id) ? id.toUpperCase() : '';
}

export function writtenId(prefix: Promoter['prefix'], value?: unknown): string {
  const text = String(value ?? '').trim();
  return /^TW[EP]/i.test(text) ? text.replace(/^(TW[EP])-?/i, '$1-') : `${prefix}-${text}`;
}

/** A SIM serial from a link: 8 to 22 digits, else nothing. */
export function readSerial(value?: unknown): string {
  const serial = String(value ?? '').replace(/\D/g, '');
  return /^\d{8,22}$/.test(serial) ? serial : '';
}

/**
 * The promoter and SIM serial inside a prepared registration text (see registerToken.ts).
 * A signed token is only read here, not verified: it fills a form that the customer still checks,
 * exactly like the plain /register/TWE-<id> link.
 */
export function readRegistrationText(text?: string | null): { promoter: Promoter | null; serial: string } {
  let fields: Record<string, unknown> = {};
  try {
    if (text?.startsWith(TOKEN_TEXT)) {
      const payload = text.slice(TOKEN_TEXT.length).split('.')[1] || '';
      fields = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) || {};
    } else if (text?.startsWith(QUERY_TEXT)) {
      fields = Object.fromEntries(new URLSearchParams(text.slice(QUERY_TEXT.length)));
    }
  } catch {
    // Unreadable text: no promoter, no serial.
  }
  return {
    promoter: promoterFromFields(fields.twe, fields.twp),
    serial: readSerial(fields.serial),
  };
}

export function appRegisterUrl(promoter: Promoter | null) {
  const query = promoter ? `?${promoter.prefix.toLowerCase()}=${promoter.code}` : '';
  return `${APP_LINK}?link=${encodeURIComponent(`myapp://v3/register${query}`)}`;
}
