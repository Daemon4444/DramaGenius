import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Outlet, NavLink, useParams, useNavigate, useLocation } from 'react-router-dom'
import { workspaceApi } from '../services/api'

const PROJECT_TITLES = {
  'demo-proj-002': '数字芯尘：意识觉醒',
  'proj-fuhua': '浮华陷阱',
}
const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'
const ENABLE_DEMO_DATA = import.meta.env.VITE_ENABLE_DEMO_DATA !== 'false'

const STEP_COMPLETION = {
  'demo-proj-002': ['overview', 'prophet', 'soul', 'arbiter', 'script', 'demo'],
  'proj-fuhua': ['overview', 'prophet', 'soul', 'arbiter', 'script', 'producer', 'demo'],
}

const NAV_ITEMS = [
  { path: 'overview', code: '00', label: '概览', desc: '项目总览', shortcut: '1' },
  { path: 'prophet', code: '01', label: '选题', desc: '观众信号', shortcut: '2' },
  { path: 'soul', code: '02', label: '角色', desc: '人格声纹', shortcut: '3' },
  { path: 'arbiter', code: '03', label: '剧情', desc: '分支决策', shortcut: '4' },
  { path: 'script', code: '04', label: '剧本', desc: '分场编辑', shortcut: '5' },
  { path: 'producer', code: '05', label: '制片', desc: '分镜视频', shortcut: '6' },
  { path: 'demo', code: '06', label: '演示', desc: '交互试映', shortcut: '7' },
]

const EXPORT_OPTIONS = [
  { key: 'pdf', label: '导出剧本 PDF' },
  { key: 'docx', label: '导出剧本文档' },
  { key: 'fountain', label: '导出 Fountain' },
  { key: 'json', label: '导出项目 JSON' },
]

function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <div className="fixed top-5 right-5 z-[9999] animate-fade-up">
      <div className="px-4 py-2.5 rounded-lg bg-[#17181E] border border-white/[0.14] text-xs text-zinc-100 shadow-xl">
        {message}
      </div>
    </div>
  )
}

function ProgressBar({ completedSteps = [], collapsed }) {
  const completed = completedSteps.filter((step) => step !== 'demo')
  const total = NAV_ITEMS.length - 1
  const count = Math.min(completed.length, total)
  const pct = Math.round((count / total) * 100)

  return (
    <div className="px-4 py-3 border-t border-white/[0.07]">
      <div className="flex items-center justify-between mb-1.5">
        {!collapsed && <span className="text-[11px] text-zinc-500">创作进度</span>}
        <span className="text-[11px] font-mono tabular-nums text-zinc-400 ml-auto">
          {count}/{total} · {pct}%
        </span>
      </div>
      <div className="h-1 rounded-full bg-white/[0.07] overflow-hidden">
        <div
          className="h-full rounded-full bg-prophet transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function Breadcrumb({ projectTitle, activeItem }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] truncate">
      <span className="text-zinc-500 font-mono">Studio</span>
      <span className="text-zinc-600">/</span>
      <span className="text-zinc-400 truncate max-w-[140px] sm:max-w-[220px]">{projectTitle || '未命名项目'}</span>
      <span className="text-zinc-600">/</span>
      <span className="text-zinc-100 font-medium">{activeItem ? activeItem.label : '工作台'}</span>
    </div>
  )
}

function ExportDropdown({ onExport, disabled }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className="text-xs px-3 py-1.5 rounded-lg border border-white/[0.1] text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors flex items-center gap-1.5 disabled:opacity-40"
      >
        <span>{disabled ? '导出中' : '导出'}</span>
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-40 rounded-xl bg-[#111216] border border-white/[0.12] shadow-2xl overflow-hidden z-50">
          {EXPORT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                onExport(opt)
                setOpen(false)
              }}
              className="w-full text-left px-3.5 py-2.5 text-xs text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.06] transition-colors"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function StudioLayout() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [projectMeta, setProjectMeta] = useState(null)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let alive = true
    if (!projectId || !USE_REAL_API) return
    workspaceApi
      .getProject(projectId)
      .then((data) => {
        if (!alive) return
        const completed = [
          'overview',
          data.outline ? 'prophet' : null,
          data.characters?.length ? 'soul' : null,
          data.decisions?.length ? 'arbiter' : null,
          data.episodes?.length ? 'script' : null,
        ].filter(Boolean)
        setProjectMeta({ ...data, completedSteps: completed })
      })
      .catch(() => {
        if (alive) setProjectMeta(null)
      })
    return () => {
      alive = false
    }
  }, [projectId, location.pathname])

  const projectTitle =
    projectMeta?.title || (ENABLE_DEMO_DATA ? PROJECT_TITLES[projectId] : null) || projectId || '未命名项目'
  const completedSteps =
    projectMeta?.completedSteps || (ENABLE_DEMO_DATA ? STEP_COMPLETION[projectId] || [] : ['overview'])

  const activeItem = NAV_ITEMS.find((item) => location.pathname.includes(`/${item.path}`)) || null

  useEffect(() => {
    function handleKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return
      const idx = parseInt(e.key, 10)
      if (idx >= 1 && idx <= NAV_ITEMS.length) {
        navigate(`/studio/project/${projectId}/${NAV_ITEMS[idx - 1].path}`)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [projectId, navigate])

  const handleExport = useCallback(
    async (opt) => {
      if (!projectId || exporting) return
      setExporting(true)
      setToast(`正在生成 ${opt.label}…`)
      try {
        const result = await workspaceApi.exportProject(projectId, opt.key)
        if (result?.download_url) {
          window.open(result.download_url, '_blank', 'noopener,noreferrer')
        }
        setToast(`${result?.filename || opt.label} 已就绪`)
      } catch (err) {
        setToast(`导出失败: ${err.message || '当前为只读演示模式'}`)
      } finally {
        setExporting(false)
      }
    },
    [projectId, exporting]
  )

  const sidebarContent = (isMobileDrawer = false) => (
    <>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="h-16 flex items-center px-3.5 border-b border-white/[0.07] gap-2.5 flex-shrink-0 text-left hover:bg-white/[0.03] transition-colors"
        aria-label="返回首页"
      >
        <div className="w-8 h-8 rounded-lg bg-[#17181E] border border-white/[0.12] flex items-center justify-center flex-shrink-0 text-sm font-semibold text-zinc-100">
          D
        </div>
        {(!collapsed || isMobileDrawer) && (
          <div className="min-w-0">
            <div className="text-sm font-semibold text-zinc-100 truncate">DramaGenius</div>
            <div className="text-[10px] font-mono text-zinc-500">Studio Workspace</div>
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => navigate('/studio/projects')}
        className="flex items-center gap-2 px-4 py-3 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] transition-colors border-b border-white/[0.06] flex-shrink-0"
      >
        <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        {(!collapsed || isMobileDrawer) && <span className="truncate">返回项目列表</span>}
      </button>

      <nav className="flex-1 py-2.5 space-y-1 px-2 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isCompleted = completedSteps.includes(item.path)
          return (
            <NavLink
              key={item.path}
              to={`/studio/project/${projectId}/${item.path}`}
              className={({ isActive }) =>
                [
                  'relative flex items-center gap-3 rounded-lg text-xs transition-colors',
                  collapsed && !isMobileDrawer ? 'px-0 py-2.5 justify-center' : 'px-3 py-2.5',
                  isActive
                    ? 'bg-white/[0.09] text-zinc-50 border border-white/[0.12]'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent',
                ].join(' ')
              }
            >
              <span className="relative font-mono text-[11px] w-6 text-center text-zinc-400 flex-shrink-0">
                {item.code}
                {isCompleted && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-soul" />
                )}
              </span>

              {(!collapsed || isMobileDrawer) && (
                <>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{item.label}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{item.desc}</div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-600">{item.shortcut}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <ProgressBar completedSteps={completedSteps} collapsed={collapsed && !isMobileDrawer} />

      {!isMobileDrawer && (
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="h-10 flex items-center justify-center text-zinc-500 hover:text-zinc-200 transition-colors border-t border-white/[0.07] flex-shrink-0"
          title={collapsed ? '展开侧边栏' : '收起侧边栏'}
        >
          <svg
            className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.6}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
      )}
    </>
  )

  return (
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100">
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-shrink-0 border-r border-white/[0.08] bg-[#0D0E12] flex-col transition-[width] duration-200 overflow-hidden ${
          collapsed ? 'w-[60px]' : 'w-[224px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/70 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-[248px] bg-[#0D0E12] border-r border-white/[0.1] flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-xl flex-shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg border border-white/[0.1] text-zinc-300 hover:text-white"
              aria-label="打开工作台导航"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <Breadcrumb projectTitle={projectTitle} activeItem={activeItem} />
              <h1 className="text-sm font-semibold text-zinc-100 truncate mt-0.5">{projectTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <span className="text-[11px] font-mono text-zinc-500 hidden lg:inline">
              ID: {projectId?.slice(0, 12)}
            </span>
            <ExportDropdown onExport={handleExport} disabled={exporting} />
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-[#09090B]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
