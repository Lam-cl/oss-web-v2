import { createPublicKey, verify } from 'node:crypto';
import { NextResponse } from 'next/server';

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

export async function POST(req: Request) {
  try {
    const { credential } = await req.json();
    const [head, body, signature] = String(credential).split('.');
    const { kid, alg } = decode(head);
    const res = await fetch('https://www.googleapis.com/oauth2/v3/certs', { next: { revalidate: 3600 } });
    const { keys } = await res.json();
    const jwk = keys.find((k: { kid: string }) => k.kid === kid);
    if (!clientId || alg !== 'RS256' || !jwk) throw new Error('invalid');

    const genuine = verify('RSA-SHA256', Buffer.from(head + '.' + body), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signature, 'base64url'));
    const p = decode(body);
    const fromGoogle = p.iss === 'https://accounts.google.com' || p.iss === 'accounts.google.com';
    if (!genuine || !fromGoogle || p.aud !== clientId || !(p.exp * 1000 > Date.now()) || !p.email || p.email_verified !== true) {
      throw new Error('invalid');
    }
    return NextResponse.json({ email: p.email, name: p.name || '' });
  } catch {
    return NextResponse.json({ error: 'Google verification failed' }, { status: 401 });
  }
}
