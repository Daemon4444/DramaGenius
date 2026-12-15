import React, { useRef } from 'react'

const ACCENT_MAP = {
  amber: {
    spot: 'rgba(229, 169, 60, 0.16)',
    edge: 'rgba(229, 169, 60, 0.55)',
  },
  sage: {
    spot: 'rgba(52, 211, 153, 0.15)',
    edge: 'rgba(52, 211, 153, 0.5)',
  },
  coral: {
    spot: 'rgba(244, 63, 94, 0.16)',
    edge: 'rgba(244, 63, 94, 0.55)',
  },
  silver: {
    spot: 'rgba(244, 244, 245, 0.12)',
    edge: 'rgba(244, 244, 245, 0.42)',
  },
}

/**
 * SpotlightCard — 统一电影暗房光感卡片
 * 鼠标移入触发平滑探照灯光晕与顶部金属高光边线，克制而富有触感。
 */
export default function SpotlightCard({
  children,
  className = '',
  accent = 'amber',
  lift = false,
  onClick,
  style = {},
  ...rest
}) {
  const ref = useRef(null)
  const palette = ACCENT_MAP[accent] || ACCENT_MAP.amber

  const handleMouseMove = (e) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onClick={onClick}
      className={`cinema-spotlight-card ${lift ? 'hover:-translate-y-1' : ''} ${className}`}
      style={{
        '--spot-color': palette.spot,
        '--spot-edge': palette.edge,
        ...style,
      }}
      {...rest}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}
