import { useCallback, useEffect, useState } from "react";
import api from "../api/client"; // token header yahin se lagta hai
import AdminNav from "./AdminNav";

const FILTERS = [
  { key: "",         label: "All" },
  { key: "new",      label: "New" },
  { key: "read",     label: "Read" },
  { key: "resolved", label: "Resolved" },
];

const STATUS_LABEL = { new: "New", read: "Read", resolved: "Resolved" };

const fmtDate = (d) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function AdminMessages() {
  const [tab, setTab] = useState("messages");

  // ── Messages state ──
  const [filter, setFilter]     = useState("");
  const [messages, setMessages] = useState([]);
  const [counts, setCounts]     = useState({ new: 0, read: 0, resolved: 0 });
  const [page, setPage]         = useState(1);
  const [hasMore, setHasMore]   = useState(false);
  const [msgLoading, setMsgLoading] = useState(true);
  const [msgError, setMsgError]     = useState("");
  const [openId, setOpenId]         = useState(null);
  const [confirmId, setConfirmId]   = useState(null);

  // ── Subscribers state ──
  const [subs, setSubs]             = useState(null);
  const [subTotal, setSubTotal]     = useState(0);
  const [subError, setSubError]     = useState("");
  const [confirmSubId, setConfirmSubId] = useState(null);

  const loadMessages = useCallback(async (nextPage, append) => {
    setMsgLoading(true);
    setMsgError("");
    try {
      const { data } = await api.get("/contact/admin", { params: { status: filter || undefined, page: nextPage, limit: 20 } });
      setMessages((prev) => (append ? [...prev, ...data.messages] : data.messages));
      setCounts(data.counts);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch (err) {
      setMsgError(err.response?.data?.message || "Messages load nahi ho paye.");
    } finally {
      setMsgLoading(false);
    }
  }, [filter]);

  useEffect(() => { loadMessages(1, false); }, [loadMessages]);

  const loadSubs = useCallback(async () => {
    setSubError("");
    try {
      const { data } = await api.get("/newsletter/admin");
      setSubs(data.subscribers);
      setSubTotal(data.total);
    } catch (err) {
      setSubs([]);
      setSubError(err.response?.data?.message || "Subscribers load nahi ho paye.");
    }
  }, []);

  useEffect(() => { if (tab === "subscribers" && subs === null) loadSubs(); }, [tab, subs, loadSubs]);

  // ── Message actions ──
  const setStatus = async (msg, status) => {
    if (msg.status === status) return;
    try {
      const { data } = await api.patch(`/contact/admin/${msg._id}`, { status });
      setCounts((c) => ({ ...c, [msg.status]: Math.max(0, c[msg.status] - 1), [status]: c[status] + 1 }));
      // Filter active ho aur status badal gaya to list se hata do
      setMessages((prev) =>
        filter && filter !== status
          ? prev.filter((m) => m._id !== msg._id)
          : prev.map((m) => (m._id === msg._id ? data.message : m))
      );
    } catch (err) {
      setMsgError(err.response?.data?.message || "Status update nahi hua.");
    }
  };

  const toggleOpen = (msg) => {
    const opening = openId !== msg._id;
    setOpenId(opening ? msg._id : null);
    if (opening && msg.status === "new") setStatus(msg, "read"); // kholte hi "read" mark
  };

  const deleteMessage = async (msg) => {
    try {
      await api.delete(`/contact/admin/${msg._id}`);
      setMessages((prev) => prev.filter((m) => m._id !== msg._id));
      setCounts((c) => ({ ...c, [msg.status]: Math.max(0, c[msg.status] - 1) }));
    } catch (err) {
      setMsgError(err.response?.data?.message || "Delete nahi ho paya.");
    } finally {
      setConfirmId(null);
    }
  };

  // ── Subscriber actions ──
  const deleteSub = async (sub) => {
    try {
      await api.delete(`/newsletter/admin/${sub._id}`);
      setSubs((prev) => prev.filter((s) => s._id !== sub._id));
      setSubTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      setSubError(err.response?.data?.message || "Remove nahi ho paya.");
    } finally {
      setConfirmSubId(null);
    }
  };

  const downloadCsv = () => {
    const rows = ["email,subscribed_at", ...subs.map((s) => `${csvCell(s.email)},${csvCell(new Date(s.createdAt).toISOString())}`)];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url;
    a.download = `heattreat_subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const totalMessages = counts.new + counts.read + counts.resolved;

  return (
    <div className="am-page">
      <AdminNav />
      <div className="am-head">
        <h1>📬 Inbox</h1>
        <div className="am-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "messages"} className={tab === "messages" ? "active" : ""} onClick={() => setTab("messages")}>
            Messages {counts.new > 0 && <span className="am-dot">{counts.new}</span>}
          </button>
          <button role="tab" aria-selected={tab === "subscribers"} className={tab === "subscribers" ? "active" : ""} onClick={() => setTab("subscribers")}>
            Subscribers {subs !== null && <em>{subTotal}</em>}
          </button>
        </div>
      </div>

      {/* ───────── MESSAGES ───────── */}
      {tab === "messages" && (
        <>
          <div className="am-filters">
            {FILTERS.map((f) => (
              <button key={f.key || "all"} className={`am-chip${filter === f.key ? " active" : ""}`} onClick={() => setFilter(f.key)}>
                {f.label}<em>{f.key ? counts[f.key] : totalMessages}</em>
              </button>
            ))}
          </div>

          {msgError && <div className="am-error" role="alert">{msgError}</div>}

          {msgLoading && messages.length === 0 ? (
            <p className="am-muted">Loading...</p>
          ) : messages.length === 0 ? (
            <div className="am-empty">📭<p>{filter ? "Is category me koi message nahi." : "Abhi tak koi message nahi aaya."}</p></div>
          ) : (
            <div className="am-list">
              {messages.map((m) => {
                const open = openId === m._id;
                const long = m.message.length > 160;
                return (
                  <article key={m._id} className={`am-card${m.status === "new" ? " unread" : ""}`}>
                    <div className="am-card-top">
                      <div className="am-from">
                        <strong>{m.name}</strong>
                        <a href={`mailto:${m.email}`}>{m.email}</a>
                      </div>
                      <div className="am-meta">
                        <span className={`am-badge ${m.status}`}>{STATUS_LABEL[m.status]}</span>
                        <small>{fmtDate(m.createdAt)}</small>
                      </div>
                    </div>

                    {m.subject && <h3>{m.subject}</h3>}
                    <p className="am-body">{open || !long ? m.message : `${m.message.slice(0, 160)}…`}</p>
                    {long && (
                      <button className="am-link" onClick={() => toggleOpen(m)}>{open ? "Show less" : "Read more"}</button>
                    )}
                    {!long && m.status === "new" && (
                      <button className="am-link" onClick={() => setStatus(m, "read")}>Mark as read</button>
                    )}

                    <div className="am-actions">
                      <a
                        className="btn-primary am-btn"
                        href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your message to HeatTreat Pizza"}`)}`}
                        onClick={() => setStatus(m, "read")}
                      >
                        ✉️ Reply
                      </a>
                      {m.status !== "resolved" ? (
                        <button className="btn-outline am-btn" onClick={() => setStatus(m, "resolved")}>✅ Mark resolved</button>
                      ) : (
                        <button className="btn-outline am-btn" onClick={() => setStatus(m, "read")}>↩ Reopen</button>
                      )}
                      {confirmId === m._id ? (
                        <span className="am-confirm">
                          Delete karein?
                          <button className="btn-danger am-btn" onClick={() => deleteMessage(m)}>Haan</button>
                          <button className="btn-outline am-btn" onClick={() => setConfirmId(null)}>Nahi</button>
                        </span>
                      ) : (
                        <button className="btn-danger am-btn" onClick={() => setConfirmId(m._id)}>🗑 Delete</button>
                      )}
                    </div>
                  </article>
                );
              })}

              {hasMore && (
                <button className="btn-outline am-more" disabled={msgLoading} onClick={() => loadMessages(page + 1, true)}>
                  {msgLoading ? "Loading..." : "Aur messages dikhao"}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* ───────── SUBSCRIBERS ───────── */}
      {tab === "subscribers" && (
        <>
          <div className="am-subhead">
            <p><strong>{subTotal}</strong> newsletter subscribers</p>
            <button className="btn-outline am-btn" disabled={!subs || subs.length === 0} onClick={downloadCsv}>⬇ Download CSV</button>
          </div>

          {subError && <div className="am-error" role="alert">{subError}</div>}

          {subs === null ? (
            <p className="am-muted">Loading...</p>
          ) : subs.length === 0 ? (
            <div className="am-empty">📭<p>Abhi koi subscriber nahi hai.</p></div>
          ) : (
            <div className="am-table-wrap">
              <table className="am-table">
                <thead><tr><th>Email</th><th>Subscribed on</th><th /></tr></thead>
                <tbody>
                  {subs.map((s) => (
                    <tr key={s._id}>
                      <td>{s.email}</td>
                      <td>{fmtDate(s.createdAt)}</td>
                      <td className="am-right">
                        {confirmSubId === s._id ? (
                          <span className="am-confirm">
                            <button className="btn-danger am-btn" onClick={() => deleteSub(s)}>Remove</button>
                            <button className="btn-outline am-btn" onClick={() => setConfirmSubId(null)}>Cancel</button>
                          </span>
                        ) : (
                          <button className="am-link danger" onClick={() => setConfirmSubId(s._id)}>Remove</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subTotal > subs.length && <p className="am-muted">Latest {subs.length} dikh rahe hain (total {subTotal}).</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}