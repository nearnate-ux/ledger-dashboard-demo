import React, { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ChevronDown, ChevronUp, CheckCircle2, Circle } from "lucide-react";

// ---------- synthetic ledger data ----------
const ACCOUNTS = [
  "Kas",
  "Piutang Dagang",
  "Persediaan",
  "Utang Dagang",
  "Pendapatan Penjualan",
  "Beban Operasional",
];

const MEMO_POOL = [
  ["Penjualan tunai - Toko Grosir Melati", "Pendapatan Penjualan"],
  ["Pembayaran supplier - PT Sumber Air Jaya", "Utang Dagang"],
  ["Piutang tertagih - Distributor Wilayah Timur", "Piutang Dagang"],
  ["Pembelian stok minuman kemasan", "Persediaan"],
  ["Biaya pengiriman armada", "Beban Operasional"],
  ["Penjualan kredit - Warung Sinar Abadi", "Pendapatan Penjualan"],
  ["Pelunasan utang dagang bulan lalu", "Utang Dagang"],
  ["Retur pembelian - kemasan cacat", "Persediaan"],
  ["Setoran kas ke bank", "Kas"],
  ["Biaya gudang & penyimpanan", "Beban Operasional"],
];

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateEntries(days = 90) {
  const rand = seededRandom(42);
  const entries = [];
  const today = new Date();
  let id = 1;
  for (let d = days; d >= 0; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const perDay = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < perDay; i++) {
      const [desc, account] = MEMO_POOL[Math.floor(rand() * MEMO_POOL.length)];
      const isDebit = rand() > 0.48;
      const amount = Math.round((300000 + rand() * 4200000) / 1000) * 1000;
      entries.push({
        id: id++,
        date: date.toISOString().slice(0, 10),
        account,
        desc,
        debit: isDebit ? amount : 0,
        credit: isDebit ? 0 : amount,
        reconciled: rand() > 0.22,
      });
    }
  }
  return entries.reverse();
}

const ALL_ENTRIES = generateEntries(90);

const PERIODS = { "7H": 7, "30H": 30, "90H": 90 };

