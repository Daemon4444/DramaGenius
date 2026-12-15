import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { prophetApi } from '../services/api'
import SpotlightCard from './SpotlightCard'

const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'

const getPlatformSearchUrl = (platform, keyword) => {
  const q = encodeURIComponent(keyword)
  const map = {
    '抖音': `https://www.douyin.com/search/${q}`,
    '微博': `https://s.weibo.com/weibo?q=${q}`,
    '小红书': `https://www.xiaohongshu.com/search_result?keyword=${q}`,
    'B站': `https://search.bilibili.com/all?keyword=${q}`,
    '快手': `https://www.kuaishou.com/search/video?searchKey=${q}`,
    '知乎': `https://www.zhihu.com/search?type=content&q=${q}`,
    '全平台': `https://www.douyin.com/search/${q}`,
    '分析': null,
  }
  return map[platform] ?? null
}

const analysisModes = [
  { id: 'realtime', label: '实时热点' },
  { id: 'trend', label: '趋势预测' },
  { id: 'compete', label: '竞品分析' },
]

const socialPlatforms = [
  { code: 'DY', name: '抖音', data: '2.4M', growth: '+18%', topics: 1247, active: true },
  { code: 'WB', name: '微博', data: '1.8M', growth: '+12%', topics: 892, active: true },
  { code: 'XHS', name: '小红书', data: '960K', growth: '+24%', topics: 634, active: true },
  { code: 'BL', name: 'B站', data: '1.2M', growth: '+9%', topics: 458, active: true },
  { code: 'KS', name: '快手', data: '890K', growth: '+15%', topics: 376, active: false },
  { code: 'ZH', name: '知乎', data: '320K', growth: '+6%', topics: 215, active: false },
]

const FORMULA_WEIGHTS = {
  heatScore: { mentions: 0.40, growth: 0.25, sentiment: 0.20, platformSpread: 0.15 },
  trendConfidence: { dataVolume: 0.35, consistency: 0.25, crossPlatform: 0.25, timeDecay: 0.15 },
}

function calcHeatScore(mentions, growth, sentiment, platformCount) {
  const w = FORMULA_WEIGHTS.heatScore
  const normMentions = Math.min(mentions / 50000, 1) * 100
  const normGrowth = Math.min(Math.abs(growth) / 200, 1) * 100
  const normSentiment = sentiment
  const normSpread = Math.min(platformCount / 6, 1) * 100
  return +(
    w.mentions * normMentions +
    w.growth * normGrowth +
    w.sentiment * normSentiment +
    w.platformSpread * normSpread
  ).toFixed(2)
}

function calcTrendConfidence(dataVolume, consistency, crossPlatform, recencyDays) {
  const w = FORMULA_WEIGHTS.trendConfidence
  const normVol = Math.min(dataVolume / 50000, 1)
  const normCons = consistency
  const normCross = Math.min(crossPlatform / 6, 1)
  const normDecay = Math.max(1 - recencyDays / 30, 0)
  return +(
    (w.dataVolume * normVol + w.consistency * normCons + w.crossPlatform * normCross + w.timeDecay * normDecay) *
    100
  ).toFixed(2)
}

function parseGrowth(trend) {
  const match = String(trend).match(/([+-]?\d+\.?\d*)%/)
  return match ? parseFloat(match[1]) : 0
}

function computeKeywordScores(items) {
  return items
    .map((item) => ({
      ...item,
      score: calcHeatScore(
        item.mentionsRaw || 0,
        parseGrowth(item.trend),
        item.sentiment || 0,
        (item.sources || []).length
      ),
    }))
    .sort((a, b) => b.score - a.score)
}

function computeSentiment(posCnt, neuCnt, negCnt) {
  const total = posCnt + neuCnt + negCnt
  if (total === 0) return { positive: 0, neutral: 0, negative: 0, summary: '无数据' }
  return {
    positive: +(posCnt / total).toFixed(4),
    neutral: +(neuCnt / total).toFixed(4),
    negative: +(negCnt / total).toFixed(4),
    summary: posCnt > negCnt ? '整体正面' : negCnt > posCnt ? '整体负面' : '整体中性',
  }
}

function computeSentimentFromKeywords(keywords) {
  let posTokens = 0
  let neuTokens = 0
  let negTokens = 0
  keywords.forEach((k) => {
    const vol = k.volume || 1000
    const s = (k.sentiment_score != null ? k.sentiment_score : 70) / 100
    const pos = vol * s
    const neg = vol * (1 - s) * 0.4
    const neu = vol - pos - neg
    posTokens += pos
    negTokens += neg
    neuTokens += Math.max(neu, 0)
  })
  return computeSentiment(Math.round(posTokens) || 1, Math.round(neuTokens) || 1, Math.round(negTokens) || 1)
}

