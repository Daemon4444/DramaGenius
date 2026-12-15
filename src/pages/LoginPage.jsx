import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'

export default function LoginPage() {
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [shake, setShake] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/studio', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!account.trim() || !password.trim()) {
      setShake(true)
      setTimeout(() => setShake(false), 500)
      return
    }
    setLoading(true)
    setError('')

    try {
      if (USE_REAL_API) {
        await login(account.trim(), password)
        navigate('/studio')
      } else {
        await login(account.trim(), password).catch(() => {})
        navigate('/studio')
      }
    } catch (err) {
      if (!USE_REAL_API) {
        navigate('/studio')
        return
      }
      console.error('登录失败:', err)
      setError(err.message || '登录失败，请检查账号密码')
      setShake(true)
      setTimeout(() => setShake(false), 500)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center relative px-5">
      {/* Back link */}
      <a
        href="/"
        className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors text-xs font-mono tracking-wider"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        BACK
      </a>

      <div className="w-full max-w-sm">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="block w-full text-center mb-8 focus:outline-none"
          aria-label="返回首页"
          title="返回首页"
        >
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#111216] border border-white/[0.12] mb-4">
            <span className="text-xl font-semibold text-zinc-100">D</span>
          </div>
          <div className="text-base font-semibold tracking-tight text-zinc-100">DramaGenius</div>
          <div className="font-mono text-[11px] tracking-[0.18em] text-zinc-500 uppercase mt-1">
            AI Short Drama Studio
          </div>
        </button>

        {/* Login card */}
        <div className="studio-card p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/[0.06]">
            <span className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-soul" />
              System Online
            </span>
            <Link
              to="/studio/projects"
              className="text-xs text-prophet hover:text-prophet-light transition-colors"
            >
              免登录直接体验 →
            </Link>
          </div>

          <form onSubmit={handleLogin} className={shake ? 'animate-[shake_0.4s_ease]' : ''}>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">账号</label>
                <input
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder={USE_REAL_API ? '输入邮箱账号' : '输入演示账号'}
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-prophet/60 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">密码</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={USE_REAL_API ? '输入密码' : '输入演示密码'}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-prophet/60 transition-colors"
                />
              </div>
              {error && (
                <div className="px-3.5 py-2.5 rounded-lg bg-arbiter/10 border border-arbiter/25 text-xs text-arbiter">
                  {error}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-zinc-100 text-zinc-950 font-medium text-sm hover:bg-white transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                  正在进入…
                </>
              ) : (
                <>
                  进入 Studio
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-500">
            <span>演示环境 · 任意账密可进入</span>
            <span>v2.6</span>
          </div>
        </div>
      </div>
    </div>
  )
}
