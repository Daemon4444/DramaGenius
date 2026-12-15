import React, { useRef } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import IonFieldCanvas from './IonFieldCanvas'

const TOP_SIGNALS = [
  { tag: 'PROPHET', text: '职场反PUA · 24H 热度 +127.4%', accent: '#E5A93C' },
  { tag: 'SOUL', text: '林夏 · INTJ · 声纹一致性 98.4%', accent: '#34D399' },
  { tag: 'ARBITER', text: 'EP.05 亮明身份分支 · 满意度 92%', accent: '#F43F5E' },
  { tag: 'PROPHET', text: '科技惊悚赛道 · 趋势置信度 91.2%', accent: '#E5A93C' },
  { tag: 'STUDIO', text: '分场剧本 → 分镜提示词自动对齐', accent: '#E4E4E7' },
  { tag: 'ARBITER', text: '付费隐藏结局 · 预估转化 +12.6%', accent: '#F43F5E' },
]

const BOTTOM_SIGNALS = [
  { tag: 'SIGNAL', text: '6 大社媒实时采样 · 847K+ 语料窗口', accent: '#E5A93C' },
  { tag: 'VOICE', text: 'CosyVoice v2 情感声纹实时合成', accent: '#34D399' },
  { tag: 'BRANCH', text: '三路冲突张力与留存曲线同步推演', accent: '#F43F5E' },
  { tag: 'CAMERA', text: '35mm 电影分镜脚本与角色资产绑定', accent: '#E4E4E7' },
  { tag: 'MEMORY', text: '长连载跨集记忆锚点防人设漂移', accent: '#34D399' },
  { tag: 'PRODUCE', text: '从一句话创意到完整互动试映', accent: '#E5A93C' },
]

/**
 * StorySignalTicker — 双向流动电影信号带
 */
