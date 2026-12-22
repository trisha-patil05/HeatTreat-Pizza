import { useCallback, useEffect, useState } from "react";
import api from "../api/client"; // token header yahin se lagta hai
import AdminNav from "../components/AdminNav";
import "./AdminWheelSettings.css";

const COLOR_PRESETS = [
  "#FFB000", "#FF6B6B", "#4ECDC4", "#95E1D3", "#C7C7C7",
  "#A78BFA", "#60A5FA", "#F472B6", "#FBBF24", "#34D399",
];

let keyCounter = 0;
const uid = () => `p${Date.now()}-${keyCounter++}`;

// Saving se pehle checks
function validate(config) {
  if (!config.prizes.length) return "Kam se kam ek prize chahiye.";
  const totalWeight = config.prizes.reduce((s, p) => s + Number(p.weight || 0), 0);
  if (totalWeight <= 0) return "Total weight 0 se zyada hona chahiye.";

  for (const [i, p] of config.prizes.entries()) {
    const n = i + 1;
    if (!String(p.label || "").trim()) return `Prize #${n}: label khali hai.`;
    if (!(Number(p.weight) >= 0)) return `Prize #${n}: weight negative nahi ho sakta.`;
    if (p.type === "percentage" && !(p.value > 0 && p.value <= 100))
      return `Prize #${n}: % off 1 se 100 ke beech hona chahiye.`;
    if (p.type === "free_item" && !String(p.itemName || "").trim())
      return `Prize #${n}: free item ka naam daalo.`;
  }
  if (!(config.couponValidDays >= 1)) return "Coupon validity kam se kam 1 din honi chahiye.";
  if (!(config.popupDelaySeconds >= 0 && config.popupDelaySeconds <= 30))
    return "Popup delay 0 se 30 seconds ke beech rakho.";
  return null;
}

export default function AdminWheelSettings() {
  const [config, setConfig] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success'|'error', text }

  useEffect(() => {
    api
      .get("/wheel/admin/config")
      .then(({ data }) =>
        setConfig({
          ...data.config,
          prizes: data.config.prizes.map((p) => ({ ...p, _key: uid() })),
        })
      )
      .catch((err) =>
        setLoadError(err.response?.data?.message || "Config load nahi hua. Dobara try karo.")
      );
  }, []);

  const updatePrize = useCallback((index, field, value) => {
    setConfig((prev) => ({
      ...prev,
      prizes: prev.prizes.map((p, i) => (i === index ? { ...p, [field]: value } : p)),
    }));
  }, []);

  const addPrize = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      prizes: [
        ...prev.prizes,
        {
          _key: uid(),
          label: "New Prize",
          type: "percentage",
          value: 5,
          weight: 10,
          color: COLOR_PRESETS[prev.prizes.length % COLOR_PRESETS.length],
        },
      ],
    }));
  }, []);

  const removePrize = useCallback((index) => {
    setConfig((prev) => ({ ...prev, prizes: prev.prizes.filter((_, i) => i !== index) }));
  }, []);

  const handleSave = useCallback(async () => {
    const problem = validate(config);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...config,
        prizes: config.prizes.map(({ _key, ...rest }) => rest), // UI-only key hata do
      };
      await api.put("/wheel/admin/config", payload);
      setMessage({ type: "success", text: "Settings saved!" });
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || err.response?.data?.message || "Network error — please try again.",
      });
    } finally {
      setSaving(false);
    }
  }, [config]);

  if (loadError) return <div className="aw-page"><div className="aw-banner aw-banner-error">{loadError}</div></div>;
  if (!config) return <div className="aw-loading">Loading...</div>;

  const totalWeight = config.prizes.reduce((s, p) => s + Number(p.weight || 0), 0);
  const setField = (field, value) => setConfig((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="aw-page">
      <AdminNav />
      <div className="aw-header">
        <h1>Wheel Settings</h1>
        <button className="aw-save-btn" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>

      {message && <div className={`aw-banner aw-banner-${message.type}`}>{message.text}</div>}

      <div className="aw-card">
        <div className="aw-card-header">
          <h2>Prizes & Odds</h2>
          <span className={totalWeight <= 0 ? "aw-weight-error" : "aw-weight"}>
            Total weight: {totalWeight}
          </span>
        </div>
        <p className="aw-hint">
          "Weight" controls how likely a prize is — higher number = more common.
          They don't need to add up to 100.
        </p>

        {config.prizes.map((prize, index) => {
          const chance = totalWeight > 0 ? ((Number(prize.weight || 0) / totalWeight) * 100).toFixed(1) : "0.0";
          return (
            <div className="aw-prize-row" key={prize._key}>
              <div className="aw-field">
                <label>Label</label>
                <input
                  type="text"
                  value={prize.label}
                  onChange={(e) => updatePrize(index, "label", e.target.value)}
                />
              </div>
              <div className="aw-field">
                <label>Type</label>
                <select value={prize.type} onChange={(e) => updatePrize(index, "type", e.target.value)}>
                  <option value="percentage">Percentage discount</option>
                  <option value="free_item">Free item</option>
                  <option value="none">No prize (try again)</option>
                </select>
              </div>
              {prize.type === "percentage" && (
                <div className="aw-field aw-field-small">
                  <label>% off</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={prize.value}
                    onChange={(e) => updatePrize(index, "value", Number(e.target.value))}
                  />
                </div>
              )}
              {prize.type === "free_item" && (
                <div className="aw-field">
                  <label>Free item name</label>
                  <input
                    type="text"
                    placeholder="e.g. Garlic Bread"
                    value={prize.itemName || ""}
                    onChange={(e) => updatePrize(index, "itemName", e.target.value)}
                  />
                </div>
              )}
              <div className="aw-field aw-field-small">
                <label>Weight ({chance}%)</label>
                <input
                  type="number"
                  min={0}
                  value={prize.weight}
                  onChange={(e) => updatePrize(index, "weight", Number(e.target.value))}
                />
              </div>
              <div className="aw-field">
                <label>Color</label>
                <select value={prize.color} onChange={(e) => updatePrize(index, "color", e.target.value)}>
                  {COLOR_PRESETS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button
                className="aw-remove-btn"
                onClick={() => removePrize(index)}
                disabled={config.prizes.length <= 1}
                aria-label="Remove prize"
              >
                ✕
              </button>
            </div>
          );
        })}

        <button className="aw-add-btn" onClick={addPrize}>+ Add prize</button>
      </div>

      <div className="aw-card">
        <h2>Popup behavior</h2>
        <div className="aw-field-row">
          <label>Delay before popup shows (seconds)</label>
          <input
            type="number" min={0} max={30}
            value={config.popupDelaySeconds}
            onChange={(e) => setField("popupDelaySeconds", Number(e.target.value))}
          />
        </div>
        <div className="aw-field-row">
          <label>Coupon valid for (days)</label>
          <input
            type="number" min={1}
            value={config.couponValidDays}
            onChange={(e) => setField("couponValidDays", Number(e.target.value))}
          />
        </div>
        <div className="aw-checkbox-row">
          <input
            type="checkbox" id="showOnce"
            checked={config.showOncePerVisitor}
            onChange={(e) => setField("showOncePerVisitor", e.target.checked)}
          />
          <label htmlFor="showOnce">Show only once per visitor</label>
        </div>
        <div className="aw-checkbox-row">
          <input
            type="checkbox" id="isActive"
            checked={config.isActive}
            onChange={(e) => setField("isActive", e.target.checked)}
          />
          <label htmlFor="isActive">Wheel is active on storefront</label>
        </div>
      </div>
    </div>
  );
}