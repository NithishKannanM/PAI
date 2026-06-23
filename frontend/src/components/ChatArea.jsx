import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Send, ChevronDown, ChevronUp, Brain, User, AlertCircle,
  Copy, CheckCheck, ThumbsUp, ThumbsDown,
} from 'lucide-react'
import piaLogo from '../logo.png'

function SourceChip({ source }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded font-mono"
      style={{
        background: 'rgba(255,45,120,0.12)',
        border: '1px solid rgba(255,45,120,0.2)',
        color: 'rgba(255,154,203,0.9)',
      }}
    >
      {source.filename}
    </span>
  )
}

function Sources({ sources }) {
  const [open, setOpen] = useState(false)
  if (!sources || sources.length === 0) return null
  return (
    <div className="mt-2.5 pt-2.5" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-[11px] text-muted/50 hover:text-muted/80 transition-colors"
      >
        {open ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
        {sources.length} source{sources.length !== 1 ? 's' : ''}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          {sources.map((s, i) => (
            <div
              key={i}
              className="px-3 py-2 rounded-lg"
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)' }}
            >
              <div className="flex items-center gap-2 mb-1">
                <SourceChip source={s} />
                <span className="text-[10px] text-muted/50 capitalize">{s.category}</span>
              </div>
              <p className="text-[11px] text-muted/60 font-mono leading-relaxed">{s.excerpt}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Message({ msg }) {
  const [copied,   setCopied]   = useState(false)
  const [feedback, setFeedback] = useState(null)

  async function copy() {
    await navigator.clipboard.writeText(msg.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (msg.role === 'user') {
    return (
      <div className="flex justify-end animate-slide-up">
        <div className="flex items-end gap-2 max-w-[72%]">
          <div
            className="px-4 py-3 rounded-2xl rounded-br-sm text-sm leading-relaxed text-white"
            style={{ background: 'linear-gradient(135deg, #ff5aa6, #ff2d78)' }}
          >
            {msg.content}
          </div>
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mb-0.5"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <User size={12} className="text-muted/70" />
          </div>
        </div>
      </div>
    )
  }

  if (msg.role === 'error') {
    return (
      <div className="flex items-start gap-2.5 animate-slide-up">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: 'rgba(239,68,68,0.15)' }}
        >
          <AlertCircle size={12} className="text-red-400" />
        </div>
        <div
          className="px-4 py-3 rounded-2xl rounded-bl-sm text-sm text-red-400"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}
        >
          {msg.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-2.5 animate-slide-up group">
      <img src={piaLogo} alt="PIA" className="w-7 h-7 object-contain shrink-0 mt-0.5" />
      <div className="flex-1 max-w-[85%]">
        <div
          className="px-4 py-3 rounded-2xl rounded-bl-sm text-sm"
          style={{
            background: 'rgba(20,20,40,0.75)',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <div className="prose-pia">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
          </div>
          <Sources sources={msg.sources} />
        </div>
        <div className="flex items-center gap-0.5 mt-1 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <button
            onClick={copy}
            title="Copy"
            className="p-1.5 rounded-md text-muted/40 hover:text-muted hover:bg-white/[0.04] transition-all"
          >
            {copied ? <CheckCheck size={12} className="text-emerald-400" /> : <Copy size={12} />}
          </button>
          <button
            onClick={() => setFeedback('up')}
            className={`p-1.5 rounded-md transition-all text-muted/40 ${
              feedback === 'up' ? 'text-emerald-400 bg-emerald-900/20' : 'hover:text-emerald-400 hover:bg-white/[0.04]'
            }`}
          >
            <ThumbsUp size={12} />
          </button>
          <button
            onClick={() => setFeedback('down')}
            className={`p-1.5 rounded-md transition-all text-muted/40 ${
              feedback === 'down' ? 'text-red-400 bg-red-900/20' : 'hover:text-red-400 hover:bg-white/[0.04]'
            }`}
          >
            <ThumbsDown size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}

function ThinkingIndicator() {
  return (
    <div className="flex items-start gap-2.5 animate-fade-in">
      <img src={piaLogo} alt="PIA" className="w-7 h-7 object-contain shrink-0" />
      <div
        className="px-4 py-3 rounded-2xl rounded-bl-sm"
        style={{ background: 'rgba(20,20,40,0.75)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <div className="dot-pulse"><span /><span /><span /></div>
      </div>
    </div>
  )
}

const SUGGESTIONS = [
  'Summarize all uploaded documents',
  'What decisions have been made?',
  'List pending tasks',
  'What are the key risks?',
  'What technologies are being used?',
]

export default function ChatArea({ project, chatHistory, onSend, isLoading, modelConfigured }) {
  const [input, setInput] = useState('')
  const bottomRef   = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, isLoading])

  function handleSend() {
    const text = input.trim()
    if (!text || isLoading) return
    setInput('')
    onSend(text)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const disabled = isLoading || !project || !modelConfigured

  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
        {chatHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-7 animate-fade-in">
            <div>
              <div className="mx-auto mb-5 w-28 h-28 flex items-center justify-center">
                <img src={piaLogo} alt="PIA" className="w-full h-full object-contain drop-shadow-lg" />
              </div>
              <h2 className="font-heading text-xl font-semibold text-ink/90">
                {project ? project : 'Welcome to PIA'}
              </h2>
              <p className="text-muted/50 text-sm mt-2 max-w-xs leading-relaxed">
                {project
                  ? 'Ask anything about your project documents, decisions, or tasks.'
                  : 'Open a project from the top bar to get started.'}
              </p>
            </div>

            {project && modelConfigured && (
              <div className="grid grid-cols-1 gap-1.5 w-full max-w-sm">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => onSend(s)}
                    className="text-left px-4 py-2.5 rounded-xl text-sm text-muted/60
                               hover:text-ink transition-all duration-150 cursor-pointer"
                    style={{
                      border: '1px solid rgba(255,255,255,0.06)',
                      background: 'rgba(255,255,255,0.02)',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = 'rgba(255,45,120,0.3)'
                      e.currentTarget.style.background  = 'rgba(255,45,120,0.06)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                      e.currentTarget.style.background  = 'rgba(255,255,255,0.02)'
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {project && !modelConfigured && (
              <div
                className="px-4 py-3 rounded-xl text-amber-300/80 text-sm"
                style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.15)' }}
              >
                Configure your API key to start chatting
              </div>
            )}
          </div>
        )}

        {chatHistory.map((msg, i) => <Message key={i} msg={msg} />)}
        {isLoading && <ThinkingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div
        className="shrink-0 px-5 py-4"
        style={{ borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(4,4,10,0.6)' }}
      >
        <div
          className="flex items-end gap-3 rounded-2xl px-4 py-3 transition-all"
          style={{
            background: disabled ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.04)',
            border: disabled
              ? '1px solid rgba(255,255,255,0.05)'
              : '1px solid rgba(255,255,255,0.08)',
          }}
          onFocus={e => {
            if (!disabled)
              e.currentTarget.style.borderColor = 'rgba(255,45,120,0.4)'
          }}
          onBlur={e => {
            e.currentTarget.style.borderColor = disabled
              ? 'rgba(255,255,255,0.05)'
              : 'rgba(255,255,255,0.08)'
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={disabled}
            rows={1}
            placeholder={
              !project           ? 'Open a project to start chatting…'
              : !modelConfigured ? 'Configure API key first…'
              : 'Ask anything… (Shift+Enter for new line)'
            }
            className="flex-1 resize-none bg-transparent text-sm text-ink/90
                       placeholder-muted/30 focus:outline-none max-h-32 leading-relaxed
                       disabled:cursor-not-allowed"
            style={{ height: 'auto' }}
            onInput={e => {
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || disabled}
            className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center
                       transition-all duration-150 disabled:opacity-25 cursor-pointer active:scale-95"
            style={{ background: 'linear-gradient(135deg, #ff5aa6, #ff2d78)' }}
          >
            <Send size={13} className="text-white" />
          </button>
        </div>
        <p className="text-center text-[10px] text-muted/25 mt-2 tracking-wide">
          PIA · Phase 1 · RAG-powered project intelligence
        </p>
      </div>
    </div>
  )
}
