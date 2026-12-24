'use client';

import { deviceFromUserAgent, type DeviceType } from '@/lib/appRegisterLink';

export type { DeviceType };

export function detectDeviceType(): DeviceType {
  const device = deviceFromUserAgent(navigator.userAgent);
  if (device !== 'other' || !(navigator.maxTouchPoints > 1)) return device;
  // An iPad calls itself a Mac; an Android phone showing the "desktop site" calls itself Linux.
  if (navigator.platform === 'MacIntel') return 'ios';
  return /^Linux/.test(navigator.platform || '') ? 'android' : 'other';
}

/**
 * An iPhone never tells a page whether the app is there. After a tap on the app's own address Safari asks "Open in
 * tone wow?", or says that the address is invalid when the app is missing; both take the focus from the page. Told once
 * the page has the focus and stays in front, never when it goes to the background, because then the app opened.
 */
export function whenAppStaysShut(tell: () => void) {
  const watch = new AbortController();
  let timer = 0;
  const wait = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!document.hasFocus()) return;
      watch.abort();
      tell();
    }, 2000);
  };
  const opened = () => {
    window.clearTimeout(timer);
    watch.abort();
  };
  window.addEventListener('focus', wait, { signal: watch.signal });
  document.addEventListener('visibilitychange', opened, { signal: watch.signal });
  wait();
}

export function copyText(text: string): Promise<void> {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // The modern Clipboard API attempt below may still succeed.
  } finally {
    textarea.remove();
  }

  if (copied || !navigator.clipboard?.writeText) {
    return Promise.resolve();
  }

  try {
    return navigator.clipboard.writeText(text).catch(() => undefined);
  } catch {
    return Promise.resolve();
  }
}
