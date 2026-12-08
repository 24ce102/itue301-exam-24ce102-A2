import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../api.js';

export default function LoginPage() {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { login, token, role } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (register) await api('/auth/register', { method: 'POST', body });
      const session = await api('/auth/login', { method: 'POST', body: { email: body.email, password: body.password } });
      login(session);
      navigate(session.role === 'customer' ? '/my-parcels' : '/', { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (token) return <section className="panel">
    <h1>SwiftParcel</h1>
    {role === 'agent' && <Link to="/agent">Open agent panel →</Link>}
    {role === 'customer' && <Link to="/book">Book a parcel →</Link>}
    {role === 'admin' && <p>Signed in as administrator.</p>}
  </section>;

  return <section className="panel">
    <h1>{register ? 'Create an account' : 'Sign in'}</h1>
    <form onSubmit={submit}>
      {register && <><label>Name<input name="name" autoComplete="name" required /></label>
      <label>Phone<input name="phone" type="tel" autoComplete="tel" /></label></>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} required /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <button type="button" className="secondary" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>
      {register ? 'Back to sign in' : 'Create a customer account'}
    </button>
  </section>;
}
