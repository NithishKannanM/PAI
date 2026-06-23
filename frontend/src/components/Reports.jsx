import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Brain, Loader, Copy, CheckCheck, FileText,
  BookOpen, Settings2, BarChart2, CalendarDays, AlertTriangle,
} from 'lucide-react'
import { api } from '../services/api'

const REPORT_TYPES = [
  {
    id: 'literature_review',
    label: 'Literature Review',
    Icon: BookOpen,
    desc: 'Survey of uploaded research papers',
    prompt:
      'Generate a detailed literature review using all the research papers uploaded to this project. ' +
      'Include: (1) Introduction to the research area, (2) Summary of each paper with key contributions, ' +
      '(3) Comparative analysis of methodologies and approaches, (4) Research gaps identified, ' +
      '(5) Conclusion. Format as a proper academic literature review section.',
  },
  {
    id: 'methodology',
    label: 'Methodology Section',
    Icon: Settings2,
    desc: 'System architecture and implementation approach',
    prompt:
      'Based on all project documents, generate a detailed methodology and system design section. ' +
      'Include: (1) System Overview and Architecture, (2) Technology Stack with justification, ' +
      '(3) Data Processing Pipeline, (4) Implementation Approach, (5) Evaluation Methodology. ' +
      'Format in IEEE report style.',
  },
  {
    id: 'progress_report',
    label: 'Progress Report',
    Icon: BarChart2,
    desc: 'Current project status and achievements',
    prompt:
      'Generate a comprehensive project progress report based on all available project documents. ' +
      'Include: (1) Executive Summary, (2) Objectives and Current Status (completed vs pending), ' +
      '(3) Key Decisions Made, (4) Challenges and Risks, (5) Next Steps and Action Items. ' +
      'Use the project memory and uploaded documents as the basis.',
  },
  {
    id: 'meeting_summary',
    label: 'Meeting Summary',
    Icon: CalendarDays,
    desc: 'Consolidated notes and action items from meetings',
    prompt:
      'Compile and summarize all meeting notes in this project. Generate: ' +
      '(1) Overview of all discussions held, (2) Key decisions made in meetings, ' +
      '(3) Action items assigned (with owners and deadlines if known), ' +
      '(4) Open questions or pending discussions, (5) Timeline of meeting activity. ' +
      'Format as professional meeting minutes summary.',
  },
  {
    id: 'ieee_report',
    label: 'IEEE Report',
    Icon: FileText,
    desc: 'Full IEEE-format technical project report',
    prompt:
      'Generate a complete IEEE-format project report based on all project documents. ' +
      'Include all standard IEEE sections: Abstract, Introduction, Literature Review, ' +
      'Methodology, System Design, Implementation, Results and Analysis, Conclusion, and Future Work. ' +
      'Use all available project knowledge as the basis.',
  },
  {
    id: 'risk_analysis',
    label: 'Risk Analysis',
    Icon: AlertTriangle,
    desc: 'Technical and operational risk assessment',
    prompt:
      'Generate a comprehensive risk analysis report for this project. Include: ' +
      '(1) Technical Risks with severity and mitigation strategies, ' +
      '(2) Resource and Timeline Risks, (3) Research/Knowledge Gaps, ' +
      '(4) Dependency Risks, (5) Risk Matrix Summary. ' +
      'Base this on all project documents, meeting notes, and the risk knowledge base.',
  },
]

