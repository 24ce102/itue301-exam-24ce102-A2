import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function NavBar() {
  const { token, role, logout } = useAuth();
  return <header><nav aria-label="Main navigation">
    <Link className="brand" to="/">Swift<span>Parcel</span></Link>
    <div className="nav-links">
      {role === 'customer' && <><Link to="/book">Book parcel</Link><Link to="/my-parcels">My parcels</Link></>}
      {role === 'agent' && <Link to="/agent">Agent panel</Link>}
      {token && <Link to="/" onClick={logout}>Sign out</Link>}
    </div>
  </nav></header>;
}
