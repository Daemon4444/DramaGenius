import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { arbiterApi } from '../services/api'
import SpotlightCard from './SpotlightCard'

const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'

const episodes = [
  { id: 'ep5', label: 'EP.05', title: '职场霸凌现场', description: '苏丽当众羞辱林夏，是隐忍蓄力还是直接反击？', viewership: '2.4M', engagement: 94 },
  { id: 'ep8', label: 'EP.08', title: '身份即将曝光', description: '真实身份即将暴露，男主会如何应对局面？', viewership: '3.1M', engagement: 97 },
  { id: 'ep12', label: 'EP.12', title: '最终对决', description: '与苏丽的最终对决，选择放下还是彻底清算？', viewership: '4.8M', engagement: 99 },
]

const branchData = {
  ep5: {
    question: '面对苏丽的当众羞辱，林夏应该如何应对？',
    options: [
      { id: 'endure', code: 'A', label: '隐忍不发', description: '暂时忍耐，等待反击时机', outcome: '积累情绪张力，后续反转悬念拉满', metrics: { drama: 65, satisfaction: 45, suspense: 88 }, votes: 23, is_premium: false },
      { id: 'reveal', code: 'B', label: '亮明身份', description: '当场揭露总裁身份震慑全场', outcome: '高能爽感瞬间释放，推进主线加速', metrics: { drama: 95, satisfaction: 92, suspense: 40 }, votes: 45, is_premium: false },
      { id: 'scheme', code: 'C', label: '暗中反击', description: '表面示弱，暗中布下审计杀局', outcome: '双线博弈升级，高留存追更钩子', metrics: { drama: 80, satisfaction: 75, suspense: 95 }, votes: 32, is_premium: true },
    ],
  },
  ep8: {
    question: '男主发现林夏的真实身份，他会怎么做？',
    options: [
      { id: 'confront', code: 'A', label: '当面质问', description: '直接对峙，要求坦诚真相', outcome: '情感冲突陡升，对手戏张力拉满', metrics: { drama: 90, satisfaction: 70, suspense: 60 }, votes: 28, is_premium: false },
      { id: 'protect', code: 'B', label: '暗中保护', description: '假装不知情，在暗处扫清障碍', outcome: '情感升温与悬念并存，完播率高', metrics: { drama: 75, satisfaction: 88, suspense: 80 }, votes: 52, is_premium: false },
      { id: 'leverage', code: 'C', label: '留作筹码', description: '暂不拆穿，作为商业博弈砝码', outcome: '黑化反转支线，解锁隐藏结局', metrics: { drama: 95, satisfaction: 55, suspense: 90 }, votes: 20, is_premium: true },
    ],
  },
  ep12: {
    question: '大结局：林夏如何处置已经败落的苏丽？',
    options: [
      { id: 'mercy', code: 'A', label: '选择放下', description: '终止纠缠，转向全新人生', outcome: '克制治愈收官，口碑传播友好', metrics: { drama: 60, satisfaction: 80, suspense: 20 }, votes: 35, is_premium: false },
      { id: 'justice', code: 'B', label: '法律制裁', description: '提交完整证据链依法追责', outcome: '情绪落点稳健，正向价值观闭环', metrics: { drama: 85, satisfaction: 90, suspense: 30 }, votes: 48, is_premium: false },
      { id: 'revenge', code: 'C', label: '彻底清算', description: '以牙还牙，不留任何退路', outcome: '极致爽感收尾，付费解锁率高', metrics: { drama: 95, satisfaction: 75, suspense: 10 }, votes: 17, is_premium: true },
    ],
  },
}

const metricLabels = { drama: '戏剧张力', satisfaction: '观众满意度', suspense: '悬念留存' }
const metricColors = { drama: '#E5A93C', satisfaction: '#34D399', suspense: '#F43F5E' }

