import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../api.js';

export default function BookParcelPage() {
  const { token, logout, role } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hubError, setHubError] = useState('');
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weight, setWeight] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [trackingId, setTrackingId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const weightKg = Number(weight);
  const estimate = weightKg >= 0.1 && weightKg <= 30
    ? Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))
    : null;
  const operationalHubs = hubs.filter(hub => hub.isOperational);

  useEffect(() => {
    if (role !== 'customer') return;
    const controller = new AbortController();
    api('/hubs', { signal: controller.signal })
      .then(setHubs)
      .catch(() => { if (!controller.signal.aborted) setHubError('Unable to load origin hubs.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [role]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setTrackingId('');
    setError('');
    try {
      const parcel = await api('/parcels', { method: 'POST', token, body: { originHubId, destinationCity, weightKg, serviceType } });
      setTrackingId(parcel.trackingId);
      setDestinationCity('');
      setWeight('');
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (role !== 'customer') return <p>Sign in with a customer account to book a parcel.</p>;
  return <section className="panel">
    <h1>Book a parcel</h1>
    {loading && <p role="status">Loading origin hubs…</p>}
    {hubError && <p role="alert" className="error">{hubError}</p>}
    {!loading && !hubError && !operationalHubs.length && <p>No operational hubs are available.</p>}
    <form onSubmit={submit}>
      <label>Origin hub<select required value={originHubId} onChange={event => setOriginHubId(event.target.value)}>
        <option value="">Choose a hub</option>
        {operationalHubs.map(hub => <option key={hub._id} value={hub._id}>{hub.name} · {hub.city}</option>)}
      </select></label>
      <label>Destination city<input required value={destinationCity} onChange={event => setDestinationCity(event.target.value)} /></label>
      <label>Weight (kg)<input required type="number" min="0.1" max="30" step="any" value={weight} onChange={event => setWeight(event.target.value)} /></label>
      <label>Service type<select value={serviceType} onChange={event => setServiceType(event.target.value)}>
        <option value="standard">Standard</option><option value="express">Express</option>
      </select></label>
      <output>Estimated charge: {estimate === null ? '—' : `₹${estimate}`}</output>
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={busy || !operationalHubs.length}>{busy ? 'Booking…' : 'Book parcel'}</button>
    </form>
    {trackingId && <p role="status">Parcel booked. Tracking ID <strong className="tracking">{trackingId}</strong> · <Link to="/my-parcels">My parcels</Link></p>}
  </section>;
}
