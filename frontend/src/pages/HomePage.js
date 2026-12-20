import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BannerCarousel from '../components/BannerCarousel';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { hasCategory, makeItemId, pizzas } from '../data/pizzas';

function HomePage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [searchParams] = useSearchParams();
  const [search,    setSearch]    = useState(searchParams.get('q') || '');
  const [category,  setCategory]  = useState('All');
  const [sort,      setSort]      = useState('default');
  const [loadingId, setLoadingId] = useState(null);

  // Navbar search se aaya ?q=... URL ke saath sync rakho
  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  // Home se quick-add: default options (Small / Thin / Tomato) — PizzaDetails ke id format se match karta hai
  const handleAddToCart = (pizza) => {
    setLoadingId(pizza.id);
    const defaults = { size: 'Small', crust: 'Thin', sauce: 'Tomato', toppings: [], drink: 'None' };
    addToCart({
      id: makeItemId({ id: pizza.id, ...defaults }),
      name: pizza.name,
      price: pizza.price,
      image: pizza.image,
      ...defaults,
    });
    showToast(`${pizza.name} cart me add ho gaya 🍕`, 'success');
    setTimeout(() => setLoadingId(null), 300);
  };

  let filtered = pizzas.filter(
    (p) =>
      p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      hasCategory(p, category)
  );
  if (sort === 'low')  filtered = [...filtered].sort((a, b) => a.price - b.price);
  if (sort === 'high') filtered = [...filtered].sort((a, b) => b.price - a.price);

  return (
    <div className="home-container">
      <BannerCarousel />

      <div className="menu-heading-section">
        <h2>Explore Our Hottest Pizzas 🍕</h2>

        <div className="search-sort-row">
          <input
            type="text"
            placeholder="🔍 Search pizza..."
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Sort: Default</option>
            <option value="low">Price: Low → High</option>
            <option value="high">Price: High → Low</option>
          </select>
        </div>

        <div className="category-filters">
          {['All', 'Veg', 'Non-Veg', 'Spicy'].map((cat) => (
            <button
              key={cat}
              className={category === cat ? 'active-filter' : ''}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="no-results">
          <p>😕 No pizzas found{search && <> for "<strong>{search}</strong>"</>}</p>
          <button className="btn-primary" onClick={() => { setSearch(''); setCategory('All'); }}>
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="pizza-list">
          {filtered.map((pizza) => (
            <div key={pizza.id} className="pizza-card">
              <img
                src={pizza.image}
                alt={pizza.name}
                className="pizza-image"
                onError={(e) => {
                  // infinite loop se bachne ke liye onerror hata do
                  e.target.onerror = null;
                  e.target.src = '/pizzas/1.jpeg';
                }}
              />
              <h3>{pizza.name}</h3>
              <p>₹{pizza.price}</p>
              <div className="card-buttons">
                <button onClick={() => navigate(`/pizza/${pizza.id}`)}>View Details</button>
                <button onClick={() => handleAddToCart(pizza)} disabled={loadingId === pizza.id}>
                  {loadingId === pizza.id ? 'Adding...' : 'Add to Cart'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;