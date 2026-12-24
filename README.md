![React](https://img.shields.io/badge/Frontend-React-blue)
![Node](https://img.shields.io/badge/Backend-Node.js-green)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-brightgreen)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)
![Nodemailer](https://img.shields.io/badge/Email-Nodemailer-red)
![Vercel](https://img.shields.io/badge/Frontend%20Hosting-Vercel-black)
![Render](https://img.shields.io/badge/Backend%20Hosting-Render-purple)
![Status](https://img.shields.io/badge/Status-Live-success)

# 🍕 HeatTreat Pizza

> A full-stack food ordering web application built with the MERN stack — menu, customisation, cart, checkout, live order tracking, reviews, and a complete admin panel.

🌐 **Live Demo:** [https://heat-treat-pizza.vercel.app](https://heat-treat-pizza.vercel.app)
🔧 **Backend API:** [https://heattreat-backend.onrender.com](https://heattreat-backend.onrender.com)
❤️ **Health check:** [/api/health](https://heattreat-backend.onrender.com/api/health)

> ⏳ The backend runs on Render's free plan and sleeps when idle — the very first request can take 30–60 seconds.

---

## 📸 Preview

> Landing → Login → Menu → Customise → Cart → Checkout → Receipt → Track → Review → Admin Panel

<!-- Screenshots yahan add karo (docs/screenshots/ folder me rakho):
| Landing | Menu | Cart | Checkout |
|---|---|---|---|
| ![](docs/screenshots/landing.png) | ![](docs/screenshots/menu.png) | ![](docs/screenshots/cart.png) | ![](docs/screenshots/checkout.png) |
| Receipt | My Orders | Admin Dashboard | Admin Inbox |
| ![](docs/screenshots/receipt.png) | ![](docs/screenshots/orders.png) | ![](docs/screenshots/admin.png) | ![](docs/screenshots/inbox.png) |
-->

---

## 🚀 Features

### 🔐 Authentication & Security
- JWT-based Login & Registration with validation that matches on frontend and backend
- Show / hide password, confirm-password and a password strength indicator
- Role-based access control — **Admin vs User**
- Protected routes — after login the user returns to the page they were trying to open
- Forgot Password with a 6-digit **OTP via email** (10 min expiry, max 5 wrong attempts, 30 s resend timer)
- Rate limiting on every sensitive endpoint, CORS allow-list, input validation, honeypot spam protection
- Logout clears the cart

### 🍕 Menu & Customisation
- **28 pizzas** with search, filter (Veg / Non-Veg / Spicy / ❤️ Saved) and sort
- Veg / Non-Veg indicator (green / red dot) and 🌶️ Spicy badge
- **Favourites** — tap the heart on any pizza, saved to your account
- **Ratings & Reviews** — star rating on every card, rating breakdown, written reviews; only customers with a *Delivered* order of that pizza can review (✅ verified order)
- **Out of stock** badge — admin can switch a pizza off; it can't be added or ordered
- Pizza details page: size, crust, sauce, toppings, drink, quantity, **live price breakdown** and "You may also like"
- **Build Your Own Pizza** — fully custom, responsive, with a sticky *Add to Cart* bar on mobile
- Global navbar search with live suggestions and keyboard navigation

### 🛒 Cart & Checkout
- Quantity controls, **Remove with Undo**, Clear cart
- Promo codes as tap-able chips — `HEAT10` (10 %) and `PIZZA20` (20 %)
- **Free-delivery progress bar** (free above ₹499, otherwise ₹40)
- Checkout with **phone number**, structured address (flat, area, landmark, city, pincode), saved default address and delivery instructions
- Payment on delivery: Cash / Card / UPI
- **Prices are calculated on the server** — the browser can't tamper with totals

### 📦 Orders & Tracking
- Receipt page loaded from the server by order ID (works after refresh and on any device)
- **Live status tracker** — Placed → Preparing → Out for Delivery → Delivered, auto-refreshes every 30 s with an ETA countdown and an alert when the status changes
- **PDF invoice download**, print / save as PDF, WhatsApp share
- My Orders with filters (All / Active / Delivered / Cancelled), item details, **Reorder** (uses today's prices, skips out-of-stock items), **Cancel** (only while *Placed*), ⭐ Rate button, invoice
- Profile page — update details and change password

### 📧 Email Notifications
- Order confirmation (HTML template)
- Automatic status-update email when the admin changes an order status
- OTP email for password reset
- Admin notification for every new Contact message (Reply-To = customer)

### 📬 Contact & Newsletter
- Contact form saved to MongoDB (validation + honeypot + rate limit)
- Newsletter subscription saved to MongoDB (duplicates handled quietly)

### 🧑‍💼 Admin Panel
- 📊 **Overview** — revenue, orders, active orders, users, *last 7 days* chart, top-selling pizzas, status & payment breakdown, recent orders, "new orders waiting" alert
- 🍕 **Pizzas** — full menu with an **Available / Out-of-stock switch**
- 📦 **Orders** — search by ID / user / phone, status filters, full details (address, phone, instructions, items, bill), status update (customer is emailed), auto-refresh
- 👥 **Users** — searchable list
- 🎡 **Wheel Settings & Winners** — configure the spin-the-wheel prizes / odds and see winners
- 📬 **Inbox** — contact messages (new / read / resolved, reply, delete) and newsletter subscribers (remove, **CSV export**), unread badge

### 🎨 UI / UX
- Dark theme with orange accent, consistent global design system
- Fully responsive — desktop navbar, mobile drawer and **bottom tab bar**
- Page animations, skeleton loaders, empty states, inline confirmations
- **Error Boundary** (friendly crash page) and a custom 404 page
- Dynamic browser-tab titles on every page

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, React Router DOM, Axios |
| State | React Context API (Auth, Cart, Toast, Menu) + localStorage |
| PDF | jsPDF (loaded on demand) |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT, bcryptjs, express-validator |
| Security | express-rate-limit, CORS allow-list |
| Email | Nodemailer (Gmail SMTP) |
| Hosting | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## 📂 Project Structure

```
react-pizza-app/
│
├── backend/
│   ├── data/
│   │   └── menu.js               # Server-side menu, prices & bill calculation
│   ├── middleware/
│   │   └── authMiddleware.js     # JWT verify, admin check
│   ├── models/
│   │   ├── User.js               # username, email, role, phone, address, favourites
│   │   ├── Order.js              # items, bill breakdown, address, phone, status
│   │   ├── Review.js             # pizza ratings & comments
│   │   ├── UnavailablePizza.js   # out-of-stock pizzas
│   │   ├── ContactMessage.js     # contact form messages
│   │   ├── Subscriber.js         # newsletter subscribers
│   │   ├── WheelConfig.js        # spin-the-wheel settings
│   │   └── Entry.js              # spin-the-wheel entries / coupons
│   ├── routes/
│   │   ├── auth.js               # register, login, forgot password, OTP
│   │   ├── orderRoutes.js        # place / list / cancel orders, analytics, status
│   │   ├── profileRoutes.js      # profile update, password change
│   │   ├── menu.js               # menu info (ratings, stock) + availability toggle
│   │   ├── reviews.js            # ratings & reviews
│   │   ├── favorites.js          # favourite pizzas
│   │   ├── contact.js            # contact form + admin inbox
│   │   ├── newsletter.js         # subscribe + admin list
│   │   └── wheel.js              # spin-the-wheel + admin settings
│   ├── services/
│   │   └── emailService.js       # order / status email templates
│   ├── utils/
│   │   └── validateContact.js    # contact form validation
│   └── server.js                 # Express app, CORS, rate limits, health check
│
└── frontend/
    └── src/
        ├── api/
        │   └── client.js         # Axios instance (adds JWT)
        ├── context/
        │   ├── AuthContext.js    # logged-in user
        │   ├── CartContext.js    # cart state
        │   ├── ToastContext.js   # notifications
        │   └── MenuContext.js    # favourites, ratings, out-of-stock
        ├── data/
        │   └── pizzas.js         # menu data + pricing constants
        ├── utils/
        │   ├── orderFormat.js    # bill, item options, phone helpers
        │   └── invoicePdf.js     # PDF invoice generator
        ├── components/
        │   ├── Navbar.jsx        # responsive navbar, search, account menu
        │   ├── ErrorBoundary.js
        │   ├── StarRating.jsx · FavoriteButton.jsx · PizzaReviews.jsx
        │   ├── AdminDashboard.js · AdminNav.jsx · AdminMessages.jsx
        │   └── BannerCarousel.js · SpinWheel.jsx
        ├── pages/
        │   ├── LandingPage.js · Login.js · OurStory.js · Contact.js · NotFound.js
        │   ├── HomePage.js · PizzaDetails.js · PizzaCart.js (Build Your Own)
        │   ├── ShoppingCart.js · OrderPage.js · Summary.js (receipt)
        │   ├── OrderHistory.js · ProfilePage.js
        │   └── AdminWheelSettings.jsx · AdminWinners.jsx
        ├── App.js                # routes, route guards, page titles
        └── global.css            # complete design system
```

---

## ⚙️ Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/trisha-patil05/HeatTreat-Pizza.git
cd HeatTreat-Pizza
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `.env` in `backend/` (use `.env.example` as a template):
```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_secret
PORT=5000
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
```

```bash
node server.js
# ✅ Server running on port 5000
# ✅ MongoDB Connected
```
Open `http://localhost:5000/api/health` — it should show `"db": "connected"`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```
The app opens at `http://localhost:3000` and talks to `http://localhost:5000/api` automatically.

---

## 🔐 Environment Variables

### Backend
| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB Atlas connection string |
| `JWT_SECRET` | ✅ | Secret for signing JWT tokens — use a long random string |
| `PORT` | – | Server port (default 5000) |
| `EMAIL_USER` | ✅ | Gmail address used to send emails |
| `EMAIL_PASS` | ✅ | Gmail **App Password** (not your normal password) |
| `ADMIN_EMAIL` | – | Where new contact-form messages are sent (defaults to `EMAIL_USER`) |
| `ALLOWED_ORIGINS` | – | Extra frontend URLs for CORS, comma-separated (e.g. a custom domain) |

### Frontend
| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Backend API URL for production (falls back to Render URL on non-localhost) |

> 🔒 Never commit `.env`. It is listed in `.gitignore`.

---

## 📡 API Overview

| Area | Endpoints |
|---|---|
| **Auth** | `POST /api/auth/register` · `/login` · `/forgot-password` · `/verify-otp` · `/reset-password` · `GET /api/auth/users` *(admin)* |
| **Profile** | `GET /api/profile` · `PUT /api/profile` · `PUT /api/profile/password` |
| **Orders** | `POST /api/orders` · `GET /api/orders/my` · `GET /api/orders/:id` · `PATCH /api/orders/:id/cancel` |
| **Orders (admin)** | `GET /api/orders/all` · `GET /api/orders/analytics` · `PATCH /api/orders/:id/status` |
| **Menu** | `GET /api/menu/info` · `PATCH /api/menu/availability/:pizzaId` *(admin)* |
| **Reviews** | `GET /api/reviews/pizza/:id` · `POST /api/reviews` · `DELETE /api/reviews/:id` |
| **Favourites** | `GET /api/favorites` · `PUT` / `DELETE /api/favorites/:pizzaId` |
| **Contact** | `POST /api/contact` · admin: `GET` / `PATCH` / `DELETE /api/contact/admin` |
| **Newsletter** | `POST /api/newsletter/subscribe` · admin: `GET` / `DELETE /api/newsletter/admin` |
| **Wheel** | `GET /api/wheel/config` · `POST /api/wheel/spin` · `POST /api/wheel/redeem` · admin: `/api/wheel/admin/*` |
| **System** | `GET /api/health` |

---

## 💰 Pricing & Business Rules

| Rule | Value |
|---|---|
| Size | Small +₹0 · Medium +₹30 · Large +₹60 |
| Crust | Thin +₹0 · Thick +₹20 · Stuffed +₹50 |
| Extra topping | +₹20 each |
| Drinks | Coke / Pepsi / Sprite ₹40 · Water ₹20 · Lemonade ₹50 |
| Build Your Own | Base ₹250 + options above |
| Promo codes | `HEAT10` → 10 % off · `PIZZA20` → 20 % off |
| GST | 18 % on (subtotal − discount) |
| Delivery | ₹40, **free for subtotal ≥ ₹499** |
| Max quantity | 20 per item |
| Cancel order | Only while status is *Placed* |

> The server recomputes every price from `backend/data/menu.js`. Keep it in sync with `frontend/src/data/pizzas.js` when you change a price.

---

## 🛡️ Security Highlights

- Passwords hashed with **bcrypt**; JWT for sessions
- **Server-side price calculation** and validation (sizes, crusts, toppings, quantities, promo codes)
- Orders and receipts can be read only by their owner
- Rate limits: global · login/register (failed attempts) · OTP send / verify / reset · contact · newsletter · reviews
- OTP limited to 5 wrong attempts and generated with a secure random source
- CORS allow-list (localhost, production domain and this project's Vercel deployments)
- Honeypot field on the contact form; HTML-escaped admin emails
- Database-ready guard and `/api/health` — clear 503 message instead of random 500s
- Central JSON error handler

---

## 🌐 Deployment

| Service | Platform | URL |
|---|---|---|
| Frontend | Vercel | [heat-treat-pizza.vercel.app](https://heat-treat-pizza.vercel.app) |
| Backend | Render | [heattreat-backend.onrender.com](https://heattreat-backend.onrender.com) |
| Database | MongoDB Atlas | Cloud hosted |

**Updating the live site:** push to GitHub — Render and Vercel redeploy automatically. Deploy the **backend first**, then the frontend.

Checklist for a fresh deployment:
1. **MongoDB Atlas → Network Access:** allow Render (`0.0.0.0/0`, *not* temporary) — otherwise the backend can't connect.
2. **Render → Environment:** set all backend variables from the table above.
3. **Vercel:** add `REACT_APP_API_URL` if you use a different backend URL.
4. If a refresh on a deep link (e.g. `/my-orders`) shows 404, add `frontend/vercel.json`:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
5. Optional: ping `/api/health` every 5 minutes (e.g. UptimeRobot) to keep the free Render service awake.

---

## 🔑 Admin Access

To make a user an admin, edit the document in MongoDB Atlas:
```
HeatTreatPizzaDB → users collection → Edit document → role: "admin"
```
The field name must be exactly `role` (no quotes in the name). Then logout and login again — the ⚙️ Admin links appear in the account menu.

**Promo codes:** `HEAT10` (10 %) · `PIZZA20` (20 %)

---

## ✅ Manual Test Checklist

| # | Scenario | Expected |
|---|---|---|
| 1 | Register → login | Lands on Menu (or the page you came from) |
| 2 | Wrong OTP 6 times | OTP invalidated, must request a new one |
| 3 | Add a pizza with toppings + drink | Price matches the breakdown on the details page |
| 4 | Cart under ₹499 | Free-delivery bar and ₹40 delivery; add more → FREE |
| 5 | Apply `HEAT10` | Discount in cart, checkout and receipt |
| 6 | Checkout without phone / with 5-digit pincode | Inline errors, no order |
| 7 | Place order, refresh receipt page | Same receipt loads from the server |
| 8 | Admin changes status | Customer gets an email; tracker updates within 30 s |
| 9 | Cancel a *Placed* order | Becomes *Cancelled*; not possible after *Preparing* |
| 10 | Reorder an old order | Items added with today's prices |
| 11 | Admin marks a pizza out of stock | Badge on menu, can't add / order it |
| 12 | Review a pizza before delivery | Blocked; allowed after *Delivered* |
| 13 | Send a contact message / subscribe | Appears in Admin → Inbox |
| 14 | Open an unknown URL | Custom 404 page |

---

## 🚧 Known Limitations

- Payment is **on delivery** only (Cash / Card / UPI at the door) — no online gateway yet
- Pizza names and prices live in code; the admin panel can toggle availability but not edit prices
- OTPs are kept in server memory (lost on restart)
- Emails use Gmail SMTP (daily sending limit; may land in spam)
- Render free plan sleeps when idle; MongoDB Atlas free tier has no automatic backups
- No automated test suite yet — checked with the manual checklist above

---

## 🔮 Future Enhancements

- 💳 Razorpay online payments
- 🍕 Menu management (add / edit / price) from the admin dashboard, stored in the database
- 🎡 Spin-the-wheel popup on the storefront and coupon redemption at checkout
- 🏠 Multiple saved addresses, 🖼️ profile photo, account deletion
- 🔴 Real-time order tracking (Socket.io) and push notifications
- 📱 PWA (installable app)
- 🧪 Automated tests (Jest / React Testing Library) and CI

---

## 🧠 Key Learnings

- Built and deployed a production-style full-stack app with the MERN stack
- JWT authentication with role-based access control and protected routes
- Why prices must be calculated on the server, never trusted from the client
- Designing REST APIs with validation, rate limiting and consistent error handling
- Transactional emails with Nodemailer; OTP-based password reset
- Admin analytics dashboard with live order management
- React Context for shared state; responsive, accessible UI; error boundaries
- Deployment on Vercel + Render + MongoDB Atlas, including CORS and network access debugging

---

## 👩‍💻 Author

**Trisha Patil**
- GitHub: [github.com/trisha-patil05](https://github.com/trisha-patil05)
- LinkedIn: [linkedin.com/in/trisha-patil05](https://www.linkedin.com/in/trisha-patil05/)

---

## 🌟 Support

If you found this project helpful, give it a ⭐ on [GitHub](https://github.com/trisha-patil05/HeatTreat-Pizza)!
