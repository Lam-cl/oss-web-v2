'use client';

import type { ReactNode } from 'react';
import { copyText } from './appLauncher';
import styles from './register.module.css';

type RegisterActionsProps = {
  appUrl: string;
  serial?: string;
  children: ReactNode;
};

/** A real link: an iPhone opens the app only from a tapped link, and Chrome on Android may refuse a forward without a tap. */
export default function RegisterActions({ appUrl, serial, children }: RegisterActionsProps) {
  return (
    <a
      href={appUrl}
      className={styles.button}
      onClick={() => {
        if (serial) void copyText(serial);
      }}
    >
      {children}
    </a>
  );
}