const keywordsData = {
  realtime: computeKeywordScores([
    { text: '职场反PUA', trend: '+127.38%', mentions: '48.2K', mentionsRaw: 48200, sentiment: 91.56, sources: ['抖音', '小红书'] },
    { text: '重生复仇', trend: '+86.42%', mentions: '35.6K', mentionsRaw: 35600, sentiment: 87.83, sources: ['抖音', 'B站'] },
    { text: '掉马甲', trend: '+43.17%', mentions: '22.1K', mentionsRaw: 22100, sentiment: 76.29, sources: ['微博'] },
    { text: '身份反转', trend: '+31.52%', mentions: '18.4K', mentionsRaw: 18400, sentiment: 82.41, sources: ['B站', '知乎'] },
    { text: '甜宠虐恋', trend: '+22.07%', mentions: '15.2K', mentionsRaw: 15200, sentiment: 70.93, sources: ['小红书'] },
    { text: '豪门暗战', trend: '+38.61%', mentions: '12.8K', mentionsRaw: 12800, sentiment: 68.17, sources: ['抖音', '微博'] },
    { text: '逆袭打脸', trend: '+29.44%', mentions: '11.3K', mentionsRaw: 11300, sentiment: 85.26, sources: ['快手'] },
    { text: '闪婚总裁', trend: '+17.28%', mentions: '9.7K', mentionsRaw: 9700, sentiment: 72.84, sources: ['小红书'] },
  ]).map((item, i) => ({ ...item, hot: i < 3 })),
  trend: computeKeywordScores([
    { text: '科技惊悚', trend: '+215.37%', mentions: '12.3K', mentionsRaw: 12300, sentiment: 78.42, sources: ['B站', '知乎'] },
    { text: '末日生存', trend: '+156.18%', mentions: '9.8K', mentionsRaw: 9800, sentiment: 84.67, sources: ['抖音'] },
    { text: '赛博朋克', trend: '+98.53%', mentions: '7.2K', mentionsRaw: 7200, sentiment: 80.21, sources: ['B站'] },
    { text: 'AI觉醒', trend: '+120.64%', mentions: '4.8K', mentionsRaw: 4800, sentiment: 81.35, sources: ['知乎'] },
    { text: '时间循环', trend: '+67.29%', mentions: '5.4K', mentionsRaw: 5400, sentiment: 73.18, sources: ['微博', '知乎'] },
    { text: '星际漂流', trend: '+45.82%', mentions: '3.9K', mentionsRaw: 3900, sentiment: 76.49, sources: ['B站'] },
  ]).map((item, i) => ({ ...item, hot: i < 3 })),
  compete: computeKeywordScores([
    { text: '竞品A热门', trend: '领先', mentions: '62.1K', mentionsRaw: 62100, sentiment: 89.37, sources: ['全平台'] },
    { text: '用户痛点', trend: '待挖', mentions: '15.6K', mentionsRaw: 15600, sentiment: 68.23, sources: ['小红书', '知乎'] },
    { text: '差异化定位', trend: '优势', mentions: '8.3K', mentionsRaw: 8300, sentiment: 82.41, sources: ['分析'] },
    { text: '口碑传播', trend: '+42.15%', mentions: '5.1K', mentionsRaw: 5100, sentiment: 90.67, sources: ['小红书'] },
    { text: '市场空白', trend: '机会', mentions: '—', mentionsRaw: 0, sentiment: 94.56, sources: ['分析'] },
    { text: '社交裂变', trend: '+25.67%', mentions: '2.1K', mentionsRaw: 2100, sentiment: 83.74, sources: ['微博', '小红书'] },
  ]).map((item, i) => ({ ...item, hot: i < 3 })),
}

const insightsByMode = {
  realtime: { text: '「职场反PUA」24h 热度上升 127%，建议在第 3 集设置正面反击反转，预估传播率提升 320%。', highlight: '职场反PUA' },
  trend: { text: '「科技惊悚」赛道近 30 日增速居首，建议提前立项布局，预计 3 个月内进入流量峰值窗口。', highlight: '科技惊悚' },
  compete: { text: '检测到蓝海组合「职场 + 悬疑」，当前竞品覆盖度仅 12%，差异化切入性价比最高。', highlight: '职场 + 悬疑' },
}

