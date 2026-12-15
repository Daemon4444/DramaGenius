import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { soulApi } from '../services/api'
import SpotlightCard from './SpotlightCard'

const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true'

const VOICE_TONE_MAP = {
  '清冷': 'longxiaochun_v2',
  '温暖': 'longwan_v2',
  '低沉': 'longcheng_v2',
  '沉稳': 'longcheng_v2',
  '尖锐': 'longhua_v2',
  '阴冷': 'longhua_v2',
  '活泼': 'longyuan_v2',
}
const getVoiceId = (char) =>
  VOICE_TONE_MAP[char?.voice?.tone] || (char?.role?.includes('男') ? 'longcheng_v2' : 'longxiaochun_v2')

const defaultCharacters = [
  {
    id: 'linxia',
    name: '林夏',
    code: 'LX',
    role: '女主',
    color: '#34D399',
    personality: { openness: 85, conscientiousness: 72, extraversion: 45, agreeableness: 68, neuroticism: 82 },
    voice: { tone: '清冷', speed: 0.85, pitch: 0.95, emotion: '隐忍' },
    memories: ['童年阴影', '海外投行履历', '职场霸凌经历', '三年布局计划', '隐藏继承人身份'],
    dialogue: '你以为我会像三年前那样，继续忍气吞声吗？',
    background: '曾是被排挤的底层实习生，三年后以董事会空降代表身份回归，冷静布局清算旧账。',
    mbti: 'INTJ',
    coreDesire: '清算旧账并夺回主导权',
    speechStyle: '克制精准，惯用反问句压迫对手',
  },
  {
    id: 'chenyu',
    name: '陈宇',
    code: 'CY',
    role: '男主',
    color: '#E5A93C',
    personality: { openness: 78, conscientiousness: 90, extraversion: 62, agreeableness: 55, neuroticism: 35 },
    voice: { tone: '低沉', speed: 1.0, pitch: 0.78, emotion: '沉稳' },
    memories: ['集团继承人', '暴雨夜初遇林夏', '暗中调查审计黑洞', '立场反转守护'],
    dialogue: '我从来不相信巧合，包括你在今天回到这栋楼。',
    background: '表面疏离的集团执行董事，早已察觉内部利益链异常，暗中与林夏形成隐秘同盟。',
    mbti: 'ENTJ',
    coreDesire: '查明财务真相并守护盟友',
    speechStyle: '言简意赅，留有弦外之音',
  },
  {
    id: 'suli',
    name: '苏丽',
    code: 'SL',
    role: '反派',
    color: '#F43F5E',
    personality: { openness: 45, conscientiousness: 88, extraversion: 85, agreeableness: 22, neuroticism: 75 },
    voice: { tone: '尖锐', speed: 1.12, pitch: 1.18, emotion: '强硬' },
    memories: ['早年资源匮乏', '攀附高层晋升', '三年前栽赃林夏', '控制核心客户名单'],
    dialogue: '这个位置我花了三年才坐稳，谁也别想从我手里抢走。',
    background: '表面风光无限的事业部总监，实则靠窃取方案与打压新人上位，对地位极度焦虑。',
    mbti: 'ESTJ',
    coreDesire: '不惜代价保住现有权力与体面',
    speechStyle: '礼貌外壳下暗藏讥讽，善用情绪施压',
  },
]

const personalityLabels = {
  openness: '开放性',
  conscientiousness: '尽责性',
  extraversion: '外向性',
  agreeableness: '宜人性',
  neuroticism: '情绪敏感度',
}

const MBTI_OPTIONS = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP',
]

const ROLE_OPTIONS = ['女主', '男主', '反派', '配角', '导师']

const EMPTY_CHARACTER = {
  id: '',
  name: '',
  code: 'CH',
  role: '女主',
  color: '#34D399',
  personality: { openness: 60, conscientiousness: 60, extraversion: 50, agreeableness: 50, neuroticism: 50 },
  voice: { tone: '清冷', speed: 1.0, pitch: 1.0, emotion: '克制' },
  memories: [],
  dialogue: '',
  background: '',
  mbti: 'INTJ',
  coreDesire: '',
  speechStyle: '',
}

