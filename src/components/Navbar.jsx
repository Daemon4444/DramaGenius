import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const navLinks = [
  { label: 'Prophet', zh: '观众信号', href: '#prophet', dot: '#E5A93C' },
  { label: 'Soul', zh: '角色生命', href: '#soul', dot: '#34D399' },
  { label: 'Arbiter', zh: '分支决策', href: '#arbiter', dot: '#F43F5E' },
  { label: 'Studio', href: '/studio/projects', isRoute: true },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const [scrollProgress, setScrollProgress] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)

      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0)

      const sections = ['workspace', 'arbiter', 'soul', 'prophet']
      let found = ''
      for (const id of sections) {
        const el = document.getElementById(id)
        if (el && y >= el.offsetTop - 220) {
          found = id
          break
        }
      }
      setActiveSection(y < 360 ? '' : found)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#09090B]/90 backdrop-blur-xl border-b border-white/[0.08]'
          : 'bg-gradient-to-b from-[#09090B]/80 via-[#09090B]/35 to-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <a
          href="#"
          className="flex items-center gap-2.5 group flex-shrink-0"
          aria-label="DramaGenius 首页"
        >
          <span className="w-8 h-8 rounded-lg bg-[#141519] border border-white/[0.12] flex items-center justify-center text-sm font-semibold text-zinc-100 group-hover:border-prophet/50 transition-colors">
            D
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-zinc-100 hidden sm:inline">
            DramaGenius
          </span>
        </a>

        {/* Links */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          {navLinks.map((link) => {
            if (link.isRoute) {
              return (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => navigate(link.href)}
                  className="ml-1.5 sm:ml-3 px-3.5 sm:px-4 py-1.5 rounded-lg bg-zinc-100 text-zinc-950 text-xs sm:text-[13px] font-medium hover:bg-white transition-colors flex-shrink-0"
                >
                  {link.label}
                </button>
              )
            }

            const id = link.href.replace('#', '')
            const isActive = activeSection === id

            return (
              <a
                key={link.href}
                href={link.href}
                className={`relative px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'text-zinc-100 bg-white/[0.07]'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full hidden md:inline-block transition-opacity"
                  style={{
                    backgroundColor: link.dot,
                    opacity: isActive ? 1 : 0.45,
                  }}
                />
                {link.label}
              </a>
            )
          })}
        </div>
      </div>

      {/* Subtle reading progress hairline */}
      <div
        className="h-[1px] bg-prophet/70 transition-[width] duration-150 ease-out"
        style={{ width: `${scrollProgress}%`, opacity: scrolled ? 1 : 0 }}
      />
    </nav>
  )
}
