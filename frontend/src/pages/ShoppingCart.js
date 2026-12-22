import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import {
  DELIVERY_FEE, FREE_DELIVERY_ABOVE, GST_RATE, MAX_QTY, PROMO_CODES, calcDeliveryFee,
} from "../data/pizzas";
import { itemOptions } from "../utils/orderFormat";

const UNDO_SECONDS = 8;

function ShoppingCart() {
  const navigate = useNavigate();
  const {
    cartItems, addToCart, removeFromCart, increaseQuantity, decreaseQuantity, getCartTotal, clearCart,
  } = useCart();
  const { showToast } = useToast();

  const [promoCode, setPromoCode]       = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError]     = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [undo, setUndo]                 = useState(null); // { label, items }
  const undoTimer = useRef(null);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  // ── Bill ──
  const subtotal        = getCartTotal();
  const discountPercent = appliedPromo ? PROMO_CODES[appliedPromo] : 0;
  const discountAmount  = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount   = subtotal - discountAmount;
  const gst             = Math.round(afterDiscount * GST_RATE);
  const deliveryFee     = calcDeliveryFee(subtotal);
  const grandTotal      = afterDiscount + gst + deliveryFee;

  // Free delivery progress (fee 0 ho to bar chhup jaata hai)
  const showDeliveryBar = DELIVERY_FEE > 0;
  const remaining = Math.max(0, FREE_DELIVERY_ABOVE - subtotal);
  const progress  = Math.min(100, Math.round((subtotal / FREE_DELIVERY_ABOVE) * 100));

  // ── Promo ──
  const applyPromo = (rawCode) => {
    const code = String(rawCode).trim().toUpperCase();
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoCode("");
      setPromoError("");
      showToast(`🎉 ${code} apply ho gaya! ${PROMO_CODES[code]}% off`, "success");
    } else {
      setPromoError("❌ Invalid promo code");
      setAppliedPromo(null);
      showToast("Invalid promo code!", "error");
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode("");
    setPromoError("");
    showToast("Promo code remove ho gaya", "info");
  };

  // ── Remove / Clear with Undo ──
  const startUndo = (label, items) => {
    clearTimeout(undoTimer.current);
    setUndo({ label, items });
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_SECONDS * 1000);
  };

  const handleRemoveItem = (item) => {
    removeFromCart(item.id);
    startUndo(`${item.name} hata diya gaya`, [item]);
  };

  const handleClearCart = () => {
    startUndo("Poora cart khaali kar diya", cartItems.map((i) => ({ ...i })));
    clearCart();
    setConfirmClear(false);
    setAppliedPromo(null);
  };

  const handleUndo = () => {
    if (!undo) return;
    undo.items.forEach(({ quantity, ...rest }) => {
      for (let i = 0; i < quantity; i += 1) addToCart(rest);
    });
    clearTimeout(undoTimer.current);
    setUndo(null);
    showToast("Wapas cart me daal diya ✅", "success");
  };

  const undoBanner = undo && (
    <div className="ct-undo" role="status">
      <span>{undo.label}</span>
      <button onClick={handleUndo}>↩ Undo</button>
    </div>
  );

  // ── Empty ──
  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-container">
          {undoBanner}
          <div className="empty-state">
            <div style={{ fontSize: 56, marginBottom: 10 }}>🛒</div>
            <p>Aapka cart khaali hai</p>
            <button className="btn-primary" onClick={() => navigate("/home")}>Menu Dekho</button>
          </div>
        </div>
      </div>
    );
  }

  const totalItems = cartItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="cart-page">
      <div className="cart-container">

        <div className="ct-head">
          <h2 className="page-title" style={{ margin: 0 }}>
            Your Cart <small>({totalItems} {totalItems === 1 ? "item" : "items"})</small>
          </h2>

          {confirmClear ? (
            <div className="ct-clear-confirm">
              <span>Poora cart khaali karein?</span>
              <button className="btn-danger" onClick={handleClearCart}>Haan</button>
              <button className="btn-outline" onClick={() => setConfirmClear(false)}>Nahi</button>
            </div>
          ) : (
            <button className="ct-clear" onClick={() => setConfirmClear(true)}>🗑 Clear cart</button>
          )}
        </div>

        {undoBanner}

        <div className="cart-two-col">

          {/* LEFT — Cart Items */}
          <div className="cart-left">

            {showDeliveryBar && (
              <div className={`ct-delivery${remaining === 0 ? " unlocked" : ""}`}>
                <p>
                  {remaining === 0
                    ? "🎉 Badhai ho! Aapko FREE delivery mil gayi."
                    : <>🛵 Sirf <strong>₹{remaining}</strong> aur add karo — <strong>FREE delivery</strong> (₹{FREE_DELIVERY_ABOVE}+ ke orders par)</>}
                </p>
                <div className="ct-bar"><span style={{ width: `${progress}%` }} /></div>
              </div>
            )}

            {cartItems.map((item) => (
              <div className="ct-item" key={item.id}>
                <img
                  src={item.image}
                  alt={item.name}
                  className="ct-item-img"
                  onError={(e) => { e.target.onerror = null; e.target.src = "/pizzas/1.jpeg"; }}
                />

                <div className="ct-item-info">
                  <p className="cart-item-name">{item.name}</p>
                  {itemOptions(item) && <p className="ct-options">{itemOptions(item)}</p>}
                  <p className="ct-unit">₹{item.price} each</p>
                </div>

                <div className="ct-item-side">
                  <div className="quantity-box">
                    <button className="qty-btn" onClick={() => decreaseQuantity(item.id)} aria-label="Decrease quantity">−</button>
                    <span className="qty-count">{item.quantity}</span>
                    <button
                      className="qty-btn"
                      onClick={() => increaseQuantity(item.id)}
                      disabled={item.quantity >= MAX_QTY}
                      aria-label="Increase quantity"
                    >+</button>
                  </div>
                  <p className="item-total-price">₹{item.price * item.quantity}</p>
                  <button className="ct-remove" onClick={() => handleRemoveItem(item)}>Remove</button>
                </div>
              </div>
            ))}

            <button className="btn-outline" style={{ marginTop: "6px" }} onClick={() => navigate("/home")}>
              ← Continue Shopping
            </button>
          </div>

          {/* RIGHT — Promo + Bill + Checkout */}
          <div className="cart-right">

            <div className="promo-section">
              <p className="input-label">🏷️ Promo Code</p>
              {appliedPromo ? (
                <div className="promo-applied">
                  <span>✅ <strong>{appliedPromo}</strong> — {discountPercent}% off!</span>
                  <button className="promo-remove-btn" onClick={handleRemovePromo}>Remove</button>
                </div>
              ) : (
                <>
                  <div className="promo-input-row">
                    <input
                      className="input-field"
                      type="text"
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => { setPromoCode(e.target.value); setPromoError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && applyPromo(promoCode)}
                    />
                    <button className="btn-outline" onClick={() => applyPromo(promoCode)}>Apply</button>
                  </div>
                  <div className="ct-chips">
                    {Object.entries(PROMO_CODES).map(([code, pct]) => (
                      <button key={code} className="ct-chip" onClick={() => applyPromo(code)}>
                        <strong>{code}</strong><span>{pct}% off</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {promoError && <p className="promo-error">{promoError}</p>}
            </div>

            <div className="bill-breakdown">
              <div className="bill-row"><span>Subtotal</span><span>₹{subtotal}</span></div>
              {discountAmount > 0 && (
                <div className="bill-row discount-row">
                  <span>Discount ({discountPercent}%)</span>
                  <span>- ₹{discountAmount}</span>
                </div>
              )}
              <div className="bill-row"><span>GST ({Math.round(GST_RATE * 100)}%)</span><span>₹{gst}</span></div>
              <div className="bill-row">
                <span>Delivery</span>
                <span style={deliveryFee === 0 ? { color: "var(--green)", fontWeight: 600 } : undefined}>
                  {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="bill-row total-row"><span>Grand Total</span><span>₹{grandTotal}</span></div>
            </div>

            <button
              className="btn-primary"
              style={{ width: "100%", padding: "14px", marginTop: "8px" }}
              onClick={() => navigate("/order", { state: { promo: appliedPromo } })}
            >
              Proceed to Checkout — ₹{grandTotal} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShoppingCart;