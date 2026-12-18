import React, { useEffect, Suspense, lazy } from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import CinematicHero from './components/CinematicHero'
import { StorySignalTicker, CinematicBridge } from './components/CinematicFlow'
import ErrorBoundary from './components/ErrorBoundary'

// ── 路由级懒加载 ──
const LoginPage = lazy(() => import('./pages/LoginPage'))
const DemoPage = lazy(() => import('./pages/DemoPage'))
const FuhuaDemoPage = lazy(() => import('./pages/FuhuaDemoPage'))
const ProjectsPage = lazy(() => import('./studio/ProjectsPage'))
const StudioLayout = lazy(() => import('./studio/StudioLayout'))
const OverviewPanel = lazy(() => import('./studio/OverviewPanel'))
const ProphetPanel = lazy(() => import('./studio/ProphetPanel'))
const SoulPanel = lazy(() => import('./studio/SoulPanel'))
const ArbiterPanel = lazy(() => import('./studio/ArbiterPanel'))
const ScriptPanel = lazy(() => import('./studio/ScriptPanel'))
const ProducerPanel = lazy(() => import('./studio/ProducerPanel'))
const DemoPanel = lazy(() => import('./studio/DemoPanel'))

// 首页分区懒加载
const ProphetSection = lazy(() => import('./components/ProphetSection'))
const SoulSection = lazy(() => import('./components/SoulSection'))
const ArbiterSection = lazy(() => import('./components/ArbiterSection'))
const WorkspaceSection = lazy(() => import('./components/WorkspaceSection'))

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#08090C] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-white/10 border-t-prophet rounded-full animate-spin" />
    </div>
  )
}

function SectionLoader() {
  return <div className="min-h-[40vh]" />
}

function useRevealOnScroll() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible')
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )

    const SELECTORS = '.reveal, .reveal-left, .reveal-right, .reveal-scale'

    const observeAll = () => {
      document.querySelectorAll(SELECTORS).forEach((el) => {
        if (!el.dataset.revealed) {
          el.dataset.revealed = '1'
          if (window.location.hash) {
            el.classList.add('visible')
          } else {
            io.observe(el)
          }
        }
      })
    }
    observeAll()

    const mo = new MutationObserver(observeAll)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
}

function CinemaCutLine({ accent = '#E5A93C' }) {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-2">
      <div className="relative h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent">
        <span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: accent, boxShadow: `0 0 12px ${accent}` }}
        />
      </div>
    </div>
  )
}

function LandingPage() {
  useRevealOnScroll()

  return (
    <div className="min-h-screen bg-[#08090C] text-zinc-100">
      <Navbar />
      <CinematicHero />
      <StorySignalTicker />

      <main>
        <Suspense fallback={<SectionLoader />}>
          <ProphetSection />
        </Suspense>

        <CinematicBridge
          sceneCode="BRIDGE 01"
          kicker="SIGNAL TO CHARACTER"
          title="从群体情绪，凝结为有呼吸的角色"
          subtitle="当全网情绪因子汇入故事暗房，下一步是为冲突赋予独立人格、记忆锚点与极具辨识度的声纹。"
          imageSrc="/assets/bridge-soul.jpg?v=20261218"
          accent="#34D399"
          ionAccent="sage"
          metaLeft="CHARACTER & VOICE LAB"
          metaRight="BIG FIVE · MEMORY · COSYVOICE"
          align="left"
          ctaLabel="进入角色生命引擎"
          ctaHref="#soul"
        />

        <Suspense fallback={<SectionLoader />}>
          <SoulSection />
        </Suspense>

        <CinematicBridge
          sceneCode="BRIDGE 02"
          kicker="VIEWER TO AUTHOR"
          title="把命运分岔口，交还给入戏观众"
          subtitle="放映厅的每一束光都通向不同结局。用三路冲突指标与实时剧情推演，让互动本身成为叙事高潮。"
          imageSrc="/assets/bridge-arbiter.jpg?v=20261218"
          accent="#F43F5E"
          ionAccent="coral"
          metaLeft="BRANCHING SCREENING SUITE"
          metaRight="DRAMA · SATISFACTION · SUSPENSE"
          align="right"
          ctaLabel="体验剧情分支引擎"
          ctaHref="#arbiter"
        />

        <Suspense fallback={<SectionLoader />}>
          <ArbiterSection />
        </Suspense>

        <CinemaCutLine accent="#E5A93C" />

        <Suspense fallback={<SectionLoader />}>
          <WorkspaceSection />
        </Suspense>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#08090C]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8 pb-10 border-b border-white/[0.06]">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-md bg-[#141519] border border-white/[0.12] flex items-center justify-center text-xs font-semibold text-zinc-100">
                  D
                </span>
                <span className="text-sm font-semibold tracking-tight text-zinc-100">
                  DramaGenius
                </span>
              </div>
              <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
                AI 短剧创作与发行决策系统。把观众情绪转化为可拍摄、可互动的短剧生产流水线。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-zinc-400">
              <a href="#prophet" className="hover:text-zinc-100 transition-colors">
                Prophet 信号台
              </a>
              <a href="#soul" className="hover:text-zinc-100 transition-colors">
                Soul 角色引擎
              </a>
              <a href="#arbiter" className="hover:text-zinc-100 transition-colors">
                Arbiter 决策引擎
              </a>
              <a href="#workspace" className="hover:text-zinc-100 transition-colors">
                创意工作台
              </a>
              <Link to="/studio/projects" className="text-prophet hover:text-prophet-light font-medium transition-colors">
                进入 Studio →
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-zinc-500 font-mono">
            <span>© 2026 DramaGenius · Open Source Edition</span>
            <div className="flex items-center gap-5">
              <a
                href="https://github.com/Daemon4444/DramaGenius"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-300 transition-colors"
              >
                GitHub
              </a>
              <Link to="/demo/fuhua" className="hover:text-zinc-300 transition-colors">
                浮华陷阱演示
              </Link>
              <Link to="/login" className="hover:text-zinc-300 transition-colors">
                账号入口
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/demo/fuhua" element={<FuhuaDemoPage />} />

        {/* ── Studio 后台系统 ── */}
        <Route path="/studio" element={<Navigate to="/studio/projects" replace />} />
        <Route path="/studio/projects" element={<ErrorBoundary><ProjectsPage /></ErrorBoundary>} />
        <Route path="/studio/project/:projectId" element={<ErrorBoundary><StudioLayout /></ErrorBoundary>}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<OverviewPanel />} />
          <Route path="prophet" element={<ProphetPanel />} />
          <Route path="soul" element={<SoulPanel />} />
          <Route path="arbiter" element={<ArbiterPanel />} />
          <Route path="script" element={<ScriptPanel />} />
          <Route path="producer" element={<ProducerPanel />} />
          <Route path="demo" element={<DemoPanel />} />
        </Route>

        <Route path="*" element={<LandingPage />} />
      </Routes>
    </Suspense>
  )
}