export default function Reports({ project, modelConfigured, onNotify }) {
  const [selected,   setSelected]   = useState(REPORT_TYPES[0].id)
  const [generating, setGenerating] = useState(false)
  const [result,     setResult]     = useState(null)
  const [copied,     setCopied]     = useState(false)
  const [error,      setError]      = useState('')

  const selectedType = REPORT_TYPES.find(r => r.id === selected)

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-canvas/50">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mx-auto mb-4">
            <FileText size={28} className="text-muted" />
          </div>
          <h3 className="font-heading text-lg font-semibold text-ink">No Project Open</h3>
          <p className="text-muted text-sm mt-1.5">Open a project to generate reports.</p>
        </div>
      </div>
    )
  }

  async function generate() {
    if (!modelConfigured) { onNotify?.('Configure your API key first', 'error'); return }
    setGenerating(true)
    setResult(null)
    setError('')
    try {
      const res = await api.chat(project, [{ role: 'user', content: selectedType.prompt }], true)
      setResult(res.response)
    } catch (e) {
      setError(e?.response?.data?.detail || e.message)
    } finally {
      setGenerating(false)
    }
  }

  async function copy() {
    if (!result) return
    await navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex-1 flex overflow-hidden animate-fade-in">

      {/* Sidebar: type picker */}
      <div className="w-60 shrink-0 border-r border-border/60 bg-abyss/80 overflow-y-auto p-3">
        <p className="text-[11px] font-semibold text-muted uppercase tracking-widest mb-3 px-1">
          Report Type
        </p>
        <div className="space-y-1">
          {REPORT_TYPES.map(rt => (
            <button
              key={rt.id}
              onClick={() => { setSelected(rt.id); setResult(null); setError('') }}
              className={`w-full text-left px-3 py-2.5 rounded-xl transition-all ${
                selected === rt.id
                  ? 'bg-aurora-600 text-white shadow-sm shadow-aurora-900/40'
                  : 'text-muted hover:bg-surface/60 hover:text-ink'
              }`}
            >
              <div className="flex items-center gap-2 mb-0.5">
                <rt.Icon size={14} strokeWidth={1.75} />
                <span className="text-sm font-medium">{rt.label}</span>
              </div>
              <p className={`text-xs leading-snug ${selected === rt.id ? 'text-aurora-200' : 'text-muted/70'}`}>
                {rt.desc}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main: generate + preview */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Controls bar */}
        <div className="shrink-0 flex items-center justify-between px-6 py-3.5
                        bg-abyss/60 backdrop-blur-sm border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-surface/80 border border-border flex items-center justify-center">
              <selectedType.Icon size={16} className="text-aurora-400" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">{selectedType.label}</h2>
              <p className="text-xs text-muted">{selectedType.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {result && (
              <button
                onClick={copy}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-border/80 rounded-lg
                           text-xs text-muted hover:border-aurora-500/50 hover:text-aurora-300 transition-all"
              >
                {copied
                  ? <><CheckCheck size={13} className="text-emerald-400" /> Copied!</>
                  : <><Copy size={13} /> Copy</>}
              </button>
            )}
            <button
              onClick={generate}
              disabled={generating}
              className="flex items-center gap-2 px-4 py-1.5 bg-aurora-600 hover:bg-aurora-700
                         text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
            >
              {generating
                ? <><Loader size={14} className="animate-spin" /> Generating…</>
                : <><Brain size={14} /> Generate</>}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          {error && (
            <div className="mb-6 px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          {generating && (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="w-14 h-14 rounded-2xl bg-aurora-600/20 border border-aurora-500/30
                              flex items-center justify-center animate-pulse">
                <Brain size={24} className="text-aurora-400" />
              </div>
              <div className="text-center">
                <p className="text-ink font-medium">Generating {selectedType.label}…</p>
                <p className="text-muted text-sm mt-1">Analyzing project knowledge base</p>
              </div>
              <div className="dot-pulse"><span /><span /><span /></div>
            </div>
          )}

          {!generating && result && (
            <div className="max-w-3xl mx-auto">
              <div className="bg-surface/90 rounded-2xl border border-border/80 shadow-card p-8">
                <div className="prose-pia prose-md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {!generating && !result && !error && (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="w-14 h-14 rounded-2xl bg-surface/80 border border-border flex items-center justify-center">
                <selectedType.Icon size={24} className="text-muted" strokeWidth={1.5} />
              </div>
              <div className="text-center">
                <h3 className="text-base font-semibold text-ink mb-1">{selectedType.label}</h3>
                <p className="text-muted text-sm max-w-xs mx-auto">{selectedType.desc}</p>
              </div>
              <button
                onClick={generate}
                disabled={!modelConfigured}
                className="flex items-center gap-2 px-6 py-2.5 bg-aurora-600 hover:bg-aurora-700
                           text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
              >
                <FileText size={14} />
                {!modelConfigured ? 'Configure API first' : 'Generate Report'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
