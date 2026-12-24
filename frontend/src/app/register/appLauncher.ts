'use client';

export type DeviceType = 'ios' | 'android' | 'other';

export function detectDeviceType(): DeviceType {
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const isIpadOS = platform === 'MacIntel' && navigator.maxTouchPoints > 1;

  if (/iPhone|iPad|iPod/i.test(ua) || isIpadOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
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
