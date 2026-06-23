import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { X, Edit3, Save, MessageSquare, Loader, FileText } from 'lucide-react'

export default function MarkdownViewer({ filePath, content, onClose, onSave, onChat }) {
  const [editing,  setEditing]  = useState(false)
  const [editText, setEditText] = useState(content)
  const [saving,   setSaving]   = useState(false)

  const filename = filePath?.split('/').pop() || 'file.md'

  async function handleSave() {
    setSaving(true)
    try {
      await onSave(filePath, editText)
      setEditing(false)
    } catch (e) {
      alert('Save failed: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden animate-fade-in">

      {/* Toolbar */}
      <div className="shrink-0 flex items-center gap-3 px-6 py-3
                      bg-abyss/80 backdrop-blur-sm border-b border-border/60">
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <FileText size={14} className="text-muted shrink-0" />
          <span className="font-mono text-sm text-muted truncate">{filePath}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onChat && (
            <button
              onClick={() => onChat(`Tell me about the contents of ${filename}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80
                         text-xs text-muted hover:border-aurora-500/40 hover:text-aurora-300 transition-all"
            >
              <MessageSquare size={12} />
              Ask PIA
            </button>
          )}
          {editing ? (
            <>
              <button
                onClick={() => { setEditing(false); setEditText(content) }}
                className="px-3 py-1.5 text-xs text-muted hover:text-ink transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-700
                           text-white text-xs rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? <Loader size={12} className="animate-spin" /> : <Save size={12} />}
                Save
              </button>
            </>
          ) : (
            <button
              onClick={() => { setEditing(true); setEditText(content) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80
                         text-xs text-muted hover:border-aurora-500/40 hover:text-aurora-300 transition-all"
            >
              <Edit3 size={12} />
              Edit
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-muted hover:text-ink rounded-lg hover:bg-surface/60 transition-all"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {editing ? (
          <textarea
            value={editText}
            onChange={e => setEditText(e.target.value)}
            className="w-full h-full p-8 bg-canvas/50 font-mono text-sm text-ink/90
                       focus:outline-none resize-none border-none"
            placeholder="Write markdown here…"
          />
        ) : (
          <div className="max-w-3xl mx-auto px-8 py-8">
            <div className="prose-pia prose-md">
              {content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content}
                </ReactMarkdown>
              ) : (
                <div className="text-center py-16 text-muted">
                  <FileText size={36} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">This file is empty</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
