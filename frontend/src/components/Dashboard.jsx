import {
  FileText, BookOpen, Zap, Brain,
  Scale, ListChecks, AlertTriangle, CalendarDays,
  Lightbulb, Compass, BarChart2, FileSearch,
  MessageSquare, ClipboardList, Server,
} from 'lucide-react'

const CATEGORY_META = [
  { key: 'papers',       label: 'Research Papers', Icon: FileText,      bar: 'bg-aurora-500' },
  { key: 'requirements', label: 'Requirements',    Icon: ClipboardList, bar: 'bg-violet-500' },
  { key: 'meetings',     label: 'Meeting Notes',   Icon: CalendarDays,  bar: 'bg-emerald-500' },
  { key: 'reports',      label: 'Reports',         Icon: BarChart2,     bar: 'bg-amber-500' },
  { key: 'design',       label: 'Design Docs',     Icon: Lightbulb,     bar: 'bg-aurora-400' },
  { key: 'general',      label: 'General',         Icon: FileSearch,    bar: 'bg-muted' },
]

const KB_META = [
  { name: 'project_summary.md',   label: 'Project Summary',   Icon: Compass },
  { name: 'decisions.md',         label: 'Decisions',         Icon: Scale },
  { name: 'requirements.md',      label: 'Requirements',      Icon: ClipboardList },
  { name: 'tasks.md',             label: 'Tasks',             Icon: ListChecks },
  { name: 'risks.md',             label: 'Risks',             Icon: AlertTriangle },
  { name: 'meetings.md',          label: 'Meetings',          Icon: CalendarDays },
  { name: 'research_insights.md', label: 'Research Insights', Icon: Lightbulb },
]

const QUICK = [
  { label: 'Summarize all documents',        Icon: FileText },
  { label: 'What decisions have been made?', Icon: Scale },
  { label: 'List all pending tasks',         Icon: ListChecks },
  { label: 'What are the key risks?',        Icon: AlertTriangle },
  { label: 'What datasets are being used?',  Icon: Server },
  { label: 'Summarize the research papers',  Icon: BookOpen },
]

