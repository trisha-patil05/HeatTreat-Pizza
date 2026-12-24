import { useState } from 'react';

// Display mode: <StarRating value={4.5} />  (aadhe star bhi dikhte hain)
// Input mode:   <StarRating value={rating} onChange={setRating} size={28} />
export default function StarRating({ value = 0, onChange, size = 16, label }) {
  const [hover, setHover] = useState(0);

  if (onChange) {
    const shown = hover || value;
    return (
      <div className="sr-input" role="radiogroup" aria-label={label || 'Rating'} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star`}
            className={n <= shown ? 'on' : ''}
            style={{ fontSize: size }}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
          >
            ★
          </button>
        ))}
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="sr" style={{ fontSize: size }} role="img" aria-label={`${value} out of 5 stars`}>
      <span className="sr-bg">★★★★★</span>
      <span className="sr-fill" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}