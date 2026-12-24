import type { Metadata } from 'next';
import { promoterFromFields, readSerial, unreadableId, writtenId } from '@/lib/appRegisterLink';
import PromoterStep from './PromoterStep';

export const dynamic = 'force-dynamic';

type RegisterPageProps = {
  searchParams?: {
    twe?: string;
    twp?: string;
    serial?: string;
  };
};

export const metadata: Metadata = {
  title: 'Register tone wow',
  description: 'Open the tone wow app and register with your referral ID.',
};

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  const { twe, twp, serial } = searchParams ?? {};
  const unreadable = unreadableId(writtenId('TWP', twp)) || unreadableId(writtenId('TWE', twe));
  return <PromoterStep promoter={promoterFromFields(twe, twp)} unreadable={unreadable} serial={readSerial(serial)} />;
}
