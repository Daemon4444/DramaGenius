import React, { useEffect, useRef } from 'react'

/**
 * IonFieldCanvas — 电影放映光束微粒与克制离子连线场
 * 统一钨丝暖金 (#E5A93C) 与银月白 (#E4E4E7) 色温，低扰动、60fps GPU 友好，自动响应 reduced-motion。
 */
export default function IonFieldCanvas({
  className = '',
  count = 44,
  accent = 'amber',
  interactive = true,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const palette =
      accent === 'sage'
        ? ['rgba(52, 211, 153,', 'rgba(228, 228, 231,', 'rgba(229, 169, 60,']
        : accent === 'coral'
        ? ['rgba(244, 63, 94,', 'rgba(229, 169, 60,', 'rgba(228, 228, 231,']
        : ['rgba(229, 169, 60,', 'rgba(243, 201, 120,', 'rgba(228, 228, 231,']

    let width = 0
    let height = 0
    let rafId = 0
    const mouse = { x: -9999, y: -9999, active: false }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const particleCount = width < 640 ? Math.max(16, Math.round(count * 0.5)) : count
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -(0.12 + Math.random() * 0.28),
      r: 0.9 + Math.random() * 1.6,
      alpha: 0.18 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      color: palette[i % palette.length],
    }))

    const onPointerMove = (e) => {
      if (!interactive) return
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.active = mouse.x >= 0 && mouse.x <= rect.width && mouse.y >= 0 && mouse.y <= rect.height
    }

    const onPointerLeave = () => {
      mouse.active = false
    }

    window.addEventListener('resize', resize, { passive: true })
    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      window.addEventListener('pointerleave', onPointerLeave, { passive: true })
    }

    let t = 0
    const render = () => {
      ctx.clearRect(0, 0, width, height)
      t += 0.012

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        if (!reduced) {
          p.x += p.vx + Math.sin(t + p.phase) * 0.14
          p.y += p.vy

          if (mouse.active) {
            const dx = mouse.x - p.x
            const dy = mouse.y - p.y
            const distSq = dx * dx + dy * dy
            if (distSq > 1 && distSq < 180 * 180) {
              const dist = Math.sqrt(distSq)
              const force = (1 - dist / 180) * 0.018
              p.x += (dx / dist) * force * 8
              p.y += (dy / dist) * force * 8
            }
          }

          if (p.y < -12) {
            p.y = height + 12
            p.x = Math.random() * width
          }
          if (p.x < -12) p.x = width + 12
          if (p.x > width + 12) p.x = -12
        }

        const flicker = 0.72 + Math.sin(t * 1.8 + p.phase) * 0.28
        const a = Math.min(0.75, p.alpha * flicker)

        // Subtle ion halo
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2)
        ctx.fillStyle = `${p.color}${(a * 0.18).toFixed(3)})`
        ctx.fill()

        // Crisp ion core
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `${p.color}${a.toFixed(3)})`
        ctx.fill()

        // Delicate nearby ion filaments (only very subtle, never noisy)
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j]
          const dx = p.x - q.x
          const dy = p.y - q.y
          const d2 = dx * dx + dy * dy
          if (d2 < 115 * 115) {
            const d = Math.sqrt(d2)
            const lineAlpha = (1 - d / 115) * 0.11
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.strokeStyle = `${p.color}${lineAlpha.toFixed(3)})`
            ctx.lineWidth = 0.65
            ctx.stroke()
          }
        }

        if (mouse.active) {
          const dx = p.x - mouse.x
          const dy = p.y - mouse.y
          const d2 = dx * dx + dy * dy
          if (d2 < 140 * 140) {
            const d = Math.sqrt(d2)
            const lineAlpha = (1 - d / 140) * 0.2
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(mouse.x, mouse.y)
            ctx.strokeStyle = `rgba(229, 169, 60, ${lineAlpha.toFixed(3)})`
            ctx.lineWidth = 0.75
            ctx.stroke()
          }
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(render)
      }
    }

    render()

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerleave', onPointerLeave)
      }
    }
  }, [count, accent, interactive])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-full ${className}`}
    />
  )
}
