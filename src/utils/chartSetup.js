import {
  Chart, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js'
import 'chartjs-adapter-date-fns'

Chart.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler)

export const COLORS = [
  '#4f8ef7','#34d399','#f87171','#fbbf24','#a78bfa',
  '#fb923c','#38bdf8','#f472b6','#4ade80','#e879f9',
  '#facc15','#60a5fa','#f43f5e','#2dd4bf','#c084fc',
]

export const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#8892a4', boxRadius: 4, padding: 14, font: { size: 11 } } },
    tooltip: {
      backgroundColor: '#1a1d27', borderColor: '#2e3250', borderWidth: 1,
      titleColor: '#e2e8f0', bodyColor: '#8892a4', padding: 10, cornerRadius: 8,
    },
  },
  scales: {
    x: { ticks: { color: '#8892a4', maxRotation: 45, autoSkip: true, maxTicksLimit: 7, font: { size: 10 } }, grid: { color: '#2e3250' } },
    y: { ticks: { color: '#8892a4', font: { size: 10 } }, grid: { color: '#2e3250' } },
  },
}
