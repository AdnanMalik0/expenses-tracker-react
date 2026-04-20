import { useRef } from 'react'

export function useSwipeClose(onClose, direction = 'right') {
  const touch = useRef({ x: 0, y: 0 })

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = Math.abs(e.changedTouches[0].clientY - touch.current.y)
    if (dy > 80) return // vertical scroll, ignore
    if (direction === 'right' && dx >  70) onClose()
    if (direction === 'left'  && dx < -70) onClose()
  }

  return { onTouchStart, onTouchEnd }
}
