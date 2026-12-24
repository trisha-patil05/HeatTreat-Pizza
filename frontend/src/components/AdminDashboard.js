import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useMenu } from "../context/MenuContext";
import { useToast } from "../context/ToastContext";
import { pizzas } from "../data/pizzas";
import { getBill, itemOptions, paymentLabel, shortOrderId } from "../utils/orderFormat";

const TABS = [
  { key: "Overview", icon: "📊" },
  { key: "Pizzas",   icon: "🍕" },
  { key: "Orders",   icon: "📦" },
  { key: "Users",    icon: "👥" },
];

const TOOLS = [
  { to: "/admin/wheel-settings", icon: "🎡", label: "Wheel Settings" },
  { to: "/admin/winners",        icon: "🏆", label: "Wheel Winners" },
  { to: "/admin/messages",       icon: "📬", label: "Inbox", unread: true },
];

const STATUS_COLORS = {
  Placed:             "#a78bfa",
  Preparing:          "#ff6600",
  "Out for Delivery": "#3b82f6",
  Delivered:          "#10b981",
  Cancelled:          "#ef4444",
};
const ORDER_FILTERS = ["All", ...Object.keys(STATUS_COLORS)];

const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || "#888";
  return <span className="ad-badge" style={{ background: `${color}22`, color }}>{status}</span>;
}

