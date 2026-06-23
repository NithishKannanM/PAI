import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  ChevronRight,
  FileText, BookOpen, FileCode, Wrench,
  Upload, Trash2, Loader, RefreshCw, FolderOpen, Folder,
  ClipboardList, CalendarDays, BarChart2, Lightbulb,
  Compass, Scale, ListChecks, AlertTriangle, Pin,
  File as FileGeneric,
} from 'lucide-react'

// ── Icon maps ─────────────────────────────────────────────────── //
const CAT_ICONS = {
  papers:       FileText,
  requirements: ClipboardList,
  meetings:     CalendarDays,
  reports:      BarChart2,
  design:       Lightbulb,
  general:      FolderOpen,
}

const KB_ICONS = {
  'project_summary.md':   Compass,
  'decisions.md':         Scale,
  'requirements.md':      ClipboardList,
  'tasks.md':             ListChecks,
  'risks.md':             AlertTriangle,
  'meetings.md':          CalendarDays,
  'research_insights.md': Lightbulb,
}

function fmt(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes}B`
  return `${(bytes / 1024).toFixed(1)}KB`
}

// ── Global sliding highlight ──────────────────────────────────── //
function SlidingHighlight({ bounds }) {
  return (
    <AnimatePresence>
      {bounds && (
        <motion.div
          className="absolute left-1 right-1 rounded-md bg-white/[0.06] pointer-events-none z-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, top: bounds.top, height: bounds.height }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 600, damping: 42 }}
        />
      )}
    </AnimatePresence>
  )
}

// ── Collapsible folder row ────────────────────────────────────── //
function FolderRow({ label, icon: Icon, count, open, onClick, onMouseEnter }) {
  return (
    <button
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className="relative z-10 w-full flex items-center gap-1.5 px-2 py-1.5
                 text-left select-none group"
    >
      <motion.span
        animate={{ rotate: open ? 90 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="inline-flex shrink-0 text-muted/50"
      >
        <ChevronRight size={11} />
      </motion.span>
      {open
        ? <FolderOpen size={14} className="shrink-0 text-aurora-400/80" />
        : <Folder    size={14} className="shrink-0 text-muted/60" />
      }
      <span className="flex-1 text-xs font-medium text-muted group-hover:text-ink transition-colors">
        {label}
      </span>
      {count != null && count > 0 && (
        <span className="text-[10px] font-mono text-muted/50 tabular-nums">{count}</span>
      )}
    </button>
  )
}

// ── Single file row ───────────────────────────────────────────── //
function FileRow({ label, Icon, meta, depth = 1, onClick, onMouseEnter, pinned, onPin, showPin }) {
  return (
    <div
      className="relative z-10 flex items-center group"
      style={{ paddingLeft: depth * 16 + 4 }}
    >
      <button
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        className="flex-1 flex items-center gap-1.5 py-1.5 pr-2 text-left min-w-0"
      >
        <Icon size={13} className="shrink-0 text-muted/50" />
        <span className="truncate text-xs text-muted/90 group-hover:text-ink transition-colors">
          {label}
        </span>
        {meta && (
          <span className="ml-auto shrink-0 text-[10px] text-muted/35 font-mono tabular-nums pl-2">
            {meta}
          </span>
        )}
      </button>

      {showPin && (
        <button
          onClick={e => { e.stopPropagation(); onPin() }}
          className={`shrink-0 mr-1.5 p-0.5 rounded transition-all duration-150 ${
            pinned
              ? 'text-aurora-400 opacity-100'
              : 'text-muted/30 opacity-0 group-hover:opacity-100 hover:text-aurora-400'
          }`}
          title={pinned ? 'Unpin' : 'Pin'}
        >
          <Pin
            size={11}
            style={{ transform: pinned ? 'rotate(-45deg)' : 'none', transition: 'transform 0.18s' }}
          />
        </button>
      )}
    </div>
  )
}

// ── Tree connector line wrapper ───────────────────────────────── //
function TreeBranch({ children, depth = 0 }) {
  return (
    <div
      className="relative"
      style={{ marginLeft: depth * 16 + 12 }}
    >
      <div
        className="absolute top-0 bottom-0 w-px bg-border/40"
        style={{ left: 0 }}
      />
      <div className="ml-3">{children}</div>
    </div>
  )
}

// ── Main Sidebar ──────────────────────────────────────────────── //
export default function Sidebar({
  project, files, kbFiles, mdFiles, skills, vectorCount,
  onFileView, onFileDelete, onUpload, onUploadModal, onRefresh, uploading,
}) {
  const fileInputRef = useRef(null)
  const scrollRef    = useRef(null)
  const [deletingFile, setDeletingFile] = useState(null)
  const [dragOver,     setDragOver]     = useState(false)
  const [pinnedKB,     setPinnedKB]     = useState(new Set())
  const [highlight,    setHighlight]    = useState(null)

  // Folder open/closed state
  const [openDocs, setOpenDocs] = useState(true)
  const [openKB,   setOpenKB]   = useState(true)
  const [openMD,   setOpenMD]   = useState(false)
  const [openSkills, setOpenSkills] = useState(false)

  const totalDocs = files
    ? Object.values(files).reduce((s, arr) => s + arr.length, 0)
    : 0

  // ── Highlight tracking ─────────────────────────────────────── //
  const track = useCallback(e => {
    const container = scrollRef.current
    if (!container) return
    const cr = container.getBoundingClientRect()
    const er = e.currentTarget.getBoundingClientRect()
    setHighlight({
      top:    er.top    - cr.top + container.scrollTop,
      height: er.height,
    })
  }, [])

  const clearHighlight = useCallback(() => setHighlight(null), [])

  // ── Pin toggle ─────────────────────────────────────────────── //
  function togglePin(name) {
    setPinnedKB(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  // ── File delete ────────────────────────────────────────────── //
  async function handleDelete(cat, filename, e) {
    e.stopPropagation()
    if (!confirm(`Delete "${filename}"?`)) return
    setDeletingFile(filename)
    try { await onFileDelete(cat, filename) }
    finally { setDeletingFile(null) }
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) onUpload(f)
  }

  // ─── Empty state ─────────────────────────────────────────────
  if (!project) {
    return (
      <aside className="w-56 shrink-0 border-r border-white/[0.06] flex flex-col
                        items-center justify-center gap-3 text-center px-6"
             style={{ background: 'rgba(8,8,15,0.92)' }}>
        <p className="text-muted/60 text-xs leading-relaxed">
          Open or create a project to begin
        </p>
      </aside>
    )
  }

  const pinnedList   = (kbFiles || []).filter(f => pinnedKB.has(f.name))
  const unpinnedList = (kbFiles || []).filter(f => !pinnedKB.has(f.name))

  return (
    <aside
      className="w-56 shrink-0 border-r border-white/[0.06] flex flex-col overflow-hidden"
      style={{ background: 'rgba(8,8,15,0.92)' }}
    >
      {/* ── Project badge ──────────────────────────── */}
      <div className="px-3 py-2.5 border-b border-white/[0.05] shrink-0">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
             style={{ background: 'rgba(255,255,255,0.04)' }}>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow shrink-0" />
          <span className="text-ink/90 text-xs font-semibold truncate flex-1">{project}</span>
          {vectorCount > 0 && (
            <span className="text-[10px] font-mono text-muted/50 tabular-nums">{vectorCount}v</span>
          )}
        </div>
      </div>

      {/* ── File tree ──────────────────────────────── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto sidebar-scroll py-1 relative"
        onMouseLeave={clearHighlight}
      >
        <SlidingHighlight bounds={highlight} />

        {/* DOCUMENTS */}
        <div className="px-1">
          <FolderRow
            label="Documents" icon={FileText}
            count={totalDocs} open={openDocs}
            onClick={() => setOpenDocs(o => !o)}
            onMouseEnter={track}
          />

          <AnimatePresence initial={false}>
            {openDocs && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                style={{ overflow: 'hidden' }}
              >
                {Object.entries(files || {}).map(([cat, catFiles]) => {
                  if (!catFiles.length) return null
                  const CatIcon = CAT_ICONS[cat] || FolderOpen
                  return (
                    <TreeBranch key={cat}>
                      <div className="relative z-10 flex items-center gap-1.5 py-1 text-left">
                        <CatIcon size={11} className="shrink-0 text-muted/40" />
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted/40">
                          {cat}
                        </span>
                        <span className="ml-auto text-[10px] text-muted/25 tabular-nums font-mono">
                          {catFiles.length}
                        </span>
                      </div>
                      {catFiles.map(f => (
                        <div key={f.name} className="group flex items-center relative z-10">
                          <FileRow
                            label={f.name}
                            Icon={FileGeneric}
                            meta={fmt(f.size)}
                            depth={0}
                            onClick={() => {}}
                            onMouseEnter={track}
                          />
                          <button
                            onClick={e => handleDelete(cat, f.name, e)}
                            disabled={deletingFile === f.name}
                            className="shrink-0 mr-2 p-0.5 rounded opacity-0 group-hover:opacity-100
                                       text-muted/40 hover:text-red-400 transition-all duration-150"
                          >
                            {deletingFile === f.name
                              ? <Loader size={10} className="animate-spin" />
                              : <Trash2 size={10} />}
                          </button>
                        </div>
                      ))}
                    </TreeBranch>
                  )
                })}
                {totalDocs === 0 && (
                  <p className="px-4 py-2 text-muted/30 text-[11px] italic">No documents yet</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-3 my-0.5 border-t border-white/[0.04]" />

        {/* KNOWLEDGE BASE */}
        <div className="px-1">
          <FolderRow
            label="Knowledge Base" icon={BookOpen}
            count={kbFiles?.length} open={openKB}
            onClick={() => setOpenKB(o => !o)}
            onMouseEnter={track}
          />

          <AnimatePresence initial={false}>
            {openKB && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                style={{ overflow: 'hidden' }}
              >
                {/* Pinned section */}
                <AnimatePresence mode="popLayout">
                  {pinnedList.map(f => {
                    const Icon = KB_ICONS[f.name] || FileGeneric
                    return (
                      <motion.div
                        key={`pin-${f.name}`}
                        layout
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                        className="px-1"
                        style={{ background: 'rgba(255,45,120,0.06)' }}
                      >
                        <FileRow
                          label={f.name.replace('.md', '')}
                          Icon={Icon}
                          depth={1}
                          onClick={() => onFileView(f.path)}
                          onMouseEnter={track}
                          pinned
                          showPin
                          onPin={() => togglePin(f.name)}
                        />
                      </motion.div>
                    )
                  })}
                </AnimatePresence>

                {/* Separator after pinned items */}
                {pinnedList.length > 0 && (
                  <div className="mx-4 my-0.5 border-t border-aurora-500/10" />
                )}

                {/* All KB files */}
                <TreeBranch>
                  {unpinnedList.map(f => {
                    const Icon = KB_ICONS[f.name] || FileGeneric
                    return (
                      <FileRow
                        key={f.name}
                        label={f.name.replace('.md', '')}
                        Icon={Icon}
                        meta={fmt(f.size)}
                        depth={0}
                        onClick={() => onFileView(f.path)}
                        onMouseEnter={track}
                        pinned={false}
                        showPin
                        onPin={() => togglePin(f.name)}
                      />
                    )
                  })}
                </TreeBranch>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-3 my-0.5 border-t border-white/[0.04]" />

        {/* MD FILES */}
        <div className="px-1">
          <FolderRow
            label="MD Files" icon={FileCode}
            count={mdFiles?.length} open={openMD}
            onClick={() => setOpenMD(o => !o)}
            onMouseEnter={track}
          />

          <AnimatePresence initial={false}>
            {openMD && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                style={{ overflow: 'hidden' }}
              >
                <TreeBranch>
                  {(mdFiles || []).map(f => (
                    <FileRow
                      key={f.path}
                      label={f.name}
                      Icon={FileCode}
                      meta={fmt(f.size)}
                      depth={0}
                      onClick={() => onFileView(f.path)}
                      onMouseEnter={track}
                    />
                  ))}
                  {(!mdFiles || !mdFiles.length) && (
                    <p className="py-1.5 text-muted/30 text-[11px] italic">No .md files</p>
                  )}
                </TreeBranch>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-3 my-0.5 border-t border-white/[0.04]" />

        {/* SKILLS */}
        <div className="px-1">
          <FolderRow
            label="Skills" icon={Wrench}
            count={skills?.length} open={openSkills}
            onClick={() => setOpenSkills(o => !o)}
            onMouseEnter={track}
          />

          <AnimatePresence initial={false}>
            {openSkills && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                style={{ overflow: 'hidden' }}
              >
                <TreeBranch>
                  {(skills || []).map(s => (
                    <FileRow
                      key={s.name}
                      label={s.name}
                      Icon={FileGeneric}
                      depth={0}
                      onClick={() => onFileView(s.path)}
                      onMouseEnter={track}
                    />
                  ))}
                  {(!skills || !skills.length) && (
                    <p className="py-1.5 text-muted/30 text-[11px] italic">
                      Add .md to <code className="text-aurora-500/60">skills/</code>
                    </p>
                  )}
                </TreeBranch>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Upload zone ────────────────────────────── */}
      <div className="px-2 py-2.5 border-t border-white/[0.05] shrink-0 space-y-1">
        <div
          className={`rounded-lg border border-dashed transition-all cursor-pointer ${
            dragOver
              ? 'border-aurora-500/60 bg-aurora-500/8'
              : 'border-white/10 hover:border-aurora-500/30 hover:bg-white/[0.02]'
          }`}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.txt,.md,.docx,.pptx,.rst,.csv"
            onChange={e => { if (e.target.files[0]) onUpload(e.target.files[0]) }}
          />
          <div className="py-2.5 flex items-center justify-center gap-2">
            {uploading
              ? <Loader size={13} className="text-aurora-400 animate-spin" />
              : <Upload size={13} className="text-muted/40" />}
            <span className="text-muted/40 text-[11px]">
              {uploading ? 'Processing…' : 'Drop or click to upload'}
            </span>
          </div>
        </div>

        <div className="flex gap-1">
          {onUploadModal && (
            <button
              onClick={onUploadModal}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md
                         text-[11px] text-muted/40 hover:text-aurora-400
                         hover:bg-white/[0.03] transition-all duration-150"
            >
              <Upload size={10} />
              Category
            </button>
          )}
          <button
            onClick={onRefresh}
            className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md
                       text-[11px] text-muted/40 hover:text-ink
                       hover:bg-white/[0.03] transition-all duration-150"
          >
            <RefreshCw size={10} />
            Refresh
          </button>
        </div>
      </div>
    </aside>
  )
}
