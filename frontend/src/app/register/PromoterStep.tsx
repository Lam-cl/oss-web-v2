import { Suspense, type ReactNode } from 'react';
import { appRegisterUrl, HQ_CODE, type Promoter } from '@/lib/appRegisterLink';
import { getReferralProfile, type ReferralProfile } from '@/lib/referralProfile';
import RegisterActions from './RegisterActions';
import styles from './register.module.css';

const APP_ICON_URL = 'https://bijakbuatduit.com/uploadxxx/uploads/696b17f1e34d5_1768626161.png';
const PROGRAM = { TWE: 'Tone Excel', TWP: 'Tone Plus' };

type PromoterStepProps = {
  promoter: Promoter | null;
  /** The promoter's name, when the link already carries it. */
  name?: string;
  /** An ID in the link that the app cannot take. */
  unreadable?: string;
  serial?: string;
};

type Answer = { name?: string; checking?: boolean };

/**
 * "Confirm promoter?" of app 2.0, shown before the app opens: app 3.0 takes the ID from the link,
 * but shows the name only after a tap on Verify.
 */
export default function PromoterStep({ promoter, name, unreadable, serial }: PromoterStepProps) {
  const isHq = promoter?.code === HQ_CODE;
  const id = promoter ? `${promoter.prefix}-${promoter.code}` : '';
  const lookup = promoter && !isHq && !name ? getReferralProfile(promoter.prefix, promoter.code) : null;
  // HQ can take seconds to answer: the ID and the button are there at once, the name follows.
  // Only these parts are swapped, so a tap on the button at that moment is not lost.
  const whenAnswered = (show: (answer: Answer) => ReactNode) =>
    lookup ? (
      <Suspense fallback={show({ checking: true })}>
        <Answered lookup={lookup} show={show} />
      </Suspense>
    ) : (
      show({ name })
    );

  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <div className={styles.inner}>
          <div aria-live="polite">
            {whenAnswered((answer) =>
              promoter && !isHq ? (
                <PromoterHead promoter={promoter} {...answer} />
              ) : (
                <PlainHead isHq={isHq} name={answer.name} unreadable={unreadable} />
              ),
            )}
          </div>
          {serial && (
            <p className={styles.serial}>
              SIM serial <strong>{serial}</strong>
            </p>
          )}

          <RegisterActions appUrl={appRegisterUrl(promoter)} serial={serial}>
            {whenAnswered((answer) => (promoter && !isHq && answer.name ? 'Confirm and open app' : 'Open tone wow app'))}
          </RegisterActions>
          <p className={styles.help}>
            {serial && <>Your SIM serial is copied when you tap.<br /></>}
            {promoter
              ? `Next, check the ID is ${id}, tap Verify, then Continue with referral.`
              : 'Have a promoter ID? Enter it on the next page.'}
            <br />
            No app yet? This opens in your browser.
          </p>
        </div>
      </section>
    </div>
  );
}

async function Answered({ lookup, show }: { lookup: Promise<ReferralProfile | null>; show: (answer: Answer) => ReactNode }) {
  return <>{show({ name: (await lookup)?.fullName })}</>;
}

function PromoterHead({ promoter, name, checking }: { promoter: Promoter } & Answer) {
  return (
    <div aria-busy={checking || undefined}>
      {name ? (
        <svg className={styles.check} viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="36" />
          <path d="M21 37.5 31.5 48 52 26.5" />
        </svg>
      ) : checking ? (
        <span className={styles.spinner} aria-hidden="true" />
      ) : (
        <span className={styles.unknown} aria-hidden="true"><PersonIcon size={34} /></span>
      )}
      <h1 className={styles.title}>{name ? 'Confirm promoter?' : checking ? 'Checking promoter…' : 'Check your promoter ID'}</h1>
      <p className={styles.lead}>
        {name || checking
          ? 'Register your SIM under this promoter.'
          : 'We could not load the name right now. Tap Verify on the next page to see it.'}
      </p>
      <PromoterRow id={`${promoter.prefix}-${promoter.code}`} name={name} program={PROGRAM[promoter.prefix]} pending={checking} />
    </div>
  );
}

/** No promoter the app can be given: none in the link, HQ, or an ID the app cannot take. */
function PlainHead({ isHq, name, unreadable }: { isHq: boolean; name?: string; unreadable?: string }) {
  const hasPromoter = !isHq && Boolean(unreadable || name);
  return (
    <>
      {hasPromoter ? (
        <span className={styles.unknown} aria-hidden="true"><PersonIcon size={34} /></span>
      ) : (
        <img className={styles.appIcon} src={APP_ICON_URL} alt="" width={72} height={72} />
      )}
      <h1 className={styles.title}>{hasPromoter ? 'Check your promoter ID' : 'Register tone wow'}</h1>
      <p className={styles.lead}>
        {isHq
          ? 'This link is from tone wow HQ.'
          : hasPromoter
            ? 'The app cannot take a promoter ID from this link. Ask your promoter for their ID first.'
            : 'Open the app to register your SIM.'}
      </p>
      {hasPromoter && <PromoterRow id={unreadable} name={name} />}
    </>
  );
}

function PromoterRow({ id, name, program, pending }: { id?: string; name?: string; program?: string; pending?: boolean }) {
  return (
    <div className={styles.promoter}>
      <span className={styles.person} aria-hidden="true"><PersonIcon size={20} /></span>
      <div className={styles.details}>
        {name ? <strong className={styles.name}>{name}</strong> : pending && <span className={styles.namePending} />}
        {id && <span className={styles.id}>{id}</span>}
        {program && <span className={styles.program}>{program}</span>}
      </div>
    </div>
  );
}

function PersonIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 19.6c.9-3.4 3.7-5 7.2-5s6.3 1.6 7.2 5" />
    </svg>
  );
}