function ErrorBar({ message, onRetry }) {
  return (
    <div className="ad-error" role="alert">
      <span>{message}</span>
      <button className="btn-outline" onClick={onRetry}>Retry</button>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { clearCart } = useCart();
  const { showToast } = useToast();
  const { isUnavailable, setAvailability } = useMenu();

  const [tab, setTab] = useState("Overview");

  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders]       = useState(null);   // null = abhi load nahi hua
  const [users, setUsers]         = useState(null);
  const [unread, setUnread]       = useState(0);
  const [loading, setLoading]     = useState({});
  const [errors, setErrors]       = useState({});

  const [orderFilter, setOrderFilter] = useState("All");
  const [orderSearch, setOrderSearch] = useState("");
  const [openOrder, setOpenOrder]     = useState(null);
  const [userSearch, setUserSearch]   = useState("");
  const [pizzaSearch, setPizzaSearch] = useState("");

  const setBusy = (key, value) => setLoading((l) => ({ ...l, [key]: value }));
  const setError = (key, value) => setErrors((e) => ({ ...e, [key]: value }));

  // ── Data loaders (silent=true => background refresh, spinner/error nahi) ──
  const loadAnalytics = useCallback(async (silent = false) => {
    if (!silent) setBusy("analytics", true);
    try {
      const { data } = await api.get("/orders/analytics");
      setAnalytics(data);
      setError("analytics", "");
    } catch (err) {
      if (!silent) setError("analytics", err.response?.data?.message || "Dashboard data load nahi ho paya.");
    } finally {
      if (!silent) setBusy("analytics", false);
    }
  }, []);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setBusy("orders", true);
    try {
      const { data } = await api.get("/orders/all");
      setOrders(data.orders || []);
      setError("orders", "");
    } catch (err) {
      if (!silent) {
        setOrders((cur) => cur || []);
        setError("orders", err.response?.data?.message || "Orders load nahi ho paye.");
      }
    } finally {
      if (!silent) setBusy("orders", false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setBusy("users", true);
    try {
      const { data } = await api.get("/auth/users");
      setUsers(data.users || []);
      setError("users", "");
    } catch (err) {
      setUsers((cur) => cur || []);
      setError("users", err.response?.data?.message || "Users load nahi ho paye.");
    } finally {
      setBusy("users", false);
    }
  }, []);

  const loadUnread = useCallback(async () => {
    try {
      const { data } = await api.get("/contact/admin", { params: { limit: 1 } });
      setUnread(data.counts?.new || 0);
    } catch { /* badge optional hai */ }
  }, []);

  // Tab kholte hi uska data
  useEffect(() => {
    if (tab === "Overview") loadAnalytics(false);
    if (tab === "Orders") loadOrders(false);
    if (tab === "Users" && users === null) loadUsers();
  }, [tab, users, loadAnalytics, loadOrders, loadUsers]);

  useEffect(() => { loadUnread(); }, [loadUnread]);

  // Har 30 second me background refresh (naye orders/messages dikhte rahein)
  useEffect(() => {
    const t = setInterval(() => {
      if (tab === "Overview") loadAnalytics(true);
      if (tab === "Orders") loadOrders(true);
      loadUnread();
    }, 30000);
    return () => clearInterval(t);
  }, [tab, loadAnalytics, loadOrders, loadUnread]);

  const refreshCurrent = () => {
    if (tab === "Overview") loadAnalytics(false);
    if (tab === "Orders") loadOrders(false);
    if (tab === "Users") loadUsers();
  };

  // ── Order status update (fail ho to wapas purana status) ──
  const updateStatus = async (order, status) => {
    if (order.status === status) return;
    const previous = order.status;
    setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status } : o)));
    try {
      await api.patch(`/orders/${order._id}/status`, { status });
      showToast(`Order #${shortOrderId(order._id)} → ${status}`, "success");
      loadAnalytics(true);
    } catch (err) {
      setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status: previous } : o)));
      showToast(err.response?.data?.message || "Status update nahi ho paya", "error");
    }
  };

  const handleToggleAvailability = async (pizza, available) => {
    const ok = await setAvailability(pizza.id, available);
    if (ok) showToast(`${pizza.name} ab ${available ? "available" : "OUT OF STOCK"} hai`, available ? "success" : "warning");
  };

  const handleLogout = () => {
    logout();
    clearCart?.();
    localStorage.removeItem("cartItems");
    navigate("/");
  };

  // ── Derived ──
  const newOrders = orders
    ? orders.filter((o) => o.status === "Placed").length
    : analytics?.statusBreakdown?.Placed || 0;

  const orderCounts = useMemo(() => {
    const c = { All: orders?.length || 0 };
    Object.keys(STATUS_COLORS).forEach((s) => { c[s] = (orders || []).filter((o) => o.status === s).length; });
    return c;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (orders || []).filter((o) => {
      if (orderFilter !== "All" && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        shortOrderId(o._id).toLowerCase().includes(q) ||
        (o.user?.username || "").toLowerCase().includes(q) ||
        (o.phone || "").includes(q)
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return (users || []).filter(
      (u) => !q || (u.username || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredPizzas = useMemo(() => {
    const q = pizzaSearch.trim().toLowerCase();
    return pizzas.filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [pizzaSearch]);

  const last7 = analytics?.last7Days || [];
  const maxDayOrders = Math.max(1, ...last7.map((d) => d.orders));
  const topPizzas = analytics?.topPizzas || [];
  const maxTop = Math.max(1, ...topPizzas.map((p) => p.count));
  const today = last7[last7.length - 1];

  const goToNewOrders = () => { setOrderFilter("Placed"); setTab("Orders"); };

  const tabMeta = TABS.find((t) => t.key === tab);

  return (
    <div className="ad-shell">

      {/* ───────── Sidebar ───────── */}
      <aside className="ad-side">
        <div className="ad-brand">
          <div className="ad-brand-name">🍕 HeatTreat</div>
          <div className="ad-brand-sub">Admin Panel</div>
        </div>

        <nav className="ad-nav" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`ad-nav-item${tab === t.key ? " active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              <span>{t.icon}</span>{t.key}
              {t.key === "Orders" && newOrders > 0 && <i className="ad-dot">{newOrders}</i>}
            </button>
          ))}

          <div className="ad-nav-label">Tools</div>
          {TOOLS.map((t) => (
            <Link key={t.to} to={t.to} className="ad-nav-item">
              <span>{t.icon}</span>{t.label}
              {t.unread && unread > 0 && <i className="ad-dot">{unread > 99 ? "99+" : unread}</i>}
            </Link>
          ))}
          <Link to="/home" className="ad-nav-item"><span>🌐</span>View Site</Link>
        </nav>

        <div className="ad-user">
          <div className="ad-user-name">{user?.name || user?.username || "Admin"}</div>
          <div className="ad-user-role">Super Admin</div>
          <button className="ad-logout" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </aside>

      {/* ───────── Main ───────── */}
      <main className="ad-main">
        <header className="ad-header">
          <div>
            <h2>{tabMeta?.icon} {tab}</h2>
            <p>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          </div>
          {tab !== "Pizzas" && (
            <button className="btn-outline ad-refresh" onClick={refreshCurrent}>🔄 Refresh</button>
          )}
        </header>

        <div className="ad-content">

          {/* ── OVERVIEW ── */}
          {tab === "Overview" && (
            <>
              {errors.analytics && <ErrorBar message={errors.analytics} onRetry={() => loadAnalytics(false)} />}

              {newOrders > 0 && (
                <div className="ad-alert">
                  <span>🔔 <strong>{newOrders}</strong> naye {newOrders === 1 ? "order" : "orders"} ka intezaar hai</span>
                  <button onClick={goToNewOrders}>Orders dekho →</button>
                </div>
              )}

              {!analytics && loading.analytics ? (
                <p className="ad-muted">Loading dashboard...</p>
              ) : analytics && (
                <>
                  <div className="ad-stats">
                    {[
                      { icon: "💰", label: "Revenue",       value: rupees(analytics.totalRevenue), sub: "Delivered orders se", color: "#10b981" },
                      { icon: "📦", label: "Total Orders",  value: analytics.totalOrders,          sub: today ? `Aaj: ${today.orders}` : "", color: "#3b82f6" },
                      { icon: "⏳", label: "Active Orders", value: analytics.pendingOrders,        sub: "Abhi process me", color: "var(--orange)" },
                      { icon: "👥", label: "Total Users",   value: analytics.totalUsers,           sub: "Registered", color: "#a78bfa" },
                    ].map((s) => (
                      <div key={s.label} className="ad-stat" style={{ borderTopColor: s.color }}>
                        <span className="ad-stat-icon">{s.icon}</span>
                        <div>
                          <div className="ad-stat-value">{s.value}</div>
                          <div className="ad-stat-label">{s.label}</div>
                          {s.sub && <div className="ad-stat-sub">{s.sub}</div>}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="ad-grid-2">
                    <section className="ad-card">
                      <h3>Last 7 days — Orders</h3>
                      <div className="ad-chart">
                        {last7.map((d) => (
                          <div key={d.date} className="ad-bar-col" title={`${d.date}: ${d.orders} orders · ${rupees(d.revenue)} delivered`}>
                            <span className="ad-bar-num">{d.orders}</span>
                            <div className="ad-bar-track"><div className="ad-bar" style={{ height: `${(d.orders / maxDayOrders) * 100}%` }} /></div>
                            <small>{d.date}</small>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="ad-card">
                      <h3>Top selling pizzas</h3>
                      {topPizzas.length === 0 ? (
                        <p className="ad-muted">Abhi koi order nahi.</p>
                      ) : (
                        <ol className="ad-top">
                          {topPizzas.map((p, i) => (
                            <li key={p.name}>
                              <div className="ad-top-row"><span>{i + 1}. {p.name}</span><strong>{p.count}</strong></div>
                              <div className="ad-top-track"><div style={{ width: `${(p.count / maxTop) * 100}%` }} /></div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>
                  </div>

                  <div className="ad-grid-2">
                    <section className="ad-card">
                      <h3>Order status</h3>
                      <div className="ad-chips">
                        {Object.keys(STATUS_COLORS).map((s) => (
                          <span key={s} className="ad-chip-stat" style={{ borderColor: `${STATUS_COLORS[s]}66`, color: STATUS_COLORS[s] }}>
                            {s} <strong>{analytics.statusBreakdown?.[s] || 0}</strong>
                          </span>
                        ))}
                      </div>
                      <h3 style={{ marginTop: 20 }}>Payment methods</h3>
                      <div className="ad-chips">
                        {["cash", "card", "upi"].map((p) => (
                          <span key={p} className="ad-chip-stat">
                            {paymentLabel(p)} <strong>{analytics.paymentBreakdown?.[p] || 0}</strong>
                          </span>
                        ))}
                      </div>
                    </section>

                    <section className="ad-card">
                      <h3>Recent orders</h3>
                      {analytics.recentOrders?.length ? (
                        <div className="ad-table-wrap">
                          <table className="ad-table compact">
                            <thead><tr><th>ID</th><th>User</th><th>Total</th><th>Status</th><th>Time</th></tr></thead>
                            <tbody>
                              {analytics.recentOrders.map((o) => (
                                <tr key={o.id}>
                                  <td className="mono">#{o.id}</td>
                                  <td>{o.user}</td>
                                  <td className="money">{rupees(o.total)}</td>
                                  <td><StatusBadge status={o.status} /></td>
                                  <td className="muted">{o.time}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : <p className="ad-muted">Abhi koi order nahi.</p>}
                    </section>
                  </div>
                </>
              )}
            </>
          )}

          {/* ── PIZZAS (read-only: asli menu) ── */}
          {tab === "Pizzas" && (
            <>
              <div className="ad-info">
                ℹ️ Ye aapka <strong>asli menu</strong> hai. <strong>Available</strong> switch se kisi pizza ko Out of stock kar sakte ho
                (customers ko turant dikhta hai aur us pizza ka order bhi nahi ho paata). Naam/price badalna abhi code se hota hai
                (<code>src/data/pizzas.js</code> aur <code>backend/data/menu.js</code>).
              </div>

              <div className="ad-toolbar">
                <h3>Pizza Menu ({filteredPizzas.length})</h3>
                <input
                  className="input-field ad-search"
                  type="text"
                  placeholder="🔍 Search pizza..."
                  aria-label="Search pizza"
                  value={pizzaSearch}
                  onChange={(e) => setPizzaSearch(e.target.value)}
                />
              </div>

              <div className="ad-card flush">
                <div className="ad-table-wrap">
                  <table className="ad-table">
                    <thead><tr><th>#</th><th>Pizza</th><th>Price</th><th>Category</th><th>Available</th></tr></thead>
                    <tbody>
                      {filteredPizzas.map((p) => {
                        const veg = p.category.toLowerCase().split(",").map((t) => t.trim()).includes("veg");
                        return (
                          <tr key={p.id}>
                            <td className="muted">{p.id}</td>
                            <td>
                              <div className="ad-pizza-cell">
                                <img src={p.image} alt="" loading="lazy" onError={(e) => { e.target.onerror = null; e.target.src = "/pizzas/1.jpeg"; }} />
                                <strong>{p.name}</strong>
                              </div>
                            </td>
                            <td className="money">₹{p.price}</td>
                            <td>
                              <span className="ad-badge" style={{ background: veg ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)", color: veg ? "#10b981" : "#ef4444" }}>
                                {p.category}
                              </span>
                            </td>
                            <td>
                              <label className="ad-switch" title={isUnavailable(p.id) ? "Out of stock" : "Available"}>
                                <input
                                  type="checkbox"
                                  checked={!isUnavailable(p.id)}
                                  aria-label={`${p.name} available`}
                                  onChange={(e) => handleToggleAvailability(p, e.target.checked)}
                                />
                                <span />
                              </label>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ── ORDERS ── */}
          {tab === "Orders" && (
            <>
              <div className="ad-toolbar">
                <h3>All Orders ({orderCounts.All})</h3>
                <input
                  className="input-field ad-search"
                  type="text"
                  placeholder="🔍 Order ID, user ya phone"
                  aria-label="Search orders"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>

              <div className="ad-filters">
                {ORDER_FILTERS.map((f) => (
                  <button key={f} className={`ad-filter${orderFilter === f ? " active" : ""}`} onClick={() => setOrderFilter(f)}>
                    {f}<em>{orderCounts[f]}</em>
                  </button>
                ))}
              </div>

              {errors.orders && <ErrorBar message={errors.orders} onRetry={() => loadOrders(false)} />}

              {orders === null || (loading.orders && orders.length === 0) ? (
                <p className="ad-muted">📦 Loading orders...</p>
              ) : filteredOrders.length === 0 ? (
                <div className="ad-empty">📭<p>{orders.length === 0 ? "Abhi koi order nahi aaya." : "Is filter me koi order nahi."}</p></div>
              ) : (
                <div className="ad-card flush">
                  <div className="ad-table-wrap">
                    <table className="ad-table">
                      <thead>
                        <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Placed</th><th>Update status</th><th /></tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((o) => {
                          const open = openOrder === o._id;
                          const bill = getBill(o);
                          const count = (o.cartItems || []).reduce((s, i) => s + (i.quantity || 1), 0);
                          return (
                            <Fragment key={o._id}>
                              <tr className={o.status === "Placed" ? "fresh" : ""}>
                                <td className="mono">#{shortOrderId(o._id)}</td>
                                <td>
                                  <div className="ad-cust">
                                    <strong>{o.user?.username || "—"}</strong>
                                    {o.phone && <a href={`tel:+91${o.phone}`}>📞 {o.phone}</a>}
                                  </div>
                                </td>
                                <td className="muted">{count} {count === 1 ? "item" : "items"}</td>
                                <td className="money">{rupees(bill.total)}</td>
                                <td className="muted">
                                  {new Date(o.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                </td>
                                <td>
                                  <select
                                    className="input-field ad-status-select"
                                    aria-label={`Status of order ${shortOrderId(o._id)}`}
                                    value={o.status}
                                    style={{ color: STATUS_COLORS[o.status] }}
                                    onChange={(e) => updateStatus(o, e.target.value)}
                                  >
                                    {Object.keys(STATUS_COLORS).map((s) => <option key={s} value={s}>{s}</option>)}
                                  </select>
                                </td>
                                <td className="ad-right">
                                  <button className="ad-link" onClick={() => setOpenOrder(open ? null : o._id)}>
                                    {open ? "Hide ▲" : "Details ▼"}
                                  </button>
                                </td>
                              </tr>

                              {open && (
                                <tr className="ad-detail-row">
                                  <td colSpan={7}>
                                    <div className="ad-detail">
                                      <div>
                                        <h4>Delivery</h4>
                                        <p>📍 {o.address}</p>
                                        {o.phone && <p>📞 +91 {o.phone}</p>}
                                        {o.instructions && <p>📝 “{o.instructions}”</p>}
                                        <p>{paymentLabel(o.payment)}</p>
                                      </div>
                                      <div>
                                        <h4>Items</h4>
                                        {(o.cartItems || []).map((i, idx) => (
                                          <div key={`${i.id}-${idx}`} className="ad-detail-item">
                                            <span><strong>{i.name}</strong> × {i.quantity}{itemOptions(i) && <small>{itemOptions(i)}</small>}</span>
                                            <span>{rupees(i.price * i.quantity)}</span>
                                          </div>
                                        ))}
                                        <div className="ad-detail-bill">
                                          <span>Subtotal {rupees(bill.subtotal)}</span>
                                          {bill.discount > 0 && <span>Discount −{rupees(bill.discount)}{o.promoCode ? ` (${o.promoCode})` : ""}</span>}
                                          <span>GST {rupees(bill.gst)}</span>
                                          <span>Delivery {bill.deliveryFee ? rupees(bill.deliveryFee) : "FREE"}</span>
                                          <strong>Total {rupees(bill.total)}</strong>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── USERS ── */}
          {tab === "Users" && (
            <>
              <div className="ad-toolbar">
                <h3>Registered Users ({filteredUsers.length})</h3>
                <input
                  className="input-field ad-search"
                  type="text"
                  placeholder="🔍 Username ya email"
                  aria-label="Search users"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              {errors.users && <ErrorBar message={errors.users} onRetry={loadUsers} />}

              {users === null || (loading.users && users.length === 0) ? (
                <p className="ad-muted">👥 Loading users...</p>
              ) : filteredUsers.length === 0 ? (
                <div className="ad-empty">📭<p>Koi user nahi mila.</p></div>
              ) : (
                <div className="ad-card flush">
                  <div className="ad-table-wrap">
                    <table className="ad-table">
                      <thead><tr><th>#</th><th>User</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                      <tbody>
                        {filteredUsers.map((u, i) => (
                          <tr key={u._id}>
                            <td className="muted">{i + 1}</td>
                            <td>
                              <div className="ad-pizza-cell">
                                <span className="ad-avatar">{(u.username || "U")[0].toUpperCase()}</span>
                                <strong>{u.username}</strong>
                              </div>
                            </td>
                            <td className="muted">{u.email}</td>
                            <td>
                              <span className="ad-badge" style={{
                                background: u.role === "admin" ? "rgba(255,102,0,0.15)" : "rgba(100,100,100,0.15)",
                                color: u.role === "admin" ? "var(--orange)" : "var(--text-muted)",
                              }}>
                                {u.role === "admin" ? "⚙️ Admin" : "👤 User"}
                              </span>
                            </td>
                            <td className="muted">
                              {new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

        </div>
      </main>
    </div>
  );
}