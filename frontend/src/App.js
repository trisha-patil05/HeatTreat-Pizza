import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminDashboard from './components/AdminDashboard';
import BannerCarousel from './components/BannerCarousel';
import Navbar from './components/Navbar';
import './global.css';
import AdminWheelSettings from './pages/AdminWheelSettings';
import AdminWinners from './pages/AdminWinners';
import Contact from "./pages/Contact";
import HomePage from './pages/HomePage';
import LandingPage from "./pages/LandingPage";
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import OrderHistory from './pages/OrderHistory';
import OrderPage from './pages/OrderPage';
import OurStory from "./pages/OurStory";
import PizzaCart from './pages/PizzaCart';
import PizzaDetails from './pages/PizzaDetails';
import ProfilePage from './pages/ProfilePage';
import ShoppingCart from './pages/ShoppingCart';
import Summary from './pages/Summary';

// ── Auth helpers (localStorage — Login/Navbar jaisa hi) ──
const isLoggedIn = () => !!localStorage.getItem('token');
const getUser = () => {
  try { return JSON.parse(localStorage.getItem('user')); }
  catch { return null; }
};

// Login ke bina nahi khulega → /login pe bhej do
function ProtectedRoute({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return children;
}

// Sirf admin → normal user ko /home pe bhej do
function AdminRoute({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  if (getUser()?.role !== 'admin') return <Navigate to="/home" replace />;
  return children;
}

// Already logged in ho toh login page dobara mat dikhao
function GuestRoute({ children }) {
  if (isLoggedIn()) {
    return <Navigate to={getUser()?.role === 'admin' ? '/admin-dashboard' : '/home'} replace />;
  }
  return children;
}

function NavbarWrapper() {
  const location = useLocation();
  const hideOn = ["/", "/login", "/admin-dashboard"];
  if (hideOn.includes(location.pathname)) return null;
  return <Navbar />;
}

function AnimatedPage({ children }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="page-animate">
      {children}
    </div>
  );
}

function App() {
  return (
    <>
      <NavbarWrapper />
      <AnimatedPage>
        <Routes>
          {/* Public */}
          <Route path="/"                element={<LandingPage />} />
          <Route path="/login"           element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/story"           element={<OurStory />} />
          <Route path="/contact"         element={<Contact />} />
          <Route path="/banner"          element={<BannerCarousel />} />

          {/* Protected — login zaroori */}
          <Route path="/home"            element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/pizza/:id"       element={<ProtectedRoute><PizzaDetails /></ProtectedRoute>} />
          <Route path="/cart"            element={<ProtectedRoute><ShoppingCart /></ProtectedRoute>} />
          <Route path="/pizza-cart"      element={<ProtectedRoute><PizzaCart /></ProtectedRoute>} />
          <Route path="/order"           element={<ProtectedRoute><OrderPage /></ProtectedRoute>} />
          <Route path="/summary"         element={<ProtectedRoute><Summary /></ProtectedRoute>} />
          <Route path="/my-orders"       element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />
          <Route path="/profile"         element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

          {/* Admin only */}
          <Route path="/admin-dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/wheel-settings" element={<AdminRoute><AdminWheelSettings /></AdminRoute>} />
          <Route path="/admin/winners"        element={<AdminRoute><AdminWinners /></AdminRoute>} />

          {/* Fallback — proper 404 page */}
          <Route path="*"                element={<NotFound />} />
        </Routes>
      </AnimatedPage>
    </>
  );
}

export default App;