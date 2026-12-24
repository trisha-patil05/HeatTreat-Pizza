import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

// Menu ke "live" hisse: out-of-stock pizzas, ratings aur user ke favourites
const MenuContext = createContext(null);
export const useMenu = () => useContext(MenuContext);

const REFRESH_MS = 120000; // 2 minute

export function MenuProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const loggedIn = Boolean(user);

  const [unavailable, setUnavailable] = useState([]);
  const [ratings, setRatings]         = useState({});
  const [favorites, setFavorites]     = useState([]);

  const refreshMenuInfo = useCallback(async () => {
    try {
      const { data } = await api.get('/menu/info');
      setUnavailable(data.unavailable || []);
      setRatings(data.ratings || {});
    } catch { /* menu info optional hai — fail ho to purani value rehti hai */ }
  }, []);

  useEffect(() => {
    refreshMenuInfo();
    const t = setInterval(refreshMenuInfo, REFRESH_MS);
    return () => clearInterval(t);
  }, [refreshMenuInfo]);

  // Favourites sirf logged-in user ke
  useEffect(() => {
    if (!loggedIn) { setFavorites([]); return undefined; }
    let cancelled = false;
    api.get('/favorites')
      .then(({ data }) => { if (!cancelled) setFavorites(data.favorites || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [loggedIn]);

  // Optimistic: pehle UI badlo, fail ho to wapas
  const toggleFavorite = useCallback(async (pizzaId) => {
    const wasFavorite = favorites.includes(pizzaId);
    setFavorites((f) => (wasFavorite ? f.filter((x) => x !== pizzaId) : [...f, pizzaId]));
    try {
      if (wasFavorite) await api.delete(`/favorites/${pizzaId}`);
      else await api.put(`/favorites/${pizzaId}`);
    } catch (err) {
      setFavorites((f) => (wasFavorite ? [...f, pizzaId] : f.filter((x) => x !== pizzaId)));
      showToast(err.response?.data?.message || 'Favourite update nahi ho paya', 'error');
    }
  }, [favorites, showToast]);

  // Admin: pizza ko in/out of stock karo
  const setAvailability = useCallback(async (pizzaId, available) => {
    setUnavailable((u) => (available ? u.filter((x) => x !== pizzaId) : [...new Set([...u, pizzaId])]));
    try {
      await api.patch(`/menu/availability/${pizzaId}`, { available });
      return true;
    } catch (err) {
      setUnavailable((u) => (available ? [...new Set([...u, pizzaId])] : u.filter((x) => x !== pizzaId)));
      showToast(err.response?.data?.message || 'Availability update nahi ho payi', 'error');
      return false;
    }
  }, [showToast]);

  const value = useMemo(() => ({
    unavailable,
    favorites,
    isUnavailable: (id) => unavailable.includes(id),
    isFavorite: (id) => favorites.includes(id),
    ratingOf: (id) => ratings[id] || null,
    toggleFavorite,
    setAvailability,
    refreshMenuInfo,
  }), [unavailable, favorites, ratings, toggleFavorite, setAvailability, refreshMenuInfo]);

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}