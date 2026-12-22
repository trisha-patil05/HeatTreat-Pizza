import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { pizzas } from '../data/pizzas';
import './Navbar.css';

const USER_LINKS = [
  { to: '/home',       label: 'Menu',           icon: '🍕' },
  { to: '/pizza-cart', label: 'Build Your Own', icon: '🧑‍🍳' },
  { to: '/my-orders',  label: 'My Orders',      icon: '📦' },
  { to: '/story',      label: 'Our Story',      icon: '📖' },
  { to: '/contact',    label: 'Contact',        icon: '📞' },
];

const GUEST_LINKS = [
  { to: '/',        label: 'Home',      icon: '🏠' },
  { to: '/story',   label: 'Our Story', icon: '📖' },
  { to: '/contact', label: 'Contact',   icon: '📞' },
];

const ADMIN_LINKS = [
  { to: '/admin-dashboard',      label: 'Admin Dashboard', icon: '⚙️' },
  { to: '/admin/wheel-settings', label: 'Wheel Settings',  icon: '🎡' },
  { to: '/admin/winners',        label: 'Wheel Winners',   icon: '🏆' },
  { to: '/admin/messages',       label: 'Inbox',           icon: '📬' },
];

const linkClass = ({ isActive }) => `ht-link${isActive ? ' active' : ''}`;
const drawerClass = ({ isActive }) => `ht-drawer-link${isActive ? ' active' : ''}`;
const tabClass = ({ isActive }) => `ht-tab${isActive ? ' active' : ''}`;

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, loading } = useAuth();
  const { cartItems, clearCart } = useCart();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen,   setMenuOpen]   = useState(false);
  const [query,      setQuery]      = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIdx,  setActiveIdx]  = useState(-1);

  const menuRef   = useRef(null);
  const searchRef = useRef(null);

  const isAdmin   = user?.role === 'admin';
  const links     = user ? USER_LINKS : GUEST_LINKS;
  const cartCount = (cartItems || []).reduce((s, i) => s + (i.quantity || 1), 0);
  const name      = user?.name || user?.username || 'User';
  const initial   = name.charAt(0).toUpperCase();

  // Route badalte hi sab kuch band
  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Drawer khula ho to page scroll lock + Escape se band
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    const onKey = (e) => {
      if (e.key === 'Escape') { setDrawerOpen(false); setMenuOpen(false); setSearchOpen(false); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  // Bahar click pe dropdowns band
  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current   && !menuRef.current.contains(e.target))   setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return pizzas
      .filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query]);

  const resetSearch = () => { setQuery(''); setSearchOpen(false); setActiveIdx(-1); };

  const openPizza = (p) => { navigate(`/pizza/${p.id}`); resetSearch(); };

  const submitSearch = () => {
    if (activeIdx >= 0 && results[activeIdx]) return openPizza(results[activeIdx]);
    if (query.trim()) navigate(`/home?q=${encodeURIComponent(query.trim())}`);
    resetSearch();
  };

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Enter') submitSearch();
  };

  const handleLogout = () => {
    logout();
    clearCart?.();
    localStorage.removeItem('cartItems');
    setMenuOpen(false);
    setDrawerOpen(false);
    navigate('/');
  };

  // Auth load hone tak sirf logo dikhao (guest links ka flicker na ho)
  if (loading) {
    return (
      <header className="ht-nav">
        <div className="ht-nav-inner">
          <span className="ht-logo"><span className="ht-logo-emoji">🍕</span><span className="ht-logo-text">Heat<b>Treat</b></span></span>
        </div>
      </header>
    );
  }

  const addressShort = user?.address ? user.address.split(',')[0].slice(0, 22) : '';

  return (
    <>
      <header className="ht-nav">
        <div className="ht-nav-inner">

          {/* Mobile hamburger */}
          <button className="ht-icon-btn ht-hamburger" aria-label="Open menu" onClick={() => setDrawerOpen(true)}>☰</button>

          {/* Logo */}
          <Link to={user ? '/home' : '/'} className="ht-logo" aria-label="HeatTreat Pizza home">
            <span className="ht-logo-emoji">🍕</span>
            <span className="ht-logo-text">Heat<b>Treat</b></span>
          </Link>

          {/* Delivery location chip */}
          {user && (
            <Link to="/profile" className="ht-location" title="Delivery address badalne ke liye click karo">
              <span>📍</span>
              <span className="ht-location-text">
                <small>Deliver to</small>
                <strong>{addressShort || 'Set location'}</strong>
              </span>
              <span className="ht-caret">▾</span>
            </Link>
          )}

          {/* Desktop links */}
          <nav className="ht-links" aria-label="Main navigation">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end className={linkClass}>{l.label}</NavLink>
            ))}
          </nav>

          {/* Search (logged-in users) */}
          {user && (
            <div className="ht-search" ref={searchRef}>
              <span className="ht-search-icon">🔍</span>
              <input
                type="text"
                value={query}
                placeholder="Search pizzas, Veg, Spicy..."
                aria-label="Search pizzas"
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); setActiveIdx(-1); }}
                onKeyDown={onSearchKey}
              />
              {query && <button className="ht-search-clear" aria-label="Clear" onClick={resetSearch}>✕</button>}

              {searchOpen && query.trim() && (
                <div className="ht-search-panel">
                  {results.length > 0 ? (
                    <>
                      {results.map((p, i) => (
                        <button
                          key={p.id}
                          className={`ht-search-item${i === activeIdx ? ' active' : ''}`}
                          onMouseEnter={() => setActiveIdx(i)}
                          onClick={() => openPizza(p)}
                        >
                          <img src={p.image} alt="" onError={(e) => { e.target.onerror = null; e.target.src = '/pizzas/1.jpeg'; }} />
                          <span className="ht-search-info">
                            <strong>{p.name}</strong>
                            <small>{p.category}</small>
                          </span>
                          <span className="ht-search-price">₹{p.price}</span>
                        </button>
                      ))}
                      <button className="ht-search-all" onClick={submitSearch}>
                        See all results for “{query.trim()}” →
                      </button>
                    </>
                  ) : (
                    <div className="ht-search-empty">😕 Koi pizza nahi mila</div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Right actions */}
          <div className="ht-actions">
            {user ? (
              <>
                <Link to="/cart" className="ht-cart" aria-label={`Cart, ${cartCount} items`}>
                  <span className="ht-cart-icon">🛒</span>
                  <span className="ht-cart-label">Cart</span>
                  {cartCount > 0 && <span className="ht-badge">{cartCount > 99 ? '99+' : cartCount}</span>}
                </Link>

                <div className="ht-account" ref={menuRef}>
                  <button
                    className="ht-avatar-btn"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((o) => !o)}
                  >
                    <span className="ht-avatar">{initial}</span>
                    <span className="ht-account-name">{name}</span>
                    <span className="ht-caret">▾</span>
                  </button>

                  {menuOpen && (
                    <div className="ht-dropdown" role="menu">
                      <div className="ht-dd-user">
                        <span className="ht-avatar lg">{initial}</span>
                        <div>
                          <strong>{name} {isAdmin && <em className="ht-admin-tag">Admin</em>}</strong>
                          {user?.email && <small>{user.email}</small>}
                        </div>
                      </div>

                      <Link to="/profile"   className="ht-dd-item" role="menuitem">👤 My Profile</Link>
                      <Link to="/my-orders" className="ht-dd-item" role="menuitem">📦 My Orders</Link>
                      <Link to="/cart"      className="ht-dd-item" role="menuitem">
                        🛒 Cart {cartCount > 0 && <span className="ht-dd-count">{cartCount}</span>}
                      </Link>

                      {isAdmin && (
                        <>
                          <div className="ht-dd-sep" />
                          <div className="ht-dd-label">Admin</div>
                          {ADMIN_LINKS.map((l) => (
                            <Link key={l.to} to={l.to} className="ht-dd-item" role="menuitem">{l.icon} {l.label}</Link>
                          ))}
                        </>
                      )}

                      <div className="ht-dd-sep" />
                      <button className="ht-dd-item danger" role="menuitem" onClick={handleLogout}>🚪 Logout</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="ht-btn ghost">Log in</Link>
                <Link to="/login" className="ht-btn solid">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile drawer ── */}
      <div className={`ht-overlay${drawerOpen ? ' show' : ''}`} onClick={() => setDrawerOpen(false)} />
      <aside className={`ht-drawer${drawerOpen ? ' open' : ''}`} aria-hidden={!drawerOpen}>
        <div className="ht-drawer-head">
          {user ? (
            <div className="ht-drawer-user">
              <span className="ht-avatar lg">{initial}</span>
              <div>
                <strong>{name}</strong>
                <small>{user?.email || (isAdmin ? 'Admin' : 'Welcome back!')}</small>
              </div>
            </div>
          ) : (
            <div className="ht-drawer-user">
              <span className="ht-avatar lg">🍕</span>
              <div><strong>Welcome!</strong><small>Login karke order karo</small></div>
            </div>
          )}
          <button className="ht-icon-btn" aria-label="Close menu" onClick={() => setDrawerOpen(false)}>✕</button>
        </div>

        <nav className="ht-drawer-links">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end className={drawerClass}>
              <span>{l.icon}</span>{l.label}
            </NavLink>
          ))}
          {user && (
            <>
              <NavLink to="/cart" className={drawerClass}>
                <span>🛒</span>Cart {cartCount > 0 && <b className="ht-dd-count">{cartCount}</b>}
              </NavLink>
              <NavLink to="/profile" className={drawerClass}><span>👤</span>My Profile</NavLink>
            </>
          )}
          {isAdmin && (
            <>
              <div className="ht-dd-label">Admin</div>
              {ADMIN_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} className={drawerClass}><span>{l.icon}</span>{l.label}</NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="ht-drawer-foot">
          {user ? (
            <button className="ht-btn ghost block" onClick={handleLogout}>🚪 Logout</button>
          ) : (
            <Link to="/login" className="ht-btn solid block">Login / Sign up</Link>
          )}
        </div>
      </aside>

      {/* ── Mobile bottom tab bar (logged-in) ── */}
      {user && (
        <nav className="ht-tabbar" aria-label="Quick navigation">
          <NavLink to="/home"      className={tabClass}><span>🍕</span>Menu</NavLink>
          <NavLink to="/my-orders" className={tabClass}><span>📦</span>Orders</NavLink>
          <NavLink to="/cart"      className={tabClass}>
            <span className="ht-tab-cart">🛒{cartCount > 0 && <i className="ht-badge">{cartCount > 99 ? '99+' : cartCount}</i>}</span>Cart
          </NavLink>
          <NavLink to="/profile"   className={tabClass}><span>👤</span>Profile</NavLink>
        </nav>
      )}
    </>
  );
}