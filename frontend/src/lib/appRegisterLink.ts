// What app 3.0 opens: myapp://v3/<page>, or on Android the same inside a link of its own site.
const APP_PAGE = 'myapp://v3/register';
const APP_LINK = 'v3.tonewow.com/dl';
const ANDROID_PACKAGE = 'com.mywow2.app';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
export const APP_STORE_URL = 'https://apps.apple.com/my/app/tone-wow/id6751451439';
const TOKEN_TEXT = 'tonewow_register_token:';
const QUERY_TEXT = 'tonewow_register:';

export const HQ_CODE = '8937777';

export type Promoter = { prefix: 'TWE' | 'TWP'; code: string };
export type DeviceType = 'ios' | 'android' | 'other';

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

/** What the user agent says. An iPad and a phone showing the "desktop site" say "computer": detectDeviceType finds those. */
export function deviceFromUserAgent(userAgent?: string | null): DeviceType {
  if (/iPhone|iPad|iPod/i.test(userAgent || '')) return 'ios';
  return /Android/i.test(userAgent || '') ? 'android' : 'other';
}

/**
 * Opens app 3.0 on SIM registration with the promoter's ID filled in, never the registration page of the website.
 * Android without the app (or with one too old for the link) goes to Google Play; `url` there makes the store's button
 * "Continue" after the install, which opens the app with the same link, so the promoter is not lost.
 * iPhone gets the app's own address: a link of the app's site would open that site when the app is missing.
 * A computer has no app: no link.
 */
export function appRegisterUrl(promoter: Promoter | null, device: DeviceType) {
  const page = promoter ? `${APP_PAGE}?${promoter.prefix.toLowerCase()}=${promoter.code}` : APP_PAGE;
  if (device === 'android') {
    const link = `${APP_LINK}?link=${encodeURIComponent(page)}`;
    const store = `${PLAY_STORE_URL}&url=${encodeURIComponent(`https://${link}`)}`;
    return `intent://${link}#Intent;scheme=https;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(store)};end`;
  }
  return device === 'ios' ? page : undefined;
}
