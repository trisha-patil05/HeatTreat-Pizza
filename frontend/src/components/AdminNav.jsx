import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import api from '../api/client';

const TABS = [
  { to: '/admin-dashboard',      label: 'Dashboard',      icon: '📊' },
  { to: '/admin/wheel-settings', label: 'Wheel Settings', icon: '🎡' },
  { to: '/admin/winners',        label: 'Winners',        icon: '🏆' },
  { to: '/admin/messages',       label: 'Inbox',          icon: '📬' },
];

// Saare admin pages ke upar lagne wala tab bar.
// AdminDashboard me bhi use karo:  import AdminNav from './AdminNav';  ...  <AdminNav />
export default function AdminNav() {
  const [unread, setUnread] = useState(0);

  // Inbox ke naye (unread) messages ka count — fail ho to chup-chaap ignore
  useEffect(() => {
    let cancelled = false;
    api.get('/contact/admin', { params: { limit: 1 } })
      .then(({ data }) => { if (!cancelled) setUnread(data.counts?.new || 0); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <nav className="an-bar" aria-label="Admin navigation">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end
          className={({ isActive }) => `an-tab${isActive ? ' active' : ''}`}
        >
          <span>{t.icon}</span>{t.label}
          {t.to === '/admin/messages' && unread > 0 && <i className="an-badge">{unread > 99 ? '99+' : unread}</i>}
        </NavLink>
      ))}
      <NavLink to="/home" className="an-tab an-exit">🌐 View Site</NavLink>
    </nav>
  );
}