const PRESET_VOICES = [
  { id: 'longxiaochun_v2', label: '清冷女声', rate: 0.9, pitch: 1.02 },
  { id: 'longwan_v2', label: '温润女声', rate: 0.88, pitch: 1.06 },
  { id: 'longcheng_v2', label: '低沉男声', rate: 0.86, pitch: 0.82 },
  { id: 'longhua_v2', label: '明快女声', rate: 1.05, pitch: 1.1 },
  { id: 'longyuan_v2', label: '青年男声', rate: 1.0, pitch: 1.0 },
]

function TagInput({ tags, onChange, placeholder }) {
  const [input, setInput] = useState('')
  const addTag = () => {
    const val = input.trim()
    if (val && !tags.includes(val)) {
      onChange([...tags, val])
      setInput('')
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/[0.08] text-xs text-zinc-300"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((_, idx) => idx !== i))}
              className="text-zinc-500 hover:text-arbiter"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag()
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg bg-[#09090B] border border-white/[0.1] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-soul/50"
        />
        <button
          type="button"
          onClick={addTag}
          className="px-3 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-xs text-zinc-200 hover:bg-white/[0.1]"
        >
          添加
        </button>
      </div>
    </div>
  )
}

function CharacterEditorModal({ character, onChange, onSave, onCancel, isNew }) {
  const [tab, setTab] = useState('basic')
  const update = (field, value) => onChange({ ...character, [field]: value })
  const updatePersonality = (key, value) =>
    onChange({ ...character, personality: { ...character.personality, [key]: value } })
  const updateVoice = (key, value) => onChange({ ...character, voice: { ...character.voice, [key]: value } })

  const tabs = [
    { id: 'basic', label: '基础档案' },
    { id: 'personality', label: '人格矩阵' },
    { id: 'dialogue', label: '台词风格' },
    { id: 'memory', label: '记忆节点' },
    { id: 'voice', label: '声音参数' },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] rounded-2xl bg-[#111216] border border-white/[0.12] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{isNew ? '新建角色档案' : `编辑角色 · ${character.name}`}</h3>
            <p className="text-xs text-zinc-500 mt-0.5">配置大五人格、记忆事件与声纹参数</p>
          </div>
          <button type="button" onClick={onCancel} className="text-zinc-500 hover:text-zinc-200 text-lg px-2">
            ×
          </button>
        </div>

        <div className="flex border-b border-white/[0.07] px-5 gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id ? 'border-soul text-zinc-100' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {tab === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">角色名称 *</label>
                <input
                  type="text"
                  value={character.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="例如：林夏"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">角色定位</label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => update('role', r)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                        character.role === r
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-medium'
                          : 'border-white/[0.1] text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">核心欲望</label>
                <input
                  type="text"
                  value={character.coreDesire || ''}
                  onChange={(e) => update('coreDesire', e.target.value)}
                  placeholder="例如：清算旧账并夺回主导权"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100"
                />
              </div>
            </div>
          )}

          {tab === 'personality' && (
            <div className="space-y-4">
              {Object.entries(personalityLabels).map(([key, label]) => (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-300">{label}</span>
                    <span className="font-mono tabular-nums text-soul">{character.personality[key]}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={character.personality[key]}
                    onChange={(e) => updatePersonality(key, parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-400"
                  />
                </div>
              ))}
              <div className="pt-2">
                <div className="text-xs text-zinc-400 mb-2">MBTI 类型</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {MBTI_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => update('mbti', m)}
                      className={`py-1.5 rounded-md text-xs font-mono border ${
                        character.mbti === m
                          ? 'bg-soul/20 text-soul border-soul/40'
                          : 'bg-[#09090B] text-zinc-400 border-white/[0.08]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'dialogue' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">标志台词</label>
                <textarea
                  rows={3}
                  value={character.dialogue || ''}
                  onChange={(e) => update('dialogue', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 resize-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">台词风格</label>
                <input
                  type="text"
                  value={character.speechStyle || ''}
                  onChange={(e) => update('speechStyle', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100"
                />
              </div>
            </div>
          )}

          {tab === 'memory' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">人物背景</label>
                <textarea
                  rows={3}
                  value={character.background || ''}
                  onChange={(e) => update('background', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 resize-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">关键记忆节点</label>
                <TagInput
                  tags={character.memories || []}
                  onChange={(mems) => update('memories', mems)}
                  placeholder="输入关键经历后回车添加"
                />
              </div>
            </div>
          )}

          {tab === 'voice' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">音色倾向</label>
                  <input
                    type="text"
                    value={character.voice?.tone || ''}
                    onChange={(e) => updateVoice('tone', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">情感基调</label>
                  <input
                    type="text"
                    value={character.voice?.emotion || ''}
                    onChange={(e) => updateVoice('emotion', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-white/[0.1] text-xs text-zinc-400 hover:text-zinc-100"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!character.name?.trim()}
            className="px-4 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-medium hover:bg-white disabled:opacity-40"
          >
            {isNew ? '创建角色' : '保存修改'}
          </button>
        </div>
      </div>
    </div>
  )
}

function WaveformBars({ isPlaying, color = '#34D399', bars = 18 }) {
  return (
    <div className="flex items-center gap-[3px] h-7">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className="rounded-full flex-1 transition-all"
          style={{
            backgroundColor: color,
            opacity: isPlaying ? 0.85 : 0.22,
            height: isPlaying ? `${10 + Math.abs(Math.sin(i * 0.7)) * 14}px` : '4px',
            animation: isPlaying ? `waveBar ${0.5 + (i % 4) * 0.12}s ease-in-out infinite alternate` : 'none',
            animationDelay: `${i * 0.04}s`,
          }}
        />
      ))}
    </div>
  )
}

export default function SoulSection() {
  const [activeChar, setActiveChar] = useState('linxia')
  const [activePanel, setActivePanel] = useState('personality')
  const [isPlaying, setIsPlaying] = useState(false)
  const [ttsLoading, setTtsLoading] = useState(false)
  const [ttsError, setTtsError] = useState(null)
  const [voiceRate, setVoiceRate] = useState(0.95)
  const [voicePitch, setVoicePitch] = useState(1.0)
  const [voiceText, setVoiceText] = useState('')
  const [clonedVoiceId, setClonedVoiceId] = useState(null)

  const [dynamicCharacters, setDynamicCharacters] = useState([])
  const [editedDefaults, setEditedDefaults] = useState({})
  const [showGenerator, setShowGenerator] = useState(false)
  const [generateConcept, setGenerateConcept] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState(null)
  const [generateSuccess, setGenerateSuccess] = useState(null)

  const [showEditor, setShowEditor] = useState(false)
  const [editorChar, setEditorChar] = useState(null)
  const [editorIsNew, setEditorIsNew] = useState(false)
  const [editorTargetId, setEditorTargetId] = useState(null)

  const [dialogueInput, setDialogueInput] = useState('')
  const [isDialogueGenerating, setIsDialogueGenerating] = useState(false)
  const [generatedDialogues, setGeneratedDialogues] = useState([])
  const [dialogueError, setDialogueError] = useState(null)

  const audioRef = useRef(null)
  const blobUrlRef = useRef(null)
  const jsonImportRef = useRef(null)

  const allCharacters = useMemo(() => {
    const mergedDefaults = defaultCharacters.map((c) => editedDefaults[c.id] || c)
    return [...mergedDefaults, ...dynamicCharacters]
  }, [editedDefaults, dynamicCharacters])

  const currentChar = useMemo(
    () => allCharacters.find((c) => c.id === activeChar) || allCharacters[0],
    [allCharacters, activeChar]
  )

  const _browserTTS = useCallback(
    (text) => {
      if (!('speechSynthesis' in window)) return
      window.speechSynthesis.cancel()
      const utt = new SpeechSynthesisUtterance(text)
      utt.lang = 'zh-CN'
      utt.rate = voiceRate
      utt.pitch = voicePitch
      utt.onstart = () => setIsPlaying(true)
      utt.onend = () => setIsPlaying(false)
      utt.onerror = () => setIsPlaying(false)
      window.speechSynthesis.speak(utt)
    },
    [voiceRate, voicePitch]
  )

  const handlePlayVoice = useCallback(
    async (text) => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
        blobUrlRef.current = null
      }
      if (isPlaying) {
        window.speechSynthesis?.cancel()
        setIsPlaying(false)
        return
      }

      const speakText = text || currentChar.dialogue
      setTtsError(null)

      if (USE_REAL_API) {
        setTtsLoading(true)
        setIsPlaying(true)
        try {
          const voice = clonedVoiceId || getVoiceId(currentChar)
          const blobUrl = await soulApi.synthesizeSpeech(speakText, voice, voiceRate, voicePitch)
          blobUrlRef.current = blobUrl
          const audio = new Audio(blobUrl)
          audioRef.current = audio
          audio.onended = () => {
            setIsPlaying(false)
            setTtsLoading(false)
          }
          audio.onerror = () => {
            setIsPlaying(false)
            setTtsLoading(false)
            setTtsError('音频播放失败')
          }
          await audio.play()
        } catch (err) {
          setIsPlaying(false)
          setTtsError(err.message || 'TTS 不可用，已切换浏览器语音')
          _browserTTS(speakText)
        } finally {
          setTtsLoading(false)
        }
      } else {
        _browserTTS(speakText)
      }
    },
    [isPlaying, currentChar, voiceRate, voicePitch, clonedVoiceId, _browserTTS]
  )

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
      audioRef.current?.pause()
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current)
    }
  }, [])

  const handleStartCreate = () => {
    setEditorChar({ ...EMPTY_CHARACTER, id: `custom-${Date.now()}` })
    setEditorIsNew(true)
    setEditorTargetId(null)
    setShowEditor(true)
  }

  const handleStartEdit = (char) => {
    setEditorChar({
      ...char,
      personality: { ...char.personality },
      voice: { ...char.voice },
      memories: [...(char.memories || [])],
    })
    setEditorIsNew(false)
    setEditorTargetId(char.id)
    setShowEditor(true)
  }

  const handleSaveEditor = () => {
    if (!editorChar?.name?.trim()) return
    const withCode = { ...editorChar, code: editorChar.name.slice(0, 1) }
    if (editorIsNew) {
      setDynamicCharacters((prev) => [...prev, { ...withCode, isGenerated: true }])
      setActiveChar(withCode.id)
    } else if (defaultCharacters.some((c) => c.id === editorTargetId)) {
      setEditedDefaults((prev) => ({ ...prev, [editorTargetId]: withCode }))
    } else {
      setDynamicCharacters((prev) => prev.map((c) => (c.id === editorTargetId ? withCode : c)))
    }
    setShowEditor(false)
    setEditorChar(null)
  }

  const handleGenerateCharacter = async () => {
    if (!generateConcept.trim() || isGenerating) return
    setIsGenerating(true)
    setGenerateError(null)
    try {
      let created
      if (USE_REAL_API) {
        const result = await soulApi.generateCharacters('demo-project', generateConcept)
        const first = result.characters?.[0]
        created = {
          ...EMPTY_CHARACTER,
          id: `gen-${Date.now()}`,
          name: first?.name || '沈知行',
          code: (first?.name || '沈').slice(0, 1),
          role: '主角',
          color: '#34D399',
          background: first?.backstory || generateConcept,
          dialogue: first?.signature_line || '局面已经翻盘，现在轮到我出牌了。',
          coreDesire: first?.motivation || '揭开真相',
          memories: ['核心秘密', '关键转折'],
          isGenerated: true,
        }
      } else {
        await new Promise((r) => setTimeout(r, 600))
        const label = generateConcept.trim().slice(0, 3)
        created = {
          ...EMPTY_CHARACTER,
          id: `gen-${Date.now()}`,
          name: `${label}·新角色`,
          code: label.slice(0, 1) || '新',
          role: '主角',
          color: '#E5A93C',
          personality: { openness: 82, conscientiousness: 86, extraversion: 48, agreeableness: 54, neuroticism: 62 },
          background: `基于概念「${generateConcept}」构建：表面克制冷静，实则掌握全局关键筹码。`,
          dialogue: '这场局你们布置了三年，但最后一张底牌在我手里。',
          coreDesire: '反客为主、查明真相',
          speechStyle: '冷静克制，直击要害',
          memories: ['隐藏身份', '关键证物', '反击契机'],
          isGenerated: true,
        }
      }
      setDynamicCharacters((prev) => [...prev, created])
      setActiveChar(created.id)
      setShowGenerator(false)
      setGenerateConcept('')
      setGenerateSuccess(`已生成角色「${created.name}」`)
      setTimeout(() => setGenerateSuccess(null), 3000)
    } catch (err) {
      setGenerateError(err.message || '生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateDialogue = async () => {
    if (!dialogueInput.trim() || isDialogueGenerating) return
    setIsDialogueGenerating(true)
    setDialogueError(null)
    try {
      if (USE_REAL_API) {
        const personalityDesc = Object.entries(currentChar.personality)
          .map(([k, v]) => `${personalityLabels[k]}${v}%`)
          .join('、')
        const result = await soulApi.generateDialogue(
          currentChar.name,
          personalityDesc,
          dialogueInput,
          currentChar.speechStyle || '',
          currentChar.coreDesire || ''
        )
        setGeneratedDialogues(result.dialogues || [])
      } else {
        await new Promise((r) => setTimeout(r, 500))
        setGeneratedDialogues([
          { text: `${dialogueInput.slice(0, 8)}？你以为我真的毫不知情吗。`, emotion: '冷静压迫', stage_direction: '合上文件夹，抬眼直视' },
          { text: '有些账不是不算，只是在等利息攒够。', emotion: '隐忍反击', stage_direction: '轻放咖啡杯' },
          { text: '明天早会之前，我会把完整审计报告交到董事会。', emotion: '决断', stage_direction: '转身离场' },
        ])
      }
    } catch (err) {
      setDialogueError(err.message || '台词生成失败')
    } finally {
      setIsDialogueGenerating(false)
    }
  }

  const handleJsonImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        const list = Array.isArray(data) ? data : data.characters || [data]
        const imported = list.map((c, idx) => ({
          ...EMPTY_CHARACTER,
          ...c,
          id: c.id || `import-${Date.now()}-${idx}`,
          code: (c.name || '角').slice(0, 1),
          personality: { ...EMPTY_CHARACTER.personality, ...(c.personality || {}) },
          voice: { ...EMPTY_CHARACTER.voice, ...(c.voice || {}) },
          isGenerated: true,
        }))
        setDynamicCharacters((prev) => [...prev, ...imported])
        if (imported[0]) setActiveChar(imported[0].id)
      } catch {
        setGenerateError('JSON 文件格式无法解析')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const panelTabs = [
    { id: 'personality', label: '人格矩阵' },
    { id: 'voice', label: '语音声纹' },
    { id: 'memory', label: '记忆节点' },
    { id: 'dialogue', label: '对话台词' },
  ]

  const avgIntegrity = (
    Object.values(currentChar.personality).reduce((a, b) => a + b, 0) / 5
  ).toFixed(0)

  return (
    <section id="soul" className="relative py-20 sm:py-24 bg-[#08090C] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-1/4 w-[620px] h-[340px] rounded-full opacity-35 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.12) 0%, transparent 70%)' }}
      />
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-2xl">
            <span className="soft-tag text-soul border-soul/25 bg-soul/10 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-soul" />
              System 02 · Soul
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.025em] text-zinc-50 leading-tight">
              AI 角色人格与声纹引擎
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              用大五人格、记忆图谱与专属语音模型锁定角色一致性格，避免长剧连载中出现人设崩塌。
            </p>
          </div>

          {/* Character Switcher + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#111216] border border-white/[0.08] gap-1">
              {allCharacters.map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => setActiveChar(char.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 ${
                    activeChar === char.id
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: char.color }}
                  />
                  <span>{char.name}</span>
                  <span className={`text-[11px] ${activeChar === char.id ? 'text-zinc-600' : 'text-zinc-500'}`}>
                    {char.role}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowGenerator((v) => !v)}
              className="px-3.5 py-2 rounded-lg border border-white/[0.12] bg-[#111216] text-xs font-medium text-zinc-200 hover:border-soul/50 hover:text-soul transition-colors"
            >
              AI 生成角色
            </button>
            <button
              type="button"
              onClick={handleStartCreate}
              className="px-3.5 py-2 rounded-lg border border-white/[0.08] text-xs text-zinc-400 hover:text-zinc-100 hover:border-white/[0.18] transition-colors"
            >
              新建
            </button>
            <button
              type="button"
              onClick={() => jsonImportRef.current?.click()}
              className="px-3 py-2 rounded-lg border border-white/[0.08] text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              导入
            </button>
            <input ref={jsonImportRef} type="file" accept=".json" className="hidden" onChange={handleJsonImport} />
          </div>
        </div>

        {generateSuccess && (
          <div className="mb-5 px-4 py-2.5 rounded-xl bg-soul/12 border border-soul/30 text-xs text-soul">
            {generateSuccess}
          </div>
        )}

        {/* AI Character Generator Strip */}
        {showGenerator && (
          <div className="studio-card p-5 mb-6 animate-fade-up">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={generateConcept}
                onChange={(e) => setGenerateConcept(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerateCharacter()}
                placeholder="输入角色概念，如：表面温和的法医女主，暗中调查五年前悬案..."
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-soul/60"
              />
              <button
                type="button"
                onClick={handleGenerateCharacter}
                disabled={!generateConcept.trim() || isGenerating}
                className="px-5 py-2.5 rounded-lg bg-soul text-zinc-950 font-medium text-sm hover:bg-soul-light transition-colors disabled:opacity-40 flex-shrink-0"
              >
                {isGenerating ? '生成中…' : '生成角色档案'}
              </button>
            </div>
            {generateError && <p className="mt-2 text-xs text-arbiter">{generateError}</p>}
          </div>
        )}

        {/* Main 2-Column Character Studio */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Character Dossier Spotlight Card */}
          <SpotlightCard accent="sage" lift className="lg:col-span-5 p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentChar.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="flex items-start gap-4">
                  <div className="relative flex-shrink-0">
                    {/* Subtle concentric orbital voice ring around character emblem */}
                    <svg className="absolute -inset-2 w-20 h-20 pointer-events-none" viewBox="0 0 80 80">
                      <g>
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          from="0 40 40"
                          to="360 40 40"
                          dur="20s"
                          repeatCount="indefinite"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="36"
                          fill="none"
                          stroke={currentChar.color}
                          strokeWidth="1"
                          strokeDasharray="4 6"
                          opacity={isPlaying ? '0.8' : '0.32'}
                        />
                        <circle cx="76" cy="40" r="2" fill={currentChar.color} opacity={isPlaying ? '0.95' : '0.5'} />
                      </g>
                    </svg>
                    <div
                      className="relative w-16 h-16 rounded-xl flex items-center justify-center text-xl font-semibold border"
                      style={{
                        backgroundColor: `${currentChar.color}16`,
                        borderColor: `${currentChar.color}42`,
                        color: currentChar.color,
                        boxShadow: isPlaying ? `0 0 28px -4px ${currentChar.color}66` : 'none',
                      }}
                    >
                      {currentChar.code || currentChar.name.slice(0, 1)}
                    </div>
                  </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-2xl font-semibold text-zinc-50">{currentChar.name}</h3>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                    {currentChar.role}
                  </span>
                  <span
                    className="text-[11px] font-mono px-2 py-0.5 rounded border"
                    style={{
                      color: currentChar.color,
                      borderColor: `${currentChar.color}38`,
                      backgroundColor: `${currentChar.color}12`,
                    }}
                  >
                    {currentChar.mbti}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{currentChar.background}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="studio-subcard p-3">
                <div className="text-[11px] text-zinc-500">核心欲望</div>
                <div className="text-xs text-zinc-200 mt-1 leading-relaxed">{currentChar.coreDesire || '未设定'}</div>
              </div>
              <div className="studio-subcard p-3">
                <div className="text-[11px] text-zinc-500">语言风格</div>
                <div className="text-xs text-zinc-200 mt-1 leading-relaxed">{currentChar.speechStyle || '自然克制'}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 py-4 border-y border-white/[0.06]">
              <div>
                <div className="text-xl font-mono font-semibold tabular-nums text-zinc-50">{avgIntegrity}%</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">人格完整度</div>
              </div>
              <div>
                <div className="text-xl font-mono font-semibold tabular-nums text-zinc-50">
                  {currentChar.memories.length}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">记忆节点</div>
              </div>
              <div>
                <div className="text-xl font-mono font-semibold text-soul">{currentChar.voice.tone}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">声纹基调</div>
              </div>
            </div>

            {/* Signature Line + Voice Preview */}
            <div className="studio-subcard p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">Signature Line</span>
                <button
                  type="button"
                  onClick={() => handlePlayVoice(currentChar.dialogue)}
                  disabled={ttsLoading}
                  className="text-xs font-medium text-soul hover:text-soul-light transition-colors"
                >
                  {ttsLoading ? '合成中…' : isPlaying ? '停止试听' : '试听台词'}
                </button>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">「{currentChar.dialogue}」</p>
              <WaveformBars isPlaying={isPlaying} color={currentChar.color} />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => handleStartEdit(currentChar)}
                className="px-3.5 py-1.5 rounded-lg border border-white/[0.1] text-xs text-zinc-300 hover:text-zinc-50 hover:border-white/[0.2] transition-colors"
              >
                编辑角色档案
              </button>
              {!defaultCharacters.some((c) => c.id === currentChar.id) && (
                <button
                  type="button"
                  onClick={() => {
                    setDynamicCharacters((prev) => prev.filter((c) => c.id !== currentChar.id))
                    setActiveChar(defaultCharacters[0].id)
                  }}
                  className="text-xs text-zinc-500 hover:text-arbiter transition-colors"
                >
                  删除该角色
                </button>
              )}
            </div>
              </motion.div>
            </AnimatePresence>
          </SpotlightCard>

          {/* Right: Structured Capability Inspector */}
          <SpotlightCard accent="sage" className="lg:col-span-7">
            <div className="flex border-b border-white/[0.08] px-4 sm:px-6 overflow-x-auto">
              {panelTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePanel(tab.id)}
                  className={`px-4 py-3.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activePanel === tab.id
                      ? 'border-soul text-zinc-50'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 sm:p-6">
              {activePanel === 'personality' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-zinc-100">大五人格量化分布</span>
                    <span className="text-xs font-mono text-zinc-500">Big Five · {currentChar.mbti}</span>
                  </div>
                  <div className="space-y-4">
                    {Object.entries(currentChar.personality).map(([key, value]) => (
                      <div key={key}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-zinc-300">{personalityLabels[key]}</span>
                          <span className="font-mono tabular-nums text-zinc-200">{value}%</span>
                        </div>
                        <div className="h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${value}%`, backgroundColor: currentChar.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activePanel === 'voice' && (
                <div className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="studio-subcard p-3.5">
                      <div className="text-xs text-zinc-500 mb-2">语速调节 ({voiceRate.toFixed(2)}x)</div>
                      <input
                        type="range"
                        min="0.6"
                        max="1.6"
                        step="0.05"
                        value={voiceRate}
                        onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                        className="w-full accent-emerald-400"
                      />
                    </div>
                    <div className="studio-subcard p-3.5">
                      <div className="text-xs text-zinc-500 mb-2">音调调节 ({voicePitch.toFixed(2)})</div>
                      <input
                        type="range"
                        min="0.6"
                        max="1.6"
                        step="0.05"
                        value={voicePitch}
                        onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                        className="w-full accent-emerald-400"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-zinc-500 mb-2">预设音色方案</div>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_VOICES.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setClonedVoiceId(v.id)
                            setVoiceRate(v.rate)
                            setVoicePitch(v.pitch)
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                            clonedVoiceId === v.id
                              ? 'bg-soul/15 border-soul/40 text-soul'
                              : 'bg-[#09090B] border-white/[0.08] text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={voiceText}
                      onChange={(e) => setVoiceText(e.target.value)}
                      placeholder={`输入自定义试听台词，留空将朗读：${currentChar.dialogue}`}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500 resize-none"
                    />
                    {ttsError && <p className="text-xs text-prophet">{ttsError}</p>}
                    <button
                      type="button"
                      onClick={() => handlePlayVoice(voiceText || currentChar.dialogue)}
                      disabled={ttsLoading}
                      className="w-full py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-xs sm:text-sm font-medium hover:bg-white transition-colors"
                    >
                      {ttsLoading ? '语音合成中…' : isPlaying ? '停止播放' : '试听角色语音'}
                    </button>
                  </div>
                </div>
              )}

              {activePanel === 'memory' && (
                <div className="space-y-3">
                  <div className="text-sm font-medium text-zinc-100 mb-2">角色核心记忆锚点</div>
                  {currentChar.memories.map((mem, idx) => (
                    <div key={idx} className="studio-subcard px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono tabular-nums text-zinc-500">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm text-zinc-200">{mem}</span>
                      </div>
                      <span className="text-[11px] font-mono text-zinc-500">已索引</span>
                    </div>
                  ))}
                </div>
              )}

              {activePanel === 'dialogue' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={dialogueInput}
                      onChange={(e) => setDialogueInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleGenerateDialogue()}
                      placeholder="输入戏剧情境，如：在董事会上首次拆穿对手假账..."
                      className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.1] text-sm text-zinc-100 placeholder-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateDialogue}
                      disabled={!dialogueInput.trim() || isDialogueGenerating}
                      className="px-4 py-2.5 rounded-lg bg-soul text-zinc-950 text-xs sm:text-sm font-medium hover:bg-soul-light disabled:opacity-40 flex-shrink-0"
                    >
                      {isDialogueGenerating ? '生成中…' : '生成台词'}
                    </button>
                  </div>
                  {dialogueError && <p className="text-xs text-arbiter">{dialogueError}</p>}

                  <div className="space-y-2.5">
                    {(generatedDialogues.length > 0
                      ? generatedDialogues
                      : [
                          { text: '三年了，我每天都在等今天这场会议。', emotion: '克制', stage_direction: '将证物推过桌面' },
                          { text: '弱者才急着解释，掌握筹码的人只需要公布结果。', emotion: '压迫感', stage_direction: '停顿两秒，目光不闪' },
                        ]
                    ).map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handlePlayVoice(item.text)}
                        className="studio-subcard p-3.5 cursor-pointer hover:border-white/[0.14] transition-colors"
                      >
                        <p className="text-sm text-zinc-100 leading-relaxed">「{item.text}」</p>
                        <div className="flex items-center justify-between mt-2 text-[11px] text-zinc-500">
                          <span>
                            {item.emotion} · {item.stage_direction}
                          </span>
                          <span className="text-soul">点击试听</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>
      </div>

      {showEditor && editorChar && (
        <CharacterEditorModal
          character={editorChar}
          onChange={setEditorChar}
          onSave={handleSaveEditor}
          onCancel={() => {
            setShowEditor(false)
            setEditorChar(null)
          }}
          isNew={editorIsNew}
        />
      )}
    </section>
  )
}
