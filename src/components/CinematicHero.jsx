import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import IonFieldCanvas from './IonFieldCanvas'

const CAMERA_SPRING = {
  type: 'spring',
  stiffness: 46,
  damping: 16,
  mass: 1.08,
}

const FOCUS_SCENES = [
  {
    id: 'prophet',
    code: '01',
    name: '观众素材库',
    system: 'Prophet',
    accent: '#E5A93C',
    ionAccent: 'amber',
    headline: '捕捉正在起势的情绪暗流',
    summary:
      '跨平台实时采样抖音、小红书、微博与 B 站讨论，通过离子汇聚引擎将零散热梗提炼为可量化的爆款因子。',
    metricLabel: '日均采样信号',
    metricValue: '847,290+',
    href: '#prophet',
    ctaLabel: '进入离子信号台',
    desktopTransform: { scale: 1.62, x: '27%', y: '1%' },
    mobileTransform: { scale: 1.24, x: '10%', y: '0%' },
    reticle: { left: '53%', top: '24%', width: '35%', height: '50%' },
  },
  {
    id: 'soul',
    code: '02',
    name: '角色生命库',
    system: 'Soul',
    accent: '#34D399',
    ionAccent: 'sage',
    headline: '让每个角色拥有独立人格与声纹',
    summary:
      '基于大五人格矩阵、长期记忆图谱与 CosyVoice 音色克隆，确保多集长连载中人物言行高度一致。',
    metricLabel: '人格建模维度',
    metricValue: '5 维 · 16 型',
    href: '#soul',
    ctaLabel: '进入角色人格引擎',
    desktopTransform: { scale: 1.62, x: '10%', y: '2%' },
    mobileTransform: { scale: 1.24, x: '3%', y: '0%' },
    reticle: { left: '54%', top: '26%', width: '35%', height: '48%' },
  },
  {
    id: 'arbiter',
    code: '03',
    name: '剧情决策场',
    system: 'Arbiter',
    accent: '#F43F5E',
    ionAccent: 'coral',
    headline: '把关键转折交还给入戏观众',
    summary:
      '量化评估每条分支的戏剧张力、爽感满意度与悬念留存，并实时推演付费分支的 ARPU 转化潜力。',
    metricLabel: '分支评估指标',
    metricValue: '3 维实时推演',
    href: '#arbiter',
    ctaLabel: '体验分支决策引擎',
    desktopTransform: { scale: 1.62, x: '-9%', y: '4%' },
    mobileTransform: { scale: 1.24, x: '-6%', y: '0%' },
    reticle: { left: '53%', top: '22%', width: '38%', height: '48%' },
  },
  {
    id: 'producer',
    code: '04',
    name: '智能制片线',
    system: 'Studio',
    accent: '#E4E4E7',
    ionAccent: 'amber',
    headline: '从分场剧本一键推进至成片镜头',
    summary:
      '打通大纲、分镜、角色参考资产与视频生成工作流，在统一工作台管理多分支剧集与成片交付。',
    metricLabel: '端到端生产周期',
    metricValue: '选题 → 成片',
    href: '/studio/projects',
    isRoute: true,
    ctaLabel: '打开 Studio 工作台',
    desktopTransform: { scale: 1.62, x: '-26%', y: '-7%' },
    mobileTransform: { scale: 1.24, x: '-12%', y: '-4%' },
    reticle: { left: '55%', top: '32%', width: '36%', height: '50%' },
  },
]

const AUTO_CYCLE_MS = 6200

