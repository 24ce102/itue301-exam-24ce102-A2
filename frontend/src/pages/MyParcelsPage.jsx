import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../api.js';
import ParcelCard from '../components/ParcelCard.jsx';

const statuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    if (role !== 'customer') return;
    const controller = new AbortController();
    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        setParcels(await api('/parcels/my', { token, signal: controller.signal }));
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401) {
          logout();
          navigate('/', { replace: true });
        } else setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadParcels();
    return () => controller.abort();
  }, [token, role, logout, navigate]);

  async function cancel(trackingId) {
    setCancelling(trackingId);
    setCancelError('');
    try {
      const updated = await api(`/parcels/${encodeURIComponent(trackingId)}/cancel`, { method: 'PATCH', token });
      setParcels(current => current.map(parcel => parcel.trackingId === trackingId ? updated : parcel));
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else setCancelError(error.message);
    } finally {
      setCancelling(null);
    }
  }

  if (role !== 'customer') return <p>Parcel history is available to customer accounts.</p>;

  const visible = parcels.filter(parcel => !filter || filter === parcel.status);
  return <section>
    <div className="row toolbar">
      <h1>My parcels</h1>
      <label>Status<select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="">All</option>{statuses.map(status => <option key={status}>{status}</option>)}
      </select></label>
    </div>
    {loading && <p role="status">Loading your parcels…</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {cancelError && <p role="alert" className="error">{cancelError}</p>}
    {!loading && !error && !visible.length && <p>{filter ? 'No parcels with this status.' : <>No parcels yet. <Link to="/book">Book your first parcel</Link>.</>}</p>}
    <div className="grid">
      {visible.map(parcel => <ParcelCard key={parcel.trackingId} {...parcel} onCancel={cancel} cancelling={cancelling !== null} />)}
    </div>
  </section>;
}
