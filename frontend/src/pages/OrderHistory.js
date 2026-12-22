import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { CRUST_PRICES, SIZE_PRICES, TOPPING_PRICE, pizzas } from '../data/pizzas';
import { getBill, itemOptions, paymentLabel, shortOrderId } from '../utils/orderFormat';

const statusColors = {
    'Placed': '#ffaa00',
    'Preparing': '#00aaff',
    'Out for Delivery': '#aa66ff',
    'Delivered': '#66cc66',
    'Cancelled': '#ff4444',
};

const ACTIVE_STATUSES = ['Placed', 'Preparing', 'Out for Delivery'];
const STEPS = ['Placed', 'Preparing', 'Out for Delivery', 'Delivered'];
const PAGE_SIZE = 8;

const TABS = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'delivered', label: 'Delivered' },
    { key: 'cancelled', label: 'Cancelled' },
];

const matchesTab = (order, tab) => {
    if (tab === 'active') return ACTIVE_STATUSES.includes(order.status);
    if (tab === 'delivered') return order.status === 'Delivered';
    if (tab === 'cancelled') return order.status === 'Cancelled';
    return true;
};

// Purane order item ko aaj ke menu price ke saath cart item bana do
const rebuildCartItem = (item) => {
    const isCustom = String(item.id).startsWith('custom-');
    let price = item.price;
    let image = item.image;

    if (!isCustom) {
        const pizza = pizzas.find((p) => p.id === parseInt(String(item.id).split('-')[0], 10));
        if (!pizza) return null; // ye pizza ab menu me nahi hai
        price =
            pizza.price +
            (SIZE_PRICES[item.size || 'Small'] ?? 0) +
            (CRUST_PRICES[item.crust || 'Thin'] ?? 0) +
            (item.toppings?.length || 0) * TOPPING_PRICE;
        image = image || pizza.image;
    }

    return {
        id: item.id,
        name: item.name,
        price,
        image: image || '/pizzas/1.jpeg',
        size: item.size,
        crust: item.crust,
        sauce: item.sauce,
        toppings: item.toppings || [],
        drink: item.drink,
    };
};