export default function ProphetSection() {
  const [count, setCount] = useState(847293)
  const [activeMode, setActiveMode] = useState('realtime')
  const [selectedKwIndex, setSelectedKwIndex] = useState(0)
  const [hoveredPlatform, setHoveredPlatform] = useState(null)
  const [hoveredKw, setHoveredKw] = useState(null)
  const [activePlatforms, setActivePlatforms] = useState(socialPlatforms.map((p) => p.active))
  const [analyzingKw, setAnalyzingKw] = useState(null)
  const [deepInsightNote, setDeepInsightNote] = useState(null)
  const [addedKws, setAddedKws] = useState(new Set())
  const [showFormulas, setShowFormulas] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [apiKeywords, setApiKeywords] = useState(null)
  const [apiSentiment, setApiSentiment] = useState(null)
  const [apiHotTopics, setApiHotTopics] = useState(null)
  const [apiTrends, setApiTrends] = useState(null)
  const [showSourcePanel, setShowSourcePanel] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [modeCache, setModeCache] = useState({})

  useEffect(() => {
    const target = 1_000_000
    const timer = setInterval(() => {
      setCount((prev) => {
        if (prev >= target) {
          clearInterval(timer)
          return prev
        }
        return prev + Math.floor(Math.random() * 64) + 28
      })
    }, 1800)
    return () => clearInterval(timer)
  }, [])

  const handleSearchAnalyze = useCallback(
    async (modeOverride) => {
      const mode = modeOverride || activeMode
      if (!searchQuery.trim() || isAnalyzing) return

      const cacheKey = `${searchQuery}::${mode}`
      if (modeCache[cacheKey]) {
        const cached = modeCache[cacheKey]
        setApiKeywords(cached.keywords)
        setApiSentiment(cached.sentiment)
        setApiHotTopics(cached.hotTopics)
        setApiTrends(cached.trends)
        setShowSourcePanel(true)
        setSelectedKwIndex(0)
        return
      }

      setIsAnalyzing(true)
      setApiError(null)

      try {
        if (USE_REAL_API) {
          const result = await prophetApi.analyze(searchQuery, mode)
          const kws = result.keywords || []
          setApiKeywords(kws)
          const rawSent = result.sentiment || {}
          let sentiment = null
          if (rawSent.total_count > 0) {
            sentiment = computeSentiment(
              rawSent.positive_count || 0,
              rawSent.neutral_count || 0,
              rawSent.negative_count || 0
            )
          } else if (kws.length > 0) {
            sentiment = computeSentimentFromKeywords(kws)
          } else if (rawSent.positive != null) {
            sentiment = rawSent
          }
          setApiSentiment(sentiment)
          const hotTopics = (result.hot_topics || []).map((t) => ({
            ...t,
            heat: calcHeatScore(t.mentions || 0, t.growth_pct || 0, t.sentiment_score || 0, t.platform_count || 1),
          }))
          setApiHotTopics(hotTopics)
          const trends = (result.trends || []).map((t) => ({
            ...t,
            confidence:
              calcTrendConfidence(t.data_volume || 0, t.consistency || 0, t.cross_platform || 0, t.recency_days || 7) /
              100,
          }))
          setApiTrends(trends)
          setShowSourcePanel(true)
          setSelectedKwIndex(0)
          setModeCache((prev) => ({ ...prev, [cacheKey]: { keywords: kws, sentiment, hotTopics, trends } }))
        } else {
          await new Promise((r) => setTimeout(r, 650))
          const mockKeywords = [
            { word: searchQuery.slice(0, 6) || '职场反击', volume: 18420, growth_pct: 64.5, sentiment_score: 84, platform_count: 3, trend: 'rising', sources: ['抖音', '微博', '小红书'] },
            { word: '复仇反转', volume: 14180, growth_pct: 86.4, sentiment_score: 88, platform_count: 2, trend: 'rising', sources: ['抖音', 'B站'] },
            { word: '隐藏身份', volume: 10537, growth_pct: 38.2, sentiment_score: 79, platform_count: 2, trend: 'stable', sources: ['微博', '知乎'] },
            { word: '双向救赎', volume: 8064, growth_pct: 22.1, sentiment_score: 74, platform_count: 2, trend: 'rising', sources: ['小红书', 'B站'] },
            { word: '爽感打脸', volume: 7512, growth_pct: 19.3, sentiment_score: 81, platform_count: 2, trend: 'rising', sources: ['抖音', '快手'] },
            { word: '情感反转', volume: 6320, growth_pct: 15.8, sentiment_score: 77, platform_count: 2, trend: 'rising', sources: ['小红书', '知乎'] },
          ]
          setApiKeywords(mockKeywords)
          setApiSentiment(computeSentimentFromKeywords(mockKeywords))
          setSelectedKwIndex(0)
        }
      } catch (err) {
        setApiError(err.message || '分析失败')
      } finally {
        setIsAnalyzing(false)
      }
    },
    [searchQuery, isAnalyzing, activeMode, modeCache]
  )

  const currentKeywords = useMemo(() => {
    if (apiKeywords && apiKeywords.length > 0) {
      const computed = apiKeywords
        .map((kw) => {
          const vol = kw.volume || 0
          const growth = kw.growth_pct || 0
          const sent = kw.sentiment_score || 0
          const platCnt = kw.platform_count || (kw.sources || []).length || 1
          return {
            text: kw.word || kw.text,
            score: calcHeatScore(vol, growth, sent, platCnt),
            trend: kw.growth_pct != null ? `${kw.growth_pct >= 0 ? '+' : ''}${kw.growth_pct.toFixed(2)}%` : kw.trend || '稳定',
            mentions: vol ? `${(vol / 1000).toFixed(1)}K` : '-',
            mentionsRaw: vol,
            sentiment: sent,
            sources: kw.sources || ['抖音'],
          }
        })
        .sort((a, b) => b.score - a.score)
      return computed.map((item, i) => ({ ...item, hot: i < 3 }))
    }
    return keywordsData[activeMode] || keywordsData.realtime
  }, [apiKeywords, activeMode])

  const displayKeywords = currentKeywords.slice(0, 6)
  const selectedKw = currentKeywords[selectedKwIndex] || currentKeywords[0]

  const ionPaths = useMemo(() => {
    const inputs = socialPlatforms.map((_, i) => {
      const y = 52 + i * 63
      return { d: `M 0 ${y} C 110 ${y}, 135 210, 210 210`, y }
    })
    const outputs = displayKeywords.map((_, i) => {
      const y = 52 + i * 63
      return { d: `M 390 210 C 465 210, 490 ${y}, 600 ${y}`, y }
    })
    return { inputs, outputs }
  }, [displayKeywords.length])

  const togglePlatform = (index) => {
    setActivePlatforms((prev) => {
      const next = [...prev]
      next[index] = !next[index]
      return next
    })
  }

  const handleDeepAnalysis = async (kw, e) => {
    e.stopPropagation()
    if (analyzingKw) return
    setAnalyzingKw(kw.text)
    setDeepInsightNote(null)
    try {
      if (USE_REAL_API) {
        await prophetApi.analyze(kw.text)
      } else {
        await new Promise((r) => setTimeout(r, 550))
      }
      setDeepInsightNote(`「${kw.text}」综合热度 ${kw.score.toFixed(2)}，情绪正向率 ${kw.sentiment.toFixed(1)}%，建议作为前 3 集核心情绪钩子切入。`)
    } catch (err) {
      console.error('深度分析失败:', err)
    } finally {
      setAnalyzingKw(null)
    }
  }

  const handleAddToPlan = (kw, e) => {
    e.stopPropagation()
    setAddedKws((prev) => {
      const next = new Set(prev)
      if (next.has(kw.text)) next.delete(kw.text)
      else next.add(kw.text)
      return next
    })
  }

  const activePlatformCount = activePlatforms.filter(Boolean).length

  return (
    <section id="prophet" className="relative py-20 sm:py-24 bg-[#08090C] overflow-hidden">
      {/* Restrained tungsten ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full opacity-40 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(229,169,60,0.12) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-9">
          <div className="space-y-3 max-w-2xl">
            <span className="soft-tag text-prophet border-prophet/30 bg-prophet/10 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-prophet animate-pulse" />
              System 01 · Prophet
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
              观众信号离子汇聚台
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              6 大社媒原始情绪语料汇入离子反应堆实时归一化与交叉印证，凝炼高置信爆款题材。
            </p>
          </div>

          <div className="inline-flex self-start lg:self-auto p-1 rounded-xl bg-[#101116] border border-white/[0.09]">
            {analysisModes.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setActiveMode(mode.id)
                  setSelectedKwIndex(0)
                  setDeepInsightNote(null)
                  if (searchQuery.trim() && apiKeywords) {
                    handleSearchAnalyze(mode.id)
                  }
                }}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  activeMode === mode.id
                    ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input Bar */}
        <SpotlightCard accent="amber" className="p-4 sm:p-5 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg
                className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearchAnalyze()}
                placeholder="输入题材关键词，如：职场复仇、甜宠虐恋、重生逆袭..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#08090C]/90 border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-prophet/60 transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSearchAnalyze()}
              disabled={!searchQuery.trim() || isAnalyzing}
              className="px-5 py-2.5 rounded-lg bg-prophet text-zinc-950 font-semibold text-sm hover:bg-prophet-light transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 flex-shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                  注入解析中
                </>
              ) : (
                '注入信号分析'
              )}
            </button>
          </div>

          {(apiError || apiSentiment) && (
            <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-4 text-xs">
              {apiError && <span className="text-arbiter">{apiError}</span>}
              {apiSentiment && (
                <>
                  <span className="text-zinc-500">情感分布</span>
                  <span className="font-mono tabular-nums text-soul">
                    正面 {(apiSentiment.positive * 100).toFixed(1)}%
                  </span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    中性 {(apiSentiment.neutral * 100).toFixed(1)}%
                  </span>
                  <span className="font-mono tabular-nums text-arbiter">
                    负面 {(apiSentiment.negative * 100).toFixed(1)}%
                  </span>
                  {apiKeywords && (
                    <button
                      type="button"
                      onClick={() => {
                        setApiKeywords(null)
                        setApiSentiment(null)
                        setShowSourcePanel(false)
                        setSelectedKwIndex(0)
                      }}
                      className="ml-auto text-zinc-500 hover:text-zinc-200 transition-colors"
                    >
                      恢复默认信号流
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </SpotlightCard>

        {/* Optional Source Trace */}
        {showSourcePanel && (apiHotTopics?.length > 0 || apiTrends?.length > 0) && (
          <SpotlightCard accent="amber" className="p-5 mb-6 animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-zinc-100">数据溯源分析</span>
              <button
                type="button"
                onClick={() => setShowSourcePanel(false)}
                className="text-xs text-zinc-500 hover:text-zinc-200"
              >
                收起
              </button>
            </div>
            <div className="grid lg:grid-cols-2 gap-4">
              {apiHotTopics?.slice(0, 4).map((topic, i) => (
                <div key={i} className="studio-subcard p-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-zinc-200 truncate">{topic.topic}</span>
                  <span className="text-xs font-mono tabular-nums text-prophet">
                    {typeof topic.heat === 'number' ? topic.heat.toFixed(1) : topic.heat || '-'}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>
        )}

        {/* ═══ MAIN ION CONVERGENCE REACTOR STAGE ═══ */}
        <SpotlightCard accent="amber" className="p-4 sm:p-6 mb-6">
          {/* Desktop 3-column Ion Flow Reactor */}
          <div className="grid lg:grid-cols-[210px_1fr_320px] gap-5 lg:gap-0 items-center">
            {/* Left: 6 Social Data Sources */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-2.5 z-10">
              {socialPlatforms.map((p, i) => {
                const enabled = activePlatforms[i]
                const isHovered = hoveredPlatform === i
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => togglePlatform(i)}
                    onMouseEnter={() => setHoveredPlatform(i)}
                    onMouseLeave={() => setHoveredPlatform(null)}
                    className={`group flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all ${
                      enabled
                        ? isHovered
                          ? 'bg-prophet/15 border-prophet/45 text-zinc-50'
                          : 'bg-[#12141B] border-white/[0.1] text-zinc-100 hover:border-prophet/35'
                        : 'bg-[#0B0C10] border-white/[0.04] text-zinc-500 opacity-55 hover:opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-shadow ${
                          enabled ? 'bg-prophet shadow-[0_0_8px_#E5A93C]' : 'bg-zinc-600'
                        }`}
                      />
                      <span className="text-[11px] font-mono text-zinc-500 w-7">{p.code}</span>
                      <span className="text-xs font-medium truncate">{p.name}</span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-soul flex-shrink-0">
                      {p.growth}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Center: Ion Particle Beam + Orbital Core Reactor */}
            <div className="relative h-[240px] lg:h-[420px] flex items-center justify-center">
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 600 420"
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <linearGradient id="ionAmberBeam" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#E5A93C" stopOpacity="0.08" />
                    <stop offset="50%" stopColor="#F3C978" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#E5A93C" stopOpacity="0.15" />
                  </linearGradient>
                  <radialGradient id="ionCoreHalo">
                    <stop offset="0%" stopColor="#FFF7E6" stopOpacity="0.95" />
                    <stop offset="35%" stopColor="#E5A93C" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#E5A93C" stopOpacity="0" />
                  </radialGradient>
                  <filter id="ionSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Desktop input ion beams */}
                <g className="hidden lg:block">
                  {ionPaths.inputs.map((p, i) =>
                    activePlatforms[i] ? (
                      <g key={`in-${i}`} opacity={hoveredPlatform === null || hoveredPlatform === i ? 1 : 0.25}>
                        <path
                          d={p.d}
                          fill="none"
                          stroke="#E5A93C"
                          strokeWidth={hoveredPlatform === i ? '1.8' : '1'}
                          opacity={hoveredPlatform === i ? '0.45' : '0.18'}
                        />
                        <path
                          d={p.d}
                          fill="none"
                          stroke="url(#ionAmberBeam)"
                          strokeWidth={hoveredPlatform === i ? '2' : '1.2'}
                          strokeDasharray="6 8"
                          opacity={hoveredPlatform === i ? '0.9' : '0.55'}
                        >
                          <animate
                            attributeName="stroke-dashoffset"
                            from="28"
                            to="0"
                            dur={`${1.6 + i * 0.14}s`}
                            repeatCount="indefinite"
                          />
                        </path>
                        <circle r={hoveredPlatform === i ? '4' : '2.8'} fill="#F3C978" filter="url(#ionSoftGlow)">
                          <animateMotion dur={`${2.1 + i * 0.18}s`} repeatCount="indefinite" path={p.d} />
                        </circle>
                        <circle r="1.6" fill="#FFFFFF" opacity="0.85">
                          <animateMotion dur={`${2.1 + i * 0.18}s`} begin="0.9s" repeatCount="indefinite" path={p.d} />
                        </circle>
                      </g>
                    ) : null
                  )}

                  {/* Desktop output ion beams */}
                  {ionPaths.outputs.map((p, i) => {
                    const kw = displayKeywords[i]
                    const active = hoveredKw === i || selectedKwIndex === i
                    return (
                      <g key={`out-${i}`} opacity={hoveredKw === null || active ? 1 : 0.28}>
                        <path
                          d={p.d}
                          fill="none"
                          stroke={kw?.hot ? '#E5A93C' : '#A1A1AA'}
                          strokeWidth={active ? '2' : '1'}
                          opacity={active ? '0.55' : '0.18'}
                        />
                        <path
                          d={p.d}
                          fill="none"
                          stroke="url(#ionAmberBeam)"
                          strokeWidth={active ? '2.2' : '1.2'}
                          strokeDasharray="5 7"
                          opacity={active ? '0.95' : '0.5'}
                        >
                          <animate
                            attributeName="stroke-dashoffset"
                            from="24"
                            to="0"
                            dur={`${1.4 + i * 0.12}s`}
                            repeatCount="indefinite"
                          />
                        </path>
                        <circle r={active ? '4.2' : '2.6'} fill={kw?.hot ? '#E5A93C' : '#E4E4E7'} filter="url(#ionSoftGlow)">
                          <animateMotion dur={`${1.8 + i * 0.14}s`} repeatCount="indefinite" path={p.d} />
                        </circle>
                      </g>
                    )
                  })}
                </g>

                {/* Central Precision Ion Core */}
                <g transform="translate(300, 210)">
                  {/* Expanding resonance pulses */}
                  {[0, 1, 2].map((rIdx) => (
                    <circle
                      key={`ring-${rIdx}`}
                      cx="0"
                      cy="0"
                      r="46"
                      fill="none"
                      stroke="#E5A93C"
                      strokeWidth="0.9"
                      opacity="0.3"
                    >
                      <animate
                        attributeName="r"
                        from="48"
                        to="136"
                        dur="4.2s"
                        begin={`${rIdx * 1.4}s`}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.38"
                        to="0"
                        dur="4.2s"
                        begin={`${rIdx * 1.4}s`}
                        repeatCount="indefinite"
                      />
                    </circle>
                  ))}

                  {/* Precision concentric orbital rings (SVG native rotate around 0,0) */}
                  <g>
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 0 0"
                      to="360 0 0"
                      dur="26s"
                      repeatCount="indefinite"
                    />
                    <circle r="112" fill="none" stroke="rgba(229,169,60,0.32)" strokeWidth="0.9" strokeDasharray="3 9" />
                    <circle cx="112" cy="0" r="3" fill="#E5A93C" filter="url(#ionSoftGlow)" />
                    <circle cx="-112" cy="0" r="2" fill="#F4F4F5" opacity="0.75" />
                  </g>
                  <g>
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="360 0 0"
                      to="0 0 0"
                      dur="19s"
                      repeatCount="indefinite"
                    />
                    <circle r="86" fill="none" stroke="rgba(244,244,245,0.22)" strokeWidth="0.9" strokeDasharray="16 10" />
                    <circle cx="0" cy="-86" r="2.5" fill="#34D399" filter="url(#ionSoftGlow)" />
                    <circle cx="0" cy="86" r="2" fill="#E5A93C" opacity="0.7" />
                  </g>
                  <g>
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 0 0"
                      to="360 0 0"
                      dur="13s"
                      repeatCount="indefinite"
                    />
                    <circle r="64" fill="none" stroke="rgba(229,169,60,0.48)" strokeWidth="1" strokeDasharray="2 6" />
                  </g>

                  {/* Core glow */}
                  <circle r="56" fill="url(#ionCoreHalo)">
                    <animate attributeName="r" values="52;60;52" dur="3.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.82;1;0.82" dur="3.4s" repeatCount="indefinite" />
                  </circle>
                  <circle r="46" fill="#0B0C10" fillOpacity="0.84" stroke="rgba(229,169,60,0.42)" strokeWidth="1" />
                </g>
              </svg>

              {/* Center Live Counter Overlay */}
              <div className="relative z-10 text-center pointer-events-none select-none">
                <div className="text-[10px] font-mono tracking-[0.2em] text-prophet/85 uppercase mb-1">
                  ION CORE
                </div>
                <div
                  className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-zinc-50"
                  style={{ textShadow: '0 0 24px rgba(229,169,60,0.35)' }}
                >
                  {count.toLocaleString()}
                </div>
                <div className="text-[10px] font-mono text-zinc-400 mt-1">
                  {activePlatformCount}/{socialPlatforms.length} 渠道同步中
                </div>
              </div>
            </div>

            {/* Right: Top 6 Ion-Extracted Topic Cards */}
            <div className="space-y-2.5 z-10">
              {displayKeywords.map((kw, i) => {
                const isSelected = selectedKwIndex === i
                const isAdded = addedKws.has(kw.text)
                return (
                  <motion.button
                    key={`${activeMode}-${kw.text}-${i}`}
                    type="button"
                    whileHover={{ x: 3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    onClick={() => {
                      setSelectedKwIndex(i)
                      setDeepInsightNote(null)
                    }}
                    onMouseEnter={() => setHoveredKw(i)}
                    onMouseLeave={() => setHoveredKw(null)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-prophet/14 border-prophet/50 shadow-[0_0_24px_-8px_rgba(229,169,60,0.38)]'
                        : 'bg-[#12141B]/95 border-white/[0.08] hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            i < 3 ? 'text-prophet font-semibold' : 'text-zinc-500'
                          }`}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs sm:text-sm font-medium text-zinc-100 truncate">
                          {kw.text}
                        </span>
                        {isAdded && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-soul/15 text-soul">
                            已选
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 font-mono tabular-nums flex-shrink-0">
                        <span className="text-[11px] text-soul hidden sm:inline">{kw.trend}</span>
                        <span className="text-xs font-semibold text-prophet">
                          {typeof kw.score === 'number' ? kw.score.toFixed(1) : kw.score}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-prophet/60 to-prophet transition-all duration-500"
                        style={{ width: `${Math.min(100, kw.score)}%` }}
                      />
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </div>
        </SpotlightCard>

        {/* Bottom 2-Column: Signal Inspector + Prophet Insight & Formula */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {selectedKw && (
            <SpotlightCard accent="amber" lift className="lg:col-span-5 p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-1">
                    Signal Inspector
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-50">{selectedKw.text}</h3>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-mono font-semibold tabular-nums text-prophet">
                    {typeof selectedKw.score === 'number' ? selectedKw.score.toFixed(1) : selectedKw.score}
                  </div>
                  <div className="text-[11px] text-zinc-500">综合热度分</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="studio-subcard p-2.5">
                  <div className="text-[11px] text-zinc-500">提及量</div>
                  <div className="text-sm font-mono tabular-nums text-zinc-100 mt-0.5">{selectedKw.mentions}</div>
                </div>
                <div className="studio-subcard p-2.5">
                  <div className="text-[11px] text-zinc-500">正向情感</div>
                  <div className="text-sm font-mono tabular-nums text-soul mt-0.5">
                    {typeof selectedKw.sentiment === 'number' ? `${selectedKw.sentiment.toFixed(1)}%` : selectedKw.sentiment}
                  </div>
                </div>
                <div className="studio-subcard p-2.5">
                  <div className="text-[11px] text-zinc-500">趋势</div>
                  <div className="text-sm font-mono tabular-nums text-prophet mt-0.5">{selectedKw.trend}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-400">
                <span className="text-zinc-500">溯源：</span>
                {selectedKw.sources.map((src, si) => {
                  const url = getPlatformSearchUrl(src, selectedKw.text)
                  return url ? (
                    <a
                      key={si}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded bg-white/[0.06] text-zinc-200 hover:text-prophet transition-colors"
                    >
                      {src} ↗
                    </a>
                  ) : (
                    <span key={si} className="px-2 py-0.5 rounded bg-white/[0.04] text-zinc-400">
                      {src}
                    </span>
                  )
                })}
              </div>

              {deepInsightNote && (
                <div className="p-3 rounded-lg bg-prophet/12 border border-prophet/25 text-xs text-zinc-200 leading-relaxed animate-fade-up">
                  {deepInsightNote}
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={(e) => handleDeepAnalysis(selectedKw, e)}
                  disabled={!!analyzingKw}
                  className="flex-1 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-xs font-medium text-zinc-100 hover:bg-white/[0.1] transition-colors disabled:opacity-40"
                >
                  {analyzingKw === selectedKw.text ? '正在深度拆解…' : '深度分析'}
                </button>
                <button
                  type="button"
                  onClick={(e) => handleAddToPlan(selectedKw, e)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors border ${
                    addedKws.has(selectedKw.text)
                      ? 'bg-soul/15 border-soul/35 text-soul'
                      : 'bg-zinc-100 border-zinc-100 text-zinc-950 hover:bg-white'
                  }`}
                >
                  {addedKws.has(selectedKw.text) ? '已加入选题方案' : '加入选题方案'}
                </button>
              </div>
            </SpotlightCard>
          )}

          <SpotlightCard accent="amber" lift className="lg:col-span-7 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-soul animate-pulse" />
                  <span className="font-mono uppercase tracking-wider text-zinc-400">
                    Prophet Insight · {analysisModes.find((m) => m.id === activeMode)?.label}
                  </span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {insightsByMode[activeMode].text
                    .split(insightsByMode[activeMode].highlight)
                    .map((part, idx, arr) => (
                      <React.Fragment key={idx}>
                        {part}
                        {idx < arr.length - 1 && (
                          <span className="text-prophet font-medium">{insightsByMode[activeMode].highlight}</span>
                        )}
                      </React.Fragment>
                    ))}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowFormulas((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-white/[0.1] text-xs text-zinc-300 hover:text-zinc-50 hover:border-prophet/40 transition-colors flex-shrink-0"
              >
                {showFormulas ? '隐藏公式' : '查看计算公式'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[
                { label: '活跃平台', value: `${activePlatformCount} 个`, tone: 'text-prophet' },
                { label: '候选信号', value: `${currentKeywords.length} 项`, tone: 'text-zinc-100' },
                { label: '语料吞吐', value: `${(count / 1_000_000).toFixed(2)}M`, tone: 'text-soul' },
                { label: '已选入方案', value: `${addedKws.size} 项`, tone: 'text-zinc-100' },
              ].map((stat) => (
                <div key={stat.label} className="studio-subcard p-3">
                  <div className="text-[11px] text-zinc-500">{stat.label}</div>
                  <div className={`text-base font-mono font-semibold tabular-nums mt-0.5 ${stat.tone}`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {showFormulas && (
              <div className="pt-4 border-t border-white/[0.06] space-y-3 animate-fade-up">
                <div className="studio-subcard p-3.5 font-mono text-xs text-zinc-300 space-y-1.5">
                  <div className="text-prophet">
                    S_heat = 0.40·N(mentions) + 0.25·N(growth) + 0.20·N(sentiment) + 0.15·N(platforms)
                  </div>
                  <div className="text-zinc-500 text-[11px]">
                    N(x) = min(x / x_max, 1) × 100 · mentions_max=50,000 · growth_max=200% · platforms_max=6
                  </div>
                </div>
                {currentKeywords[0] && (
                  <div className="text-xs text-zinc-400 font-mono tabular-nums">
                    当前榜首「{currentKeywords[0].text}」实时计算分值：
                    <span className="text-prophet font-semibold ml-1">{currentKeywords[0].score}</span>
                  </div>
                )}
              </div>
            )}
          </SpotlightCard>
        </div>
      </div>
    </section>
  )
}
