import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton';
import PizzaReviews from '../components/PizzaReviews';
import StarRating from '../components/StarRating';
import { useCart } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { useToast } from '../context/ToastContext';
import {
  CRUST_PRICES, DRINK_PRICES, MAX_QTY, SIZE_PRICES, TOPPING_PRICE,
  getTags, makeItemId, pizzas,
} from '../data/pizzas';

const SIZES    = ['Small', 'Medium', 'Large'];
const CRUSTS   = ['Thin', 'Thick', 'Stuffed'];
const SAUCES   = ['Tomato', 'BBQ', 'White', 'Pesto'];
const TOPPINGS = ['Extra Cheese', 'Olives', 'Mushrooms', 'Jalapeños', 'Corn', 'Onions'];
const DRINKS   = ['None', 'Coke', 'Pepsi', 'Sprite', 'Water'];

const imgFallback = (e) => { e.target.onerror = null; e.target.src = '/pizzas/1.jpeg'; };

// Route badalne par (related pizza click) state reset ho — isliye key={id}
export default function PizzaDetails() {
  const { id } = useParams();
  return <PizzaDetailsInner key={id} id={id} />;
}

function PizzaDetailsInner({ id }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isUnavailable, ratingOf, refreshMenuInfo } = useMenu();

  const pizza = pizzas.find((p) => p.id === parseInt(id, 10));

  const [size,     setSize]     = useState('Medium');
  const [crust,    setCrust]    = useState('Thin');
  const [sauce,    setSauce]    = useState('Tomato');
  const [toppings, setToppings] = useState([]);
  const [drink,    setDrink]    = useState('None');
  const [qty,      setQty]      = useState(1);
  const [added,    setAdded]    = useState(false);

  useEffect(() => {
    // "My Orders" se "Rate" dabane par seedha reviews section par
    if (window.location.hash === '#reviews') {
      const t = setTimeout(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }), 400);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0 });
    return undefined;
  }, []);

  // Related: same diet (veg / non-veg) + zyada shared tags wale pehle
  const related = useMemo(() => {
    if (!pizza) return [];
    const mine = getTags(pizza);
    const myDiet = mine.includes('non-veg') ? 'non-veg' : 'veg';
    return pizzas
      .filter((p) => p.id !== pizza.id)
      .map((p) => {
        const tags = getTags(p);
        const diet = tags.includes('non-veg') ? 'non-veg' : 'veg';
        const shared = tags.filter((t) => mine.includes(t)).length;
        return { p, score: (diet === myDiet ? 10 : 0) + shared, gap: Math.abs(p.price - pizza.price) };
      })
      .sort((a, b) => b.score - a.score || a.gap - b.gap)
      .slice(0, 4)
      .map((x) => x.p);
  }, [pizza]);

  if (!pizza) return (
    <div className="pizza-details-page">
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <p style={{ color: '#888', marginBottom: '20px' }}>🍕 Pizza not found!</p>
        <button className="btn-primary" onClick={() => navigate('/home')}>Back to Menu</button>
      </div>
    </div>
  );

  const tags    = getTags(pizza);
  const soldOut = isUnavailable(pizza.id);
  const rating  = ratingOf(pizza.id);
  const isVeg   = tags.includes('veg');
  const isSpicy = tags.includes('spicy');

  const toggleTopping = (t) =>
    setToppings((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  // ── Price breakdown ──
  const sizeCost    = SIZE_PRICES[size];
  const crustCost   = CRUST_PRICES[crust];
  const toppingCost = toppings.length * TOPPING_PRICE;
  const drinkCost   = DRINK_PRICES[drink];
  const unitPrice   = pizza.price + sizeCost + crustCost + toppingCost + drinkCost;
  const totalPrice  = unitPrice * qty;

  const handleAddToCart = () => {
    if (soldOut) return;
    const item = {
      id: makeItemId({ id: pizza.id, size, crust, sauce, toppings, drink }),
      name: pizza.name,
      price: unitPrice,
      image: pizza.image,
      size, crust, sauce, toppings, drink,
    };
    for (let i = 0; i < qty; i += 1) addToCart(item);
    showToast(`${qty} × ${pizza.name} cart me add ho gaya 🍕`, 'success');
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const optionGroup = (label, options, selected, onPick, priceFor, multi = false) => (
    <div className="pizza-option-group">
      <span className="pizza-option-label">{label}</span>
      <div className="pizza-options">
        {options.map((o) => {
          const isSel = multi ? selected.includes(o) : selected === o;
          const extra = priceFor ? priceFor(o) : 0;
          return (
            <button
              key={o}
              className={`pizza-option-btn ${isSel ? 'selected' : ''}`}
              onClick={() => onPick(o)}
            >
              {o} {extra > 0 ? `+₹${extra}` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );

  const Row = ({ label, amount, muted }) => (
    <div className={`pd-row${muted ? ' muted' : ''}`}>
      <span>{label}</span>
      <span>{amount > 0 ? `₹${amount}` : 'Included'}</span>
    </div>
  );

  return (
    <div className="pizza-details-page">
      <div className="pizza-details-container">

        {/* Image */}
        <div className="pd-image-wrap">
          <img src={pizza.image} alt={pizza.name} className="pizza-details-image" onError={imgFallback} />
          <span className={`hm-diet ${isVeg ? 'veg' : 'nonveg'}`} title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}><i /></span>
          {isSpicy && <span className="hm-spicy">🌶️ Spicy</span>}
        </div>

        {/* Info */}
        <div className="pizza-details-info">
          <div className="pd-title-row">
            <h2>{pizza.name}</h2>
            <FavoriteButton pizzaId={pizza.id} className="in-title" />
          </div>
          {rating ? (
            <button
              type="button"
              className="pd-rating"
              onClick={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <StarRating value={rating.avg} size={15} /> <strong>{rating.avg.toFixed(1)}</strong>
              <small>({rating.count} {rating.count === 1 ? 'review' : 'reviews'})</small>
            </button>
          ) : (
            <p className="pd-rating none">Abhi koi review nahi</p>
          )}
          {soldOut && <div className="pd-soldout" role="alert">🚫 Ye pizza abhi available nahi hai. Thodi der baad dobara dekho!</div>}
          <p className="pd-desc">{pizza.desc}</p>
          <div className="pd-tags">
            {pizza.category.split(',').map((c) => <span key={c.trim()}>{c.trim()}</span>)}
          </div>

          <p className="pizza-details-price">
            ₹{unitPrice} <small>per pizza</small>
          </p>

          {optionGroup('Size', SIZES, size, setSize, (s) => SIZE_PRICES[s])}
          {optionGroup('Crust', CRUSTS, crust, setCrust, (c) => CRUST_PRICES[c])}
          {optionGroup('Sauce', SAUCES, sauce, setSauce)}
          {optionGroup('Extra Toppings', TOPPINGS, toppings, toggleTopping, () => TOPPING_PRICE, true)}
          {optionGroup('Add a Drink', DRINKS, drink, setDrink, (d) => DRINK_PRICES[d])}

          {/* Price breakdown */}
          <div className="pd-breakdown">
            <h4>Price Breakdown</h4>
            <div className="pd-row"><span>{pizza.name} (base)</span><span>₹{pizza.price}</span></div>
            <Row label={`Size · ${size}`}   amount={sizeCost} muted={sizeCost === 0} />
            <Row label={`Crust · ${crust}`} amount={crustCost} muted={crustCost === 0} />
            {toppings.length > 0 && (
              <div className="pd-row"><span>Toppings ({toppings.length} × ₹{TOPPING_PRICE})</span><span>₹{toppingCost}</span></div>
            )}
            {drink !== 'None' && <div className="pd-row"><span>Drink · {drink}</span><span>₹{drinkCost}</span></div>}
            <div className="pd-row sum"><span>Per pizza</span><span>₹{unitPrice}</span></div>
            {qty > 1 && <div className="pd-row"><span>Quantity</span><span>× {qty}</span></div>}
          </div>

          {/* Qty + Add */}
          <div className="pd-actions">
            <div className="quantity-box pd-qty" aria-label="Quantity">
              <button className="qty-btn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span className="qty-count">{qty}</span>
              <button className="qty-btn" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="Increase quantity" disabled={qty >= MAX_QTY}>+</button>
            </div>
            <button className="btn-primary pd-add" onClick={handleAddToCart} disabled={soldOut}>
              {soldOut ? '🚫 Out of stock' : added ? '✅ Added to Cart!' : `🛒 Add to Cart — ₹${totalPrice}`}
            </button>
          </div>

          <div className="pd-links">
            <button className="pd-link" onClick={() => navigate('/home')}>← Back to Menu</button>
            {added && <Link to="/cart" className="pd-link orange">View Cart →</Link>}
          </div>
        </div>
      </div>

      {/* Ratings & Reviews */}
      <PizzaReviews pizzaId={pizza.id} onChanged={refreshMenuInfo} />

      {/* Related pizzas */}
      {related.length > 0 && (
        <section className="pd-related">
          <h3>You may also like</h3>
          <div className="pd-related-grid">
            {related.map((p) => {
              const veg = getTags(p).includes('veg');
              return (
                <button key={p.id} className="pd-related-card" onClick={() => navigate(`/pizza/${p.id}`)}>
                  <div className="pd-related-img">
                    <img src={p.image} alt={p.name} loading="lazy" onError={imgFallback} />
                    <span className={`hm-diet ${veg ? 'veg' : 'nonveg'}`}><i /></span>
                  </div>
                  <strong>{p.name}</strong>
                  <span>₹{p.price}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}