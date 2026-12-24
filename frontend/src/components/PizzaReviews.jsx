import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import StarRating from './StarRating';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Pizza details page ka Reviews section
export default function PizzaReviews({ pizzaId, onChanged }) {
  const { showToast } = useToast();

  const [data, setData]       = useState(null);
  const [error, setError]     = useState('');
  const [rating, setRating]   = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving]   = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: res } = await api.get(`/reviews/pizza/${pizzaId}`);
      setData(res);
      setError('');
      if (res.myReview) { setRating(res.myReview.rating); setComment(res.myReview.comment || ''); }
    } catch (err) {
      setError(err.response?.data?.message || 'Reviews load nahi ho paye.');
    }
  }, [pizzaId]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (rating < 1) return showToast('Pehle star rating chuno ⭐', 'warning');
    setSaving(true);
    try {
      await api.post('/reviews', { pizzaId, rating, comment: comment.trim() });
      showToast(data?.myReview ? 'Review update ho gaya ✅' : 'Review ke liye shukriya! ⭐', 'success');
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Review save nahi ho paya', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/reviews/${data.myReview._id}`);
      setRating(0); setComment('');
      showToast('Review hata diya', 'info');
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Review delete nahi ho paya', 'error');
    }
  };

  const summary = data?.summary;

  return (
    <section className="rv" id="reviews">
      <h3>Ratings &amp; Reviews</h3>

      {error && <p className="rv-error" role="alert">{error}</p>}
      {!data && !error && <p className="rv-muted">Loading reviews...</p>}

      {data && (
        <>
          {summary.count === 0 ? (
            <p className="rv-muted">Abhi koi review nahi hai. Pehle review dene wale aap ban sakte ho! ⭐</p>
          ) : (
            <div className="rv-summary">
              <div className="rv-score">
                <strong>{summary.avg.toFixed(1)}</strong>
                <StarRating value={summary.avg} size={18} />
                <small>{summary.count} {summary.count === 1 ? 'review' : 'reviews'}</small>
              </div>
              <div className="rv-bars">
                {[5, 4, 3, 2, 1].map((star) => (
                  <div key={star} className="rv-bar-row">
                    <span>{star}★</span>
                    <div className="rv-bar"><div style={{ width: `${(summary.breakdown[star] / summary.count) * 100}%` }} /></div>
                    <em>{summary.breakdown[star]}</em>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review form (sirf Delivered order wale ke liye) */}
          {data.canReview ? (
            <form className="rv-form" onSubmit={submit}>
              <h4>{data.myReview ? 'Aapka review (edit kar sakte ho)' : 'Is pizza ko rate karo'}</h4>
              <StarRating value={rating} onChange={setRating} size={30} label="Your rating" />
              <textarea
                rows={3}
                maxLength={500}
                placeholder="Pizza kaisa laga? (optional)"
                aria-label="Review comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <div className="rv-form-foot">
                <small>{comment.length}/500</small>
                <div>
                  {data.myReview && <button type="button" className="btn-danger" onClick={remove}>Delete</button>}
                  <button type="submit" className="btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : data.myReview ? 'Update Review' : 'Submit Review'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <p className="rv-note">ℹ️ Review dene ke liye is pizza ka order <strong>Delivered</strong> hona chahiye.</p>
          )}

          {data.reviews.length > 0 && (
            <ul className="rv-list">
              {data.reviews.map((r) => (
                <li key={r._id} className={r.mine ? 'mine' : ''}>
                  <div className="rv-head">
                    <span className="rv-avatar">{r.name[0].toUpperCase()}</span>
                    <div>
                      <strong>{r.name}{r.mine && <em> (You)</em>}</strong>
                      <small>{fmtDate(r.createdAt)} · ✅ Verified order</small>
                    </div>
                    <StarRating value={r.rating} size={14} />
                  </div>
                  {r.comment && <p>{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}