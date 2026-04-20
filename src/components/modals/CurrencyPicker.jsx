import { useState, useEffect, useRef, useCallback } from 'react'
import './CurrencyPicker.css'

const CURRENCIES = [
  // Middle East
  { symbol: 'د.إ',  code: 'AED', name: 'UAE Dirham',           flag: '🇦🇪' },
  { symbol: 'ر.س',  code: 'SAR', name: 'Saudi Riyal',          flag: '🇸🇦' },
  { symbol: 'د.ك',  code: 'KWD', name: 'Kuwaiti Dinar',        flag: '🇰🇼' },
  { symbol: 'ر.ق',  code: 'QAR', name: 'Qatari Riyal',         flag: '🇶🇦' },
  { symbol: 'ر.ع.', code: 'OMR', name: 'Omani Rial',           flag: '🇴🇲' },
  { symbol: 'BD',   code: 'BHD', name: 'Bahraini Dinar',       flag: '🇧🇭' },
  { symbol: 'JD',   code: 'JOD', name: 'Jordanian Dinar',      flag: '🇯🇴' },
  { symbol: '₪',    code: 'ILS', name: 'Israeli Shekel',       flag: '🇮🇱' },
  { symbol: 'ل.ل',  code: 'LBP', name: 'Lebanese Pound',       flag: '🇱🇧' },
  { symbol: 'E£',   code: 'EGP', name: 'Egyptian Pound',       flag: '🇪🇬' },
  { symbol: 'ع.د',  code: 'IQD', name: 'Iraqi Dinar',          flag: '🇮🇶' },
  { symbol: '﷼',    code: 'IRR', name: 'Iranian Rial',          flag: '🇮🇷' },
  { symbol: 'S.P',  code: 'SYP', name: 'Syrian Pound',         flag: '🇸🇾' },
  { symbol: 'YR',   code: 'YER', name: 'Yemeni Rial',          flag: '🇾🇪' },
  // Major global
  { symbol: '£',    code: 'GBP', name: 'British Pound',        flag: '🇬🇧' },
  { symbol: '$',    code: 'USD', name: 'US Dollar',             flag: '🇺🇸' },
  { symbol: '€',    code: 'EUR', name: 'Euro',                  flag: '🇪🇺' },
  { symbol: '$',    code: 'CAD', name: 'Canadian Dollar',       flag: '🇨🇦' },
  { symbol: '$',    code: 'AUD', name: 'Australian Dollar',     flag: '🇦🇺' },
  { symbol: '¥',    code: 'JPY', name: 'Japanese Yen',          flag: '🇯🇵' },
  { symbol: '¥',    code: 'CNY', name: 'Chinese Yuan',          flag: '🇨🇳' },
  { symbol: 'Fr',   code: 'CHF', name: 'Swiss Franc',           flag: '🇨🇭' },
  { symbol: '₹',    code: 'INR', name: 'Indian Rupee',          flag: '🇮🇳' },
  { symbol: 'R$',   code: 'BRL', name: 'Brazilian Real',        flag: '🇧🇷' },
  { symbol: 'kr',   code: 'SEK', name: 'Swedish Krona',         flag: '🇸🇪' },
  { symbol: 'kr',   code: 'NOK', name: 'Norwegian Krone',       flag: '🇳🇴' },
  { symbol: 'kr',   code: 'DKK', name: 'Danish Krone',          flag: '🇩🇰' },
  { symbol: 'zł',   code: 'PLN', name: 'Polish Zloty',          flag: '🇵🇱' },
  { symbol: '₺',    code: 'TRY', name: 'Turkish Lira',          flag: '🇹🇷' },
  { symbol: '₩',    code: 'KRW', name: 'South Korean Won',      flag: '🇰🇷' },
  { symbol: '$',    code: 'SGD', name: 'Singapore Dollar',      flag: '🇸🇬' },
  { symbol: 'R',    code: 'ZAR', name: 'South African Rand',    flag: '🇿🇦' },
  { symbol: 'Mex$', code: 'MXN', name: 'Mexican Peso',          flag: '🇲🇽' },
]