function OrderHistory() {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { showToast } = useToast();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [tab, setTab] = useState('all');
    const [visible, setVisible] = useState(PAGE_SIZE);
    const [confirmId, setConfirmId] = useState(null);   // cancel confirm dikhane wala order
    const [cancellingId, setCancellingId] = useState(null);

    const load = useCallback(async (silent = false) => {
        try {
            const { data } = await api.get('/orders/my');
            setOrders(data.orders || []);
            setError('');
        } catch (err) {
            if (!silent) setError(err.response?.data?.message || 'Orders load nahi ho paye. Dobara try karo.');
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => { load(false); }, [load]);

    // Koi active order ho to status har 30 second me refresh
    const hasActive = orders.some((o) => ACTIVE_STATUSES.includes(o.status));
    useEffect(() => {
        if (!hasActive) return undefined;
        const t = setInterval(() => load(true), 30000);
        return () => clearInterval(t);
    }, [hasActive, load]);

    useEffect(() => { setVisible(PAGE_SIZE); }, [tab]);

    const counts = useMemo(() => {
        const c = {};
        TABS.forEach((t) => { c[t.key] = orders.filter((o) => matchesTab(o, t.key)).length; });
        return c;
    }, [orders]);

    const filtered = useMemo(() => orders.filter((o) => matchesTab(o, tab)), [orders, tab]);
    const shown = filtered.slice(0, visible);

    // ── Reorder ──
    const handleReorder = (order) => {
        let added = 0;
        let skipped = 0;
        order.cartItems.forEach((item) => {
            const cartItem = rebuildCartItem(item);
            if (!cartItem) { skipped += 1; return; }
            for (let i = 0; i < (item.quantity || 1); i += 1) addToCart(cartItem);
            added += 1;
        });

        if (added === 0) return showToast('Ye items ab menu me available nahi hain.', 'error');
        showToast(
            skipped
                ? `${added} item cart me add hue (${skipped} ab available nahi)`
                : 'Items cart me add ho gaye 🛒',
            skipped ? 'warning' : 'success'
        );
        navigate('/cart');
    };

    // ── Cancel ──
    const handleCancel = async (order) => {
        setCancellingId(order._id);
        try {
            const { data } = await api.patch(`/orders/${order._id}/cancel`);
            setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
            showToast('Order cancel ho gaya', 'info');
        } catch (err) {
            showToast(err.response?.data?.message || 'Order cancel nahi ho paya', 'error');
            load(true); // latest status le aao
        } finally {
            setCancellingId(null);
            setConfirmId(null);
        }
    };

    // ── Loading skeleton ──
    if (loading) return (
        <div className="order-page">
            <div className="order-container" style={{ maxWidth: '900px' }}>
                <h2 className="page-title">📦 My Orders</h2>
                {[1, 2, 3].map((n) => <div key={n} className="mo-skeleton" />)}
            </div>
        </div>
    );

    return (
        <div className="order-page">
            <div className="order-container" style={{ maxWidth: '900px' }}>

                <div className="mo-head">
                    <h2 className="page-title" style={{ margin: 0 }}>📦 My Orders</h2>
                    <button className="btn-outline" onClick={() => navigate('/home')}>+ Order More</button>
                </div>

                {error && (
                    <div className="mo-error" role="alert">
                        <span>{error}</span>
                        <button className="btn-outline" onClick={() => { setLoading(true); load(false); }}>Retry</button>
                    </div>
                )}

                {orders.length > 0 && (
                    <div className="mo-tabs" role="tablist">
                        {TABS.map((t) => (
                            <button
                                key={t.key}
                                role="tab"
                                aria-selected={tab === t.key}
                                className={`mo-tab${tab === t.key ? ' active' : ''}`}
                                onClick={() => setTab(t.key)}
                            >
                                {t.label}<em>{counts[t.key]}</em>
                            </button>
                        ))}
                    </div>
                )}

                {!error && orders.length === 0 ? (
                    <div className="empty-state">
                        <div style={{ fontSize: 56, marginBottom: 10 }}>🍕</div>
                        <p>Abhi tak koi order nahi kiya!</p>
                        <button className="btn-primary" onClick={() => navigate('/home')}>Order Now</button>
                    </div>
                ) : filtered.length === 0 && !error ? (
                    <div className="empty-state">
                        <p>Is category me koi order nahi hai.</p>
                        <button className="btn-outline" onClick={() => setTab('all')}>Saare orders dekho</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {shown.map((order) => {
                            const color = statusColors[order.status] || '#888';
                            const bill = getBill(order);
                            const isActive = ACTIVE_STATUSES.includes(order.status);
                            const stepIndex = STEPS.indexOf(order.status);
                            const canCancel = order.status === 'Placed';

                            return (
                                <div key={order._id} className="order-history-card">

                                    {/* Header */}
                                    <div className="order-history-header">
                                        <div>
                                            <p className="order-history-id">Order #{shortOrderId(order._id)}</p>
                                            <p className="order-history-date">
                                                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                                    day: 'numeric', month: 'short', year: 'numeric',
                                                    hour: '2-digit', minute: '2-digit',
                                                })}
                                            </p>
                                        </div>
                                        <span
                                            className="status-badge"
                                            style={{ background: `${color}22`, color, border: `1px solid ${color}` }}
                                        >
                                            {order.status}
                                        </span>
                                    </div>

                                    {/* Mini progress (sirf active orders) */}
                                    {isActive && (
                                        <div className="mo-progress" title={order.status}>
                                            {STEPS.map((s, i) => (
                                                <div key={s} className={`mo-progress-step${i <= stepIndex ? ' on' : ''}`}>
                                                    <span />
                                                    <small>{s === 'Out for Delivery' ? 'On the way' : s}</small>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Items */}
                                    <div className="order-history-items">
                                        {order.cartItems.map((item, i) => (
                                            <div key={`${item.id}-${i}`} className="order-history-item">
                                                <div className="mo-item-info">
                                                    <span>🍕 {item.name} <em>× {item.quantity}</em></span>
                                                    {itemOptions(item) && <small>{itemOptions(item)}</small>}
                                                </div>
                                                <span>₹{item.price * item.quantity}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer */}
                                    <div className="order-history-footer">
                                        <div>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>📍 {order.address}</p>
                                            {order.phone && <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>📞 +91 {order.phone}</p>}
                                            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{paymentLabel(order.payment)}</p>
                                        </div>
                                        <div className="mo-total">
                                            <p className="order-history-total">₹{bill.total}</p>
                                            {bill.discount > 0 && (
                                                <small>Saved ₹{bill.discount}{order.promoCode ? ` (${order.promoCode})` : ''}</small>
                                            )}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="mo-actions">
                                        {confirmId === order._id ? (
                                            <div className="mo-confirm">
                                                <span>Pakka cancel karna hai?</span>
                                                <button className="btn-danger" disabled={cancellingId === order._id} onClick={() => handleCancel(order)}>
                                                    {cancellingId === order._id ? 'Cancelling...' : 'Haan, cancel karo'}
                                                </button>
                                                <button className="btn-outline" disabled={cancellingId === order._id} onClick={() => setConfirmId(null)}>
                                                    Nahi
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button className="btn-outline" onClick={() => navigate(`/summary/${order._id}`)}>🧾 View Receipt</button>
                                                <button className="btn-primary" onClick={() => handleReorder(order)}>🔁 Reorder</button>
                                                {canCancel && (
                                                    <button className="btn-danger" onClick={() => setConfirmId(order._id)}>✕ Cancel Order</button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {filtered.length > visible && (
                            <button className="btn-outline mo-more" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                                Aur orders dikhao ({filtered.length - visible} baaki)
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default OrderHistory;