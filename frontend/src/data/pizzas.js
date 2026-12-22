// ── Single source of truth: HomePage + PizzaDetails dono yahi se data lete hain ──

export const SIZE_PRICES   = { Small: 0, Medium: 30, Large: 60 };
export const CRUST_PRICES  = { Thin: 0, Thick: 20, Stuffed: 50 };
export const TOPPING_PRICE = 20;
export const PROMO_CODES   = { HEAT10: 10, PIZZA20: 20 };
export const GST_RATE      = 0.18;

// Cart item ka unique id — size/crust/sauce/toppings/drink sab mile ho tabhi merge hoga
export const makeItemId = ({ id, size, crust, sauce, toppings = [], drink }) =>
  `${id}-${size}-${crust}-${sauce}-${[...toppings].sort().join('+')}-${drink}`;

// "Veg, Spicy" -> ['veg','spicy']  (taaki 'veg' filter me 'non-veg' na aaye)
export const getTags = (pizza) =>
  pizza.category.split(',').map((t) => t.trim().toLowerCase());

export const hasCategory = (pizza, cat) =>
  cat === 'All' || getTags(pizza).includes(cat.toLowerCase());

export const pizzas = [
  { id: 1,  name: 'Margherita',             price: 200, category: 'Veg',            image: '/pizzas/1.jpeg',     desc: 'Classic tomato sauce with fresh mozzarella and basil leaves.' },
  { id: 2,  name: 'Pepperoni',              price: 250, category: 'Non-Veg',        image: 'https://upload.wikimedia.org/wikipedia/commons/d/d1/Pepperoni_pizza.jpg', desc: 'Loaded with spicy pepperoni slices and melted mozzarella.' },
  { id: 3,  name: 'Veggie Delight',         price: 230, category: 'Veg',            image: 'https://upload.wikimedia.org/wikipedia/commons/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg', desc: 'Fresh bell peppers, mushrooms, olives and onions.' },
  { id: 4,  name: 'BBQ Chicken',            price: 270, category: 'Non-Veg',        image: '/pizzas/2.jpg',      desc: 'Smoky BBQ chicken with caramelized onions and cheddar.' },
  { id: 5,  name: 'Paneer Tikka',           price: 260, category: 'Veg, Spicy',     image: '/pizzas/5.jpeg',     desc: 'Tandoori paneer with bell peppers and mint chutney base.' },
  { id: 6,  name: 'Hawaiian',               price: 240, category: 'Non-Veg',        image: '/pizzas/6.jpeg',     desc: 'Ham and pineapple with creamy mozzarella.' },
  { id: 7,  name: 'Four Cheese',            price: 280, category: 'Veg',            image: '/pizzas/7.jpeg',     desc: 'Mozzarella, cheddar, parmesan and gouda — cheese lovers dream.' },
  { id: 8,  name: 'Mexican Green Wave',     price: 250, category: 'Veg, Spicy',     image: '/pizzas/8.jpeg',     desc: 'Jalapenos, corn, black beans and salsa on herb base.' },
  { id: 9,  name: 'Seafood Supreme',        price: 300, category: 'Non-Veg',        image: '/pizzas/9.jpg',      desc: 'Shrimp, squid and fish with garlic butter sauce.' },
  { id: 10, name: 'Mushroom and Truffle',   price: 320, category: 'Veg',            image: '/pizzas/10.jpeg',    desc: 'Wild mushrooms with truffle oil and parmesan.' },
  { id: 11, name: 'Buffalo Chicken',        price: 290, category: 'Non-Veg, Spicy', image: '/pizzas/11(1).jpeg', desc: 'Spicy buffalo chicken with blue cheese drizzle.' },
  { id: 12, name: 'Pesto Chicken',          price: 280, category: 'Non-Veg',        image: '/pizzas/12.jpeg',    desc: 'Grilled chicken on basil pesto with sun-dried tomatoes.' },
  { id: 13, name: 'Smoked Salmon',          price: 350, category: 'Non-Veg',        image: '/pizzas/13.jpeg',    desc: 'Norwegian smoked salmon with cream cheese and capers.' },
  { id: 14, name: 'Cheese and Spinach',     price: 230, category: 'Veg',            image: '/pizzas/14.jpeg',    desc: 'Fresh spinach with ricotta and mozzarella blend.' },
  { id: 15, name: 'Tandoori Chicken',       price: 270, category: 'Non-Veg, Spicy', image: '/pizzas/15.jpeg',    desc: 'Marinated tandoori chicken with onions and green chutney.' },
  { id: 16, name: 'Meat Lovers',            price: 330, category: 'Non-Veg',        image: '/pizzas/16.jpg',     desc: 'Pepperoni, sausage, bacon and ground beef.' },
  { id: 17, name: 'Salami',                 price: 260, category: 'Non-Veg',        image: '/pizzas/17.jpeg',    desc: 'Italian salami with olives and roasted peppers.' },
  { id: 18, name: 'Bianca',                 price: 250, category: 'Veg',            image: '/pizzas/18.jpeg',    desc: 'White pizza with garlic oil, ricotta and fresh herbs.' },
  { id: 19, name: 'Caprese',                price: 220, category: 'Veg',            image: '/pizzas/19.jpeg',    desc: 'Fresh tomatoes, mozzarella and basil drizzled with olive oil.' },
  { id: 20, name: 'Prosciutto and Arugula', price: 290, category: 'Non-Veg',        image: '/pizzas/20.jpeg',    desc: 'Thin-sliced prosciutto with peppery arugula and parmesan.' },
  { id: 21, name: 'Eggplant Parmesan',      price: 260, category: 'Veg',            image: '/pizzas/21.jpeg',    desc: 'Breaded eggplant with marinara and melted mozzarella.' },
  { id: 22, name: 'Cheeseburger Pizza',     price: 280, category: 'Non-Veg',        image: '/pizzas/22.jpeg',    desc: 'Ground beef, pickles, mustard and cheddar on ketchup base.' },
  { id: 23, name: 'Breakfast Pizza',        price: 300, category: 'Non-Veg',        image: '/pizzas/23.jpeg',    desc: 'Eggs, bacon, sausage and cheese on cream base.' },
  { id: 24, name: 'Carbonara',              price: 310, category: 'Non-Veg',        image: '/pizzas/24.jpeg',    desc: 'Creamy carbonara sauce with pancetta and black pepper.' },
  { id: 25, name: 'Peking Duck',            price: 350, category: 'Non-Veg',        image: '/pizzas/25.jpeg',    desc: 'Shredded Peking duck with hoisin sauce and spring onions.' },
  { id: 26, name: 'Zaatar',                 price: 220, category: 'Veg',            image: '/pizzas/26.jpeg',    desc: 'Middle Eastern zaatar spice blend with olive oil and cheese.' },
  { id: 27, name: 'Vegan Delight',          price: 240, category: 'Veg',            image: '/pizzas/27.jpeg',    desc: 'Plant-based toppings with vegan cheese on herb base.' },
  { id: 28, name: 'Spinach and Artichoke',  price: 270, category: 'Veg',            image: '/pizzas/28.jpg',     desc: 'Creamy spinach artichoke dip spread with melted cheese.' },
];

