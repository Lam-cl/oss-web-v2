'use client';

import { useState, useEffect, useRef } from 'react';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const clean = (v: string) => v.trim().toLowerCase();
const isValid = (v: string) => /^\S+@\S+\.\S+$/.test(clean(v));

export const isEmailOk = (f: { email: string; confirmEmail: string; googleVerified: boolean }) =>
  f.googleVerified || (isValid(f.email) && clean(f.email) === clean(f.confirmEmail));

function GoogleButton({ onCredential, onFail }: { onCredential: (c: string) => void; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;

  useEffect(() => {
    const render = () => {
      const g = (window as any).google?.accounts?.id;
      if (!g || !box.current) return;
      g.initialize({ client_id: CLIENT_ID, callback: (r: any) => handler.current(r.credential) });
      g.renderButton(box.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with' });
    };
    if ((window as any).google?.accounts?.id) { render(); return; }
    let script = document.querySelector<HTMLScriptElement>('script[data-gsi]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.dataset.gsi = '1';
      document.head.appendChild(script);
    }
    const el = script;
    el.addEventListener('load', render);
    el.addEventListener('error', onFail);
    return () => { el.removeEventListener('load', render); el.removeEventListener('error', onFail); };
  }, []);

  return <div ref={box} />;
}

export default function EmailSection({ form, setForm, inputStyle, labelStyle }: any) {
  const [touched, setTouched] = useState(false);
  const [msg, setMsg] = useState('');
  const locked: boolean = form.googleVerified;
  const mismatch = touched && !!form.confirmEmail && clean(form.email) !== clean(form.confirmEmail);
  const set = (patch: object) => setForm((f: any) => ({ ...f, ...patch }));
  const block = (e: React.SyntheticEvent) => { e.preventDefault(); setMsg('Please type your email.'); };
  const noPaste = { onPaste: block, onCopy: block, onCut: block, onDrop: block, onContextMenu: block };
  const small: React.CSSProperties = { fontSize: 12, margin: '6px 0', color: '#64748b' };
  const link: React.CSSProperties = { background: 'none', border: 'none', padding: 0, color: '#2563eb', textDecoration: 'underline', cursor: 'pointer' };

  const onGoogle = async (credential?: string) => {
    try {
      const res = await fetch('/api/verify-google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
      if (!res.ok) throw new Error();
      const p = await res.json();
      setForm((f: any) => ({ ...f, email: p.email, confirmEmail: '', googleVerified: true, fullName: f.fullName || p.name || '' }));
      setMsg('');
    } catch {
      setMsg('Google sign-in failed. Enter your email below.');
    }
  };

  return (
    <div style={{ marginBottom: 12 }}>
      {!locked && CLIENT_ID && (
        <div style={{ marginBottom: 12 }}>
          <GoogleButton onCredential={onGoogle} onFail={() => setMsg('Google sign-in failed. Enter your email below.')} />
        </div>
      )}
      <label style={labelStyle}>Email *</label>
      <input name="email" type="email" value={form.email} readOnly={locked} {...noPaste}
        onChange={e => { set({ email: e.target.value }); setMsg(''); }}
        style={{ ...inputStyle, ...(locked ? { background: '#f1f5f9', border: '1.5px solid #16a34a' } : {}) }} />
      {locked ? (
        <p style={{ ...small, color: '#16a34a' }}>
          Verified with Google.{' '}
          <button type="button" style={link} onClick={() => { set({ email: '', confirmEmail: '', googleVerified: false }); setTouched(false); }}>Use a different email</button>
        </p>
      ) : (
        <>
          <label style={{ ...labelStyle, marginTop: 12 }}>Confirm Email *</label>
          <input name="confirmEmail" type="email" value={form.confirmEmail} disabled={!isValid(form.email)} {...noPaste}
            placeholder={isValid(form.email) ? 'Re-enter your email' : 'Enter Email first'}
            onChange={e => { set({ confirmEmail: e.target.value }); setMsg(''); }} onBlur={() => setTouched(true)}
            style={{ ...inputStyle, ...(mismatch ? { border: '1.5px solid #ef4444' } : {}) }} />
          {mismatch && <p style={{ ...small, color: '#ef4444' }}>Emails do not match. Please check again.</p>}
        </>
      )}
      {msg && <p style={{ ...small, color: '#ef4444' }}>{msg}</p>}
    </div>
  );
}
