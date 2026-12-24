import { useMenu } from '../context/MenuContext';

export default function FavoriteButton({ pizzaId, className = '' }) {
  const { isFavorite, toggleFavorite } = useMenu();
  const on = isFavorite(pizzaId);

  return (
    <button
      type="button"
      className={`fav-btn${on ? ' on' : ''} ${className}`.trim()}
      aria-pressed={on}
      aria-label={on ? 'Favourites se hatao' : 'Favourites me jodo'}
      title={on ? 'Favourites se hatao' : 'Favourites me jodo'}
      onClick={(e) => { e.stopPropagation(); toggleFavorite(pizzaId); }}
    >
      {on ? '❤️' : '🤍'}
    </button>
  );
}