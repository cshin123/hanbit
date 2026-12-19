/**
 * Sign in or create an account. Shown instead of the app until the learner is signed in.
 */
import { useState, type FormEvent } from 'react';
import { api, type Account } from '../api/client';

export function SignIn({ onSignedIn, unclaimed }: { onSignedIn: (a: Account) => void; unclaimed: boolean }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSignedIn(register ? await api.register(email, password) : await api.login(email, password));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const switchTo = (m: 'login' | 'register') => {
    setMode(m);
    setError(null);
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <div className="center">
          <div className="logo big">한</div>
          <h1>{register ? 'Create your account' : 'Sign in to Hanbit'}</h1>
          <p className="muted">{register ? 'Your progress is saved to your account, on every device.' : '한빛 · Learn Korean'}</p>
        </div>
        {unclaimed && (
          <p className="auth-note small">Progress saved in this browser will be added to the account you sign in to.</p>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className="inp" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="inp"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={register ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {register && <small className="muted">At least 8 characters.</small>}
        </div>
        {error && <p className="bad-text small" role="alert">{error}</p>}
        <button type="submit" className="btn primary block" disabled={busy}>
          {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
        </button>
        <p className="center small">
          {register ? (
            <>Already have an account? <button type="button" className="link" onClick={() => switchTo('login')}>Sign in</button></>
          ) : (
            <>New to Hanbit? <button type="button" className="link" onClick={() => switchTo('register')}>Create an account</button></>
          )}
        </p>
      </form>
    </div>
  );
}
