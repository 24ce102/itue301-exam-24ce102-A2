import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../api.js';

export default function AgentPanel() {
  const [trackingId, setTrackingId] = useState('');
  const [status, setStatus] = useState('in-transit');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult('');
    try {
      const parcel = await api(`/parcels/${encodeURIComponent(trackingId.trim())}/status`, { method: 'PATCH', body: { status }, token });
      setResult(`Parcel status updated to ${parcel.status}.`);
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel">
    <h1>Agent panel</h1>
    <form onSubmit={submit}>
      <label>Tracking ID<input required value={trackingId} onChange={event => setTrackingId(event.target.value)} /></label>
      <label>Next status<select value={status} onChange={event => setStatus(event.target.value)}>
        <option>in-transit</option><option>out-for-delivery</option><option>delivered</option>
      </select></label>
      <button disabled={busy || !trackingId.trim()}>{busy ? 'Updating…' : 'Update status'}</button>
    </form>
    {error && <p role="alert" className="error">{error}</p>}
    {result && <p role="status">{result}</p>}
  </section>;
}
