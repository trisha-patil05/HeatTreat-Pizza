import { useEffect, useState } from "react";
import api from "../api/client"; // token header yahin se lagta hai
import AdminNav from "../components/AdminNav";
import "./AdminWinners.css";

const PAGE_SIZE = 20;

export default function AdminWinners() {
  const [entries, setEntries] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api
      .get("/wheel/admin/entries")
      .then(({ data }) => setEntries(data.entries || []))
      .catch((err) => {
        setEntries([]);
        setError(err.response?.data?.message || "Entries load nahi hui.");
      });

    api
      .get("/wheel/admin/stats")
      .then(({ data }) => setStats(data))
      .catch(() => setError((e) => e || "Stats load nahi hui."));
  }, []);

  const winRate =
    stats && stats.totalSpins > 0
      ? ((stats.totalWins / stats.totalSpins) * 100).toFixed(1)
      : "0.0";

  const q = query.trim().toLowerCase();
  const filtered = (entries || []).filter(
    (e) =>
      !q ||
      (e.email || "").toLowerCase().includes(q) ||
      (e.couponCode || "").toLowerCase().includes(q)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="awn-page">
      <AdminNav />
      <h1>Spin Wheel — Winners</h1>

      {error && <p style={{ color: "#c0392b", marginBottom: 12 }}>{error}</p>}

      {stats && (
        <div className="awn-stats">
          <div className="awn-stat-card">
            <span className="awn-stat-label">Total Spins</span>
            <span className="awn-stat-value">{stats.totalSpins}</span>
          </div>
          <div className="awn-stat-card">
            <span className="awn-stat-label">Coupons Won</span>
            <span className="awn-stat-value">{stats.totalWins}</span>
          </div>
          <div className="awn-stat-card">
            <span className="awn-stat-label">Win Rate</span>
            <span className="awn-stat-value">{winRate}%</span>
          </div>
        </div>
      )}

      {entries !== null && entries.length > 0 && (
        <input
          type="text"
          placeholder="🔍 Search email or coupon code"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          style={{ width: "100%", padding: "10px 12px", marginBottom: 12, border: "1px solid #ddd", borderRadius: 8 }}
        />
      )}

      {entries === null ? (
        <p className="awn-loading">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="awn-empty">{entries.length === 0 ? "No spins yet." : "Koi match nahi mila."}</p>
      ) : (
        <>
          <table className="awn-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Prize</th>
                <th>Coupon Code</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((entry) => (
                <tr key={entry._id}>
                  <td>{entry.email}</td>
                  <td>{entry.prizeLabel}</td>
                  <td>{entry.couponCode || "—"}</td>
                  <td>
                    {!entry.couponCode ? (
                      <span className="awn-badge">No prize</span>
                    ) : entry.isRedeemed ? (
                      <span className="awn-badge awn-badge-used">Redeemed</span>
                    ) : (
                      <span className="awn-badge awn-badge-active">Active</span>
                    )}
                  </td>
                  <td>{new Date(entry.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 16 }}>
              <button onClick={() => setPage(safePage - 1)} disabled={safePage <= 1}>← Prev</button>
              <span>Page {safePage} / {totalPages}</span>
              <button onClick={() => setPage(safePage + 1)} disabled={safePage >= totalPages}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}