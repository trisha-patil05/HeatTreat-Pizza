import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../context/CartContext';
import { GST_RATE, PROMO_CODES } from '../data/pizzas';

const paymentMethods = [
  { id: 'cash', label: '💵 Cash on Delivery' },
  { id: 'card', label: '💳 Credit / Debit Card' },
  { id: 'upi',  label: '📱 UPI (GPay, PhonePe, Paytm)' },
];

const getSavedUser = () => {
  try { return JSON.parse(localStorage.getItem('user')) || {}; }
  catch { return {}; }
};

function OrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, clearCart } = useCart();

  // ShoppingCart se aaya promo (agar valid ho)
  const promoCode = PROMO_CODES[location.state?.promo] ? location.state.promo : null;
  const discountPercent = promoCode ? PROMO_CODES[promoCode] : 0;

  const [address, setAddress]     = useState(() => getSavedUser().address || '');
  const [payment, setPayment]     = useState('cash');
  const [placed, setPlaced]       = useState(null); // order confirm hone ke baad ka snapshot
  const [addrErr, setAddrErr]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [apiError, setApiError]   = useState('');

  const calc = (items) => {
    const sub      = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const discount = Math.round((sub * discountPercent) / 100);
    const gst      = Math.round((sub - discount) * GST_RATE);
    return { sub, discount, gst, grand: sub - discount + gst };
  };

  const bill = calc(cartItems);

  const handleSubmit = async () => {
    if (loading) return;
    if (address.trim().length < 10) {
      setAddrErr('⚠️ Poora delivery address daalo (kam se kam 10 characters).');
      return;
    }
    setAddrErr(''); setApiError(''); setLoading(true);

    const items = cartItems;
    const b = bill;
    try {
      const { data } = await api.post('/orders', {
        cartItems: items,
        totalAmount: b.grand,
        address: address.trim(),
        payment,
        promoCode,            // backend ko bhi promo validate karna chahiye
        discount: b.discount,
      });

      const order = {
        orderId: data.order._id,
        placedAt: data.order.createdAt || new Date().toISOString(),
        cartItems: items,
        subtotal: b.sub,
        discount: b.discount,
        discountPercent,
        promoCode,
        gst: b.gst,
        grandTotal: b.grand,
        address: address.trim(),
        payment,
        totalPrice: b.grand,
      };
      localStorage.setItem('orderData', JSON.stringify(order));
      clearCart?.();                          // context state clear
      localStorage.removeItem('cartItems');   // localStorage clear
      setPlaced(order);
    } catch (err) {
      setApiError(
        err.response?.data?.message || err.message || 'Order place nahi hua. Dobara try karo.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (cartItems.length === 0 && !placed) return (
    <div className="order-page">
      <div className="order-container">
        <div className="empty-state">
          <p>🛒 Cart empty hai!</p>
          <button className="btn-primary" onClick={() => navigate('/home')}>Menu Dekho</button>
        </div>
      </div>
    </div>
  );

  if (placed) return (
    <div className="order-page">
      <div className="order-container" style={{ textAlign: 'center', maxWidth: '600px' }}>
        <span style={{ fontSize: '56px' }}>✅</span>
        <h2 className="page-title" style={{ textAlign: 'center', marginTop: '16px' }}>Order Confirmed!</h2>
        <p style={{ color: '#888', margin: '10px 0 24px' }}>Your delicious pizza is on its way 🍕</p>

        <div className="order-confirm-box">
          <p><span>Order ID</span><strong style={{ fontFamily: 'monospace', color: '#ff6600' }}>#{String(placed.orderId).slice(-6).toUpperCase()}</strong></p>
          <p><span>Delivery To</span><strong>{placed.address}</strong></p>
          <p><span>Payment</span><strong>{paymentMethods.find((p) => p.id === placed.payment)?.label}</strong></p>
          {placed.discount > 0 && (
            <p><span>Discount ({placed.promoCode})</span><strong style={{ color: '#10b981' }}>- ₹{placed.discount}</strong></p>
          )}
          <p><span>Est. Time</span><strong>🕐 30–45 minutes</strong></p>
          <p><span>Total</span><strong style={{ color: '#ff6600' }}>₹{placed.grandTotal}</strong></p>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
          <button className="btn-primary" style={{ flex: 1 }} onClick={() => navigate('/summary')}>📄 View Receipt</button>
          <button className="btn-outline" style={{ flex: 1 }} onClick={() => navigate('/my-orders')}>🧾 My Orders</button>
          <button className="btn-outline" style={{ flex: 1 }} onClick={() => navigate('/home')}>🍕 Order More</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="order-page">
      <div className="order-container">
        <h2 className="page-title">Order Summary</h2>

        <div className="order-two-col">
          {/* LEFT */}
          <div className="order-left">
            <p className="input-label" style={{ marginBottom: '12px' }}>🛒 Your Items</p>
            {cartItems.map((item) => (
              <div className="order-item-card" key={item.id}>
                <p className="order-item-name">{item.name}</p>
                <p style={{ color: '#888', fontSize: '13px' }}>
                  Qty: {item.quantity} × ₹{item.price} = ₹{item.price * item.quantity}
                </p>
              </div>
            ))}
            <div className="bill-breakdown" style={{ marginTop: '16px' }}>
              <div className="bill-row"><span>Subtotal</span><span>₹{bill.sub}</span></div>
              {bill.discount > 0 && (
                <div className="bill-row discount-row">
                  <span>Discount ({promoCode} · {discountPercent}%)</span>
                  <span>- ₹{bill.discount}</span>
                </div>
              )}
              <div className="bill-row"><span>GST ({Math.round(GST_RATE * 100)}%)</span><span>₹{bill.gst}</span></div>
              <div className="bill-row total-row"><span>Grand Total</span><span>₹{bill.grand}</span></div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="order-right">
            <div className="input-group">
              <label className="input-label">📍 Delivery Address</label>
              <input className="input-field" type="text"
                placeholder="Enter your full delivery address"
                value={address}
                onChange={(e) => { setAddress(e.target.value); setAddrErr(''); }} />
              {addrErr && <p style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>{addrErr}</p>}
            </div>

            <div className="input-group">
              <label className="input-label">💳 Payment Method</label>
              <div className="payment-options">
                {paymentMethods.map((m) => (
                  <label key={m.id} className={`payment-option ${payment === m.id ? 'selected-payment' : ''}`}>
                    <input type="radio" name="payment" value={m.id}
                      checked={payment === m.id} onChange={() => setPayment(m.id)} />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="delivery-time-box">
              🕐 Estimated Delivery: <strong>30–45 minutes</strong>
            </div>

            {apiError && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '10px 14px', color: '#ef4444', fontSize: '13px', marginTop: '12px' }}>
                ❌ {apiError}
              </div>
            )}

            <button className="btn-primary"
              style={{ width: '100%', marginTop: '20px', padding: '14px', fontSize: '15px' }}
              onClick={handleSubmit} disabled={loading}>
              {loading ? '⏳ Placing Order...' : `Confirm Order — ₹${bill.grand}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderPage;