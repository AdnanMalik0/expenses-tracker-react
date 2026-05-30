import { useMemo } from 'react'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import '../../utils/chartSetup'
import { COLORS, CHART_DEFAULTS } from '../../utils/chartSetup'
import { getBinnedData } from '../../utils/binning'
import { fmt } from '../../utils/format'
import { useDashboard } from './DashboardContext'
import PayeeLookup from './PayeeLookup'
import './Charts.css'

function ChartCard({ title, subtitle, children, height = 'h-320', actions, footer }) {
  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div>
          <div className="chart-title">{title}</div>
          {subtitle && <div className="chart-subtitle">{subtitle}</div>}
        </div>
        {actions}
      </div>
      <div className={`chart-wrap ${height}`}>{children}</div>
      {footer}
    </div>
  )
}

/* ── Chart 1: Income vs Spent ─────────────────────────────────── */
function IncomeVsSpent({ bins, keys }) {
  const { currency } = useDashboard()
  const sym = currency.symbol

  const data = useMemo(() => ({
    labels: keys.map(k => bins[k].label),
    datasets: [
      { label: 'Income', data: keys.map(k => +bins[k].income.toFixed(2)), backgroundColor: 'rgba(52,211,153,0.75)', borderColor: '#34d399', borderWidth: 1.5, borderRadius: 4 },
      { label: 'Spent',  data: keys.map(k => +Math.abs(bins[k].spent).toFixed(2)), backgroundColor: 'rgba(248,113,113,0.75)', borderColor: '#f87171', borderWidth: 1.5, borderRadius: 4 },
    ],
  }), [bins, keys])

  const options = useMemo(() => ({
    ...CHART_DEFAULTS,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      ...CHART_DEFAULTS.plugins,
      tooltip: { ...CHART_DEFAULTS.plugins.tooltip, callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y, sym)}` } },
    },
    scales: {
      x: CHART_DEFAULTS.scales.x,
      y: { ...CHART_DEFAULTS.scales.y, ticks: { ...CHART_DEFAULTS.scales.y.ticks, callback: v => fmt(v, sym) } },
    },
  }), [sym])

  return <Bar data={data} options={options} />
}

/* ── Chart 2: Spend Trend ─────────────────────────────────────── */
function SpendTrend({ bins, keys }) {
  const { currency } = useDashboard()
  const sym = currency.symbol

  const data = useMemo(() => ({
    labels: keys.map(k => bins[k].label),
    datasets: [
      { label: 'Spending', data: keys.map(k => +Math.abs(bins[k].spent).toFixed(2)), borderColor: '#f87171', backgroundColor: 'rgba(248,113,113,0.1)', pointBackgroundColor: '#f87171', pointRadius: 4, pointHoverRadius: 7, tension: 0.35, fill: true },
      { label: 'Income',   data: keys.map(k => +bins[k].income.toFixed(2)),           borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.06)',  pointBackgroundColor: '#34d399', pointRadius: 4, pointHoverRadius: 7, tension: 0.35, fill: true },
    ],
  }), [bins, keys])

  const options = useMemo(() => ({
    ...CHART_DEFAULTS,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      ...CHART_DEFAULTS.plugins,
      tooltip: { ...CHART_DEFAULTS.plugins.tooltip, callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y, sym)}` } },
    },
    scales: {
      x: CHART_DEFAULTS.scales.x,
      y: { ...CHART_DEFAULTS.scales.y, ticks: { ...CHART_DEFAULTS.scales.y.ticks, callback: v => fmt(v, sym) } },
    },
  }), [sym])

  return <Line data={data} options={options} />
}

/* ── Chart 3: Savings / Loss ──────────────────────────────────── */
function Savings({ bins, keys }) {
  const { currency } = useDashboard()
  const sym = currency.symbol

  const data = useMemo(() => {
    const vals    = keys.map(k => +(bins[k].income + bins[k].spent).toFixed(2))
    const colors  = vals.map(v => v >= 0 ? 'rgba(52,211,153,0.8)' : 'rgba(248,113,113,0.8)')
    const borders = vals.map(v => v >= 0 ? '#34d399' : '#f87171')
    return {
      labels: keys.map(k => bins[k].label),
      datasets: [{ label: 'Net Savings', data: vals, backgroundColor: colors, borderColor: borders, borderWidth: 1.5, borderRadius: 4 }],
    }
  }, [bins, keys])

  const options = useMemo(() => ({
    ...CHART_DEFAULTS,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...CHART_DEFAULTS.plugins.tooltip,
        callbacks: {
          label: c => {
            const k = keys[c.dataIndex], b = bins[k]
            const saved = b.income + b.spent
            const pct = b.income > 0 ? ((saved / b.income) * 100).toFixed(1) : 0
            return [` Net Savings : ${fmt(saved, sym)}`, ` Income : ${fmt(b.income, sym)}`, ` Spent : ${fmt(Math.abs(b.spent), sym)}`, ` Saved % : ${pct}%`, ` Transactions: ${b.txns.length}`]
          },
        },
      },
    },
    scales: {
      x: CHART_DEFAULTS.scales.x,
      y: { ...CHART_DEFAULTS.scales.y, ticks: { ...CHART_DEFAULTS.scales.y.ticks, callback: v => fmt(v, sym) } },
    },
  }), [bins, keys, sym])

  return <Bar data={data} options={options} />
}

