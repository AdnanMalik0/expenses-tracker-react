import { useMemo } from 'react'
import { fmt } from '../../utils/format'
import { getBinnedData } from '../../utils/binning'
import { useDashboard } from './DashboardContext'
import './KPIRow.css'

export default function KPIRow() {
  const { filteredData, allData, excludedKeys, currentBin, currency } = useDashboard()
  const sym = currency.symbol

  const kpis = useMemo(() => {
    const income  = filteredData.filter(r => r.amount > 0).reduce((s, r) => s + r.amount, 0)
    const spent   = filteredData.filter(r => r.amount < 0).reduce((s, r) => s + r.amount, 0)
    const net     = income + spent
    const bins    = getBinnedData(filteredData, currentBin)
    const bkeys   = Object.keys(bins)
    const avgSav  = bkeys.length ? bkeys.reduce((s, k) => s + (bins[k].income + bins[k].spent), 0) / bkeys.length : 0
    const inclCount = allData.filter(r => !excludedKeys.has(r._key)).length

    return {
      income, spent: Math.abs(spent), net, avgSav,
      txns: filteredData.length,
      incomeCount: filteredData.filter(r => r.amount > 0).length,
      spentCount:  filteredData.filter(r => r.amount < 0).length,
      periods: bkeys.length,
      inclCount,
      exclCount: excludedKeys.size,
    }
  }, [filteredData, allData, excludedKeys, currentBin])

  return (
    <div className="kpi-row">
      <div className="kpi income">
        <div className="kpi-label">💚 Total Income</div>
        <div className="kpi-value pos">{fmt(kpis.income, sym)}</div>
        <div className="kpi-sub">{kpis.incomeCount} income txns</div>
      </div>
      <div className="kpi spent">
        <div className="kpi-label">🔴 Total Spent</div>
        <div className="kpi-value neg">{fmt(kpis.spent, sym)}</div>
        <div className="kpi-sub">{kpis.spentCount} expense txns</div>
      </div>
      <div className="kpi net">
        <div className="kpi-label">🔵 Net Balance</div>
        <div className={`kpi-value ${kpis.net >= 0 ? 'pos' : 'neg'}`}>{fmt(kpis.net, sym)}</div>
        <div className="kpi-sub">{kpis.net >= 0 ? 'Surplus ✅' : 'Deficit ⚠️'}</div>
      </div>
      <div className="kpi savings">
        <div className="kpi-label">🟡 Avg Monthly Savings</div>
        <div className={`kpi-value ${kpis.avgSav >= 0 ? 'pos' : 'neg'}`}>{fmt(kpis.avgSav, sym)}</div>
        <div className="kpi-sub">across {kpis.periods} periods</div>
      </div>
      <div className="kpi txns">
        <div className="kpi-label">📋 Transactions</div>
        <div className="kpi-value neu">{kpis.txns.toLocaleString()}</div>
        <div className="kpi-sub">{kpis.inclCount} included · {kpis.exclCount} excluded</div>
      </div>
    </div>
  )
}