function StatCard({ Icon, label, value, accent, bg, sub }) {
  return (
    <div className="stat-card group">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-sans text-[11px] text-muted uppercase tracking-widest font-semibold mb-1.5">
            {label}
          </p>
          <p className={`font-heading text-3xl font-bold ${accent}`}>
            {value ?? '—'}
          </p>
          {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}
                         transition-transform duration-150 group-hover:scale-110`}>
          <Icon size={18} strokeWidth={1.75} />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard({ project, projectData, onQuickChat }) {
  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-canvas/50">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center mx-auto mb-4">
            <Brain size={28} className="text-aurora-500" />
          </div>
          <h3 className="font-heading text-lg font-semibold text-ink">No Project Open</h3>
          <p className="text-muted text-sm mt-1.5">Open or create a project to view the dashboard.</p>
        </div>
      </div>
    )
  }

  const files       = projectData?.files || {}
  const kbFiles     = projectData?.kbFiles || []
  const vectorCount = projectData?.vectorCount || 0
  const totalDocs   = Object.values(files).reduce((s, arr) => s + arr.length, 0)
  const kbMap       = Object.fromEntries(kbFiles.map(f => [f.name, f]))
  const kbHealthy   = kbFiles.filter(f => f.size > 100).length

  return (
    <div className="flex-1 overflow-y-auto px-8 py-7 animate-fade-in">

      {/* Page title */}
      <div className="mb-7">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-aurora-500 to-aurora-700
                          flex items-center justify-center shadow-md shadow-aurora-900/40">
            <Brain size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-ink leading-tight">{project}</h1>
            <p className="text-muted text-xs mt-0.5">Project Intelligence Dashboard</p>
          </div>
        </div>
      </div>

      {/* ── Stat cards ──────────────────────────── */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        <StatCard
          Icon={FileText} label="Total Documents" value={totalDocs}
          accent="text-aurora-400" bg="bg-aurora-600/20 text-aurora-400"
          sub={`${vectorCount} semantic chunks`}
        />
        <StatCard
          Icon={BookOpen} label="Research Papers" value={(files.papers||[]).length}
          accent="text-violet-400" bg="bg-violet-600/20 text-violet-400"
        />
        <StatCard
          Icon={CalendarDays} label="Meeting Notes" value={(files.meetings||[]).length}
          accent="text-emerald-400" bg="bg-emerald-600/20 text-emerald-400"
        />
        <StatCard
          Icon={Zap} label="Vector Chunks" value={vectorCount}
          accent="text-amber-400" bg="bg-amber-600/20 text-amber-400"
          sub="RAG index size"
        />
      </div>

      <div className="grid grid-cols-2 gap-6 mb-7">

        {/* Document breakdown */}
        <div className="pia-card p-5">
          <h3 className="font-heading text-sm font-semibold text-ink mb-4 flex items-center gap-2">
            <FileText size={14} className="text-aurora-500" />
            Documents by Category
          </h3>
          <div className="space-y-3.5">
            {CATEGORY_META.map(({ key, label, Icon: CatIcon, bar }) => {
              const count = (files[key] || []).length
              const pct   = totalDocs > 0 ? (count / totalDocs) * 100 : 0
              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <CatIcon size={13} className="text-muted" strokeWidth={1.75} />
                      <span className="text-sm text-ink/80">{label}</span>
                    </div>
                    <span className="text-xs font-semibold text-muted tabular-nums w-4 text-right">
                      {count}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-bar-fill ${bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* KB health */}
        <div className="pia-card p-5">
          <h3 className="font-heading text-sm font-semibold text-ink mb-1 flex items-center gap-2">
            <BookOpen size={14} className="text-aurora-500" />
            Knowledge Base Health
          </h3>
          <p className="text-xs text-muted mb-4">
            {kbHealthy} / {KB_META.length} files populated
          </p>

          <div className="progress-bar mb-4">
            <div
              className="progress-bar-fill bg-aurora-500"
              style={{ width: `${(kbHealthy / KB_META.length) * 100}%` }}
            />
          </div>

          <div className="space-y-1.5">
            {KB_META.map(({ name, label, Icon: KbIcon }) => {
              const entry      = kbMap[name]
              const size       = entry?.size || 0
              const hasContent = size > 100
              return (
                <div
                  key={name}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl
                    transition-colors duration-150 ${
                    hasContent
                      ? 'bg-emerald-900/20 hover:bg-emerald-900/30'
                      : 'bg-surface/50 opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <KbIcon size={13}
                      className={hasContent ? 'text-emerald-400' : 'text-muted'}
                      strokeWidth={1.75}
                    />
                    <span className="text-sm text-ink/80">{label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasContent
                      ? <span className="text-xs text-emerald-400 font-mono">{(size/1024).toFixed(1)}KB</span>
                      : <span className="text-xs text-muted">empty</span>}
                    <div className={`w-2 h-2 rounded-full ${hasContent ? 'bg-emerald-500' : 'bg-border'}`} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quick ask */}
      <div className="pia-card p-5">
        <h3 className="font-heading text-sm font-semibold text-ink mb-1 flex items-center gap-2">
          <MessageSquare size={14} className="text-aurora-500" />
          Quick Ask
          <span className="text-xs text-muted font-normal ml-1">— asks in Chat</span>
        </h3>
        <p className="text-xs text-muted mb-4">Common questions to get you started</p>
        <div className="grid grid-cols-3 gap-3">
          {QUICK.map(({ label, Icon: QIcon }) => (
            <button
              key={label}
              onClick={() => onQuickChat?.(label)}
              className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-border/80
                         hover:border-aurora-500/50 hover:bg-aurora-600/10 text-sm text-muted
                         hover:text-ink transition-all duration-150 text-left
                         cursor-pointer group active:scale-[0.98]"
            >
              <QIcon
                size={15}
                className="shrink-0 text-muted group-hover:text-aurora-400 transition-colors duration-150"
                strokeWidth={1.75}
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
