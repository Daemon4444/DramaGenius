import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'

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
    headline: '捕捉正在起势的情绪暗流',
    summary:
      '跨平台实时采样抖音、小红书、微博与 B 站讨论，将零散热梗沉淀为可量化的题材热度与情绪因子。',
    metricLabel: '日均采样信号',
    metricValue: '847,290+',
    href: '#prophet',
    ctaLabel: '查看观众信号台',
    // Studio left research cork board
    desktopTransform: { scale: 1.65, x: '29%', y: '1%' },
    mobileTransform: { scale: 1.24, x: '11%', y: '0%' },
    reticle: { left: '53%', top: '26%', width: '34%', height: '48%' },
  },
  {
    id: 'soul',
    code: '02',
    name: '角色生命库',
    system: 'Soul',
    accent: '#34D399',
    headline: '让每个角色拥有独立人格与声纹',
    summary:
      '基于大五人格矩阵、长期记忆图谱与 CosyVoice 音色克隆，确保多集长连载中人物言行高度一致。',
    metricLabel: '人格建模维度',
    metricValue: '5 维 · 16 型',
    href: '#soul',
    ctaLabel: '进入角色人格引擎',
    // Studio center-left table, lamp & character portrait wall
    desktopTransform: { scale: 1.65, x: '11%', y: '2%' },
    mobileTransform: { scale: 1.24, x: '4%', y: '0%' },
    reticle: { left: '54%', top: '28%', width: '34%', height: '46%' },
  },
  {
    id: 'arbiter',
    code: '03',
    name: '剧情决策场',
    system: 'Arbiter',
    accent: '#F43F5E',
    headline: '把关键转折交还给入戏观众',
    summary:
      '量化评估每条分支的戏剧张力、爽感满意度与悬念留存，并实时推演付费分支的 ARPU 转化潜力。',
    metricLabel: '分支评估指标',
    metricValue: '3 维实时推演',
    href: '#arbiter',
    ctaLabel: '体验分支决策引擎',
    // Studio center-right branching story wall
    desktopTransform: { scale: 1.65, x: '-9%', y: '4%' },
    mobileTransform: { scale: 1.24, x: '-6%', y: '0%' },
    reticle: { left: '53%', top: '23%', width: '38%', height: '46%' },
  },
  {
    id: 'producer',
    code: '04',
    name: '智能制片线',
    system: 'Studio',
    accent: '#E4E4E7',
    headline: '从分场剧本一键推进至成片镜头',
    summary:
      '打通大纲、分镜、角色参考资产与视频生成工作流，在统一工作台管理多分支剧集与成片交付。',
    metricLabel: '端到端生产周期',
    metricValue: '选题 → 成片',
    href: '/studio/projects',
    isRoute: true,
    ctaLabel: '打开 Studio 工作台',
    // Studio far-right cinema monitor, grading desk & dolly camera
    desktopTransform: { scale: 1.65, x: '-27%', y: '-7%' },
    mobileTransform: { scale: 1.24, x: '-12%', y: '-4%' },
    reticle: { left: '56%', top: '34%', width: '35%', height: '48%' },
  },
]

