import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMultiStageSSE, useTypewriter } from '../hooks/useSSE'
import SpotlightCard from './SpotlightCard'

const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'

const quickTemplates = ['职场复仇', '都市悬疑', '重生逆袭', '双强商战', '时空循环', '豪门博弈']

const mockProphetOutput = [
  { keyword: '职场反击', score: 94, trend: '+23%' },
  { keyword: '闺蜜背叛', score: 87, trend: '+15%' },
  { keyword: '隐藏身份', score: 82, trend: '+8%' },
]

const mockSoulOutput = {
  name: '林夏',
  personality: ['克制', '敏锐', '记仇'],
  voice: '清冷坚定，语速偏慢',
  memory: '清晰铭记三年前被陷害的每一处细节',
}

const mockArbiterOutput = [
  { episode: 'EP.03', decision: '是否当面揭穿伪造签字？', options: ['A · 隐忍留证', 'B · 当庭反击'], hot: true },
  { episode: 'EP.05', decision: '董事会对决选择和解还是彻底清算？', options: ['A · 置换股份', 'B · 依法清算', 'C · 隐藏支线（付费）'], hot: false },
]

const mockCharacters = [
  { name: '林夏', role: '女主角', color: '#34D399', personality: ['克制', '敏锐', '果断'], desc: '从被排挤的实习生逆袭为董事会审计代表，外柔内刚。' },
  { name: '陈浩', role: '男主角', color: '#E5A93C', personality: ['冷静', '深谋', '正直'], desc: '集团执行董事，暗中配合林夏清查内部利益链。' },
  { name: '苏薇', role: '反派', color: '#F43F5E', personality: ['善妒', '强势', '虚伪'], desc: '林夏昔日搭档，靠窃取项目方案上位。' },
]

const mockEpisodes = [
  {
    id: 1,
    title: '重返远景',
    status: 'done',
    words: 2340,
    scenes: [
      { type: 'narration', text: '晨光穿过百叶窗落在会议桌边缘。林夏把审计授权函放进包里，推开了顶层玻璃门。' },
      { type: 'dialogue', char: '林夏', text: '各位上午好，我是新任项目风控代表林夏。' },
      { type: 'direction', text: '苏薇端着咖啡的手微微一顿，眼神瞬间冷了下来。' },
      { type: 'dialogue', char: '陈浩', text: '欢迎回归，远景正需要一份足够彻底的复盘。' },
    ],
  },
  {
    id: 2,
    title: '暗账浮现',
    status: 'done',
    words: 2180,
    scenes: [
      { type: 'narration', text: '周五深夜，林夏在档案库比对三年前的签收单，发现了同一组异常审批编号。' },
      { type: 'dialogue', char: '苏薇', text: '有些旧账已经封存了，没必要浪费彼此时间。' },
      { type: 'dialogue', char: '林夏', text: '正是因为封存得太整齐，才更值得重新翻一遍。' },
    ],
  },
  {
    id: 3,
    title: '真相摊牌',
    status: 'current',
    words: 1847,
    scenes: [
      { type: 'narration', text: '董事会上投影亮起，三年前的原始提交记录与时间戳一字不差地展开在大屏上。' },
      { type: 'dialogue', char: '林夏', text: '这份方案的原始作者签名，在系统日志里从未更改过。' },
      { type: 'direction', text: '全场陷入短暂沉默，镜头切至苏薇紧握钢笔的特写。' },
    ],
  },
  { id: 4, title: '绝地反击', status: 'todo', words: 0, scenes: [] },
  { id: 5, title: '命运抉择', status: 'todo', words: 0, scenes: [] },
]

const aiContinueOptions = [
  '陈浩合上笔记本，声音不大却让会议室彻底安静下来：「审计部已经完成复核，这份证据链具备直接问责效力。」\n\n苏薇脸色发白，下意识看向主位。林夏没有乘胜追击，只是平静地把第二份文件推到桌中央：「真正的问题，还不止三年前那一个项目。」',
  '散会后走廊只剩脚步声。林夏停在落地窗前，陈浩递来一杯热美式：「你比我想象中更沉得住气。」\n\n「沉得住气，才能一次收网。」林夏转过身，眼底毫无波澜，「下一步，该轮到他们主动露馅了。」',
]