function formatIDR(n) {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

export default function LedgerDashboard() {
  const [period, setPeriod] = useState("30H");
  const [accountFilter, setAccountFilter] = useState("SEMUA");
  const [expandedId, setExpandedId] = useState(null);
  const [sortDir, setSortDir] = useState("desc");

  const days = PERIODS[period];

  const periodEntries = useMemo(() => {
    return ALL_ENTRIES.slice(-days * 2);
  }, [days]);

  const filteredEntries = useMemo(() => {
    let rows =
      accountFilter === "SEMUA"
        ? periodEntries
        : periodEntries.filter((e) => e.account === accountFilter);
    rows = [...rows].sort((a, b) =>
      sortDir === "desc" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    );
    return rows;
  }, [periodEntries, accountFilter, sortDir]);

  const totals = useMemo(() => {
    const totalDebit = periodEntries.reduce((s, e) => s + e.debit, 0);
    const totalCredit = periodEntries.reduce((s, e) => s + e.credit, 0);
    const unreconciled = periodEntries.filter((e) => !e.reconciled).length;
    return {
      totalDebit,
      totalCredit,
      net: totalCredit - totalDebit,
      unreconciled,
    };
  }, [periodEntries]);

  const chartData = useMemo(() => {
    const byDate = {};
    periodEntries.forEach((e) => {
      byDate[e.date] = (byDate[e.date] || 0) + (e.credit - e.debit);
    });
    const dates = Object.keys(byDate).sort();
    let running = 8500000;
    return dates.map((date) => {
      running += byDate[date];
      return { date: date.slice(5), saldo: running };
    });
  }, [periodEntries]);

  return (
    <div
      style={{
        fontFamily: "'Inter', sans-serif",
        background: "var(--paper)",
        minHeight: "100%",
        padding: "32px 20px",
        color: "var(--ink)",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,500;8..60,700&family=JetBrains+Mono:wght@400;500;700&family=Inter:wght@400;500;600&display=swap');
        :root {
          --paper: #EAF0E3;
          --paper-line: #C4D2B8;
          --card: #F5F8F1;
          --ink: #1E2A38;
          --ink-soft: #5C6B62;
          --red: #9C3B2E;
          --teal: #2F6F5E;
          --brass: #A67C3D;
        }
        .lg-serif { font-family: 'Source Serif 4', Georgia, serif; }
        .lg-mono { font-family: 'JetBrains Mono', monospace; }
        .lg-row:hover { background: rgba(47,111,94,0.06); cursor: pointer; }
        .lg-btn {
          border: 1px solid var(--paper-line);
          background: transparent;
          color: var(--ink-soft);
          padding: 6px 14px;
          border-radius: 3px;
          font-size: 13px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
        }
        .lg-btn.active {
          background: var(--ink);
          color: var(--paper);
          border-color: var(--ink);
        }
      `}</style>

      {/* header */}
      <div style={{ maxWidth: 980, margin: "0 auto 28px" }}>
        <div
          style={{
            fontSize: 11,
            letterSpacing: "0.14em",
            color: "var(--ink-soft)",
            marginBottom: 6,
            textTransform: "uppercase",
          }}
        >
          Demo Portofolio — Data Simulasi
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="lg-serif" style={{ fontSize: 30, fontWeight: 700, margin: 0 }}>
              Buku Besar — Segar Distribusi Nusantara
            </h1>
            <div style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4 }}>
              Ringkasan arus kas & jurnal harian, distributor minuman
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {Object.keys(PERIODS).map((p) => (
              <button
                key={p}
                className={`lg-btn ${period === p ? "active" : ""}`}
                onClick={() => setPeriod(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* stat cards */}
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto 20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 12,
        }}
      >
        <StatCard label="Total Debit" value={formatIDR(totals.totalDebit)} color="var(--red)" />
        <StatCard label="Total Kredit" value={formatIDR(totals.totalCredit)} color="var(--teal)" />
        <StatCard
          label="Arus Kas Bersih"
          value={(totals.net >= 0 ? "+" : "") + formatIDR(totals.net)}
          color={totals.net >= 0 ? "var(--teal)" : "var(--red)"}
        />
        <SealCard unreconciled={totals.unreconciled} />
      </div>

      {/* chart */}
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto 20px",
          background: "var(--card)",
          border: "1px solid var(--paper-line)",
          borderRadius: 4,
          padding: "18px 18px 6px",
        }}
      >
        <div className="lg-serif" style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
          Saldo Kas Berjalan
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--paper-line)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
              axisLine={{ stroke: "var(--paper-line)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${Math.round(v / 1000000)}jt`}
              width={40}
            />
            <Tooltip
              formatter={(v) => formatIDR(v)}
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--paper-line)",
                borderRadius: 4,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 12,
              }}
            />
            <Line
              type="monotone"
              dataKey="saldo"
              stroke="var(--ink)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "var(--teal)" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* account filter */}
      <div style={{ maxWidth: 980, margin: "0 auto 12px", display: "flex", gap: 6, flexWrap: "wrap" }}>
        {["SEMUA", ...ACCOUNTS].map((a) => (
          <button
            key={a}
            className={`lg-btn ${accountFilter === a ? "active" : ""}`}
            onClick={() => setAccountFilter(a)}
          >
            {a}
          </button>
        ))}
      </div>

      {/* ledger table */}
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto",
          background: "var(--card)",
          border: "1px solid var(--paper-line)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          className="lg-mono"
          style={{
            display: "grid",
            gridTemplateColumns: "90px 1fr 130px 130px 90px",
            padding: "10px 16px",
            fontSize: 11,
            color: "var(--ink-soft)",
            borderBottom: "1px solid var(--paper-line)",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          <div
            style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}
            onClick={() => setSortDir(sortDir === "desc" ? "asc" : "desc")}
          >
            Tanggal {sortDir === "desc" ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          </div>
          <div>Keterangan</div>
          <div style={{ textAlign: "right" }}>Debit</div>
          <div style={{ textAlign: "right" }}>Kredit</div>
          <div style={{ textAlign: "center" }}>Status</div>
        </div>

        {filteredEntries.slice(0, 40).map((e) => (
          <div key={e.id}>
            <div
              className="lg-row lg-mono"
              style={{
                display: "grid",
                gridTemplateColumns: "90px 1fr 130px 130px 90px",
                padding: "9px 16px",
                fontSize: 12.5,
                borderBottom: "1px solid var(--paper-line)",
                alignItems: "center",
              }}
              onClick={() => setExpandedId(expandedId === e.id ? null : e.id)}
            >
              <div>{e.date.slice(5)}</div>
              <div style={{ fontFamily: "Inter, sans-serif", color: "var(--ink)" }}>{e.desc}</div>
              <div style={{ textAlign: "right", color: "var(--red)" }}>
                {e.debit ? formatIDR(e.debit) : "—"}
              </div>
              <div style={{ textAlign: "right", color: "var(--teal)" }}>
                {e.credit ? formatIDR(e.credit) : "—"}
              </div>
              <div style={{ display: "flex", justifyContent: "center" }}>
                {e.reconciled ? (
                  <CheckCircle2 size={15} color="var(--teal)" />
                ) : (
                  <Circle size={15} color="var(--ink-soft)" />
                )}
              </div>
            </div>
            {expandedId === e.id && (
              <div
                style={{
                  padding: "10px 16px 14px 106px",
                  fontSize: 12,
                  color: "var(--ink-soft)",
                  background: "rgba(47,111,94,0.05)",
                  borderBottom: "1px solid var(--paper-line)",
                }}
              >
                Akun: <b style={{ color: "var(--ink)" }}>{e.account}</b> &nbsp;•&nbsp; Ref#{" "}
                <span className="lg-mono">JRN-{String(e.id).padStart(5, "0")}</span> &nbsp;•&nbsp;{" "}
                {e.reconciled ? "Sudah direkonsiliasi" : "Menunggu rekonsiliasi bank"}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ maxWidth: 980, margin: "16px auto 0", fontSize: 11, color: "var(--ink-soft)" }}>
        Data pada dashboard ini disimulasikan untuk keperluan demo portofolio.
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div
      style={{
        background: "var(--card)",
        border: "1px solid var(--paper-line)",
        borderRadius: 4,
        padding: "14px 16px",
      }}
    >
      <div style={{ fontSize: 11, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </div>
      <div className="lg-mono" style={{ fontSize: 19, fontWeight: 700, color, marginTop: 4 }}>
        {value}
      </div>
    </div>
  );
}

function SealCard({ unreconciled }) {
  const ok = unreconciled === 0;
  return (
    <div
      style={{
        background: "var(--card)",
        border: "1px solid var(--paper-line)",
        borderRadius: 4,
        padding: "14px 16px",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          border: `2px dashed ${ok ? "var(--teal)" : "var(--brass)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: "rotate(-8deg)",
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 9, fontWeight: 700, color: ok ? "var(--teal)" : "var(--brass)" }}>
          {ok ? "✓" : unreconciled}
        </span>
      </div>
      <div>
        <div style={{ fontSize: 11, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Belum Rekonsiliasi
        </div>
        <div className="lg-mono" style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>
          {unreconciled} entri
        </div>
      </div>
    </div>
  );
}
