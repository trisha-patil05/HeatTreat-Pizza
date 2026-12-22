
import { useEffect } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation
} from 'react-router-dom';

import AdminDashboard from './components/AdminDashboard';
import AdminMessages from './components/AdminMessages';
import AdminNav from './components/AdminNav';
import BannerCarousel from './components/BannerCarousel';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';

import { pizzas } from './data/pizzas';

import './global.css';

import AdminWheelSettings from './pages/AdminWheelSettings';
import AdminWinners from './pages/AdminWinners';
import Contact from './pages/Contact';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import OrderHistory from './pages/OrderHistory';
import OrderPage from './pages/OrderPage';
import OurStory from './pages/OurStory';
import PizzaCart from './pages/PizzaCart';
import PizzaDetails from './pages/PizzaDetails';
import ProfilePage from './pages/ProfilePage';
import ShoppingCart from './pages/ShoppingCart';
import Summary from './pages/Summary';

// ── Authentication Helpers ──

const isLoggedIn = () => !!localStorage.getItem('token');

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

// ── Protected Route ──

function ProtectedRoute({ children }) {
  const location = useLocation();

  if (!isLoggedIn()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search
        }}
      />
    );
  }

  return children;
}

// ── Admin Only Route ──

function AdminRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (getUser()?.role !== 'admin') {
    return <Navigate to="/home" replace />;
  }

  return children;
}

// ── Guest Route ──

function GuestRoute({ children }) {
  const location = useLocation();

  if (isLoggedIn()) {
    const dest =
      location.state?.from ||
      (getUser()?.role === 'admin'
        ? '/admin-dashboard'
        : '/home');

    return <Navigate to={dest} replace />;
  }

  return children;
}

// ── Navbar Wrapper ──

function NavbarWrapper() {
  const location = useLocation();

  const hideOn = [
    '/',
    '/login',
    '/admin-dashboard'
  ];

  if (hideOn.includes(location.pathname)) {
    return null;
  }

  return <Navbar />;
}

// ── Admin Navigation Wrapper ──

function AdminNavWrapper() {
  const location = useLocation();

  const isAdminPage =
    location.pathname.startsWith('/admin');

  if (!isAdminPage) {
    return null;
  }

  return <AdminNav />;
}

// ── Animated Page + Error Boundary ──

function AnimatedPage({ children }) {
  const location = useLocation();

  return (
    <div
      key={location.pathname}
      className="page-animate"
    >
      <ErrorBoundary>
        {children}
      </ErrorBoundary>
    </div>
  );
}

// ── Browser Tab Titles ──

const BRAND = 'HeatTreat Pizza';

const TITLES = {
  '/': 'Hot. Fresh. Loaded.',
  '/login': 'Login',
  '/story': 'Our Story',
  '/contact': 'Contact Us',
  '/home': 'Menu',
  '/cart': 'Your Cart',
  '/pizza-cart': 'Build Your Own Pizza',
  '/order': 'Checkout',
  '/summary': 'Order Receipt',
  '/my-orders': 'My Orders',
  '/profile': 'My Profile',
  '/banner': 'Offers',
  '/admin-dashboard': 'Admin Dashboard',
  '/admin/wheel-settings': 'Wheel Settings',
  '/admin/winners': 'Wheel Winners',
  '/admin/messages': 'Inbox'
};

const getTitle = (pathname) => {
  if (TITLES[pathname]) {
    return TITLES[pathname];
  }

  const pizzaMatch = pathname.match(/^\/pizza\/(\d+)$/);

  if (pizzaMatch) {
    return (
      pizzas.find(
        (p) => p.id === Number(pizzaMatch[1])
      )?.name || 'Pizza Not Found'
    );
  }

  if (pathname.startsWith('/summary/')) {
    return 'Order Receipt';
  }

  return 'Page Not Found';
};

// ── Title Manager ──

function TitleManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const title = getTitle(pathname);

    document.title =
      pathname === '/'
        ? `${BRAND} — ${title}`
        : `${title} | ${BRAND}`;
  }, [pathname]);

  return null;
}

// ── Main App ──

function App() {
  return (
    <>
      <TitleManager />

      {/* Normal Navbar */}
      <NavbarWrapper />

      {/* Admin Navigation - All Admin Pages */}
      <AdminNavWrapper />

      <AnimatedPage>
        <Routes>

          {/* ── Public Routes ── */}

          <Route
            path="/"
            element={<LandingPage />}
          />

          <Route
            path="/login"
            element={
              <GuestRoute>
                <Login />
              </GuestRoute>
            }
          />

          <Route
            path="/story"
            element={<OurStory />}
          />

          <Route
            path="/contact"
            element={<Contact />}
          />

          <Route
            path="/banner"
            element={<BannerCarousel />}
          />


          {/* ── Protected User Routes ── */}

          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pizza/:id"
            element={
              <ProtectedRoute>
                <PizzaDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/cart"
            element={
              <ProtectedRoute>
                <ShoppingCart />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pizza-cart"
            element={
              <ProtectedRoute>
                <PizzaCart />
              </ProtectedRoute>
            }
          />

          <Route
            path="/order"
            element={
              <ProtectedRoute>
                <OrderPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/summary"
            element={
              <ProtectedRoute>
                <Summary />
              </ProtectedRoute>
            }
          />

          <Route
            path="/summary/:id"
            element={
              <ProtectedRoute>
                <Summary />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-orders"
            element={
              <ProtectedRoute>
                <OrderHistory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />


          {/* ── Admin Only Routes ── */}

          <Route
            path="/admin-dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/wheel-settings"
            element={
              <AdminRoute>
                <AdminWheelSettings />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/winners"
            element={
              <AdminRoute>
                <AdminWinners />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/messages"
            element={
              <AdminRoute>
                <AdminMessages />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/messages/:id"
            element={
              <AdminRoute>
                <AdminMessages />
              </AdminRoute>
            }
          />


          {/* ── 404 Not Found ── */}

          <Route
            path="*"
            element={<NotFound />}
          />

        </Routes>
      </AnimatedPage>
    </>
  );
}

export default App;
