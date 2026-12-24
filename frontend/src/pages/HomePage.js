import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BannerCarousel from '../components/BannerCarousel';
import FavoriteButton from '../components/FavoriteButton';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { useToast } from '../context/ToastContext';
import { getTags, hasCategory, makeItemId, pizzas } from '../data/pizzas';

const CATEGORIES = [
  { key: 'All',     label: 'All',     icon: '🍽️' },
  { key: 'Veg',     label: 'Veg',     icon: '🥬' },
  { key: 'Non-Veg', label: 'Non-Veg', icon: '🍗' },
  { key: 'Spicy',   label: 'Spicy',   icon: '🌶️' },
  { key: 'Saved',   label: 'Saved',   icon: '❤️' },
];

// Home se quick-add ke default options (PizzaDetails ke id format se match karte hain)
const DEFAULT_OPTIONS = { size: 'Small', crust: 'Thin', sauce: 'Tomato', toppings: [], drink: 'None' };

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 5)  return 'Late night craving';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Late night craving';
};

function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { cartItems, addToCart, increaseQuantity, decreaseQuantity } = useCart();
  const { showToast } = useToast();
  const { favorites, isUnavailable, ratingOf } = useMenu();

  const [search,   setSearch]   = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState('All');
  const [sort,     setSort]     = useState('default');

  // Navbar search se aaya ?q=... URL ke saath sync rakho
  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  const firstName = (user?.name || user?.username || '').split(' ')[0];

  // Cart me kis pizza (default options) ki kitni quantity hai
  const qtyById = useMemo(() => {
    const map = {};
    (cartItems || []).forEach((i) => { map[i.id] = i.quantity; });
    return map;
  }, [cartItems]);

  const idFor = (pizza) => makeItemId({ id: pizza.id, ...DEFAULT_OPTIONS });

  const handleAdd = (pizza) => {
    addToCart({
      id: idFor(pizza),
      name: pizza.name,
      price: pizza.price,
      image: pizza.image,
      ...DEFAULT_OPTIONS,
    });
    showToast(`${pizza.name} cart me add ho gaya 🍕`, 'success');
  };

  const inCategory = useMemo(
    () => (pizza, key) => (key === 'Saved' ? favorites.includes(pizza.id) : hasCategory(pizza, key)),
    [favorites]
  );

  const counts = useMemo(() => {
    const c = {};
    CATEGORIES.forEach((cat) => { c[cat.key] = pizzas.filter((p) => inCategory(p, cat.key)).length; });
    return c;
  }, [inCategory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = pizzas.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)) &&
        inCategory(p, category)
    );
    if (sort === 'low')  list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [search, category, sort, inCategory]);

  const hasFilters = search.trim() !== '' || category !== 'All' || sort !== 'default';
  const resetFilters = () => { setSearch(''); setCategory('All'); setSort('default'); navigate('/home', { replace: true }); };

  const cartCount = (cartItems || []).reduce((s, i) => s + (i.quantity || 1), 0);

  return (
    <div className="home-container">

      {/* ── Greeting ── */}
      <section className="hm-welcome">
        <div>
          <h1>{getGreeting()}{firstName ? `, ${firstName}` : ''} 👋</h1>
          <p>Aaj kya khane ka mann hai? Garma-garam pizza, 30–45 minute me aapke darwaze par.</p>
        </div>
        <div className="hm-welcome-badges">
          <span>🛵 Fast Delivery</span>
          <span>🔥 Fresh &amp; Hot</span>
          <span>🏷️ Use HEAT10</span>
        </div>
      </section>

      <div className="hm-banner"><BannerCarousel /></div>

      {/* ── Sticky filter bar ── */}
      <section className="hm-toolbar">
        <div className="hm-toolbar-inner">
          <div className="hm-chips" role="tablist" aria-label="Pizza category">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                role="tab"
                aria-selected={category === cat.key}
                className={`hm-chip${category === cat.key ? ' active' : ''}`}
                onClick={() => setCategory(cat.key)}
              >
                <span>{cat.icon}</span>
                {cat.label}
                <em>{counts[cat.key]}</em>
              </button>
            ))}
          </div>

          <div className="hm-controls">
            <div className="hm-search">
              <span>🔍</span>
              <input
                type="text"
                placeholder="Search pizza..."
                aria-label="Search pizza"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && <button aria-label="Clear search" onClick={() => setSearch('')}>✕</button>}
            </div>
            <select className="hm-sort" aria-label="Sort pizzas" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="default">Sort: Recommended</option>
              <option value="low">Price: Low → High</option>
              <option value="high">Price: High → Low</option>
              <option value="name">Name: A → Z</option>
            </select>
          </div>
        </div>
      </section>

      {/* ── Results ── */}
      <section className="hm-results">
        <div className="hm-results-head">
          <h2>
            {category === 'All' ? 'All Pizzas' : category === 'Saved' ? 'Your Favourites' : `${category} Pizzas`}
            <small>{filtered.length} {filtered.length === 1 ? 'item' : 'items'}</small>
          </h2>
          {hasFilters && <button className="hm-reset" onClick={resetFilters}>Reset filters</button>}
        </div>

        {filtered.length === 0 ? (
          <div className="hm-empty">
            <div className="hm-empty-icon">{category === 'Saved' ? '🤍' : '🍕'}</div>
            <h3>{category === 'Saved' && !search.trim() ? 'Abhi koi favourite nahi' : 'Koi pizza nahi mila'}</h3>
            <p>
              {category === 'Saved' && !search.trim()
                ? 'Kisi bhi pizza ke 🤍 par tap karo, wo yahan save ho jaayega.'
                : search.trim()
                  ? <>“<strong>{search.trim()}</strong>” se milta-julta kuch nahi hai. Spelling check karo ya filter hatao.</>
                  : 'Is category me abhi koi pizza nahi hai.'}
            </p>
            <button className="btn-primary" onClick={resetFilters}>{category === 'Saved' ? 'Poora menu dekho' : 'Clear Filters'}</button>
          </div>
        ) : (
          <div className="hm-grid">
            {filtered.map((pizza) => {
              const tags    = getTags(pizza);
              const isVeg   = tags.includes('veg');
              const isSpicy = tags.includes('spicy');
              const qty     = qtyById[idFor(pizza)] || 0;
              const soldOut = isUnavailable(pizza.id);
              const rating  = ratingOf(pizza.id);

              return (
                <article key={pizza.id} className={`hm-card${soldOut ? ' soldout' : ''}`}>
                  <div className="hm-card-img" onClick={() => navigate(`/pizza/${pizza.id}`)}>
                    <img
                      src={pizza.image}
                      alt={pizza.name}
                      loading="lazy"
                      onError={(e) => { e.target.onerror = null; e.target.src = '/pizzas/1.jpeg'; }}
                    />
                    <span className={`hm-diet ${isVeg ? 'veg' : 'nonveg'}`} title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}>
                      <i />
                    </span>
                    {isSpicy && <span className="hm-spicy">🌶️ Spicy</span>}
                    {soldOut && <span className="hm-soldout-badge">Out of stock</span>}
                    <FavoriteButton pizzaId={pizza.id} className="on-card" />
                  </div>

                  <div className="hm-card-body">
                    <h3 title={pizza.name}>{pizza.name}</h3>
                    {rating ? (
                      <p className="hm-rating"><span>★</span> {rating.avg.toFixed(1)} <small>({rating.count})</small></p>
                    ) : (
                      <p className="hm-rating none">New</p>
                    )}
                    <p className="hm-desc">{pizza.desc}</p>

                    <div className="hm-card-foot">
                      <div className="hm-price">
                        <small>Starts at</small>
                        <strong>₹{pizza.price}</strong>
                      </div>

                      {soldOut ? (
                        <button className="hm-add" disabled>SOLD OUT</button>
                      ) : qty > 0 ? (
                        <div className="hm-stepper" aria-label={`${pizza.name} quantity`}>
                          <button aria-label="Decrease" onClick={() => decreaseQuantity(idFor(pizza))}>−</button>
                          <span>{qty}</span>
                          <button aria-label="Increase" onClick={() => increaseQuantity(idFor(pizza))}>+</button>
                        </div>
                      ) : (
                        <button className="hm-add" onClick={() => handleAdd(pizza)}>ADD +</button>
                      )}
                    </div>

                    {!soldOut && (
                      <button className="hm-custom" onClick={() => navigate(`/pizza/${pizza.id}`)}>
                        ✨ Customize size, crust &amp; toppings
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Floating cart bar (Swiggy style) ── */}
      {cartCount > 0 && (
        <button className="hm-cartbar" onClick={() => navigate('/cart')}>
          <span>🛒 {cartCount} {cartCount === 1 ? 'item' : 'items'} in cart</span>
          <strong>View Cart →</strong>
        </button>
      )}
    </div>
  );
}

export default HomePage;