const COUNTRY_CURRENCY = {
  GB:'GBP', US:'USD', CA:'CAD', AU:'AUD', NZ:'NZD',
  DE:'EUR', FR:'EUR', IT:'EUR', ES:'EUR', PT:'EUR', NL:'EUR', BE:'EUR', AT:'EUR', IE:'EUR', GR:'EUR', FI:'EUR',
  JP:'JPY', CN:'CNY', CH:'CHF', IN:'INR', BR:'BRL',
  SE:'SEK', NO:'NOK', DK:'DKK', PL:'PLN', TR:'TRY', KR:'KRW', SG:'SGD', ZA:'ZAR', MX:'MXN',
  // Middle East
  AE:'AED', SA:'SAR', KW:'KWD', QA:'QAR', OM:'OMR', BH:'BHD', JO:'JOD', IL:'ILS', LB:'LBP',
  EG:'EGP', IQ:'IQD', IR:'IRR', SY:'SYP', YE:'YER',
}

export default function CurrencyPicker({ onConfirm, onCancel }) {
  const [selected, setSelected] = useState(CURRENCIES[0])
  const [customSymbol, setCustomSymbol] = useState('')
  const [detectionText, setDetectionText] = useState('Detecting location…')
  const gridWrapRef = useRef(null)
  const itemRefs = useRef({})

  const scrollToCode = useCallback((code) => {
    const wrap = gridWrapRef.current
    const el = itemRefs.current[code]
    if (!wrap || !el) return
    const wrapTop = wrap.getBoundingClientRect().top
    const elTop = el.getBoundingClientRect().top
    wrap.scrollTop += elTop - wrapTop - wrap.clientHeight / 2 + el.clientHeight / 2
  }, [])

  useEffect(() => {
    const detect = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4000) })
        const data = await res.json()
        const cc = (data.country_code || '').toUpperCase()
        const code = COUNTRY_CURRENCY[cc] || 'GBP'
        const detected = CURRENCIES.find(c => c.code === code) || CURRENCIES[0]
        setSelected(detected)
        setDetectionText(`Based on your location (${data.country_name || cc}), we suggest ${detected.name} (${detected.symbol})`)
        setTimeout(() => scrollToCode(detected.code), 50)
      } catch {
        setDetectionText('Could not detect location — please pick your currency below.')
      }
    }
    detect()
  }, [scrollToCode])

  const handleCustomInput = (val) => {
    setCustomSymbol(val)
    if (val.trim()) setSelected({ symbol: val.trim(), code: 'CUSTOM', name: 'Custom', flag: '🏳️' })
  }

  const handleConfirm = () => {
    onConfirm(selected)
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-box">
        <div className="modal-title">💱 Select Your Currency</div>
        <div className="modal-subtitle">
          We detected your likely currency based on your location. Confirm or choose a different one — this only changes the display symbol, no conversion is applied.
        </div>

        <div className="currency-detected">
          <span className="det-icon">🌍</span>
          <span className="det-text">{detectionText}</span>
        </div>

        <div className="modal-section-label">Choose Currency</div>
        <div className="currency-grid-wrap" ref={gridWrapRef}>
          <div className="currency-grid">
            {CURRENCIES.map(c => (
              <div
                key={c.code}
                ref={el => { itemRefs.current[c.code] = el }}
                className={`currency-btn${selected.code === c.code && !customSymbol ? ' selected' : ''}`}
                onClick={() => { setSelected(c); setCustomSymbol('') }}
              >
                <span className="cur-symbol">{c.flag} {c.symbol}</span>
                <span className="cur-name">{c.code}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <div className="modal-section-label" style={{ marginBottom: 6 }}>Or type a custom symbol</div>
          <input
            className="modal-select"
            placeholder="e.g. ¥, ₹, kr, zł …"
            value={customSymbol}
            onChange={e => handleCustomInput(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onCancel}>← Cancel</button>
          <button className="btn btn-primary" onClick={handleConfirm}>✓ Confirm Currency</button>
        </div>
      </div>
    </div>
  )
}
