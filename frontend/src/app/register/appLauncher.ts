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
