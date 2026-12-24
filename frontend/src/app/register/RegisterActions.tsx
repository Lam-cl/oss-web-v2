'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { APP_STORE_URL, appRegisterUrl, PLAY_STORE_URL, type DeviceType, type Promoter } from '@/lib/appRegisterLink';
import { copyText, detectDeviceType, whenAppStaysShut } from './appLauncher';
import styles from './register.module.css';

type RegisterActionsProps = {
  promoter: Promoter | null;
  /** The device as the request named it, so the link is right before this script runs. */
  requestedBy: DeviceType;
  serial?: string;
  children: ReactNode;
};

/** A real link: Chrome on Android may refuse a forward without a tap, and so may an iPhone. */
export default function RegisterActions({ promoter, requestedBy, serial, children }: RegisterActionsProps) {
  const [device, setDevice] = useState(requestedBy);
  const [stayedShut, setStayedShut] = useState(false);
  useEffect(() => {
    if (requestedBy === 'other') setDevice(detectDeviceType());
  }, [requestedBy]);
  // Gone to the app or the App Store: whoever comes back starts with button 2 again.
  useEffect(() => {
    const reset = () => {
      if (document.hidden) setStayedShut(false);
    };
    document.addEventListener('visibilitychange', reset);
    return () => document.removeEventListener('visibilitychange', reset);
  }, []);

  if (device === 'other') {
    return (
      <>
        <p className={styles.onPhone}>Open this link on your phone to register in the tone wow app.</p>
        <p className={styles.stores}>
          <a href={PLAY_STORE_URL} className={styles.store}>Google Play</a>
          <a href={APP_STORE_URL} className={styles.store}>App Store</a>
        </p>
      </>
    );
  }

  const isIphone = device === 'ios';
  return (
    <>
      {isIphone && <a href={APP_STORE_URL} className={`${styles.button} ${stayedShut ? '' : styles.quiet}`}>1. Get the app</a>}
      <a
        href={appRegisterUrl(promoter, device)}
        className={`${styles.button} ${stayedShut ? styles.quiet : ''}`}
        onClick={() => {
          if (serial) void copyText(serial);
          if (isIphone) whenAppStaysShut(() => setStayedShut(true));
        }}
      >
        {isIphone && '2. '}
        {children}
      </a>
      <p className={styles.help}>
        {isIphone && (
          <>
            <span role="status">{stayedShut ? <strong>App did not open? Tap 1 to get it, then come back and tap 2.</strong> : 'Have the app already? Tap 2.'}</span>
            <br />
          </>
        )}
        {serial && <>Your SIM serial is copied when you tap{isIphone && ' 2'}.<br /></>}
        {promoter
          ? `Next, check the ID is ${promoter.prefix}-${promoter.code}, tap Verify, then Continue with referral.`
          : 'Have a promoter ID? Enter it on the next page.'}
        {!isIphone && (
          <>
            <br />
            No app yet? Google Play opens. Install the app, then come back and tap again.
          </>
        )}
      </p>
    </>
  );
}