// ── Delivery fee (backend/data/menu.js ke SAME rakhna) ──
// Fee hatani ho to DELIVERY_FEE = 0 kar do (free-delivery bar apne aap chhup jaayega)
export const DELIVERY_FEE        = 40;
export const FREE_DELIVERY_ABOVE = 499;
export const calcDeliveryFee = (subtotal) =>
  DELIVERY_FEE === 0 || subtotal <= 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;

// ── Drinks (ab paid hain) ──
export const DRINK_PRICES = { None: 0, Coke: 40, Pepsi: 40, Sprite: 40, Water: 20, Lemonade: 50 };

export const MAX_QTY = 20;

// ── Build Your Own pizza ──
export const CUSTOM_BASE_PRICE   = 250;
export const CUSTOM_CRUST_PRICES = { 'Thin Crust': 0, 'Thick Crust': 20, 'Stuffed Crust': 50 };
export const CUSTOM_TOPPINGS     = ['Extra Cheese', 'Mushrooms', 'Olives', 'Jalapeños', 'Corn', 'Onions', 'Bell Peppers'];

// Custom pizza ki photo (chhota SVG — backend image field 300 char tak hi rakhta hai)
export const CUSTOM_PIZZA_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='%231a1a1a'/><text x='32' y='46' font-size='40' text-anchor='middle'>🍕</text></svg>";