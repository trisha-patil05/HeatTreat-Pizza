import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { GST_RATE } from '../data/pizzas';
import { downloadInvoice } from '../utils/invoicePdf';
import { getBill, itemOptions, paymentLabel, shortOrderId } from '../utils/orderFormat';

const STEPS = [
  { key: 'Placed',           icon: '📝', label: 'Order Placed' },
  { key: 'Preparing',        icon: '👨‍🍳', label: 'Preparing' },
  { key: 'Out for Delivery', icon: '🛵', label: 'On the way' },
  { key: 'Delivered',        icon: '✅', label: 'Delivered' },
];

const FINAL_STATUSES = ['Delivered', 'Cancelled'];

function Summary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const justPlaced = Boolean(location.state?.justPlaced);

  const { showToast } = useToast();
  const toastRef = useRef(showToast);
  toastRef.current = showToast;           // load() stable rahe, isliye ref
  const statusRef = useRef(null);         // pichla status (badlav pakadne ke liye)
  const [now, setNow] = useState(() => Date.now());

  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  // id ho to wahi order, warna sabse latest order (purane /summary link ke liye)
  const load = useCallback(async (silent = false) => {
    try {
      let found;
      if (id) {
        const { data } = await api.get(`/orders/${id}`);
        found = data.order;
      } else {
        const { data } = await api.get('/orders/my');
        found = data.orders?.[0];
      }
      if (silent && found && statusRef.current && statusRef.current !== found.status) {
        toastRef.current(`Aapka order ab "${found.status}" hai 🍕`, found.status === 'Cancelled' ? 'warning' : 'success');
      }
      statusRef.current = found?.status || null;
      setOrder(found || null);
      setError('');
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Order load nahi ho paya. Dobara try karo.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => { setLoading(true); load(false); }, [load]);

  // Active order ka status har 30 second me refresh
  const status = order?.status;
  useEffect(() => {
    if (!status || FINAL_STATUSES.includes(status)) return undefined;
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [status, load]);

  // ETA countdown har 30 second me update
  useEffect(() => {
    if (!status || FINAL_STATUSES.includes(status)) return undefined;
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [status]);

  if (loading) return (
    <div className="summary-page">
      <div className="sm-center"><div className="profile-spinner">🍕</div><p>Receipt load ho rahi hai...</p></div>
    </div>
  );

  if (error || !order) return (
    <div className="summary-page">
      <div className="sm-center">
        <div style={{ fontSize: 48, marginBottom: 12 }}>🧾</div>
        <p style={{ color: '#888', marginBottom: 20 }}>{error || 'Koi order nahi mila. Pehle order place karo!'}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {error && <button className="btn-outline" onClick={() => { setLoading(true); load(false); }}>Retry</button>}
          <button className="btn-primary" onClick={() => navigate('/home')}>🍕 Menu Dekho</button>
        </div>
      </div>
    </div>
  );

  const bill     = getBill(order);
  const orderNo  = shortOrderId(order._id);
  const placed   = new Date(order.createdAt);
  const minsLeft = Math.min(45, Math.ceil((placed.getTime() + 45 * 60000 - now) / 60000));
  const dateText = placed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const timeText = placed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const cancelled = order.status === 'Cancelled';
  const stepIndex = Math.max(0, STEPS.findIndex((s) => s.key === order.status));

  const handleInvoice = async () => {
    try { await downloadInvoice(order); }
    catch { showToast('Invoice download nahi ho paya. Dobara try karo.', 'error'); }
  };

  const handleWhatsApp = () => {
    const items = order.cartItems.map((i) => `• ${i.name} x${i.quantity} = ₹${i.price * i.quantity}`).join('\n');
    const msg =
      `🍕 *HeatTreat Pizza — Order #${orderNo}*\n\n` +
      `📍 *Delivery:* ${order.address}\n💳 *Payment:* ${paymentLabel(order.payment)}\n\n` +
      `🛒 *Items:*\n${items}\n\n` +
      (bill.discount > 0 ? `🏷️ *Discount:* -₹${bill.discount}\n` : '') +
      `✅ *Total:* ₹${bill.total}\n📦 *Status:* ${order.status}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  return (
    <div className="summary-page">
      <div className="sm-wrap">

        {/* Sirf print/PDF me dikhta hai */}
        <div className="sm-print-header">
          <h1>🍕 HeatTreat Pizza</h1>
          <p>123 Pizza Street, Surat, Gujarat 395001 · +91 9876543210 · support@heattreat.com</p>
          <h2>ORDER RECEIPT</h2>
        </div>

        {/* ── Header ── */}
        <div className="sm-hero no-print">
          <span className="summary-success-icon">{cancelled ? '❌' : justPlaced ? '🎉' : '🧾'}</span>
          <h2 className="page-title" style={{ textAlign: 'center', margin: '12px 0 6px' }}>
            {cancelled ? 'Order Cancelled' : justPlaced ? 'Order Placed Successfully!' : 'Order Receipt'}
          </h2>
          <p className="sm-sub">
            {cancelled
              ? 'Ye order cancel ho chuka hai.'
              : justPlaced
                ? 'Shukriya! Hum aapka pizza abhi banana shuru kar rahe hain 🔥'
                : 'HeatTreat Pizza ke saath order karne ka shukriya!'}
          </p>
        </div>

        {/* ── Status tracker ── */}
        <section className="sm-card sm-tracker">
          <div className="sm-tracker-head">
            <div>
              <span className="sm-label">Order</span>
              <strong className="sm-orderid">#{orderNo}</strong>
            </div>
            <span className={`sm-status ${cancelled ? 'cancelled' : order.status === 'Delivered' ? 'done' : 'active'}`}>
              {order.status}
            </span>
          </div>

          {cancelled ? (
            <p className="sm-cancel-note">Agar ye galti se hua ho to Contact page se humse sampark karo.</p>
          ) : (
            <>
              <ol className="sm-steps">
                {STEPS.map((s, i) => (
                  <li key={s.key} className={i < stepIndex ? 'done' : i === stepIndex ? 'current' : ''}>
                    <span className="sm-step-dot">{i < stepIndex ? '✓' : s.icon}</span>
                    <span className="sm-step-label">{s.label}</span>
                  </li>
                ))}
              </ol>
              {order.status !== 'Delivered' && (
                <p className="sm-eta no-print">
                  {minsLeft > 0
                    ? <>🕐 Arriving in about <strong>{minsLeft} min</strong></>
                    : <>🕐 <strong>Bas aane hi wala hai</strong> — thodi der aur</>}
                  {' '}· status apne aap update hota rahega
                </p>
              )}
            </>
          )}
        </section>

        <div className="summary-two-col">

          {/* ── LEFT: details + items ── */}
          <div className="summary-box">
            <p className="input-label" style={{ marginBottom: 14 }}>📋 Order Details</p>

            <dl className="sm-details">
              <div><dt>Order ID</dt><dd className="mono">#{orderNo}</dd></div>
              <div><dt>Date &amp; Time</dt><dd>{dateText}, {timeText}</dd></div>
              <div><dt>Delivery To</dt><dd>{order.address}</dd></div>
              {order.phone && <div><dt>Contact</dt><dd>+91 {order.phone}</dd></div>}
              {order.instructions && <div><dt>Instructions</dt><dd>{order.instructions}</dd></div>}
              <div><dt>Payment</dt><dd>{paymentLabel(order.payment)}</dd></div>
            </dl>

            <p className="input-label" style={{ margin: '20px 0 10px' }}>🛒 Items Ordered</p>
            <div className="sm-items">
              {order.cartItems.map((item, i) => (
                <div className="sm-item" key={`${item.id}-${i}`}>
                  <div className="sm-item-info">
                    <strong>{item.name} <em>× {item.quantity}</em></strong>
                    {itemOptions(item) && <small>{itemOptions(item)}</small>}
                  </div>
                  <span className="sm-item-total">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: bill + actions ── */}
          <div className="summary-box">
            <p className="input-label" style={{ marginBottom: 14 }}>💰 Bill Summary</p>

            <div className="bill-breakdown">
              <div className="bill-row"><span>Subtotal</span><span>₹{bill.subtotal}</span></div>
              {bill.discount > 0 && (
                <div className="bill-row discount-row">
                  <span>Discount{order.promoCode ? ` (${order.promoCode})` : ''}</span>
                  <span>- ₹{bill.discount}</span>
                </div>
              )}
              <div className="bill-row"><span>GST ({Math.round(GST_RATE * 100)}%)</span><span>₹{bill.gst}</span></div>
              <div className="bill-row">
                <span>Delivery</span>
                <span style={bill.deliveryFee === 0 ? { color: 'var(--green)', fontWeight: 600 } : undefined}>
                  {bill.deliveryFee === 0 ? 'FREE' : `₹${bill.deliveryFee}`}
                </span>
              </div>
              <div className="bill-row total-row"><span>Total</span><span>₹{bill.total}</span></div>
            </div>

            <p className="sm-paynote">
              {order.payment === 'cash' ? '💵 Delivery par ₹' + bill.total + ' cash dena hai.' : '💳 Payment delivery par hoga.'}
            </p>

            <div className="sm-actions no-print">
              <button className="btn-primary" onClick={handleInvoice}>📄 Download Invoice</button>
              <button className="btn-outline" onClick={() => window.print()}>🖨️ Print</button>
              <button className="btn-whatsapp" onClick={handleWhatsApp}>💬 Share on WhatsApp</button>
              <button className="btn-outline" onClick={() => navigate('/my-orders')}>🧾 My Orders</button>
              <button className="btn-outline" onClick={() => navigate('/home')}>🍕 Order More</button>
            </div>
          </div>
        </div>

        <p className="sm-thanks">Thank you for ordering with HeatTreat Pizza! 🔥</p>
        <p className="sm-help no-print">Koi problem? <Link to="/contact">Humse sampark karo</Link></p>
      </div>
    </div>
  );
}

export default Summary;