const sceneMoods = ['紧张', '克制', '悬疑', '高燃']

const processSteps = [
  { label: 'Prophet 信号', desc: '匹配题材热度与受众情绪' },
  { label: 'Soul 角色', desc: '生成大五人格与声纹档案' },
  { label: 'Arbiter 分支', desc: '设计高留存互动决策点' },
  { label: '融合交付', desc: '汇总分集大纲与可编辑剧本' },
]

const tabConfigs = [
  { id: 'prophet', label: 'Prophet 选题' },
  { id: 'soul', label: 'Soul 角色' },
  { id: 'arbiter', label: 'Arbiter 决策' },
]

export default function WorkspaceSection() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState('input')
  const [inputValue, setInputValue] = useState('')
  const [processStep, setProcessStep] = useState(0)
  const [activeTab, setActiveTab] = useState('prophet')
  const [activeEp, setActiveEp] = useState(2)
  const [isAiWriting, setIsAiWriting] = useState(false)
  const [aiTypedText, setAiTypedText] = useState('')
  const [activeMood, setActiveMood] = useState('紧张')

  const aiTimerRef = useRef(null)
  const processTimerRef = useRef(null)
  const scriptEndRef = useRef(null)

  useMultiStageSSE('/workspace/generate-plan')
  const { text: streamedText, start: startContinueStream, isTyping, isStreaming: isContinueStreaming } = useTypewriter(
    '/workspace/continue',
    { typingSpeed: 28 }
  )

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) clearInterval(aiTimerRef.current)
      if (processTimerRef.current) clearInterval(processTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (aiTypedText && scriptEndRef.current) {
      scriptEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [aiTypedText])

  const handleGenerate = useCallback(() => {
    const concept = inputValue.trim() || '职场女主被陷害离职，三年后以董事会审计代表身份回归反击'
    if (!inputValue.trim()) setInputValue(concept)
    setPhase('processing')
    setProcessStep(1)

    let step = 1
    if (processTimerRef.current) clearInterval(processTimerRef.current)
    processTimerRef.current = setInterval(() => {
      step += 1
      if (step <= 4) {
        setProcessStep(step)
      } else {
        clearInterval(processTimerRef.current)
        setPhase('results')
      }
    }, 360)
  }, [inputValue])

  const handleAiContinue = () => {
    if (isAiWriting) return
    setIsAiWriting(true)

    if (USE_REAL_API) {
      const ep = mockEpisodes[activeEp] || mockEpisodes[0]
      startContinueStream(
        {
          project_id: 'demo-project',
          episode_id: ep.id,
          context_scenes: ep.scenes,
          characters: mockCharacters,
          mood: activeMood,
        },
        aiTypedText
      )
      const checkComplete = setInterval(() => {
        if (!isContinueStreaming && !isTyping) {
          setAiTypedText(streamedText)
          setIsAiWriting(false)
          clearInterval(checkComplete)
        }
      }, 120)
    } else {
      const text = aiContinueOptions[Math.floor(Math.random() * aiContinueOptions.length)]
      let i = 0
      setAiTypedText('')
      aiTimerRef.current = setInterval(() => {
        if (i < text.length) {
          setAiTypedText(text.slice(0, i + 1))
          i++
        } else {
          clearInterval(aiTimerRef.current)
          setIsAiWriting(false)
        }
      }, 24)
    }
  }

  const ep = mockEpisodes[activeEp] || mockEpisodes[0]
  const totalWords = mockEpisodes.reduce((s, e) => s + e.words, 0) + aiTypedText.length

  return (
    <section id="workspace" className="relative py-20 sm:py-24 bg-[#08090C] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 w-[720px] h-[320px] rounded-full opacity-35 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(229,169,60,0.12) 0%, transparent 70%)' }}
      />
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <span className="soft-tag text-zinc-300 border-white/[0.12] bg-white/[0.04] inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
              AI Workspace · Studio
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
              创意工作台
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              输入一句短剧创意，在线协同推演选题信号、核心人设、分支决策点与可续写分场剧本。
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/studio/projects')}
            className="self-start lg:self-auto px-4 py-2.5 rounded-lg border border-white/[0.14] bg-[#111216] text-xs sm:text-sm font-medium text-zinc-100 hover:bg-white/[0.06] transition-colors flex items-center gap-2"
          >
            打开完整 Studio 工作台
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </div>

        {/* Phase 1: Input */}
        {phase === 'input' && (
          <SpotlightCard accent="amber" className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-200">输入短剧核心创意</span>
              <span className="text-[11px] font-mono text-zinc-500">Prophet + Soul + Arbiter 协同</span>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="例如：职场女主被陷害离职，三年后以董事会审计代表身份回归清算旧账，同时与集团执行董事结成隐秘同盟..."
                rows={3}
                className="flex-1 px-4 py-3 rounded-xl bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 resize-none focus:outline-none focus:border-prophet/50"
              />
              <button
                type="button"
                onClick={handleGenerate}
                className="btn-cinema-primary md:w-44 py-3 px-5 rounded-xl text-sm font-semibold flex-shrink-0"
              >
                生成完整方案
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-500 mr-1">快捷题材：</span>
              {quickTemplates.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setInputValue((prev) => (prev ? `${prev}，${tag}` : tag))}
                  className="px-3 py-1 rounded-md bg-[#09090B] border border-white/[0.08] text-xs text-zinc-400 hover:text-zinc-100 hover:border-white/[0.18] transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </SpotlightCard>
        )}

        {/* Phase 2: Processing */}
        {phase === 'processing' && (
          <SpotlightCard accent="amber" className="p-6 space-y-5 animate-fade-up">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-100">正在协同推演短剧方案…</span>
              <span className="text-xs font-mono tabular-nums text-prophet">{processStep} / 4</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {processSteps.map((step, i) => {
                const done = processStep > i
                return (
                  <div
                    key={step.label}
                    className={`p-4 rounded-xl border transition-colors ${
                      done ? 'bg-white/[0.04] border-soul/35' : 'bg-[#09090B] border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-zinc-100">{step.label}</span>
                      <span className={`text-[11px] font-mono ${done ? 'text-soul' : 'text-zinc-600'}`}>
                        {done ? '完成' : '待运行'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">{step.desc}</p>
                  </div>
                )
              })}
            </div>
          </SpotlightCard>
        )}

        {/* Phase 3: Results */}
        {phase === 'results' && (
          <div className="space-y-4 animate-fade-up">
            <SpotlightCard accent="amber" className="px-5 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-zinc-300 truncate">
                  <span className="text-zinc-500 mr-2">当前创意：</span>
                  {inputValue}
                </div>
                <button
                  type="button"
                  onClick={() => setPhase('input')}
                  className="text-xs text-zinc-400 hover:text-zinc-100"
                >
                  修改创意
                </button>
              </div>
            </SpotlightCard>

            <SpotlightCard accent="amber">
              <div className="flex border-b border-white/[0.08] px-4">
                {tabConfigs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-3.5 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-zinc-100 text-zinc-50'
                        : 'border-transparent text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-5 sm:p-6">
                {activeTab === 'prophet' && (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-3 gap-3">
                      {mockProphetOutput.map((item) => (
                        <div key={item.keyword} className="studio-subcard p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-zinc-100">{item.keyword}</span>
                            <span className="text-xs font-mono tabular-nums text-soul">{item.trend}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className="h-full bg-prophet rounded-full" style={{ width: `${item.score}%` }} />
                          </div>
                          <div className="text-right text-xs font-mono tabular-nums text-prophet">{item.score} 分</div>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-400">
                      建议主打「职场反击」主线并叠加「隐藏身份」钩子，预估前三集完播率 78%+。
                    </p>
                  </div>
                )}

                {activeTab === 'soul' && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="studio-subcard p-4 space-y-2">
                      <div className="text-xs text-zinc-500">核心女主</div>
                      <div className="text-lg font-semibold text-zinc-100">{mockSoulOutput.name}</div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {mockSoulOutput.personality.map((p) => (
                          <span key={p} className="px-2.5 py-0.5 rounded bg-soul/15 text-soul text-xs">
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="studio-subcard p-4 space-y-2 text-xs text-zinc-300">
                      <div>
                        <span className="text-zinc-500">声纹设定：</span>
                        {mockSoulOutput.voice}
                      </div>
                      <div>
                        <span className="text-zinc-500">记忆锚点：</span>
                        {mockSoulOutput.memory}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'arbiter' && (
                  <div className="space-y-3">
                    {mockArbiterOutput.map((item) => (
                      <div key={item.episode} className="studio-subcard p-4 space-y-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-arbiter/15 text-arbiter">
                            {item.episode}
                          </span>
                          <span className="text-sm text-zinc-100 font-medium">{item.decision}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.options.map((opt) => (
                            <span
                              key={opt}
                              className="px-3 py-1.5 rounded-lg bg-[#111216] border border-white/[0.08] text-xs text-zinc-300"
                            >
                              {opt}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-500 font-mono">方案已就绪 · 可进入分场剧本编辑器</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('/studio/projects')}
                    className="px-4 py-2 rounded-lg border border-white/[0.12] text-xs text-zinc-300 hover:text-zinc-50"
                  >
                    在完整 Studio 中打开
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('editor')
                      setActiveEp(2)
                      setAiTypedText('')
                    }}
                    className="btn-cinema-primary px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    进入在线剧本续写 →
                  </button>
                </div>
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* Phase 4: Interactive Script Editor Preview */}
        {phase === 'editor' && (
          <SpotlightCard accent="amber" className="animate-fade-up">
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('results')}
                  className="text-xs text-zinc-400 hover:text-zinc-100"
                >
                  ← 返回方案
                </button>
                <span className="w-px h-4 bg-white/[0.1]" />
                <span className="text-sm font-medium text-zinc-100">
                  EP.{ep.id} · {ep.title}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-zinc-500">总字数 {totalWords.toLocaleString()}</span>
            </div>

            <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/[0.06]">
              {/* Episode Sidebar */}
              <div className="md:col-span-3 p-3 space-y-1">
                {mockEpisodes.map((episode, idx) => (
                  <button
                    key={episode.id}
                    type="button"
                    onClick={() => {
                      setActiveEp(idx)
                      setAiTypedText('')
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      activeEp === idx
                        ? 'bg-white/[0.08] text-zinc-100 font-medium'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="truncate">
                      EP.{episode.id} {episode.title}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">{episode.words || '—'}</span>
                  </button>
                ))}
              </div>

              {/* Script Body */}
              <div className="md:col-span-9 p-5 space-y-4">
                <div className="space-y-3 min-h-[220px]">
                  {ep.scenes.length > 0 ? (
                    ep.scenes.map((scene, idx) => (
                      <div key={idx} className="text-sm leading-relaxed">
                        {scene.type === 'narration' && (
                          <p className="text-zinc-400 pl-3 border-l border-white/[0.14]">{scene.text}</p>
                        )}
                        {scene.type === 'direction' && <p className="text-xs text-zinc-500 pl-3">（{scene.text}）</p>}
                        {scene.type === 'dialogue' && (
                          <div className="flex gap-3">
                            <span className="font-medium text-zinc-100 flex-shrink-0">{scene.char}</span>
                            <p className="text-zinc-300">「{scene.text}」</p>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-zinc-500 py-8 text-center">点击下方「AI 续写本场」生成本集初稿。</p>
                  )}

                  {aiTypedText && (
                    <div className="pt-3 border-t border-white/[0.08] space-y-1.5">
                      <span className="text-[11px] font-mono text-prophet">AI 续写 · 氛围：{activeMood}</span>
                      <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-line">{aiTypedText}</p>
                    </div>
                  )}
                  <div ref={scriptEndRef} />
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleAiContinue}
                    disabled={isAiWriting}
                    className="px-4 py-2 rounded-lg bg-prophet text-zinc-950 text-xs font-semibold hover:bg-prophet-light disabled:opacity-50"
                  >
                    {isAiWriting ? '正在续写…' : 'AI 续写本场'}
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-zinc-500 mr-1">氛围：</span>
                    {sceneMoods.map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => setActiveMood(mood)}
                        className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                          activeMood === mood
                            ? 'bg-white/[0.1] text-zinc-100'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        )}
      </div>
    </section>
  )
}
