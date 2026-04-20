import './MasarifLogo.css'

export default function MasarifLogo({ size = 'md' }) {
  return (
    <div className={`masarif-logo masarif-logo--${size}`}>
      <div className="masarif-logo-icon">
        <svg className="masarif-chart-bg" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="6"  y="52" width="10" height="22" rx="2" fill="#fbbf24"/>
          <rect x="20" y="36" width="10" height="38" rx="2" fill="#fbbf24"/>
          <rect x="34" y="44" width="10" height="30" rx="2" fill="#fbbf24"/>
          <rect x="48" y="24" width="10" height="50" rx="2" fill="#fbbf24"/>
          <rect x="62" y="38" width="10" height="36" rx="2" fill="#fbbf24"/>
        </svg>
        <span className="masarif-meem">م</span>
      </div>
      <span className="masarif-logo-name">Masarif</span>
    </div>
  )
}
