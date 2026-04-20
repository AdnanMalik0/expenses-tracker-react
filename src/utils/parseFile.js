import * as XLSX from 'xlsx'
import { smartSplit } from './date'

export function parseCSVRaw(file) {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = e => {
      const lines = e.target.result.split(/\r?\n/).filter(l => l.trim())
      if (!lines.length) return resolve({ headers: [], rows: [] })
      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
      const rows = []
      for (let i = 1; i < lines.length; i++) {
        const vals = smartSplit(lines[i])
        if (vals.length < 2) continue
        const obj = {}
        headers.forEach((h, idx) => { obj[h] = (vals[idx] || '').trim().replace(/^"|"$/g, '') })
        rows.push(obj)
      }
      resolve({ headers, rows })
    }
    reader.readAsText(file)
  })
}

// Sequential 3-strategy cascade — do NOT simplify.
// iOS Safari has an ArrayBuffer decompression bug that breaks single-strategy parsing.
export function parseExcelRaw(file) {
  return new Promise(resolve => {
    const toBinary = (buf) => {
      const bytes = new Uint8Array(buf)
      const chunks = []
      for (let i = 0; i < bytes.length; i += 8192)
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)))
      return chunks.join('')
    }

    const tryStrategies = (data, type) => {
      const strategies = [
        () => XLSX.read(data, { type, cellDates: true,  WTF: false }),
        () => XLSX.read(data, { type, cellDates: false, WTF: false }),
        () => XLSX.read(data, { type, cellDates: true,  dense: true }),
      ]
      if (type === 'array') {
        strategies.push(() => XLSX.read(toBinary(data), { type: 'binary', cellDates: true, WTF: false }))
      }
      let wb = null, lastErr = null
      for (const s of strategies) {
        try { wb = s(); if (wb?.SheetNames?.length) break }
        catch (ex) { lastErr = ex; wb = null }
      }
      return { wb, lastErr }
    }

    const extractRows = (wb) => {
      const ws = wb.Sheets[wb.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json(ws, { defval: '' })
      if (!json.length) return { headers: [], rows: [] }
      return { headers: Object.keys(json[0]), rows: json }
    }

    // Strategy 1: base64 (iOS Safari safe)
    const r1 = new FileReader()
    r1.onerror = () => {
      const r2 = new FileReader()
      r2.onerror = () => resolve({ headers: [], rows: [], error: 'Could not read file.' })
      r2.onload = e => {
        const { wb, lastErr } = tryStrategies(e.target.result, 'array')
        resolve(wb ? extractRows(wb) : { headers: [], rows: [], error: lastErr?.message || 'Parse failed' })
      }
      r2.readAsArrayBuffer(file)
    }
    r1.onload = e => {
      try {
        const b64 = e.target.result.split(',')[1]
        const { wb, lastErr } = tryStrategies(b64, 'base64')
        if (wb) return resolve(extractRows(wb))
        const r2 = new FileReader()
        r2.onerror = () => resolve({ headers: [], rows: [], error: lastErr?.message || 'Could not read file.' })
        r2.onload = ev => {
          const { wb: wb2, lastErr: err2 } = tryStrategies(ev.target.result, 'array')
          resolve(wb2 ? extractRows(wb2) : { headers: [], rows: [], error: err2?.message || lastErr?.message || 'Parse failed' })
        }
        r2.readAsArrayBuffer(file)
      } catch (ex) {
        resolve({ headers: [], rows: [], error: ex.message })
      }
    }
    r1.readAsDataURL(file)
  })
}
