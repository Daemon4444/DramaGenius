import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { prophetApi } from '../services/api'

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
    { text: '穿越古今', trend: '+14.63%', mentions: '8.9K', mentionsRaw: 8900, sentiment: 77.12, sources: ['B站'] },
    { text: '校园暗恋', trend: '+9.82%', mentions: '6.1K', mentionsRaw: 6100, sentiment: 81.73, sources: ['小红书', '微博'] },
  ]).map((item, i) => ({ ...item, hot: i < 3 })),
  trend: computeKeywordScores([
    { text: '科技惊悚', trend: '+215.37%', mentions: '12.3K', mentionsRaw: 12300, sentiment: 78.42, sources: ['B站', '知乎'] },
    { text: '末日生存', trend: '+156.18%', mentions: '9.8K', mentionsRaw: 9800, sentiment: 84.67, sources: ['抖音'] },
    { text: '赛博朋克', trend: '+98.53%', mentions: '7.2K', mentionsRaw: 7200, sentiment: 80.21, sources: ['B站'] },
    { text: 'AI觉醒', trend: '+120.64%', mentions: '4.8K', mentionsRaw: 4800, sentiment: 81.35, sources: ['知乎'] },
    { text: '时间循环', trend: '+67.29%', mentions: '5.4K', mentionsRaw: 5400, sentiment: 73.18, sources: ['微博', '知乎'] },
    { text: '星际漂流', trend: '+45.82%', mentions: '3.9K', mentionsRaw: 3900, sentiment: 76.49, sources: ['B站'] },
    { text: '基因改造', trend: '+34.16%', mentions: '3.1K', mentionsRaw: 3100, sentiment: 72.37, sources: ['知乎', '微博'] },
    { text: '虚拟现实', trend: '+28.43%', mentions: '2.6K', mentionsRaw: 2600, sentiment: 78.94, sources: ['B站'] },
  ]).map((item, i) => ({ ...item, hot: i < 3 })),
  compete: computeKeywordScores([
    { text: '竞品A热门', trend: '领先', mentions: '62.1K', mentionsRaw: 62100, sentiment: 89.37, sources: ['全平台'] },
    { text: '用户痛点', trend: '待挖', mentions: '15.6K', mentionsRaw: 15600, sentiment: 68.23, sources: ['小红书', '知乎'] },
    { text: '差异化定位', trend: '优势', mentions: '8.3K', mentionsRaw: 8300, sentiment: 82.41, sources: ['分析'] },
    { text: '口碑传播', trend: '+42.15%', mentions: '5.1K', mentionsRaw: 5100, sentiment: 90.67, sources: ['小红书'] },
    { text: '市场空白', trend: '机会', mentions: '—', mentionsRaw: 0, sentiment: 94.56, sources: ['分析'] },
    { text: '价格敏感', trend: '风险', mentions: '6.7K', mentionsRaw: 6700, sentiment: 55.18, sources: ['微博'] },
    { text: '社交裂变', trend: '+25.67%', mentions: '2.1K', mentionsRaw: 2100, sentiment: 83.74, sources: ['微博', '小红书'] },
    { text: '内容同质化', trend: '警告', mentions: '4.2K', mentionsRaw: 4200, sentiment: 45.29, sources: ['B站'] },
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
        return prev + Math.floor(Math.random() * 60) + 25
      })
    }, 2000)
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
          await new Promise((r) => setTimeout(r, 700))
          const mockKeywords = [
            { word: searchQuery.slice(0, 6) || '职场反击', volume: 18420, growth_pct: 64.5, sentiment_score: 84, platform_count: 3, trend: 'rising', sources: ['抖音', '微博', '小红书'] },
            { word: '复仇反转', volume: 14180, growth_pct: 86.4, sentiment_score: 88, platform_count: 2, trend: 'rising', sources: ['抖音', 'B站'] },
            { word: '隐藏身份', volume: 10537, growth_pct: 38.2, sentiment_score: 79, platform_count: 2, trend: 'stable', sources: ['微博', '知乎'] },
            { word: '双向救赎', volume: 8064, growth_pct: 22.1, sentiment_score: 74, platform_count: 2, trend: 'rising', sources: ['小红书', 'B站'] },
            { word: '爽感打脸', volume: 7512, growth_pct: 19.3, sentiment_score: 81, platform_count: 2, trend: 'rising', sources: ['抖音', '快手'] },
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

  const selectedKw = currentKeywords[selectedKwIndex] || currentKeywords[0]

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
        await new Promise((r) => setTimeout(r, 600))
      }
      setDeepInsightNote(`「${kw.text}」综合热度 ${kw.score.toFixed(2)}，情绪正向率 ${kw.sentiment.toFixed(1)}%，建议作为前 3 集核心钩子切入。`)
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
    <section id="prophet" className="py-20 sm:py-24 bg-[#09090B]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <span className="soft-tag text-prophet border-prophet/25 bg-prophet/10 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-prophet" />
              System 01 · Prophet
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
              观众信号台
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              实时监测多平台短剧讨论热度与情感极性，用可解释公式量化每一个爆款题材的势能。
            </p>
          </div>

          {/* Mode Segmented Control */}
          <div className="inline-flex self-start lg:self-auto p-1 rounded-xl bg-[#111216] border border-white/[0.08]">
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
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeMode === mode.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Query Strip */}
        <div className="studio-card p-4 sm:p-5 mb-6">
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
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-prophet/60 transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSearchAnalyze()}
              disabled={!searchQuery.trim() || isAnalyzing}
              className="px-5 py-2.5 rounded-lg bg-prophet text-zinc-950 font-medium text-sm hover:bg-prophet-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 flex-shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                  分析中
                </>
              ) : (
                '运行信号分析'
              )}
            </button>
          </div>

          {(apiError || apiSentiment) && (
            <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-4 text-xs">
              {apiError && <span className="text-arbiter">{apiError}</span>}
              {apiSentiment && (
                <>
                  <span className="text-zinc-500">情感极性分布</span>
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
                      恢复默认榜单
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Optional Source Trace Panel */}
        {showSourcePanel && (apiHotTopics?.length > 0 || apiTrends?.length > 0) && (
          <div className="studio-card p-5 mb-6 animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-medium text-zinc-100">数据溯源分析</span>
                <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded bg-white/[0.06] text-zinc-400">
                  {apiHotTopics?.length || 0} 条来源
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSourcePanel(false)}
                className="text-xs text-zinc-500 hover:text-zinc-200"
              >
                收起
              </button>
            </div>
            <div className="grid lg:grid-cols-2 gap-5">
              {apiHotTopics?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs text-zinc-500 mb-2">原始热点来源</div>
                  {apiHotTopics.slice(0, 5).map((topic, i) => {
                    const url = topic.platform ? getPlatformSearchUrl(topic.platform, topic.topic) : null
                    return (
                      <div key={i} className="studio-subcard p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-zinc-200 font-medium truncate">{topic.topic}</span>
                            {url ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-prophet hover:underline flex-shrink-0"
                              >
                                {topic.platform} ↗
                              </a>
                            ) : (
                              topic.platform && (
                                <span className="text-[11px] text-zinc-500 flex-shrink-0">{topic.platform}</span>
                              )
                            )}
                          </div>
                          {topic.sample_content && (
                            <p className="text-xs text-zinc-500 truncate mt-0.5">{topic.sample_content}</p>
                          )}
                        </div>
                        <span className="text-xs font-mono tabular-nums text-prophet flex-shrink-0">
                          {typeof topic.heat === 'number' ? topic.heat.toFixed(1) : topic.heat || '-'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
              {apiTrends?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs text-zinc-500 mb-2">AI 趋势研判</div>
                  {apiTrends.slice(0, 3).map((trend, i) => (
                    <div key={i} className="studio-subcard p-3">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-medium text-zinc-200">{trend.title}</span>
                        <span className="text-[11px] font-mono tabular-nums text-soul">
                          {((trend.confidence || 0.8) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{trend.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main 2-Column Signal Desk */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Platform Sampling + Selected Signal Detail */}
          <div className="lg:col-span-4 space-y-5">
            {/* Live Counter + Platform Matrix */}
            <div className="studio-card p-5">
              <div className="flex items-baseline justify-between pb-4 mb-4 border-b border-white/[0.06]">
                <div>
                  <div className="text-xs text-zinc-500 mb-1">累计采样记录</div>
                  <div className="text-2xl font-mono font-semibold tabular-nums text-zinc-50">
                    {count.toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-500 mb-1">活跃渠道</div>
                  <div className="text-sm font-mono tabular-nums text-prophet">
                    {activePlatformCount} / {socialPlatforms.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {socialPlatforms.map((p, i) => {
                  const enabled = activePlatforms[i]
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => togglePlatform(i)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors ${
                        enabled
                          ? 'bg-[#17181E] border-white/[0.1] text-zinc-100'
                          : 'bg-transparent border-white/[0.04] text-zinc-500 hover:border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            enabled ? 'bg-soul' : 'bg-zinc-600'
                          }`}
                        />
                        <span className="text-xs font-mono text-zinc-500 w-7">{p.code}</span>
                        <span className="text-sm font-medium truncate">{p.name}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-xs tabular-nums flex-shrink-0">
                        <span className="text-zinc-400">{p.data}</span>
                        <span className={enabled ? 'text-soul' : 'text-zinc-600'}>{p.growth}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Selected Keyword Inspector */}
            {selectedKw && (
              <div className="studio-card p-5 space-y-4">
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
                    <div className="text-[11px] text-zinc-500">热度分</div>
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
                        className="px-2 py-0.5 rounded bg-white/[0.05] text-zinc-200 hover:text-prophet transition-colors"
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
                  <div className="p-3 rounded-lg bg-prophet/10 border border-prophet/20 text-xs text-zinc-200 leading-relaxed">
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
              </div>
            )}
          </div>

          {/* Right Column: Clean Editorial Signal Ranking Table */}
          <div className="lg:col-span-8 space-y-5">
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between text-xs text-zinc-500">
                <span>题材信号排行 · {analysisModes.find((m) => m.id === activeMode)?.label}</span>
                <span className="font-mono tabular-nums">
                  {currentKeywords.length} 项 · 已选 {addedKws.size}
                </span>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {currentKeywords.map((kw, i) => {
                  const isSelected = selectedKwIndex === i
                  const isAdded = addedKws.has(kw.text)
                  return (
                    <button
                      key={`${activeMode}-${kw.text}-${i}`}
                      type="button"
                      onClick={() => {
                        setSelectedKwIndex(i)
                        setDeepInsightNote(null)
                      }}
                      className={`w-full px-4 sm:px-5 py-3.5 flex items-center gap-3 sm:gap-4 text-left transition-colors ${
                        isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <span
                        className={`w-6 text-xs font-mono tabular-nums flex-shrink-0 ${
                          i < 3 ? 'text-prophet font-semibold' : 'text-zinc-500'
                        }`}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-zinc-100 truncate">{kw.text}</span>
                          {kw.hot && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-prophet/15 text-prophet flex-shrink-0">
                              TOP
                            </span>
                          )}
                          {isAdded && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-soul/15 text-soul flex-shrink-0">
                              已选
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 h-1 w-full max-w-[220px] rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-prophet transition-all duration-500"
                            style={{ width: `${Math.min(100, kw.score)}%`, opacity: i < 3 ? 0.95 : 0.55 }}
                          />
                        </div>
                      </div>

                      <div className="hidden sm:block text-right w-20 flex-shrink-0">
                        <div className="text-xs font-mono tabular-nums text-zinc-300">{kw.mentions}</div>
                        <div className="text-[10px] text-zinc-500">提及量</div>
                      </div>

                      <div className="text-right w-20 flex-shrink-0">
                        <div
                          className={`text-xs font-mono tabular-nums ${
                            String(kw.trend).includes('+') ? 'text-soul' : 'text-zinc-300'
                          }`}
                        >
                          {kw.trend}
                        </div>
                        <div className="text-[10px] text-zinc-500">趋势</div>
                      </div>

                      <div className="text-right w-14 flex-shrink-0">
                        <div className="text-sm font-mono font-semibold tabular-nums text-zinc-50">
                          {typeof kw.score === 'number' ? kw.score.toFixed(1) : kw.score}
                        </div>
                        <div className="text-[10px] text-zinc-500">热度分</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Prophet Editorial Insight + Collapsible Formula */}
            <div className="studio-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-soul" />
                    <span className="font-mono uppercase tracking-wider text-zinc-400">
                      Prophet Insight · {analysisModes.find((m) => m.id === activeMode)?.label}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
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
                  className="px-3 py-1.5 rounded-lg border border-white/[0.1] text-xs text-zinc-400 hover:text-zinc-100 hover:border-white/[0.2] transition-colors flex-shrink-0"
                >
                  {showFormulas ? '隐藏公式' : '查看计算公式'}
                </button>
              </div>

              {showFormulas && (
                <div className="pt-4 border-t border-white/[0.06] space-y-4 animate-fade-up">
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
                      当前榜首「{currentKeywords[0].text}」实时计算结果：
                      <span className="text-prophet font-semibold ml-1">{currentKeywords[0].score}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
