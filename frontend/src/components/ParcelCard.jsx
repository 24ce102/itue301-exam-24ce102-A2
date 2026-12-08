import React from 'react';

const colors = {
  booked: 'blue', 'in-transit': 'orange', 'out-for-delivery': 'purple',
  delivered: 'green', cancelled: 'gray'
};

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, cancelling }) {
  return <article className="card">
    <div className="row">
      <h2>{destinationCity}</h2>
      <span className={`pill ${colors[status]}`}>{status}</span>
    </div>
    <p className="tracking">{trackingId}</p>
    <div className="row">
      <p>{weightKg} kg · {serviceType === 'express' ? <strong className="pill purple">EXPRESS</strong> : 'Standard'}</p>
      <strong>₹{charge}</strong>
    </div>
    {status === 'booked' && <button className="secondary" disabled={cancelling} onClick={() => onCancel(trackingId)}>{cancelling ? 'Cancelling…' : 'Cancel'}</button>}
  </article>;
}
