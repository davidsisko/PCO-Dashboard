import { useState, useEffect, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const REVIEWERS      = ["All Reviewers", "D. Sisko", "J. Martinez", "T. Williams"];
const STATUS_OPTIONS = ["All Statuses", "Complete", "In Review", "Pending", "Overdue"];
const RISK_TIERS     = ["All Tiers", "Low", "Medium", "High"];

const STATUS_CFG = {
  Complete:    { color: "#22c55e", bg: "rgba(34,197,94,0.12)"   },
  "In Review": { color: "#f59e0b", bg: "rgba(245,158,11,0.12)"  },
  Pending:     { color: "#64748b", bg: "rgba(100,116,139,0.12)" },
  Overdue:     { color: "#ef4444", bg: "rgba(239,68,68,0.12)"   },
};
const TIER_CFG = {
  Low:    { color: "#22c55e", bg: "rgba(34,197,94,0.12)"  },
  Medium: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  High:   { color: "#ef4444", bg: "rgba(239,68,68,0.12)"  },
};
const RATING_COLOR = (r) =>
  ["AAA","AA","AA-","A+","A","A-"].includes(r) ? "#22c55e"
  : ["BBB+","BBB","BBB-"].includes(r)           ? "#60a5fa"
  : r === "NR"                                   ? "#64748b"
  : "#f59e0b";

const CHART_COLORS = ["#3b82f6","#6366f1","#8b5cf6","#a78bfa","#60a5fa","#818cf8","#93c5fd","#c4b5fd","#ddd6fe","#e0f2fe"];

const fmt     = (n) => n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${(n / 1e3).toFixed(0)}K`;
const fmtFull = (n) => "$" + Number(n).toLocaleString();

const TABS = ["Portfolio Overview", "ACR Tracker", "Risk Analysis", "Network Compliance"];

// ─── SHARED UI ────────────────────────────────────────────────────────────────
const Badge = ({ status }) => {
  const c = STATUS_CFG[status] || STATUS_CFG["Pending"];
  return (
    <span style={{ color: c.color, background: c.bg, border: `1px solid ${c.color}30`,
      padding: "2px 8px", borderRadius: 4, fontSize: 11,
      fontFamily: "'DM Mono', monospace", fontWeight: 600, whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
};

const TierBadge = ({ tier }) => {
  const c = TIER_CFG[tier] || TIER_CFG["Medium"];
  return (
    <span style={{ color: c.color, background: c.bg, border: `1px solid ${c.color}30`,
      padding: "2px 8px", borderRadius: 4, fontSize: 11,
      fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>
      {tier}
    </span>
  );
};

const KpiCard = ({ label, value, sub, accent }) => (
  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 10, padding: "18px 22px", flex: 1, minWidth: 160, borderTop: `3px solid ${accent}` }}>
    <div style={{ fontSize: 10, color: "#64748b", fontFamily: "'DM Mono', monospace",
      letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 700, color: "#f1f5f9", lineHeight: 1.1 }}>{value}</div>
    {sub && <div style={{ fontSize: 11, color: "#64748b", marginTop: 5, fontFamily: "'DM Mono', monospace" }}>{sub}</div>}
  </div>
);

const ProgressBar = ({ value, color = "#3b82f6" }) => (
  <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 4, height: 6, overflow: "hidden" }}>
    <div style={{ width: `${Math.min(value, 100)}%`, background: color,
      height: "100%", borderRadius: 4, transition: "width 0.6s ease" }} />
  </div>
);

const Card = ({ children, style = {} }) => (
  <div style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 10, padding: "20px 24px", ...style }}>
    {children}
  </div>
);

const CardTitle = ({ children, right }) => (
  <div style={{ fontSize: 10, fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em",
    color: "#475569", textTransform: "uppercase", marginBottom: 16,
    display: "flex", alignItems: "center", justifyContent: "space-between" }}>
    <span>{children}</span>
    {right && <span>{right}</span>}
  </div>
);

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 6, padding: "8px 14px" }}>
      <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'DM Mono', monospace" }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ fontSize: 12, color: p.color || "#60a5fa", fontFamily: "'DM Mono', monospace" }}>
          {typeof p.value === "number" && p.value > 1000 ? fmt(p.value) : p.value}
        </div>
      ))}
    </div>
  );
};

// ─── DETAIL DRAWER ────────────────────────────────────────────────────────────
const DetailDrawer = ({ m, onClose }) => (
  <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 380,
    background: "#0d1828", borderLeft: "1px solid rgba(59,130,246,0.2)",
    zIndex: 200, overflowY: "auto", padding: 28,
    boxShadow: "-20px 0 60px rgba(0,0,0,0.5)" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
      <div>
        <div style={{ fontSize: 16, fontWeight: 700, color: "#f1f5f9" }}>{m.name}</div>
        <div style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace", marginTop: 2 }}>
          {m.id} · MCC {m.mcc}
        </div>
      </div>
      <button onClick={onClose}
        style={{ background: "none", border: "none", color: "#475569", fontSize: 20, cursor: "pointer" }}>✕</button>
    </div>

    <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
      <Badge status={m.reviewStatus} />
      <TierBadge tier={m.riskTier} />
    </div>

    {[["Segment", m.segment], ["Industry", m.industry], ["Credit Rating", m.rating],
      ["Reviewer", m.reviewer], ["Due Date", m.dueDate], ["Completed", m.completedDate || "—"]
    ].map(([k, v]) => (
      <div key={k} style={{ display: "flex", justifyContent: "space-between",
        padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <span style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>{k}</span>
        <span style={{ fontSize: 12, color: "#cbd5e1", fontFamily: "'DM Mono', monospace" }}>{v}</span>
      </div>
    ))}

    <div style={{ marginTop: 20, background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: 16 }}>
      <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace",
        textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>
        Exposure & Risk Metrics
      </div>
      {[
        ["Total Exposure", fmtFull(m.exposure), "#60a5fa"],
        ["CB Rate (bps)", `${(m.chargeback * 100).toFixed(0)} bps`, m.chargeback > 1 ? "#ef4444" : m.chargeback > 0.5 ? "#f59e0b" : "#22c55e"],
        ["Rolling Reserve", m.reserve, m.reserve !== "None" ? "#f59e0b" : "#22c55e"],
        ["VAMP Flag", m.vamp ? "⚠ Enrolled" : "Clear", m.vamp ? "#ef4444" : "#22c55e"],
        ["ECP Flag", m.ecp ? "⚠ Enrolled" : "Clear", m.ecp ? "#ef4444" : "#22c55e"],
      ].map(([k, v, c]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between",
          padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <span style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace" }}>{k}</span>
          <span style={{ fontSize: 12, color: c, fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>{v}</span>
        </div>
      ))}
    </div>

    <div style={{ marginTop: 16, background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: 16 }}>
      <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace",
        textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Review Progress</div>
      <ProgressBar
        value={m.reviewStatus === "Complete" ? 100 : m.reviewStatus === "In Review" ? 55 : m.reviewStatus === "Overdue" ? 15 : 0}
        color={STATUS_CFG[m.reviewStatus]?.color || "#64748b"} />
      <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", marginTop: 6 }}>
        {m.reviewStatus === "Complete" ? "Review finalized & approved"
          : m.reviewStatus === "In Review" ? "Analysis in progress"
          : m.reviewStatus === "Overdue"   ? "Past due — action required"
          : "Scheduled — not yet started"}
      </div>
    </div>
  </div>
);

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────
export default function Dashboard({ user, onLogout }) {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [tab, setTab]             = useState(0);
  const [search, setSearch]       = useState("");
  const [fStatus, setFStatus]     = useState("All Statuses");
  const [fTier, setFTier]         = useState("All Tiers");
  const [fReviewer, setFReviewer] = useState("All Reviewers");
  const [fIndustry, setFIndustry] = useState("All Industries");
  const [sortCol, setSortCol]     = useState("name");
  const [sortDir, setSortDir]     = useState("asc");
  const [selected, setSelected]   = useState(null);

  // Load merchants.json
  useEffect(() => {
    fetch("/merchants.json")
      .then(r => { if (!r.ok) throw new Error("Failed to load merchants.json"); return r.json(); })
      .then(data => { setMerchants(data); setLoading(false); })
      .catch(e  => { setError(e.message); setLoading(false); });
  }, []);

  const INDUSTRIES = useMemo(() =>
    ["All Industries", ...new Set(merchants.map(m => m.industry))], [merchants]);

  // ── Stats ──
  const stats = useMemo(() => {
    const total    = merchants.length;
    const complete = merchants.filter(m => m.reviewStatus === "Complete").length;
    const inReview = merchants.filter(m => m.reviewStatus === "In Review").length;
    const overdue  = merchants.filter(m => m.reviewStatus === "Overdue").length;
    const pending  = merchants.filter(m => m.reviewStatus === "Pending").length;
    const totalExp = merchants.reduce((a, m) => a + m.exposure, 0);
    const highExp  = merchants.filter(m => m.riskTier === "High").reduce((a, m) => a + m.exposure, 0);
    const vampCnt  = merchants.filter(m => m.vamp).length;
    const ecpCnt   = merchants.filter(m => m.ecp).length;
    const pct      = total ? Math.round((complete / total) * 100) : 0;
    return { total, complete, inReview, overdue, pending, totalExp, highExp, vampCnt, ecpCnt, pct };
  }, [merchants]);

  const statusData = [
    { name: "Complete",   value: stats.complete,  color: "#22c55e" },
    { name: "In Review",  value: stats.inReview,  color: "#f59e0b" },
    { name: "Pending",    value: stats.pending,   color: "#64748b" },
    { name: "Overdue",    value: stats.overdue,   color: "#ef4444" },
  ];

  const industryData = useMemo(() => {
    const map = {};
    merchants.forEach(m => { map[m.industry] = (map[m.industry] || 0) + m.exposure; });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
  }, [merchants]);

  const tierData = useMemo(() => {
    const map = { Low: 0, Medium: 0, High: 0 };
    merchants.forEach(m => { map[m.riskTier] = (map[m.riskTier] || 0) + m.exposure; });
    return [
      { name: "Low",    value: map.Low,    color: "#22c55e" },
      { name: "Medium", value: map.Medium, color: "#f59e0b" },
      { name: "High",   value: map.High,   color: "#ef4444" },
    ];
  }, [merchants]);

  const cbData = useMemo(() => {
    const map = {};
    merchants.forEach(m => {
      if (!map[m.industry]) map[m.industry] = { sum: 0, count: 0 };
      map[m.industry].sum += m.chargeback;
      map[m.industry].count += 1;
    });
    return Object.entries(map)
      .map(([industry, v]) => ({ industry, rate: +(v.sum / v.count).toFixed(2) }))
      .sort((a,b) => b.rate - a.rate);
  }, [merchants]);

  // ── Filtered / sorted merchants ──
  const filtered = useMemo(() => {
    return merchants
      .filter(m => {
        const q = search.toLowerCase();
        if (q && !m.name.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q) && !m.industry.toLowerCase().includes(q)) return false;
        if (fStatus !== "All Statuses"   && m.reviewStatus !== fStatus)   return false;
        if (fTier   !== "All Tiers"      && m.riskTier     !== fTier)     return false;
        if (fReviewer !== "All Reviewers"&& m.reviewer     !== fReviewer) return false;
        if (fIndustry !== "All Industries" && m.industry   !== fIndustry) return false;
        return true;
      })
      .sort((a, b) => {
        let av = a[sortCol], bv = b[sortCol];
        if (typeof av === "string") { av = av.toLowerCase(); bv = (bv || "").toLowerCase(); }
        if (av == null) return 1;
        if (bv == null) return -1;
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ?  1 : -1;
        return 0;
      });
  }, [merchants, search, fStatus, fTier, fReviewer, fIndustry, sortCol, sortDir]);

  const handleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortCol(col); setSortDir("asc"); }
  };

  const SortIcon = ({ col }) =>
    sortCol !== col
      ? <span style={{ color: "#334155" }}> ↕</span>
      : <span style={{ color: "#60a5fa" }}>{sortDir === "asc" ? " ↑" : " ↓"}</span>;

  // ── Styles ──
  const S = {
    root:  { background: "#0a0f1a", minHeight: "100vh", fontFamily: "'Sora', sans-serif", color: "#e2e8f0" },
    header: {
      background: "linear-gradient(135deg,#0d1828 0%,#0f172a 100%)",
      borderBottom: "1px solid rgba(59,130,246,0.2)",
      padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between",
      position: "sticky", top: 0, zIndex: 100,
    },
    nav: {
      display: "flex", gap: 2, padding: "0 32px",
      background: "#0d1828", borderBottom: "1px solid rgba(255,255,255,0.05)",
      position: "sticky", top: 65, zIndex: 99,
    },
    navTab: (active) => ({
      padding: "11px 18px", fontSize: 11, fontWeight: active ? 600 : 400,
      color: active ? "#60a5fa" : "#64748b",
      borderBottom: active ? "2px solid #3b82f6" : "2px solid transparent",
      cursor: "pointer", letterSpacing: "0.04em", transition: "color 0.15s",
      fontFamily: "'DM Mono', monospace", textTransform: "uppercase", whiteSpace: "nowrap",
    }),
    body:  { padding: "28px 32px" },
    row:   { display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" },
    th: {
      padding: "8px 12px", textAlign: "left", fontSize: 10,
      fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em",
      color: "#475569", textTransform: "uppercase",
      borderBottom: "1px solid rgba(255,255,255,0.06)",
      cursor: "pointer", whiteSpace: "nowrap", userSelect: "none",
    },
    td: {
      padding: "10px 12px", fontSize: 12, color: "#cbd5e1",
      borderBottom: "1px solid rgba(255,255,255,0.04)", whiteSpace: "nowrap",
    },
    input: {
      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 6, padding: "7px 12px", color: "#e2e8f0",
      fontSize: 12, fontFamily: "'DM Mono', monospace", outline: "none",
    },
    select: {
      background: "#0d1828", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 6, padding: "7px 10px", color: "#94a3b8",
      fontSize: 11, fontFamily: "'DM Mono', monospace", outline: "none", cursor: "pointer",
    },
  };

  if (loading) return (
    <div style={{ ...S.root, display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 13, fontFamily: "'DM Mono', monospace", color: "#475569", letterSpacing: "0.1em" }}>
          LOADING PORTFOLIO DATA…
        </div>
        <div style={{ marginTop: 12, width: 200, height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
          <div style={{ width: "60%", height: "100%", background: "#3b82f6", borderRadius: 2, animation: "pulse 1.5s ease-in-out infinite" }} />
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ ...S.root, display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
      <div style={{ textAlign: "center", color: "#ef4444", fontFamily: "'DM Mono', monospace" }}>
        <div style={{ fontSize: 14 }}>⚠ {error}</div>
        <div style={{ fontSize: 11, color: "#475569", marginTop: 8 }}>Check that public/merchants.json exists and is valid JSON.</div>
      </div>
    </div>
  );

  // ── OVERVIEW TAB ──────────────────────────────────────────────────────────
  const OverviewTab = () => (
    <>
      <div style={S.row}>
        <KpiCard label="Total Merchants"    value={stats.total}               sub="Active processing accounts"         accent="#3b82f6" />
        <KpiCard label="Reviews Complete"   value={`${stats.complete}/${stats.total}`} sub={`${stats.pct}% of portfolio`} accent="#22c55e" />
        <KpiCard label="In Review"          value={stats.inReview}            sub="Analysis in progress"               accent="#f59e0b" />
        <KpiCard label="Overdue"            value={stats.overdue}             sub="Past due date"                      accent="#ef4444" />
        <KpiCard label="Total Exposure"     value={fmt(stats.totalExp)}       sub="Gross settlement exposure"          accent="#8b5cf6" />
        <KpiCard label="High-Risk Exposure" value={fmt(stats.highExp)}        sub={`${stats.totalExp ? Math.round(stats.highExp/stats.totalExp*100) : 0}% of portfolio`} accent="#ef4444" />
      </div>

      <Card style={{ marginBottom: 20 }}>
        <CardTitle right={<span style={{ color: "#22c55e", fontWeight: 700 }}>{stats.pct}% Complete</span>}>
          2025 Annual Credit Review — Cycle Progress
        </CardTitle>
        <ProgressBar value={stats.pct} color="#3b82f6" />
        <div style={{ display: "flex", gap: 24, marginTop: 14, flexWrap: "wrap" }}>
          {statusData.map(d => (
            <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: d.color }} />
              <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: "#94a3b8" }}>
                {d.name}: <strong style={{ color: d.color }}>{d.value}</strong>
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Card style={{ flex: 1, minWidth: 260 }}>
          <CardTitle>Review Status Distribution</CardTitle>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {statusData.map((d,i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
            {statusData.map(d => (
              <div key={d.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color }} />
                  <span style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'DM Mono', monospace" }}>{d.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 80 }}><ProgressBar value={stats.total ? (d.value/stats.total)*100 : 0} color={d.color} /></div>
                  <span style={{ fontSize: 11, color: d.color, fontFamily: "'DM Mono', monospace", width: 20, textAlign: "right" }}>{d.value}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card style={{ flex: 2, minWidth: 320 }}>
          <CardTitle>Exposure by Industry</CardTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={industryData} layout="vertical" margin={{ left: 0, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
              <XAxis type="number" tickFormatter={v => fmt(v)} tick={{ fill: "#475569", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} width={90} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="value" radius={[0,4,4,0]} barSize={14}>
                {industryData.map((d,i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ flex: 1, minWidth: 220 }}>
          <CardTitle>Exposure by Risk Tier</CardTitle>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={tierData} cx="50%" cy="50%" outerRadius={60} paddingAngle={3} dataKey="value">
                {tierData.map((d,i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {tierData.map(d => (
              <div key={d.name} style={{ display: "flex", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color }} />
                  <span style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'DM Mono', monospace" }}>{d.name}</span>
                </div>
                <span style={{ fontSize: 11, color: d.color, fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>{fmt(d.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );

  // ── ACR TRACKER TAB ──────────────────────────────────────────────────────
  const TrackerTab = () => (
    <>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <input placeholder="Search merchant, ID, industry…" value={search}
          onChange={e => setSearch(e.target.value)} style={{ ...S.input, width: 240 }} />
        {[
          [fStatus,   setFStatus,   STATUS_OPTIONS],
          [fTier,     setFTier,     RISK_TIERS],
          [fReviewer, setFReviewer, REVIEWERS],
          [fIndustry, setFIndustry, INDUSTRIES],
        ].map(([val, setter, opts], i) => (
          <select key={i} value={val} onChange={e => setter(e.target.value)} style={S.select}>
            {opts.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        <span style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace", marginLeft: "auto" }}>
          {filtered.length} of {merchants.length} merchants
        </span>
      </div>

      <Card style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {[["id","ID"],["name","Merchant"],["industry","Industry"],["segment","Segment"],
                ["exposure","Exposure"],["rating","Rating"],["riskTier","Risk Tier"],
                ["reviewStatus","Status"],["reviewer","Reviewer"],["dueDate","Due Date"],["chargeback","CB Rate"]
              ].map(([col, lbl]) => (
                <th key={col} style={S.th} onClick={() => handleSort(col)}>
                  {lbl}<SortIcon col={col} />
                </th>
              ))}
              <th style={S.th}>Detail</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(m => (
              <tr key={m.id} style={{ cursor: "pointer", transition: "background 0.1s" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.05)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <td style={{ ...S.td, color: "#475569", fontFamily: "'DM Mono', monospace" }}>{m.id}</td>
                <td style={{ ...S.td, color: "#f1f5f9", fontWeight: 600 }}>{m.name}</td>
                <td style={S.td}>{m.industry}</td>
                <td style={{ ...S.td, color: "#64748b", fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{m.segment}</td>
                <td style={{ ...S.td, fontFamily: "'DM Mono', monospace", color: "#93c5fd" }}>{fmt(m.exposure)}</td>
                <td style={{ ...S.td, fontFamily: "'DM Mono', monospace", color: RATING_COLOR(m.rating) }}>{m.rating}</td>
                <td style={S.td}><TierBadge tier={m.riskTier} /></td>
                <td style={S.td}><Badge status={m.reviewStatus} /></td>
                <td style={{ ...S.td, color: "#64748b", fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{m.reviewer}</td>
                <td style={{ ...S.td, fontFamily: "'DM Mono', monospace", fontSize: 11,
                  color: m.reviewStatus === "Overdue" ? "#ef4444" : "#94a3b8" }}>{m.dueDate}</td>
                <td style={{ ...S.td, fontFamily: "'DM Mono', monospace",
                  color: m.chargeback > 1 ? "#ef4444" : m.chargeback > 0.5 ? "#f59e0b" : "#22c55e" }}>
                  {(m.chargeback * 100).toFixed(0)} bps
                </td>
                <td style={S.td}>
                  <button onClick={() => setSelected(m)} style={{
                    background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)",
                    color: "#60a5fa", borderRadius: 4, padding: "3px 10px", cursor: "pointer",
                    fontSize: 10, fontFamily: "'DM Mono', monospace",
                  }}>View →</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 0", color: "#475569", fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
            No merchants match current filters
          </div>
        )}
      </Card>
    </>
  );

  // ── RISK ANALYSIS TAB ─────────────────────────────────────────────────────
  const RiskTab = () => (
    <>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Card style={{ flex: 2, minWidth: 320 }}>
          <CardTitle right={<span style={{ color: "#ef4444" }}>Threshold: 100 bps</span>}>
            Avg. Chargeback Rate by Industry
          </CardTitle>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={cbData} margin={{ right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="industry" tick={{ fill: "#475569", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `${(v*100).toFixed(0)}`} tick={{ fill: "#475569", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={v => [`${(v*100).toFixed(0)} bps`]} content={<ChartTip />} />
              <Bar dataKey="rate" radius={[4,4,0,0]} barSize={28}>
                {cbData.map((d,i) => <Cell key={i} fill={d.rate > 1 ? "#ef4444" : d.rate > 0.5 ? "#f59e0b" : "#22c55e"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ flex: 1, minWidth: 280 }}>
          <CardTitle>Top 5 Exposures</CardTitle>
          {[...merchants].sort((a,b) => b.exposure - a.exposure).slice(0,5).map(m => (
            <div key={m.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: "#cbd5e1" }}>{m.name}</span>
                <span style={{ fontSize: 12, color: "#93c5fd", fontFamily: "'DM Mono', monospace" }}>{fmt(m.exposure)}</span>
              </div>
              <ProgressBar value={stats.totalExp ? (m.exposure / stats.totalExp) * 100 * 4 : 0}
                color={TIER_CFG[m.riskTier]?.color || "#3b82f6"} />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
                <span style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace" }}>{m.industry}</span>
                <TierBadge tier={m.riskTier} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <div style={{ display: "flex", gap: 20, marginTop: 20, flexWrap: "wrap" }}>
        <Card style={{ flex: 1, minWidth: 260 }}>
          <CardTitle>Reviewer Workload</CardTitle>
          {REVIEWERS.slice(1).map(rv => {
            const assigned = merchants.filter(m => m.reviewer === rv);
            const done     = assigned.filter(m => m.reviewStatus === "Complete").length;
            const od       = assigned.filter(m => m.reviewStatus === "Overdue").length;
            const pct      = assigned.length ? Math.round((done / assigned.length) * 100) : 0;
            return (
              <div key={rv} style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "#cbd5e1", fontFamily: "'DM Mono', monospace" }}>{rv}</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    {od > 0 && <span style={{ fontSize: 10, color: "#ef4444", fontFamily: "'DM Mono', monospace" }}>⚠ {od} overdue</span>}
                    <span style={{ fontSize: 11, color: "#60a5fa", fontFamily: "'DM Mono', monospace" }}>{done}/{assigned.length}</span>
                  </div>
                </div>
                <ProgressBar value={pct} color={od > 0 ? "#f59e0b" : "#22c55e"} />
                <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", marginTop: 4 }}>{pct}% complete</div>
              </div>
            );
          })}
        </Card>

        <Card style={{ flex: 1, minWidth: 260 }}>
          <CardTitle>Industry Concentration</CardTitle>
          {industryData.slice(0,7).map(d => {
            const share = stats.totalExp ? (d.value / stats.totalExp) * 100 : 0;
            return (
              <div key={d.name} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'DM Mono', monospace" }}>{d.name}</span>
                  <span style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", fontWeight: 600,
                    color: share > 20 ? "#ef4444" : share > 12 ? "#f59e0b" : "#22c55e" }}>
                    {share.toFixed(1)}%
                  </span>
                </div>
                <ProgressBar value={share * 2} color={share > 20 ? "#ef4444" : share > 12 ? "#f59e0b" : "#3b82f6"} />
              </div>
            );
          })}
        </Card>

        <Card style={{ flex: 1, minWidth: 260 }}>
          <CardTitle>Active Risk Flags</CardTitle>
          {[
            { label: "VAMP Flagged",     count: stats.vampCnt,                                          desc: "Visa fraud monitoring",        color: "#ef4444" },
            { label: "ECP Flagged",      count: stats.ecpCnt,                                           desc: "MC excessive chargeback",      color: "#f59e0b" },
            { label: "Rolling Reserve",  count: merchants.filter(m => m.reserve !== "None").length,     desc: "Reserve in place",             color: "#f59e0b" },
            { label: "CB > 100 bps",     count: merchants.filter(m => m.chargeback > 1).length,         desc: "Above network threshold",      color: "#ef4444" },
            { label: "Overdue Reviews",  count: stats.overdue,                                          desc: "Past review deadline",         color: "#ef4444" },
          ].map(f => (
            <div key={f.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div>
                <div style={{ fontSize: 12, color: "#cbd5e1" }}>{f.label}</div>
                <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace" }}>{f.desc}</div>
              </div>
              <div style={{
                background: f.count > 0 ? `${f.color}20` : "rgba(34,197,94,0.1)",
                border: `1px solid ${f.count > 0 ? f.color : "#22c55e"}30`,
                color: f.count > 0 ? f.color : "#22c55e",
                borderRadius: 6, padding: "4px 12px", fontFamily: "'DM Mono', monospace",
                fontSize: 16, fontWeight: 700, minWidth: 36, textAlign: "center",
              }}>{f.count}</div>
            </div>
          ))}
        </Card>
      </div>
    </>
  );

  // ── NETWORK COMPLIANCE TAB ────────────────────────────────────────────────
  const ComplianceTab = () => (
    <>
      <div style={S.row}>
        <KpiCard label="VAMP Enrolled"  value={stats.vampCnt}                                      sub="Visa fraud monitoring program"      accent="#ef4444" />
        <KpiCard label="ECP Enrolled"   value={stats.ecpCnt}                                       sub="MC excessive chargeback program"    accent="#f59e0b" />
        <KpiCard label="Rolling Reserves" value={merchants.filter(m => m.reserve !== "None").length} sub="Merchants with active reserves"  accent="#8b5cf6" />
        <KpiCard label="CB > 100 bps"   value={merchants.filter(m => m.chargeback > 1).length}    sub="Above Visa/MC threshold"            accent="#ef4444" />
      </div>

      <Card style={{ marginBottom: 20, overflowX: "auto" }}>
        <CardTitle>Network Compliance Status — All Merchants</CardTitle>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Merchant","Industry","CB Rate","VAMP","ECP","Reserve","Network Risk"].map(h => (
                <th key={h} style={S.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {merchants.map(m => {
              const netRisk = m.vamp || m.ecp || m.chargeback > 1 ? "High"
                : m.chargeback > 0.5 || m.reserve !== "None" ? "Moderate" : "Clear";
              return (
                <tr key={m.id}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.05)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <td style={{ ...S.td, color: "#f1f5f9", fontWeight: 600 }}>{m.name}</td>
                  <td style={S.td}>{m.industry}</td>
                  <td style={{ ...S.td, fontFamily: "'DM Mono', monospace", fontWeight: 600,
                    color: m.chargeback > 1 ? "#ef4444" : m.chargeback > 0.5 ? "#f59e0b" : "#22c55e" }}>
                    {(m.chargeback * 100).toFixed(0)} bps {m.chargeback > 1 && "⚠"}
                  </td>
                  <td style={S.td}>
                    <span style={{ color: m.vamp ? "#ef4444" : "#22c55e", fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 600 }}>
                      {m.vamp ? "⚠ ENROLLED" : "✓ CLEAR"}
                    </span>
                  </td>
                  <td style={S.td}>
                    <span style={{ color: m.ecp ? "#ef4444" : "#22c55e", fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 600 }}>
                      {m.ecp ? "⚠ ENROLLED" : "✓ CLEAR"}
                    </span>
                  </td>
                  <td style={{ ...S.td, fontFamily: "'DM Mono', monospace", fontSize: 11,
                    color: m.reserve !== "None" ? "#f59e0b" : "#22c55e" }}>{m.reserve}</td>
                  <td style={S.td}>
                    <span style={{
                      color: netRisk === "High" ? "#ef4444" : netRisk === "Moderate" ? "#f59e0b" : "#22c55e",
                      background: netRisk === "High" ? "rgba(239,68,68,0.1)" : netRisk === "Moderate" ? "rgba(245,158,11,0.1)" : "rgba(34,197,94,0.1)",
                      border: `1px solid ${netRisk === "High" ? "#ef444430" : netRisk === "Moderate" ? "#f59e0b30" : "#22c55e30"}`,
                      borderRadius: 4, padding: "2px 8px", fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 600,
                    }}>{netRisk}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Card>
        <CardTitle>Threshold Reference — Visa & Mastercard Network Programs</CardTitle>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {[
            { network: "Visa",       program: "VAMP",        metric: "Fraud-to-Sales Ratio",   standard: "< 0.65%",  enhanced: "> 0.90%",  color: "#1a56db" },
            { network: "Visa",       program: "VDMP",        metric: "Chargeback Ratio",        standard: "< 0.65%",  enhanced: "> 0.90%",  color: "#1a56db" },
            { network: "Mastercard", program: "ECP (EMV)",   metric: "Chargeback Ratio",        standard: "< 1.50%",  enhanced: "> 3.00%",  color: "#eb5757" },
            { network: "Mastercard", program: "ECP (High)",  metric: "Monthly CB Count",        standard: "< 100/mo", enhanced: "> 300/mo", color: "#eb5757" },
          ].map((p,i) => (
            <div key={i} style={{ flex: 1, minWidth: 200, background: "rgba(255,255,255,0.02)",
              borderRadius: 8, padding: 16, borderTop: `3px solid ${p.color}` }}>
              <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>{p.network}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9", margin: "4px 0 8px" }}>{p.program}</div>
              <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'DM Mono', monospace", marginBottom: 10 }}>{p.metric}</div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 9, color: "#475569", fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>Standard</div>
                  <div style={{ fontSize: 13, color: "#22c55e", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>{p.standard}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, color: "#475569", fontFamily: "'DM Mono', monospace", textTransform: "uppercase" }}>Enhanced</div>
                  <div style={{ fontSize: 13, color: "#ef4444", fontFamily: "'DM Mono', monospace", fontWeight: 700 }}>{p.enhanced}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );

  return (
    <div style={S.root}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg,#1d4ed8,#3b82f6)",
            borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 800, color: "#fff" }}>FN</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", letterSpacing: "0.04em" }}>
              FIRST NATIONAL BANK
            </div>
            <div style={{ fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em" }}>
              MERCHANT ACQUIRING · CREDIT RISK MANAGEMENT
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {stats.overdue > 0 && (
            <div style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)",
              color: "#f87171", borderRadius: 6, padding: "4px 10px",
              fontSize: 11, fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>
              ⚠ {stats.overdue} OVERDUE REVIEW{stats.overdue > 1 ? "S" : ""}
            </div>
          )}
          <div style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace" }}>
            ACR CYCLE · FY 2025
          </div>
          <div style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)",
            color: "#60a5fa", borderRadius: 6, padding: "4px 12px",
            fontSize: 11, fontFamily: "'DM Mono', monospace" }}>
            {stats.pct}% COMPLETE
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, borderLeft: "1px solid rgba(255,255,255,0.08)", paddingLeft: 14 }}>
            <div style={{ fontSize: 11, color: "#64748b", fontFamily: "'DM Mono', monospace" }}>{user.displayName}</div>
            <button onClick={onLogout} style={{
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
              color: "#64748b", borderRadius: 4, padding: "4px 10px", cursor: "pointer",
              fontSize: 10, fontFamily: "'DM Mono', monospace",
            }}>Sign Out</button>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div style={S.nav}>
        {TABS.map((t, i) => (
          <div key={t} style={S.navTab(tab === i)} onClick={() => setTab(i)}>{t}</div>
        ))}
      </div>

      {/* Body */}
      <div style={S.body}>
        {tab === 0 && <OverviewTab />}
        {tab === 1 && <TrackerTab />}
        {tab === 2 && <RiskTab />}
        {tab === 3 && <ComplianceTab />}
      </div>

      {selected && <DetailDrawer m={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