/* ── Chart 4: Expense Breakdown (doughnut) ────────────────────── */
function Breakdown({ onBarClick }) {
  const { filteredData, activePayees, currency } = useDashboard()
  const sym = currency.symbol

  const { labels, values, total, payeeMap } = useMemo(() => {
    const pm = {}
    const txnMap = {}
    for (const r of filteredData.filter(r => r.amount < 0)) {
      if (activePayees.size === 0 || activePayees.has(r.payee)) {
        pm[r.payee] = (pm[r.payee] || 0) + Math.abs(r.amount)
        ;(txnMap[r.payee] = txnMap[r.payee] || []).push(r)
      }
    }
    let entries = Object.entries(pm).sort((a, b) => b[1] - a[1])
    let labels, values
    if (entries.length > 12) {
      labels = [...entries.slice(0, 12).map(x => x[0]), 'Others']
      values = [...entries.slice(0, 12).map(x => +x[1].toFixed(2)), +entries.slice(12).reduce((s, x) => s + x[1], 0).toFixed(2)]
    } else {
      labels = entries.map(x => x[0])
      values = entries.map(x => +x[1].toFixed(2))
    }
    return { labels, values, total: values.reduce((s, v) => s + v, 0), payeeMap: txnMap }
  }, [filteredData, activePayees])

  const data = { labels, datasets: [{ data: values, backgroundColor: COLORS.slice(0, labels.length), borderColor: '#0f1117', borderWidth: 2, hoverBorderWidth: 3 }] }

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 600

  const options = useMemo(() => ({
    responsive: true, maintainAspectRatio: false, cutout: '60%',
    onClick: (e, elements) => {
      if (!elements.length || !onBarClick) return
      const payee = labels[elements[0].index]
      if (payee === 'Others') return
      const txns = payeeMap[payee] || []
      onBarClick(payee, txns, e.native)
    },
    plugins: {
      legend: {
        position: isMobile ? 'bottom' : 'right',
        labels: { color: '#8892a4', boxWidth: 10, boxHeight: 10, padding: isMobile ? 6 : 9, font: { size: 10 } },
      },
      tooltip: {
        ...CHART_DEFAULTS.plugins.tooltip,
        callbacks: { label: c => { const pct = total > 0 ? ((c.parsed / total) * 100).toFixed(1) : 0; return ` ${fmt(c.parsed, sym)} (${pct}%)` } },
      },
    },
  }), [total, sym, labels, payeeMap, onBarClick, isMobile])

  if (!labels.length) return <div className="empty-state"><span>🍩</span><p>No expense data</p></div>

  return <Doughnut data={data} options={options} />
}

/* ── Charts section (2×2 grid) ────────────────────────────────── */
export default function Charts({ onBarClick }) {
  const { filteredData, currentBin } = useDashboard()

  const { bins, keys } = useMemo(() => {
    const bins = getBinnedData(filteredData, currentBin)
    const keys = Object.keys(bins).sort()
    return { bins, keys }
  }, [filteredData, currentBin])

  if (!filteredData.length) return null

  return (
    <>
      <div className="chart-grid row-2 section-gap">
        <ChartCard title="⚖️ Net Income vs Net Spent" subtitle="Per period bin — grouped bar chart">
          <IncomeVsSpent bins={bins} keys={keys} />
        </ChartCard>
        <ChartCard title="📈 Monthly Spend Trend" subtitle="Spending & income trend over time">
          <SpendTrend bins={bins} keys={keys} />
        </ChartCard>
      </div>
      <div className="chart-grid row-2 section-gap">
        <ChartCard title="🏦 Savings / Loss Per Period" subtitle="Hover bars for detailed breakdown">
          <Savings bins={bins} keys={keys} />
        </ChartCard>
        <ChartCard
          title="🍩 Expense Breakdown"
          subtitle="Where your money is going"
          height="h-360"
          actions={<PayeeLookup />}
        >
          <Breakdown onBarClick={onBarClick} />
        </ChartCard>
      </div>
    </>
  )
}
