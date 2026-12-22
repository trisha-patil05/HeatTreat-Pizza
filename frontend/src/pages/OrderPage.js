import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { GST_RATE, PROMO_CODES, calcDeliveryFee } from '../data/pizzas';
import { PAYMENT_METHODS, itemOptions, normalizePhone } from '../utils/orderFormat';

const CITIES = ['Surat', 'Ahmedabad', 'Indore', 'Mumbai'];

const getSavedUser = () => {
  try { return JSON.parse(localStorage.getItem('user')) || {}; }
  catch { return {}; }
};
const getSavedCity = () => {
  try {
    const c = JSON.parse(localStorage.getItem('ht_location'))?.city;
    return CITIES.includes(c) ? c : 'Surat';
  } catch { return 'Surat'; }
};

const EMPTY_FORM = { house: '', area: '', landmark: '', city: getSavedCity(), pincode: '' };

function OrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUser } = useAuth();
  const { cartItems, clearCart } = useCart();

  // ShoppingCart se aaya promo (sirf valid ho to)
  const promoCode = PROMO_CODES[location.state?.promo] ? location.state.promo : null;
  const discountPercent = promoCode ? PROMO_CODES[promoCode] : 0;

  const stored = getSavedUser();
  const [phone, setPhone]               = useState(stored.phone || '');
  const [savedAddress, setSavedAddress] = useState((stored.address || '').trim().length >= 10 ? stored.address.trim() : '');
  const [addrMode, setAddrMode]         = useState(savedAddress ? 'saved' : 'new');
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [instructions, setInstructions] = useState('');
  const [saveDefault, setSaveDefault]   = useState(true);
  const [payment, setPayment]           = useState('cash');
  const [errors, setErrors]             = useState({});
  const [apiError, setApiError]         = useState('');
  const [loading, setLoading]           = useState(false);
  const [done, setDone]                 = useState(false);
  const formRef = useRef(form);
  formRef.current = form; // prefill effect ko latest form values chahiye

  // Profile se phone + saved address prefill (login response me ye fields nahi aate)
  useEffect(() => {
    let cancelled = false;
    api.get('/profile')
      .then(({ data }) => {
        if (cancelled || !data.user) return;
        const { phone: p, address: a } = data.user;
        setPhone((cur) => cur || p || '');
        const addr = (a || '').trim();
        if (addr.length >= 10) {
          setSavedAddress(addr);
          const f = formRef.current;
          const untouched = !f.house && !f.area && !f.landmark && !f.pincode;
          setAddrMode((mode) => (mode === 'new' && untouched ? 'saved' : mode));
        }
      })
      .catch(() => { /* prefill optional hai */ });
    return () => { cancelled = true; };
  }, []);

  // ── Bill ──
  const bill = useMemo(() => {
    const sub      = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const discount = Math.round((sub * discountPercent) / 100);
    const gst      = Math.round((sub - discount) * GST_RATE);
    const delivery = calcDeliveryFee(sub);
    return { sub, discount, gst, delivery, grand: sub - discount + gst + delivery };
  }, [cartItems, discountPercent]);

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, address: undefined }));
  };

  const composeAddress = () =>
    `${[form.house.trim(), form.area.trim(), form.landmark.trim() && `Near ${form.landmark.trim()}`, form.city]
      .filter(Boolean).join(', ')} - ${form.pincode}`;

  const validate = () => {
    const e = {};
    if (!normalizePhone(phone)) e.phone = '10 digit ka valid mobile number daalo.';
    if (addrMode === 'new') {
      if (form.house.trim().length < 2)  e.house = 'Flat / House no. daalo.';
      if (form.area.trim().length < 3)   e.area = 'Area / Street daalo.';
      if (!/^\d{6}$/.test(form.pincode)) e.pincode = '6 digit pincode daalo.';
    } else if (!savedAddress) {
      e.address = 'Address chuno ya naya address daalo.';
    }
    if (instructions.length > 200) e.instructions = 'Max 200 characters.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (loading) return;
    setApiError('');
    if (!validate()) return;

    const finalAddress = addrMode === 'saved' ? savedAddress : composeAddress();
    const cleanPhone   = normalizePhone(phone);
    setLoading(true);
    try {
      const { data } = await api.post('/orders', {
        cartItems,
        address: finalAddress,
        phone: cleanPhone,
        instructions: instructions.trim(),
        payment,
        promoCode,
      });

      // Best-effort: default address/phone save (fail ho to order par asar nahi)
      if (addrMode === 'new' && saveDefault) {
        api.put('/profile', { phone: cleanPhone, address: finalAddress })
          .then(() => updateUser?.({ phone: cleanPhone, address: finalAddress }))
          .catch(() => {});
      }

      setDone(true);
      clearCart?.();
      localStorage.removeItem('cartItems');
      navigate(`/summary/${data.order._id}`, { replace: true, state: { justPlaced: true } });
    } catch (err) {
      setApiError(err.response?.data?.message || err.message || 'Order place nahi hua. Dobara try karo.');
      setLoading(false);
    }
  };

  if (done) return null;

  if (cartItems.length === 0) return (
    <div className="order-page">
      <div className="order-container">
        <div className="empty-state">
          <p>🛒 Cart empty hai!</p>
          <button className="btn-primary" onClick={() => navigate('/home')}>Menu Dekho</button>
        </div>
      </div>
    </div>
  );

  const fieldError = (key) => errors[key] && <p className="op-error">{errors[key]}</p>;

  return (
    <div className="order-page">
      <div className="order-container">
        <div className="op-header">
          <h2 className="page-title">Checkout</h2>
          <Link to="/cart" className="op-back">← Cart me wapas</Link>
        </div>

        <div className="op-layout">

          {/* ───── LEFT: Delivery details ───── */}
          <div className="op-main">

            {/* 1. Contact */}
            <section className="op-card">
              <h3><span className="op-step">1</span> Contact Number</h3>
              <div className="op-phone">
                <span className="op-prefix">🇮🇳 +91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  aria-label="Mobile number"
                  value={phone}
                  maxLength={14}
                  onChange={(e) => { setPhone(e.target.value); setErrors((er) => ({ ...er, phone: undefined })); }}
                />
              </div>
              {fieldError('phone')}
              <p className="op-hint">Delivery partner isi number par call karega.</p>
            </section>

            {/* 2. Address */}
            <section className="op-card">
              <h3><span className="op-step">2</span> Delivery Address</h3>

              {savedAddress && (
                <div className="op-addr-options">
                  <label className={`op-addr-option${addrMode === 'saved' ? ' selected' : ''}`}>
                    <input type="radio" name="addr" checked={addrMode === 'saved'} onChange={() => setAddrMode('saved')} />
                    <div>
                      <strong>🏠 Saved address</strong>
                      <p>{savedAddress}</p>
                    </div>
                  </label>
                  <label className={`op-addr-option${addrMode === 'new' ? ' selected' : ''}`}>
                    <input type="radio" name="addr" checked={addrMode === 'new'} onChange={() => setAddrMode('new')} />
                    <div><strong>➕ Naya address daalo</strong></div>
                  </label>
                </div>
              )}
              {fieldError('address')}

              {addrMode === 'new' && (
                <div className="op-form-grid">
                  <div className="op-field">
                    <label>Flat / House No. *</label>
                    <input className="input-field" type="text" autoComplete="address-line1" placeholder="e.g. 402, Shiv Residency"
                      value={form.house} onChange={(e) => setField('house', e.target.value)} />
                    {fieldError('house')}
                  </div>
                  <div className="op-field">
                    <label>Area / Street *</label>
                    <input className="input-field" type="text" autoComplete="address-line2" placeholder="e.g. Adajan Road"
                      value={form.area} onChange={(e) => setField('area', e.target.value)} />
                    {fieldError('area')}
                  </div>
                  <div className="op-field">
                    <label>Landmark (optional)</label>
                    <input className="input-field" type="text" placeholder="e.g. Near City Mall"
                      value={form.landmark} onChange={(e) => setField('landmark', e.target.value)} />
                  </div>
                  <div className="op-field op-field-row">
                    <div>
                      <label>City</label>
                      <select className="input-field" value={form.city} onChange={(e) => setField('city', e.target.value)}>
                        {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label>Pincode *</label>
                      <input className="input-field" type="text" inputMode="numeric" autoComplete="postal-code" placeholder="395009"
                        maxLength={6} value={form.pincode}
                        onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, ''))} />
                    </div>
                  </div>
                  {fieldError('pincode')}

                  <label className="op-check">
                    <input type="checkbox" checked={saveDefault} onChange={(e) => setSaveDefault(e.target.checked)} />
                    Isse default address bana do (agli baar auto-fill hoga)
                  </label>
                </div>
              )}

              <div className="op-field" style={{ marginTop: 16 }}>
                <label>Delivery instructions (optional)</label>
                <textarea className="input-field" rows={2} maxLength={200}
                  placeholder="e.g. Bell mat bajana, gate par call karna"
                  value={instructions} onChange={(e) => setInstructions(e.target.value)} />
                <p className="op-hint right">{instructions.length}/200</p>
              </div>
            </section>

            {/* 3. Payment */}
            <section className="op-card">
              <h3><span className="op-step">3</span> Payment</h3>
              <div className="payment-options">
                {PAYMENT_METHODS.map((m) => (
                  <label key={m.id} className={`payment-option op-pay ${payment === m.id ? 'selected-payment' : ''}`}>
                    <input type="radio" name="payment" value={m.id}
                      checked={payment === m.id} onChange={() => setPayment(m.id)} />
                    <div>
                      <strong>{m.label}</strong>
                      <small>{m.desc}</small>
                    </div>
                  </label>
                ))}
              </div>
              <p className="op-hint">Online payment abhi available nahi hai — abhi sab payment delivery par hota hai.</p>
            </section>
          </div>

          {/* ───── RIGHT: Order summary ───── */}
          <aside className="op-summary">
            <h3>Your Order <small>({cartItems.reduce((s, i) => s + i.quantity, 0)} items)</small></h3>

            <div className="op-items">
              {cartItems.map((item) => (
                <div className="op-item" key={item.id}>
                  {item.image && <img src={item.image} alt="" onError={(e) => { e.target.onerror = null; e.target.src = '/pizzas/1.jpeg'; }} />}
                  <div className="op-item-info">
                    <strong>{item.name}</strong>
                    {itemOptions(item) && <small>{itemOptions(item)}</small>}
                    <small>₹{item.price} × {item.quantity}</small>
                  </div>
                  <span className="op-item-total">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>

            <div className="bill-breakdown">
              <div className="bill-row"><span>Subtotal</span><span>₹{bill.sub}</span></div>
              {bill.discount > 0 && (
                <div className="bill-row discount-row">
                  <span>Discount ({promoCode} · {discountPercent}%)</span>
                  <span>- ₹{bill.discount}</span>
                </div>
              )}
              <div className="bill-row"><span>GST ({Math.round(GST_RATE * 100)}%)</span><span>₹{bill.gst}</span></div>
              <div className="bill-row">
                <span>Delivery</span>
                <span style={bill.delivery === 0 ? { color: 'var(--green)', fontWeight: 600 } : undefined}>
                  {bill.delivery === 0 ? 'FREE' : `₹${bill.delivery}`}
                </span>
              </div>
              <div className="bill-row total-row"><span>To Pay</span><span>₹{bill.grand}</span></div>
            </div>

            <div className="delivery-time-box">
              🕐 Estimated Delivery: <strong>30–45 minutes</strong>
            </div>

            {apiError && <div className="op-api-error" role="alert">❌ {apiError}</div>}

            <button className="btn-primary op-place" onClick={handleSubmit} disabled={loading}>
              {loading ? '⏳ Placing Order...' : `Place Order — ₹${bill.grand}`}
            </button>
            <p className="op-hint center">Order place karke aap hamari terms se sahmat hote hain.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default OrderPage;