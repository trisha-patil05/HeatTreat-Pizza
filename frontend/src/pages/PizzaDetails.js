import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { CRUST_PRICES, SIZE_PRICES, TOPPING_PRICE, makeItemId, pizzas } from '../data/pizzas';

const SIZES    = ['Small', 'Medium', 'Large'];
const CRUSTS   = ['Thin', 'Thick', 'Stuffed'];
const SAUCES   = ['Tomato', 'BBQ', 'White', 'Pesto'];
const TOPPINGS = ['Extra Cheese', 'Olives', 'Mushrooms', 'Jalapeños', 'Corn', 'Onions'];
const DRINKS   = ['None', 'Coke', 'Pepsi', 'Sprite', 'Water'];

export default function PizzaDetails() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const pizza = pizzas.find((p) => p.id === parseInt(id, 10));

  const [size,     setSize]     = useState('Medium');
  const [crust,    setCrust]    = useState('Thin');
  const [sauce,    setSauce]    = useState('Tomato');
  const [toppings, setToppings] = useState([]);
  const [drink,    setDrink]    = useState('None');
  const [added,    setAdded]    = useState(false);

  if (!pizza) return (
    <div className="pizza-details-page">
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <p style={{ color: '#888', marginBottom: '20px' }}>🍕 Pizza not found!</p>
        <button className="btn-primary" onClick={() => navigate('/home')}>Back to Menu</button>
      </div>
    </div>
  );

  const toggleTopping = (t) =>
    setToppings((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  // ✅ Toppings ka paisa ab total me judta hai
  const totalPrice =
    pizza.price + SIZE_PRICES[size] + CRUST_PRICES[crust] + toppings.length * TOPPING_PRICE;

  const handleAddToCart = () => {
    addToCart({
      id: makeItemId({ id: pizza.id, size, crust, sauce, toppings, drink }),
      name: pizza.name,
      price: totalPrice,
      image: pizza.image,
      size, crust, sauce, toppings, drink,
    });
    showToast(`${pizza.name} cart me add ho gaya 🍕`, 'success');
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const optionGroup = (label, options, selected, onPick, prices, multi = false) => (
    <div className="pizza-option-group">
      <span className="pizza-option-label">{label}</span>
      <div className="pizza-options">
        {options.map((o) => {
          const isSel = multi ? selected.includes(o) : selected === o;
          const extra = prices ? prices[o] : multi ? TOPPING_PRICE : 0;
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

  return (
    <div className="pizza-details-page">
      <div className="pizza-details-container">

        <div>
          <img src={pizza.image} alt={pizza.name} className="pizza-details-image" />
        </div>

        <div className="pizza-details-info">
          <h2>{pizza.name}</h2>
          <p style={{ color: '#bbb', fontSize: '14px', marginBottom: '16px', lineHeight: '1.6' }}>
            {pizza.desc}
          </p>
          <p className="pizza-details-price">₹{totalPrice}</p>
          <p style={{ color: '#888', fontSize: '12px', marginBottom: '20px' }}>
            Category: {pizza.category}
          </p>

          {optionGroup('Size', SIZES, size, setSize, SIZE_PRICES)}
          {optionGroup('Crust', CRUSTS, crust, setCrust, CRUST_PRICES)}
          {optionGroup('Sauce', SAUCES, sauce, setSauce)}
          {optionGroup('Extra Toppings', TOPPINGS, toppings, toggleTopping, null, true)}
          {optionGroup('Add a Drink', DRINKS, drink, setDrink)}

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
            <button className="btn-outline" onClick={() => navigate('/home')}>← Back to Menu</button>
            <button className="btn-primary" style={{ flex: 1 }} onClick={handleAddToCart}>
              {added ? '✅ Added to Cart!' : `🛒 Add to Cart — ₹${totalPrice}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}