function MetricBars({ metrics, compact = false }) {
  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
      {Object.entries(metrics).map(([key, val]) => (
        <div key={key}>
          <div className="flex justify-between items-center mb-1">
            <span className="text-[11px] text-zinc-400">{metricLabels[key]}</span>
            <span className="text-[11px] font-mono tabular-nums text-zinc-200">{val}%</span>
          </div>
          <div className="h-1 bg-white/[0.07] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${val}%`, backgroundColor: metricColors[key] }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function TypewriterText({ text, isStreaming }) {
  return (
    <div className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
      {text}
      {isStreaming && <span className="inline-block w-0.5 h-4 bg-arbiter ml-0.5 animate-pulse align-middle" />}
    </div>
  )
}

export default function ArbiterSection() {
  const [activeEp, setActiveEp] = useState('ep5')
  const [selectedOption, setSelectedOption] = useState(null)
  const [showResult, setShowResult] = useState(false)
  const [hoveredOption, setHoveredOption] = useState(null)
  const [decisionPath, setDecisionPath] = useState([])

  const [narrativeText, setNarrativeText] = useState('')
  const [isNarrativeStreaming, setIsNarrativeStreaming] = useState(false)
  const [narrativeError, setNarrativeError] = useState(null)
  const cancelNarrativeRef = useRef(null)
  const narrativeEndRef = useRef(null)

  const [showCustom, setShowCustom] = useState(false)
  const [customConcept, setCustomConcept] = useState('')
  const [isGeneratingScenario, setIsGeneratingScenario] = useState(false)
  const [customScenario, setCustomScenario] = useState(null)
  const [scenarioError, setScenarioError] = useState(null)

  const currentData = useMemo(() => (customScenario ? customScenario : branchData[activeEp]), [activeEp, customScenario])
  const currentEp = useMemo(() => episodes.find((e) => e.id === activeEp), [activeEp])
  const totalVotes = useMemo(() => currentData.options.reduce((sum, o) => sum + (o.votes || 0), 0), [currentData])
  const winningOption = useMemo(() => {
    const max = Math.max(...currentData.options.map((o) => o.votes || 0))
    return currentData.options.find((o) => o.votes === max)
  }, [currentData])

  const resetVote = useCallback(() => {
    setSelectedOption(null)
    setShowResult(false)
    setNarrativeText('')
    setNarrativeError(null)
    if (cancelNarrativeRef.current) {
      cancelNarrativeRef.current()
      cancelNarrativeRef.current = null
    }
    setIsNarrativeStreaming(false)
  }, [])

  const switchEpisode = useCallback(
    (epId) => {
      setActiveEp(epId)
      setCustomScenario(null)
      resetVote()
    },
    [resetVote]
  )

  const handleVote = useCallback(
    (optId) => {
      if (showResult) return
      setSelectedOption(optId)
      setShowResult(true)
      const opt = currentData.options.find((o) => o.id === optId)
      const ep = customScenario ? { label: '自定义', id: 'custom' } : currentEp
      setDecisionPath((prev) => {
        const filtered = prev.filter((p) => p.ep !== (ep?.id || 'custom'))
        return [...filtered, { ep: ep?.id || 'custom', epLabel: ep?.label || '自定义', choice: opt?.label }]
      })
    },
    [showResult, currentData, currentEp, customScenario]
  )

  const handleStartNarrative = useCallback(() => {
    if (!selectedOption || isNarrativeStreaming) return
    const opt = currentData.options.find((o) => o.id === selectedOption)
    if (!opt) return

    setNarrativeText('')
    setNarrativeError(null)
    setIsNarrativeStreaming(true)

    if (USE_REAL_API) {
      cancelNarrativeRef.current = arbiterApi.simulateStream(
        currentEp?.description || customConcept,
        currentData.question,
        opt.label,
        opt.description,
        {
          onMessage: (data) => {
            const chunk = typeof data === 'string' ? data : data?.content || ''
            setNarrativeText((prev) => prev + chunk)
          },
          onError: () => {
            setNarrativeError('推演失败，请重试')
            setIsNarrativeStreaming(false)
          },
          onComplete: () => setIsNarrativeStreaming(false),
        }
      )
    } else {
      const mockStory = `【分支推演 · ${opt.label}】\n\n林夏合上面前的项目档案，神色平静：${opt.description}。\n\n会议室瞬间安静下来。苏丽脸上的笑意僵住，而坐在主位旁的陈宇微微抬眼，目光首次真正落在林夏身上。\n\n这一秒之后，整部剧的权力格局彻底逆转。`
      let i = 0
      const timer = setInterval(() => {
        if (i < mockStory.length) {
          setNarrativeText(mockStory.slice(0, i + 1))
          i++
        } else {
          clearInterval(timer)
          setIsNarrativeStreaming(false)
        }
      }, 22)
      cancelNarrativeRef.current = () => clearInterval(timer)
    }
  }, [selectedOption, isNarrativeStreaming, currentData, currentEp, customConcept])

  useEffect(() => {
    if (narrativeText && narrativeEndRef.current) {
      narrativeEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [narrativeText])

  const handleGenerateScenario = useCallback(async () => {
    if (!customConcept.trim() || isGeneratingScenario) return
    setIsGeneratingScenario(true)
    setScenarioError(null)
    setCustomScenario(null)
    resetVote()

    try {
      if (USE_REAL_API) {
        const result = await arbiterApi.generateScenario(customConcept)
        setCustomScenario(result)
      } else {
        await new Promise((r) => setTimeout(r, 600))
        setCustomScenario({
          question: `${customConcept.slice(0, 18)}，主角应如何抉择？`,
          options: [
            { id: 'opt1', code: 'A', label: '正面交锋', description: '当场揭破对手底牌，不留余地', outcome: '高燃爽感，冲突直接拉满', metrics: { drama: 92, satisfaction: 78, suspense: 55 }, votes: 38, is_premium: false },
            { id: 'opt2', code: 'B', label: '暗中设局', description: '不动声色保留证据，反客为主', outcome: '悬念密度极高，适合做集末钩子', metrics: { drama: 78, satisfaction: 82, suspense: 93 }, votes: 44, is_premium: false },
            { id: 'opt3', code: 'C', label: '隐秘交易', description: '暂时妥协换取更高层机密', outcome: '黑化支线开启，具备付费解锁价值', metrics: { drama: 68, satisfaction: 62, suspense: 89 }, votes: 18, is_premium: true },
          ],
        })
      }
    } catch (e) {
      setScenarioError(e.message || '生成失败')
    } finally {
      setIsGeneratingScenario(false)
    }
  }, [customConcept, isGeneratingScenario, resetVote])

  useEffect(() => {
    return () => {
      if (cancelNarrativeRef.current) cancelNarrativeRef.current()
    }
  }, [])

  return (
    <section id="arbiter" className="relative py-20 sm:py-24 bg-[#08090C] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/3 w-[640px] h-[340px] rounded-full opacity-35 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(244,63,94,0.12) 0%, transparent 70%)' }}
      />
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <span className="soft-tag text-arbiter border-arbiter/25 bg-arbiter/10 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-arbiter" />
              System 03 · Arbiter
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
              剧情分支决策引擎
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              用量化指标预演不同剧情选择对完播与付费的影响，并由 AI 实时推演后续分场走向。
            </p>
          </div>

          {/* Episode Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#111216] border border-white/[0.08]">
            {episodes.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => switchEpisode(ep.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  activeEp === ep.id && !customScenario
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <span className="font-mono text-xs">{ep.label}</span>
                <span className="hidden sm:inline">{ep.title}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setShowCustom((v) => !v)
                if (customScenario) {
                  setCustomScenario(null)
                  resetVote()
                }
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                showCustom || customScenario
                  ? 'bg-arbiter/20 text-arbiter border border-arbiter/35'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              自定义场景
            </button>
          </div>
        </div>

        {/* Custom Scenario Creator */}
        {showCustom && (
          <div className="studio-card p-5 mb-6 animate-fade-up">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={customConcept}
                onChange={(e) => setCustomConcept(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateScenario()}
                placeholder="输入剧情冲突场景，如：女主发现男主是卧底调查员..."
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-arbiter/60 transition-colors"
              />
              <button
                type="button"
                onClick={handleGenerateScenario}
                disabled={!customConcept.trim() || isGeneratingScenario}
                className="px-5 py-2.5 rounded-lg bg-arbiter text-white text-sm font-medium hover:bg-arbiter-light transition-colors disabled:opacity-40 flex items-center justify-center gap-2 flex-shrink-0"
              >
                {isGeneratingScenario ? '生成中…' : '生成三路分支'}
              </button>
            </div>
            {scenarioError && <p className="mt-2 text-xs text-arbiter">{scenarioError}</p>}
          </div>
        )}

        {/* Episode Meta Strip */}
        {!customScenario && currentEp && (
          <SpotlightCard accent="coral" className="px-5 py-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-arbiter/15 text-arbiter">{currentEp.label}</span>
                  <h3 className="text-base font-semibold text-zinc-100">{currentEp.title}</h3>
                </div>
                <p className="text-xs text-zinc-400">{currentEp.description}</p>
              </div>
              <div className="flex items-center gap-6 font-mono tabular-nums flex-shrink-0">
                <div>
                  <div className="text-sm font-semibold text-zinc-100">{currentEp.viewership}</div>
                  <div className="text-[11px] text-zinc-500">预估曝光</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-soul">{currentEp.engagement}%</div>
                  <div className="text-[11px] text-zinc-500">节点互动率</div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        )}

        {/* Main 2-Column Decision Area */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Voting + Narrative Stream */}
          <div className="lg:col-span-7 space-y-5">
            <SpotlightCard accent="coral" className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-5">
                <h3 className="text-base sm:text-lg font-semibold text-zinc-50">{currentData.question}</h3>
                {showResult && (
                  <button
                    type="button"
                    onClick={resetVote}
                    className="text-xs text-zinc-400 hover:text-zinc-100 transition-colors flex-shrink-0"
                  >
                    重新选择
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {currentData.options.map((opt, idx) => {
                  const votePercent = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0
                  const isSelected = selectedOption === opt.id
                  const isHovered = hoveredOption === opt.id
                  const isWinner = showResult && opt.id === winningOption?.id

                  return (
                    <div key={opt.id} className="space-y-2">
                      <button
                        type="button"
                        onClick={() => !showResult && handleVote(opt.id)}
                        onMouseEnter={() => setHoveredOption(opt.id)}
                        onMouseLeave={() => setHoveredOption(null)}
                        disabled={showResult}
                        className={`w-full text-left p-4 rounded-xl border transition-colors relative overflow-hidden ${
                          isSelected
                            ? 'bg-arbiter/12 border-arbiter/50'
                            : isWinner
                            ? 'bg-soul/10 border-soul/35'
                            : isHovered
                            ? 'bg-[#17181E] border-white/[0.15]'
                            : 'bg-[#0D0E12] border-white/[0.07]'
                        }`}
                      >
                        {showResult && (
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${votePercent}%` }}
                            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-arbiter/22 via-arbiter/10 to-transparent"
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono font-semibold flex-shrink-0 mt-0.5 ${
                                isSelected
                                  ? 'bg-arbiter text-white'
                                  : 'bg-white/[0.06] text-zinc-300'
                              }`}
                            >
                              {opt.code || String.fromCharCode(65 + idx)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium text-zinc-100">{opt.label}</span>
                                {opt.is_premium && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-prophet/15 text-prophet border border-prophet/25">
                                    付费解锁
                                  </span>
                                )}
                                {isSelected && <span className="text-[11px] text-arbiter">已选择</span>}
                                {isWinner && !isSelected && <span className="text-[11px] text-soul">观众票选最高</span>}
                              </div>
                              <p className="text-xs text-zinc-400 mt-1">{opt.description}</p>
                            </div>
                          </div>

                          <div className="text-right flex-shrink-0">
                            {showResult ? (
                              <>
                                <div className="text-lg font-mono font-semibold tabular-nums text-zinc-50">
                                  {votePercent}%
                                </div>
                                <div className="text-[11px] font-mono tabular-nums text-zinc-500">{opt.votes} 票</div>
                              </>
                            ) : (
                              <span className="text-xs text-zinc-400 px-2.5 py-1 rounded-md border border-white/[0.08]">
                                投票
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {showResult && isSelected && (
                        <div className="studio-subcard p-4 animate-fade-up space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-300 font-medium">所选分支指标预测</span>
                            <span className="text-zinc-500">{opt.outcome}</span>
                          </div>
                          <MetricBars metrics={opt.metrics} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </SpotlightCard>

            {/* AI Narrative Stream Panel */}
            {showResult && selectedOption && (
              <SpotlightCard accent="coral" className="p-5 sm:p-6 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-zinc-100">AI 剧情分支推演</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-zinc-400">
                      实时生成
                    </span>
                  </div>
                  {isNarrativeStreaming && (
                    <button
                      type="button"
                      onClick={() => {
                        if (cancelNarrativeRef.current) cancelNarrativeRef.current()
                        setIsNarrativeStreaming(false)
                      }}
                      className="text-xs text-zinc-400 hover:text-arbiter"
                    >
                      停止生成
                    </button>
                  )}
                </div>

                {narrativeText ? (
                  <div className="studio-subcard p-4 max-h-56 overflow-y-auto">
                    <TypewriterText text={narrativeText} isStreaming={isNarrativeStreaming} />
                    <div ref={narrativeEndRef} />
                  </div>
                ) : (
                  <div className="studio-subcard p-6 text-center space-y-3">
                    <p className="text-xs text-zinc-400">
                      基于所选「{currentData.options.find((o) => o.id === selectedOption)?.label}」，实时推演下一场戏的冲突走向。
                    </p>
                    {narrativeError && <p className="text-xs text-arbiter">{narrativeError}</p>}
                    <button
                      type="button"
                      onClick={handleStartNarrative}
                      disabled={isNarrativeStreaming}
                      className="px-5 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-medium hover:bg-white transition-colors"
                    >
                      开始 AI 剧情推演
                    </button>
                  </div>
                )}

                {narrativeText && !isNarrativeStreaming && (
                  <button
                    type="button"
                    onClick={() => {
                      setNarrativeText('')
                      handleStartNarrative()
                    }}
                    className="mt-3 text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
                  >
                    重新推演该分支
                  </button>
                )}
              </SpotlightCard>
            )}
          </div>

          {/* Right: 3-Way Comparison + Arbiter Recommendation + Path */}
          <div className="lg:col-span-5 space-y-5">
            <SpotlightCard accent="coral" lift className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-zinc-100">三路分支指标对比</span>
                <span className="text-[11px] font-mono text-zinc-500">点击卡片即可投票</span>
              </div>
              <div className="space-y-3">
                {currentData.options.map((opt) => {
                  const votePercent = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0
                  const isSelected = selectedOption === opt.id
                  return (
                    <div
                      key={opt.id}
                      onClick={() => !showResult && handleVote(opt.id)}
                      className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-arbiter/10 border-arbiter/40'
                          : 'bg-[#0D0E12] border-white/[0.06] hover:border-white/[0.14]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-medium text-zinc-200">{opt.label}</span>
                        {showResult && (
                          <span className="text-xs font-mono tabular-nums text-arbiter">{votePercent}%</span>
                        )}
                      </div>
                      <MetricBars metrics={opt.metrics} compact />
                    </div>
                  )
                })}
              </div>
            </SpotlightCard>

            <SpotlightCard accent="coral" lift className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-arbiter">Arbiter 发行建议</span>
                <span className="text-[11px] font-mono tabular-nums text-zinc-500">{totalVotes} 票样本</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                当前「<span className="text-zinc-50 font-medium">{winningOption?.label}</span>」领先，满意度预测{' '}
                <span className="font-mono tabular-nums text-soul">{winningOption?.metrics.satisfaction}%</span>。
                {winningOption?.is_premium
                  ? '该分支适合设为付费解锁线，有助于抬升单集 ARPU。'
                  : '建议保留为主线推进方向，同时将高悬念选项设为付费隐藏支线。'}
              </p>
            </SpotlightCard>

            {decisionPath.length > 0 && (
              <SpotlightCard accent="coral" className="p-5 space-y-3 animate-fade-up">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-100">已选决策路径</span>
                  <button
                    type="button"
                    onClick={() => setDecisionPath([])}
                    className="text-xs text-zinc-500 hover:text-zinc-200"
                  >
                    清空
                  </button>
                </div>
                <div className="space-y-2">
                  {decisionPath.map((step, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-zinc-500 w-12">{step.epLabel}</span>
                      <span className="flex-1 h-px bg-white/[0.08]" />
                      <span className="text-zinc-200 font-medium">{step.choice}</span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