export function StorySignalTicker() {
  return (
    <div className="ticker-shell relative border-y border-white/[0.07] bg-[#0B0C10]/90 overflow-hidden py-3.5 select-none">
      {/* Edge fades */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 sm:w-32 bg-gradient-to-r from-[#08090C] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 sm:w-32 bg-gradient-to-l from-[#08090C] to-transparent z-10" />

      <div className="space-y-2.5">
        <div className="ticker-track-left">
          {[...TOP_SIGNALS, ...TOP_SIGNALS].map((item, idx) => (
            <div key={`t-${idx}`} className="flex items-center gap-3 px-6 whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.accent }}
              />
              <span className="text-[10px] font-mono tracking-[0.14em] text-zinc-500">
                {item.tag}
              </span>
              <span className="text-xs text-zinc-300/90">{item.text}</span>
              <span className="text-zinc-700 pl-3">/</span>
            </div>
          ))}
        </div>

        <div className="ticker-track-right">
          {[...BOTTOM_SIGNALS, ...BOTTOM_SIGNALS].map((item, idx) => (
            <div key={`b-${idx}`} className="flex items-center gap-3 px-6 whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0 opacity-75"
                style={{ backgroundColor: item.accent }}
              />
              <span className="text-[10px] font-mono tracking-[0.14em] text-zinc-500">
                {item.tag}
              </span>
              <span className="text-xs text-zinc-400">{item.text}</span>
              <span className="text-zinc-700 pl-3">/</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * CinematicBridge — 全幅宽银幕滚动视差电影桥
 * 在核心模块之间形成真实的电影景深切场与沉浸叙事过渡。
 */
export function CinematicBridge({
  sceneCode = 'SCENE 01',
  kicker = 'TRANSITION',
  title,
  subtitle,
  imageSrc,
  accent = '#E5A93C',
  ionAccent = 'amber',
  metaLeft = '24 FPS · ANAMORPHIC',
  metaRight = 'DRAMAGENIUS ENGINE',
  align = 'left',
  ctaLabel,
  ctaHref,
}) {
  const containerRef = useRef(null)
  const prefersReduced = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })

  const imageY = useTransform(scrollYProgress, [0, 1], ['-12%', '12%'])
  const imageScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.08, 1.14, 1.08])
  const contentY = useTransform(scrollYProgress, [0, 1], [24, -24])
  const scanX = useTransform(scrollYProgress, [0, 1], ['-30%', '115%'])

  return (
    <section
      ref={containerRef}
      className="relative h-[340px] sm:h-[400px] lg:h-[440px] overflow-hidden border-y border-white/[0.08] bg-[#08090C]"
    >
      {/* Parallax widescreen film still */}
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={prefersReduced ? {} : { y: imageY, scale: imageScale }}
      >
        <img
          src={imageSrc}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover object-center select-none opacity-80"
          draggable={false}
        />
      </motion.div>

      {/* Atmospheric ion particles inside the bridge */}
      <div className="absolute inset-0 z-[1] opacity-75">
        <IonFieldCanvas count={22} accent={ionAccent} interactive={false} />
      </div>

      {/* Cinema letterbox gradient vignette */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            align === 'right'
              ? 'linear-gradient(270deg, rgba(8,9,12,0.88) 0%, rgba(8,9,12,0.58) 46%, rgba(8,9,12,0.22) 100%), linear-gradient(180deg, rgba(8,9,12,0.82) 0%, rgba(8,9,12,0.12) 30%, rgba(8,9,12,0.12) 70%, rgba(8,9,12,0.88) 100%)'
              : 'linear-gradient(90deg, rgba(8,9,12,0.88) 0%, rgba(8,9,12,0.58) 46%, rgba(8,9,12,0.22) 100%), linear-gradient(180deg, rgba(8,9,12,0.82) 0%, rgba(8,9,12,0.12) 30%, rgba(8,9,12,0.12) 70%, rgba(8,9,12,0.88) 100%)',
        }}
      />

      {/* Scroll-linked subtle light playhead line */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-px z-[3] pointer-events-none"
          style={{
            left: scanX,
            background: `linear-gradient(180deg, transparent 0%, ${accent}66 50%, transparent 100%)`,
          }}
        />
      )}

      {/* Top & bottom cinema telemetry rails */}
      <div className="absolute top-4 inset-x-0 z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center justify-between text-[10px] font-mono tracking-[0.18em] text-zinc-400/80 uppercase">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
          {sceneCode} · {kicker}
        </span>
        <span className="hidden sm:inline">{metaLeft}</span>
      </div>

      {/* Narrative centerpiece */}
      <div className="relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center">
        <motion.div
          style={prefersReduced ? {} : { y: contentY }}
          className={`max-w-xl space-y-3.5 ${align === 'right' ? 'ml-auto text-left sm:text-right' : ''}`}
        >
          <h3 className="text-2xl sm:text-3xl lg:text-[38px] font-semibold tracking-[-0.025em] text-zinc-50 leading-[1.15]">
            {title}
          </h3>
          <p className="text-sm sm:text-base text-zinc-300/85 leading-relaxed">
            {subtitle}
          </p>
          {ctaLabel && ctaHref && (
            <div className={`pt-2 ${align === 'right' ? 'sm:flex sm:justify-end' : ''}`}>
              <a
                href={ctaHref}
                className="inline-flex items-center gap-2 text-xs font-mono tracking-wider uppercase px-4 py-2 rounded-lg border border-white/[0.16] bg-[#08090C]/65 backdrop-blur-md text-zinc-100 hover:border-prophet/55 hover:text-prophet transition-colors"
              >
                {ctaLabel}
                <span>↓</span>
              </a>
            </div>
          )}
        </motion.div>
      </div>

      <div className="absolute bottom-4 inset-x-0 z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center justify-between text-[10px] font-mono tracking-[0.18em] text-zinc-500 uppercase">
        <span>{metaRight}</span>
        <div className="flex items-center gap-2">
          <span className="w-12 h-px bg-white/15" />
          <span style={{ color: accent }}>LIVE CUT</span>
        </div>
      </div>
    </section>
  )
}
