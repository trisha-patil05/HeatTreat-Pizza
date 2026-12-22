// Order Page, Summary (aur aage My Orders / Cart) me shared helpers

export const PAYMENT_METHODS = [
  { id: 'cash', label: '💵 Cash on Delivery', desc: 'Delivery par cash se pay karo' },
  { id: 'card', label: '💳 Card on Delivery', desc: 'Delivery partner card machine laayega' },
  { id: 'upi',  label: '📱 UPI on Delivery',  desc: 'Delivery par QR scan karke pay karo' },
];

export const paymentLabel = (id) =>
  PAYMENT_METHODS.find((p) => p.id === id)?.label || '💵 Cash on Delivery';

// "Medium · Thin · Tomato sauce · + Corn, Olives · Drink: Coke"
export const itemOptions = (item) => {
  const parts = [];
  if (item.size)  parts.push(item.size);
  if (item.crust) parts.push(item.crust);
  if (item.sauce) parts.push(`${item.sauce} sauce`);
  const toppings = item.toppings || [];
  if (toppings.length) parts.push(`+ ${toppings.join(', ')}`);
  if (item.drink && item.drink !== 'None') parts.push(`Drink: ${item.drink}`);
  return parts.join(' · ');
};

export const shortOrderId = (id) => String(id || '').slice(-6).toUpperCase();

// Indian mobile: +91 / 0 prefix hata ke 10 digit (6-9 se shuru) — backend ke same rule
export const normalizePhone = (value) => {
  let d = String(value || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0'))  d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};

// Purane orders (jinme subtotal/gst save nahi tha) ke liye bhi bill nikaal deta hai
export const getBill = (order) => {
  const itemsSub = (order.cartItems || []).reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
  const subtotal = order.subtotal || itemsSub;
  const discount = order.discount || 0;
  const deliveryFee = order.deliveryFee || 0;
  const total    = order.totalAmount ?? subtotal - discount + deliveryFee;
  const gst      = order.gst || Math.max(0, total - (subtotal - discount) - deliveryFee);
  return { subtotal, discount, gst, deliveryFee, total };
};