export default function CinematicHero() {
  const prefersReduced = useReducedMotion()
  const [activeId, setActiveId] = useState(null)
  const [sweepKey, setSweepKey] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [parallax, setParallax] = useState({ x: 0, y: 0 })
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])

  // Gentle auto-tour across panorama -> 4 pillars when enabled
  useEffect(() => {
    if (!autoPlay || prefersReduced) return
    const sequence = [null, ...FOCUS_SCENES.map((s) => s.id)]
    const timer = setInterval(() => {
      setActiveId((prev) => {
        const idx = sequence.indexOf(prev)
        const next = sequence[(idx + 1) % sequence.length]
        setSweepKey((k) => k + 1)
        return next
      })
    }, AUTO_CYCLE_MS)
    return () => clearInterval(timer)
  }, [autoPlay, prefersReduced])

  const activeScene = FOCUS_SCENES.find((s) => s.id === activeId) || null

  const handleToggleScene = useCallback((id) => {
    setAutoPlay(false)
    setSweepKey((k) => k + 1)
    setActiveId((prev) => (prev === id ? null : id))
  }, [])

  const handlePointerMove = useCallback(
    (e) => {
      if (!isDesktop || prefersReduced) return
      const rect = e.currentTarget.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      setParallax({ x: -nx * 14, y: -ny * 10 })
    },
    [isDesktop, prefersReduced]
  )

  const handlePointerLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 })
  }, [])

  const baseMotion = activeScene
    ? isDesktop
      ? activeScene.desktopTransform
      : activeScene.mobileTransform
    : { scale: 1.03, x: '0%', y: '0%' }

  const clipPath =
    activeScene && isDesktop ? 'inset(0% 0% 0% 45% round 14px)' : 'inset(0% 0% 0% 0% round 0px)'

  return (
    <header
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative bg-[#08090C] pt-16 overflow-hidden border-b border-white/[0.08]"
    >
      <div className="relative min-h-[600px] lg:min-h-[700px] lg:h-[85svh] max-h-[860px] flex flex-col justify-between">
        {/* Continuous single studio photograph with spring camera rail + mouse parallax */}
        <div className="absolute inset-0 overflow-hidden bg-[#08090C]">
          <motion.div
            className="absolute inset-0"
            animate={{ clipPath }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="w-full h-full will-change-transform"
              animate={prefersReduced ? {} : { x: parallax.x, y: parallax.y }}
              transition={{ type: 'spring', stiffness: 70, damping: 24 }}
            >
              <motion.img
                src="/assets/hero-studio.jpg?v=20261218"
                alt="DramaGenius 短剧故事开发室全景"
                className="w-full h-full object-cover object-center select-none"
                initial={false}
                animate={prefersReduced ? { scale: 1, x: '0%', y: '0%' } : baseMotion}
                transition={prefersReduced ? { duration: 0 } : CAMERA_SPRING}
                draggable={false}
              />
            </motion.div>

            {/* Exposure sweep beam on camera cut */}
            {!prefersReduced && sweepKey > 0 && (
              <div
                key={`sweep-${sweepKey}`}
                aria-hidden="true"
                className="exposure-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/18 to-transparent"
              />
            )}

            {/* Cinematic vignette */}
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-500"
              style={{
                background: activeScene && isDesktop
                  ? 'linear-gradient(90deg, rgba(8,9,12,0.34) 0%, rgba(8,9,12,0.08) 28%, rgba(8,9,12,0.26) 100%), linear-gradient(180deg, rgba(8,9,12,0.32) 0%, rgba(8,9,12,0.04) 40%, rgba(8,9,12,0.72) 100%)'
                  : 'linear-gradient(90deg, rgba(8,9,12,0.82) 0%, rgba(8,9,12,0.48) 44%, rgba(8,9,12,0.14) 100%), linear-gradient(180deg, rgba(8,9,12,0.4) 0%, rgba(8,9,12,0.08) 45%, rgba(8,9,12,0.86) 100%)',
              }}
            />
          </motion.div>

          {/* Projector dust / subtle floating ion field */}
          <div className="absolute inset-0 z-[2] pointer-events-none opacity-85">
            <IonFieldCanvas
              count={42}
              accent={activeScene?.ionAccent || 'amber'}
              interactive
            />
          </div>

          {/* Right-side cinema viewfinder frame on desktop focus */}
          {activeScene && isDesktop && (
            <motion.div
              key={activeScene.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.42, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute z-[4] pointer-events-none hidden lg:block rounded-xl border border-white/25 shadow-[0_0_40px_rgba(229,169,60,0.12)]"
              style={{
                left: activeScene.reticle.left,
                top: activeScene.reticle.top,
                width: activeScene.reticle.width,
                height: activeScene.reticle.height,
              }}
            >
              <div className="absolute -top-6 left-0 flex items-center gap-2 text-[11px] font-mono tracking-wider text-zinc-200/90 uppercase">
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: activeScene.accent }}
                />
                <span>
                  CAM {activeScene.code} · {activeScene.system} · FOCUS LOCK
                </span>
              </div>
              <div className="absolute bottom-2.5 right-3 text-[10px] font-mono text-zinc-300/70">
                1.62× · f/1.8 · 24FPS
              </div>
            </motion.div>
          )}
        </div>

        {/* Left editorial content area */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-6 lg:px-8 pt-10 sm:pt-14 lg:pt-16 pb-8 flex-1 flex items-center">
          <div className="w-full max-w-[460px] lg:max-w-[440px]">
            {!activeScene ? (
              <motion.div
                key="overview"
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6"
              >
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/[0.14] bg-[#08090C]/70 backdrop-blur-md text-[11px] font-mono tracking-wider text-zinc-200 uppercase">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-prophet opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-prophet" />
                  </span>
                  AI-Native Interactive Cinema Engine
                </div>

                <div className="space-y-3.5">
                  <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-[-0.03em] leading-[1.06] text-zinc-50">
                    从观众情绪到
                    <br />
                    <span className="text-gradient-gold">可生产的故事</span>
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-300/90 leading-relaxed max-w-md">
                    DramaGenius 将离子级舆情信号抽取、AI 角色人格建模、分支剧情推演与视频制片整合为统一工作室，让观众从「看戏人」变成「入戏人」。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/studio/projects"
                    className="btn-cinema-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold"
                  >
                    进入 Studio 创作台
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </Link>
                  <a
                    href="#prophet"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.16] bg-[#08090C]/60 backdrop-blur-md text-sm font-medium text-zinc-200 hover:bg-white/[0.08] hover:border-prophet/45 transition-all"
                  >
                    体验离子信号引擎
                  </a>
                </div>

                <div className="pt-4 border-t border-white/[0.1] grid grid-cols-3 gap-4 max-w-sm">
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-prophet">847K+</div>
                    <div className="text-[11px] text-zinc-400">实时情绪语料</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-100">5 维</div>
                    <div className="text-[11px] text-zinc-400">人格与声纹建模</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-soul">4 幕</div>
                    <div className="text-[11px] text-zinc-400">推轨沉浸取景</div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeScene.id}
                initial={prefersReduced ? false : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[11px] font-mono tracking-wider text-zinc-200 uppercase">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: activeScene.accent }}
                    />
                    {activeScene.code} · {activeScene.system}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false)
                      setSweepKey((k) => k + 1)
                      setActiveId(null)
                    }}
                    className="text-xs text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    返回全景
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-medium text-zinc-400">{activeScene.name}</div>
                  <h2 className="text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-[-0.03em] leading-[1.1] text-zinc-50">
                    {activeScene.headline}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-zinc-300/90 leading-relaxed">
                    {activeScene.summary}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#101116]/85 backdrop-blur-md border border-white/[0.1] flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{activeScene.metricLabel}</span>
                  <span
                    className="text-sm font-mono font-semibold tabular-nums"
                    style={{ color: activeScene.accent }}
                  >
                    {activeScene.metricValue}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {activeScene.isRoute ? (
                    <Link
                      to={activeScene.href}
                      className="btn-cinema-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold"
                    >
                      {activeScene.ctaLabel}
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                    </Link>
                  ) : (
                    <a
                      href={activeScene.href}
                      className="btn-cinema-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold"
                    >
                      {activeScene.ctaLabel}
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false)
                      setSweepKey((k) => k + 1)
                      setActiveId(null)
                    }}
                    className="px-4 py-2.5 rounded-lg border border-white/[0.15] text-sm text-zinc-300 hover:text-zinc-100 hover:border-white/[0.28] transition-colors"
                  >
                    返回全景
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Bottom 4-pillar camera rail bar with auto-tour toggle & live progress */}
        <div className="relative z-10 border-t border-white/[0.08] bg-[#08090C]/88 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-stretch">
            <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 divide-x divide-white/[0.06]">
              {FOCUS_SCENES.map((scene) => {
                const isSelected = activeId === scene.id
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => handleToggleScene(scene.id)}
                    aria-pressed={isSelected}
                    className={`relative text-left px-3 sm:px-4 py-3.5 transition-colors group overflow-hidden ${
                      isSelected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-[2px] transition-opacity"
                      style={{
                        backgroundColor: scene.accent,
                        opacity: isSelected ? 1 : 0,
                      }}
                    />
                    {isSelected && autoPlay && !prefersReduced && (
                      <motion.div
                        key={`prog-${scene.id}-${sweepKey}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: AUTO_CYCLE_MS / 1000, ease: 'linear' }}
                        style={{ transformOrigin: 'left', backgroundColor: scene.accent }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] opacity-60"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                        {scene.code} · {scene.system}
                      </span>
                      <span
                        className="w-1.5 h-1.5 rounded-full transition-opacity"
                        style={{
                          backgroundColor: scene.accent,
                          opacity: isSelected ? 1 : 0.4,
                        }}
                      />
                    </div>
                    <div
                      className={`text-xs sm:text-sm font-medium truncate transition-colors ${
                        isSelected ? 'text-zinc-50' : 'text-zinc-300 group-hover:text-zinc-100'
                      }`}
                    >
                      {scene.name}
                    </div>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              title={autoPlay ? '暂停自动推轨巡游' : '继续自动推轨巡游'}
              className="hidden sm:flex items-center gap-1.5 px-4 border-l border-white/[0.07] text-[11px] font-mono text-zinc-400 hover:text-zinc-100 transition-colors flex-shrink-0"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${autoPlay ? 'bg-prophet animate-pulse' : 'bg-zinc-600'}`} />
              {autoPlay ? 'AUTO' : 'PAUSED'}
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
