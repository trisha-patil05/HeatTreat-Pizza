import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  CUSTOM_BASE_PRICE, CUSTOM_CRUST_PRICES, CUSTOM_PIZZA_IMAGE, CUSTOM_TOPPINGS,
  DRINK_PRICES, MAX_QTY, SIZE_PRICES, TOPPING_PRICE,
} from '../data/pizzas';

const SIZES  = ['Small', 'Medium', 'Large'];
const CRUSTS = ['Thin Crust', 'Thick Crust', 'Stuffed Crust'];
const SAUCES = ['Tomato', 'BBQ', 'Pesto', 'White Sauce'];
const DRINKS = ['None', 'Coke', 'Pepsi', 'Sprite', 'Lemonade'];

// Component bahar rakha hai — render ke andar define karne se har baar naya component ban jaata hai
function OptionGroup({ label, hint, options, selected, onPick, priceFor, multi = false }) {
  return (
    <div className="pizza-option-group">
      <span className="pizza-option-label">{label}{hint && <em className="byo-hint"> · {hint}</em>}</span>
      <div className="pizza-options">
        {options.map((opt) => {
          const isSel = multi ? selected.includes(opt) : selected === opt;
          const extra = priceFor ? priceFor(opt) : 0;
          return (
            <button
              key={opt}
              type="button"
              className={`pizza-option-btn ${isSel ? 'selected' : ''}`}
              aria-pressed={isSel}
              onClick={() => onPick(opt)}
            >
              {opt}{extra > 0 ? ` +₹${extra}` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function PizzaCart() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [size,     setSize]     = useState('Medium');
  const [crust,    setCrust]    = useState('Thin Crust');
  const [sauce,    setSauce]    = useState('Tomato');
  const [toppings, setToppings] = useState([]);
  const [drink,    setDrink]    = useState('None');
  const [qty,      setQty]      = useState(1);
  const [added,    setAdded]    = useState(false);

  const toggleTopping = (t) =>
    setToppings((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  // ── Price (backend/data/menu.js ke custom formula ke same) ──
  const sizeCost    = SIZE_PRICES[size];
  const crustCost   = CUSTOM_CRUST_PRICES[crust];
  const toppingCost = toppings.length * TOPPING_PRICE;
  const drinkCost   = DRINK_PRICES[drink];
  const unitPrice   = CUSTOM_BASE_PRICE + sizeCost + crustCost + toppingCost + drinkCost;
  const total       = unitPrice * qty;

  const handleAddToCart = () => {
    const item = {
      id: `custom-${size}-${crust}-${Date.now()}`,
      name: `Custom Pizza (${size})`,
      price: unitPrice,
      image: CUSTOM_PIZZA_IMAGE,
      size, crust, sauce, toppings, drink,
    };
    for (let i = 0; i < qty; i += 1) addToCart(item);

    setAdded(true);
    showToast('Custom pizza cart me add ho gaya 🍕', 'success');
    setTimeout(() => setAdded(false), 2500);
  };

  const addLabel = added ? '✅ Added to Cart!' : `🛒 Add to Cart — ₹${total}`;

  return (
    <div className="pizza-details-page">
      <div className="byo-wrap">

        {/* Header */}
        <div className="byo-header">
          <h2 className="page-title">🍕 Build Your Own Pizza</h2>
          <p>Size, crust, sauce aur toppings — sab apni pasand ka!</p>
        </div>

        <div className="byo-layout">

          {/* LEFT — Customizer */}
          <div className="byo-main">
            <OptionGroup label="1. Size" options={SIZES} selected={size} onPick={setSize} priceFor={(s) => SIZE_PRICES[s]} />
            <OptionGroup label="2. Crust" options={CRUSTS} selected={crust} onPick={setCrust} priceFor={(c) => CUSTOM_CRUST_PRICES[c]} />
            <OptionGroup label="3. Sauce" options={SAUCES} selected={sauce} onPick={setSauce} />
            <OptionGroup
              label="4. Extra Toppings"
              hint={`₹${TOPPING_PRICE} each`}
              options={CUSTOM_TOPPINGS}
              selected={toppings}
              onPick={toggleTopping}
              priceFor={() => TOPPING_PRICE}
              multi
            />
            <OptionGroup label="5. Add a Drink" options={DRINKS} selected={drink} onPick={setDrink} priceFor={(d) => DRINK_PRICES[d]} />

            <div className="pizza-option-group">
              <span className="pizza-option-label">Quantity</span>
              <div className="quantity-box" style={{ width: 'fit-content' }}>
                <button className="qty-btn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                <span className="qty-count">{qty}</span>
                <button className="qty-btn" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>

          {/* RIGHT — Summary */}
          <aside className="byo-summary">
            <h3>Your Pizza</h3>

            <div className="byo-preview">
              <span className="byo-emoji">🍕</span>
              <p>
                <strong>{size}</strong> · {crust} · {sauce} sauce
                {toppings.length > 0 && <><br />+ {toppings.join(', ')}</>}
                {drink !== 'None' && <><br />🥤 {drink}</>}
              </p>
            </div>

            <div className="byo-rows">
              <div><span>Base pizza</span><span>₹{CUSTOM_BASE_PRICE}</span></div>
              <div><span>Size · {size}</span><span>{sizeCost > 0 ? `+₹${sizeCost}` : 'Included'}</span></div>
              <div><span>Crust · {crust}</span><span>{crustCost > 0 ? `+₹${crustCost}` : 'Included'}</span></div>
              {toppings.length > 0 && <div><span>Toppings ({toppings.length} × ₹{TOPPING_PRICE})</span><span>+₹{toppingCost}</span></div>}
              {drink !== 'None' && <div><span>Drink · {drink}</span><span>+₹{drinkCost}</span></div>}
              <div className="sub"><span>Per pizza</span><span>₹{unitPrice}</span></div>
              {qty > 1 && <div><span>Quantity</span><span>× {qty}</span></div>}
            </div>

            <div className="byo-total">
              <span>Total</span>
              <strong>₹{total}</strong>
            </div>

            <button className="btn-primary byo-add" onClick={handleAddToCart}>{addLabel}</button>
            <button className="btn-outline byo-view" onClick={() => navigate('/cart')}>View Cart</button>
          </aside>
        </div>
      </div>

      {/* Mobile: neeche chipka hua Add bar */}
      <div className="byo-bar">
        <div><small>Total</small><strong>₹{total}</strong></div>
        <button className="btn-primary" onClick={handleAddToCart}>{added ? '✅ Added!' : 'Add to Cart'}</button>
      </div>
    </div>
  );
}