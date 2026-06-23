import { useState, useRef } from 'react'
import { X, Upload, Loader, FileText, Cpu, Clipboard, CalendarDays, BarChart2, Lightbulb, FolderOpen, Sparkles } from 'lucide-react'

const CATEGORIES = [
  { id: 'auto',         Icon: Sparkles,    label: 'Auto-detect',    desc: 'PIA classifies by filename' },
  { id: 'papers',       Icon: FileText,    label: 'Research Paper', desc: 'Academic papers, surveys' },
  { id: 'requirements', Icon: Clipboard,   label: 'Requirements',   desc: 'SRS, BRD, specs' },
  { id: 'meetings',     Icon: CalendarDays,label: 'Meeting Notes',  desc: 'Minutes, standups' },
  { id: 'reports',      Icon: BarChart2,   label: 'Report',         desc: 'Progress, status reports' },
  { id: 'design',       Icon: Lightbulb,   label: 'Design Doc',     desc: 'Architecture, wireframes' },
  { id: 'general',      Icon: FolderOpen,  label: 'General',        desc: 'Miscellaneous documents' },
]

export default function UploadModal({ onUpload, onClose }) {
  const [file,      setFile]      = useState(null)
  const [category,  setCategory]  = useState('auto')
  const [dragging,  setDragging]  = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) setFile(f)
  }

  async function handleSubmit() {
    if (!file) return
    setUploading(true)
    try {
      await onUpload(file, category === 'auto' ? null : category)
      onClose()
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-[540px] bg-abyss rounded-2xl shadow-2xl shadow-black/60
                      border border-border/80 overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60">
          <div className="flex items-center gap-2">
            <Upload size={15} className="text-aurora-400" />
            <span className="text-ink font-semibold text-sm">Upload Document</span>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink transition-colors">
            <X size={17} />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Drop zone */}
          <div
            className={`rounded-2xl border-2 border-dashed cursor-pointer transition-all p-7 text-center ${
              dragging
                ? 'border-aurora-500 bg-aurora-600/10'
                : 'border-border/80 hover:border-aurora-500/40 hover:bg-surface/40'
            }`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => !file && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.txt,.md,.docx,.pptx,.rst,.csv"
              onChange={e => { if (e.target.files[0]) setFile(e.target.files[0]) }}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-aurora-600/20 border border-aurora-500/30
                                flex items-center justify-center shrink-0">
                  <FileText size={18} className="text-aurora-400" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <p className="font-medium text-ink text-sm truncate">{file.name}</p>
                  <p className="text-xs text-muted mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); setFile(null) }}
                  className="text-muted hover:text-red-400 transition-colors shrink-0 p-1"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div>
                <Upload size={24} className="text-muted/40 mx-auto mb-2.5" />
                <p className="text-ink/80 text-sm font-medium">Drop file here or click to browse</p>
                <p className="text-muted text-xs mt-1">PDF · DOCX · PPTX · TXT · MD · RST · CSV</p>
              </div>
            )}
          </div>

          {/* Category grid */}
          <div>
            <label className="text-xs font-semibold text-muted uppercase tracking-widest mb-3 block">
              Document Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                    category === cat.id
                      ? 'border-aurora-500/60 bg-aurora-600/15 shadow-sm'
                      : 'border-border/80 hover:border-border hover:bg-surface/50'
                  }`}
                >
                  <cat.Icon
                    size={15}
                    className={`mt-0.5 shrink-0 ${category === cat.id ? 'text-aurora-400' : 'text-muted'}`}
                    strokeWidth={1.75}
                  />
                  <div>
                    <p className="text-sm font-medium text-ink">{cat.label}</p>
                    <p className="text-xs text-muted mt-0.5">{cat.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!file || uploading}
            className="w-full py-3 bg-aurora-600 hover:bg-aurora-700 text-white rounded-xl
                       font-medium text-sm transition-colors disabled:opacity-40
                       flex items-center justify-center gap-2"
          >
            {uploading
              ? <><Loader size={14} className="animate-spin" /> Processing &amp; Indexing…</>
              : <><Upload size={14} /> Upload &amp; Index Document</>}
          </button>
        </div>
      </div>
    </div>
  )
}