export default function CinematicHero() {
  const prefersReduced = useReducedMotion()
  const [activeId, setActiveId] = useState(null)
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

  const activeScene = FOCUS_SCENES.find((s) => s.id === activeId) || null

  const handleToggleScene = useCallback((id) => {
    setActiveId((prev) => (prev === id ? null : id))
  }, [])

  const imageMotion = activeScene
    ? isDesktop
      ? activeScene.desktopTransform
      : activeScene.mobileTransform
    : { scale: 1.015, x: '0%', y: '0%' }

  const clipPath =
    activeScene && isDesktop ? 'inset(0% 0% 0% 46% round 12px)' : 'inset(0% 0% 0% 0% round 0px)'

  return (
    <header className="relative bg-[#09090B] pt-16 overflow-hidden border-b border-white/[0.08]">
      <div className="relative min-h-[580px] lg:min-h-[680px] lg:h-[82svh] max-h-[820px] flex flex-col justify-between">
        {/* Continuous single studio photograph with spring camera rail */}
        <div className="absolute inset-0 overflow-hidden bg-[#09090B]">
          <motion.div
            className="absolute inset-0"
            animate={{ clipPath }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.img
              src="/assets/hero-studio.jpg"
              alt="DramaGenius 短剧故事开发室全景"
              className="w-full h-full object-cover object-center select-none"
              initial={false}
              animate={prefersReduced ? { scale: 1, x: '0%', y: '0%' } : imageMotion}
              transition={prefersReduced ? { duration: 0 } : CAMERA_SPRING}
              draggable={false}
            />
            {/* Restrained editorial vignette so typography always remains crisp */}
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-500"
              style={{
                background: activeScene && isDesktop
                  ? 'linear-gradient(90deg, rgba(9,9,11,0.34) 0%, rgba(9,9,11,0.10) 25%, rgba(9,9,11,0.22) 100%), linear-gradient(180deg, rgba(9,9,11,0.30) 0%, rgba(9,9,11,0.04) 40%, rgba(9,9,11,0.68) 100%)'
                  : 'linear-gradient(90deg, rgba(9,9,11,0.78) 0%, rgba(9,9,11,0.46) 44%, rgba(9,9,11,0.14) 100%), linear-gradient(180deg, rgba(9,9,11,0.38) 0%, rgba(9,9,11,0.08) 45%, rgba(9,9,11,0.82) 100%)',
              }}
            />
          </motion.div>

          {/* Subtle right-side viewfinder frame when focused on desktop */}
          {activeScene && isDesktop && (
            <motion.div
              key={activeScene.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, delay: 0.16 }}
              className="absolute pointer-events-none hidden lg:block rounded-xl border border-white/25"
              style={{
                left: activeScene.reticle.left,
                top: activeScene.reticle.top,
                width: activeScene.reticle.width,
                height: activeScene.reticle.height,
              }}
            >
              <div className="absolute -top-6 left-0 flex items-center gap-2 text-[11px] font-mono tracking-wider text-zinc-200/80 uppercase">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: activeScene.accent }}
                />
                <span>
                  CAM {activeScene.code} · {activeScene.system}
                </span>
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
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="space-y-6"
              >
                <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full border border-white/[0.12] bg-[#09090B]/65 backdrop-blur-md text-[11px] font-mono tracking-wider text-zinc-300 uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-prophet" />
                  AI-Native Short Drama Studio
                </div>

                <div className="space-y-3">
                  <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-zinc-50">
                    从观众情绪到
                    <br />
                    可生产的故事
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-300/85 leading-relaxed max-w-md">
                    DramaGenius 将全网题材信号、AI 角色人格建模、分支剧情推演与视频制片整合为统一工作台，让观众从「看戏人」变成「入戏人」。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/studio/projects"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-sm font-medium hover:bg-white transition-colors"
                  >
                    进入 Studio 创作台
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </Link>
                  <a
                    href="#prophet"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.15] bg-[#09090B]/55 backdrop-blur-sm text-sm font-medium text-zinc-200 hover:bg-white/[0.08] hover:border-white/[0.25] transition-colors"
                  >
                    了解系统架构
                  </a>
                </div>

                {/* Crisp editorial metrics strip */}
                <div className="pt-4 border-t border-white/[0.1] grid grid-cols-3 gap-4 max-w-sm">
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-100">6+</div>
                    <div className="text-[11px] text-zinc-400">社媒数据源</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-100">5 维</div>
                    <div className="text-[11px] text-zinc-400">人格与声纹建模</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono tabular-nums text-zinc-100">100%</div>
                    <div className="text-[11px] text-zinc-400">可交互在线体验</div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeScene.id}
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32 }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[11px] font-mono tracking-wider text-zinc-300 uppercase">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: activeScene.accent }}
                    />
                    {activeScene.code} · {activeScene.system}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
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
                  <p className="text-sm sm:text-[15px] text-zinc-300/85 leading-relaxed">
                    {activeScene.summary}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#111216]/85 border border-white/[0.08] flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{activeScene.metricLabel}</span>
                  <span className="text-sm font-mono font-semibold tabular-nums text-zinc-100">
                    {activeScene.metricValue}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {activeScene.isRoute ? (
                    <Link
                      to={activeScene.href}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-sm font-medium hover:bg-white transition-colors"
                    >
                      {activeScene.ctaLabel}
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                    </Link>
                  ) : (
                    <a
                      href={activeScene.href}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-sm font-medium hover:bg-white transition-colors"
                    >
                      {activeScene.ctaLabel}
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    className="px-4 py-2.5 rounded-lg border border-white/[0.14] text-sm text-zinc-300 hover:text-zinc-100 hover:border-white/[0.24] transition-colors"
                  >
                    查看完整工作室
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Bottom 4-pillar camera rail bar */}
        <div className="relative z-10 border-t border-white/[0.08] bg-[#09090B]/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-white/[0.06]">
              {FOCUS_SCENES.map((scene) => {
                const isSelected = activeId === scene.id
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => handleToggleScene(scene.id)}
                    aria-pressed={isSelected}
                    className={`relative text-left px-3 sm:px-4 py-3.5 transition-colors group ${
                      isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-[2px] transition-opacity"
                      style={{
                        backgroundColor: scene.accent,
                        opacity: isSelected ? 1 : 0,
                      }}
                    />
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                        {scene.code} · {scene.system}
                      </span>
                      <span
                        className="w-1.5 h-1.5 rounded-full transition-opacity"
                        style={{
                          backgroundColor: scene.accent,
                          opacity: isSelected ? 1 : 0.35,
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
          </div>
        </div>
      </div>
    </header>
  )
}
