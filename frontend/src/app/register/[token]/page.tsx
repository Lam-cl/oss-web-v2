import type { Metadata } from 'next';
import { parsePromoterId, readRegistrationText, unreadableId } from '@/lib/appRegisterLink';
import { readTokenRecord } from '@/lib/tokenStore';
import PromoterStep from '../PromoterStep';
import styles from '../register.module.css';

// A token that was not ready on the first visit must not stay "missing" in the page cache.
export const dynamic = 'force-dynamic';

type RegisterTokenPageProps = {
  params: {
    token: string;
  };
};

export const metadata: Metadata = {
  title: 'Register tone wow',
  description: 'Open the tone wow app and register your SIM.',
};

type RegisterTokenRecord = {
  clipboardText: string;
  referralName?: string;
  referralId?: string;
};

type EsimSuccessRecord = {
  registration?: RegisterTokenRecord;
};

export default async function RegisterTokenPage({ params }: RegisterTokenPageProps) {
  // Chat apps often take the full stop or bracket after a link into the link.
  const token = decodeURIComponent(params.token || '').trim().replace(/[^\w-]+$/, '');
  const pathPromoter = parsePromoterId(token);
  const isSignedToken = /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token);
  const directRecord = pathPromoter || isSignedToken ? null : await readTokenRecord<RegisterTokenRecord>('register', token);
  const esimRecord = pathPromoter || isSignedToken || directRecord ? null : await readTokenRecord<EsimSuccessRecord>('esim-success', token);
  const record = directRecord || esimRecord?.registration || null;
  const registration = readRegistrationText(record?.clipboardText || (isSignedToken ? `tonewow_register_token:${token}` : ''));
  const promoter = pathPromoter || parsePromoterId(record?.referralId) || registration.promoter;
  const unreadable = unreadableId(token) || unreadableId(record?.referralId);
  const isReady = Boolean(promoter || unreadable || registration.serial || record?.clipboardText);

  if (isReady) return <PromoterStep promoter={promoter} name={record?.referralName} unreadable={unreadable} serial={registration.serial} />;

  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <div className={styles.inner}>
          <h1 className={styles.title}>Register tone wow</h1>
          <p className={styles.missing}>
            Registration token is missing. Please open this page from your eSIM success screen.
          </p>
        </div>
      </section>
    </div>
  );
}
