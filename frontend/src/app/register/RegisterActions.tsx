'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { APP_STORE_URL, appRegisterUrl, PLAY_STORE_URL, type DeviceType, type Promoter } from '@/lib/appRegisterLink';
import { copyText, detectDeviceType } from './appLauncher';
import styles from './register.module.css';

type RegisterActionsProps = {
  promoter: Promoter | null;
  /** The device as the request named it, so the link is right before this script runs. */
  requestedBy: DeviceType;
  serial?: string;
  children: ReactNode;
};

/** A real link: an iPhone opens the app only from a tapped link, and Chrome on Android may refuse a forward without a tap. */
export default function RegisterActions({ promoter, requestedBy, serial, children }: RegisterActionsProps) {
  const [device, setDevice] = useState(requestedBy);
  useEffect(() => {
    if (requestedBy === 'other') setDevice(detectDeviceType());
  }, [requestedBy]);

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
      {isIphone && <a href={APP_STORE_URL} className={`${styles.button} ${styles.first}`}>1. Get the app</a>}
      <a
        href={appRegisterUrl(promoter, device)}
        className={styles.button}
        onClick={() => {
          if (serial) void copyText(serial);
        }}
      >
        {isIphone && '2. '}
        {children}
      </a>
      <p className={styles.help}>
        {isIphone && <>Have the app already? Tap 2.<br /></>}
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
