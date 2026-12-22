// ── Server-side price list ──
// Frontend ke src/data/pizzas.js se SAME rakhna (id + price). Price badalna ho to dono jagah badlo
// (baad me frontend ko GET /api/pizzas se data lene par ye duplicate khatam ho jaayega).

const MENU = {
  1:  { name: "Margherita",             price: 200 },
  2:  { name: "Pepperoni",              price: 250 },
  3:  { name: "Veggie Delight",         price: 230 },
  4:  { name: "BBQ Chicken",            price: 270 },
  5:  { name: "Paneer Tikka",           price: 260 },
  6:  { name: "Hawaiian",               price: 240 },
  7:  { name: "Four Cheese",            price: 280 },
  8:  { name: "Mexican Green Wave",     price: 250 },
  9:  { name: "Seafood Supreme",        price: 300 },
  10: { name: "Mushroom and Truffle",   price: 320 },
  11: { name: "Buffalo Chicken",        price: 290 },
  12: { name: "Pesto Chicken",          price: 280 },
  13: { name: "Smoked Salmon",          price: 350 },
  14: { name: "Cheese and Spinach",     price: 230 },
  15: { name: "Tandoori Chicken",       price: 270 },
  16: { name: "Meat Lovers",            price: 330 },
  17: { name: "Salami",                 price: 260 },
  18: { name: "Bianca",                 price: 250 },
  19: { name: "Caprese",                price: 220 },
  20: { name: "Prosciutto and Arugula", price: 290 },
  21: { name: "Eggplant Parmesan",      price: 260 },
  22: { name: "Cheeseburger Pizza",     price: 280 },
  23: { name: "Breakfast Pizza",        price: 300 },
  24: { name: "Carbonara",              price: 310 },
  25: { name: "Peking Duck",            price: 350 },
  26: { name: "Zaatar",                 price: 220 },
  27: { name: "Vegan Delight",          price: 240 },
  28: { name: "Spinach and Artichoke",  price: 270 },
};

const SIZE_PRICES          = { Small: 0, Medium: 30, Large: 60 };
const CRUST_PRICES         = { Thin: 0, "Thick": 20, "Stuffed": 50 };               // PizzaDetails / Home
const CUSTOM_CRUST_PRICES  = { "Thin Crust": 0, "Thick Crust": 20, "Stuffed Crust": 50 }; // PizzaCart (Build Your Own)
const CUSTOM_BASE_PRICE    = 250;
const TOPPING_PRICE        = 20;
const ALLOWED_TOPPINGS     = ["Extra Cheese", "Olives", "Mushrooms", "Jalapeños", "Corn", "Onions", "Bell Peppers"];
const PROMO_CODES          = { HEAT10: 10, PIZZA20: 20 };
const GST_RATE             = 0.18;
const DELIVERY_FEE         = 40;     // frontend src/data/pizzas.js ke same
const FREE_DELIVERY_ABOVE  = 499;
const DRINK_PRICES         = { None: 0, Coke: 40, Pepsi: 40, Sprite: 40, Water: 20, Lemonade: 50 };
const hasKey = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const MAX_QTY              = 20;
const MAX_LINES            = 30;

const bad = (message) => Object.assign(new Error(message), { status: 400 });
const clean = (v, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function priceItem(raw) {
  if (!raw || typeof raw !== "object") throw bad("Cart item invalid hai");

  const quantity = Number(raw.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY)
    throw bad(`Quantity 1 se ${MAX_QTY} ke beech honi chahiye`);

  const id = clean(String(raw.id ?? ""), 120);
  const isCustom = id.startsWith("custom-");

  const size = raw.size || "Small";
  if (!hasKey(SIZE_PRICES, size)) throw bad("Invalid pizza size");

  const toppings = Array.isArray(raw.toppings) ? [...new Set(raw.toppings.map(String))] : [];
  if (toppings.length > ALLOWED_TOPPINGS.length || toppings.some((t) => !ALLOWED_TOPPINGS.includes(t)))
    throw bad("Invalid topping");

  let name, base, crustTable, crust;
  if (isCustom) {
    crustTable = CUSTOM_CRUST_PRICES;
    crust = raw.crust || "Thin Crust";
    base = CUSTOM_BASE_PRICE;
    name = `Custom Pizza (${size})`;
  } else {
    const pizzaId = parseInt(id.split("-")[0], 10);
    const pizza = MENU[pizzaId];
    if (!pizza) throw bad("Menu me ye pizza nahi hai");
    crustTable = CRUST_PRICES;
    crust = raw.crust || "Thin";
    base = pizza.price;
    name = pizza.name;
  }
  if (!hasKey(crustTable, crust)) throw bad("Invalid crust");

  const drink = raw.drink || "None";
  if (!hasKey(DRINK_PRICES, drink)) throw bad("Invalid drink");

  const price =
    base + SIZE_PRICES[size] + crustTable[crust] + toppings.length * TOPPING_PRICE + DRINK_PRICES[drink];

  return {
    id,
    name,
    image: clean(raw.image, 300),
    size,
    crust,
    sauce: clean(raw.sauce),
    toppings,
    drink,
    price,        // ← server ka calculate kiya hua price (client ka price ignore)
    quantity,
  };
}

function calculateBill(rawItems, promoCode) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw bad("Cart empty hai!");
  if (rawItems.length > MAX_LINES) throw bad("Cart me bahut zyada items hain");

  const items    = rawItems.map(priceItem);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  let discountPercent = 0;
  let appliedPromo = null;
  const code = String(promoCode || "").trim().toUpperCase();
  if (code) {
    if (!PROMO_CODES[code]) throw bad("Invalid promo code");
    discountPercent = PROMO_CODES[code];
    appliedPromo = code;
  }

  const discount = Math.round((subtotal * discountPercent) / 100);
  const gst      = Math.round((subtotal - discount) * GST_RATE);
  const deliveryFee = DELIVERY_FEE === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;

  return {
    items, subtotal, discount, discountPercent,
    promoCode: appliedPromo, gst, deliveryFee,
    grand: subtotal - discount + gst + deliveryFee,
  };
}

module.exports = { MENU, PROMO_CODES, GST_RATE, DELIVERY_FEE, FREE_DELIVERY_ABOVE, DRINK_PRICES, calculateBill };