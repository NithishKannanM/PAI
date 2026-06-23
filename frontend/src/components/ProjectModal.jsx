import { useState } from 'react'
import { X, FolderOpen, Plus, Loader, FileText, Trash2 } from 'lucide-react'
import { api } from '../services/api'

function fmtDate(ts) {
  return new Date(ts * 1000).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function ProjectModal({ projects, onOpen, onCreate, onDelete, onClose }) {
  const [tab,      setTab]      = useState(projects.length > 0 ? 'open' : 'new')
  const [name,     setName]     = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [deleting, setDeleting] = useState(null)

  async function handleCreate(e) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')
    try {
      await onCreate(name.trim())
    } catch (err) {
      setError(err?.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(projectName) {
    if (!confirm(`Delete project "${projectName}"? This cannot be undone.`)) return
    setDeleting(projectName)
    try {
      await api.deleteProject(projectName)
      onDelete(projectName)
    } catch (e) {
      alert('Delete failed: ' + e.message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-[520px] max-h-[85vh] bg-abyss rounded-2xl shadow-2xl shadow-black/60
                      border border-border/80 flex flex-col overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 shrink-0">
          <div className="flex items-center gap-2">
            <FolderOpen size={16} className="text-aurora-400" />
            <span className="text-ink font-semibold text-sm tracking-wide">Projects</span>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border/60 shrink-0 px-6">
          {[
            { id: 'open', label: 'Open Project' },
            { id: 'new',  label: 'New Project'  },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3 px-2 mr-6 text-sm font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-aurora-500 text-aurora-300'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Open existing */}
          {tab === 'open' && (
            <div className="space-y-2">
              {projects.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 rounded-xl bg-surface border border-border flex items-center justify-center mx-auto mb-3">
                    <FolderOpen size={20} className="text-muted" />
                  </div>
                  <p className="text-muted text-sm">No projects yet</p>
                  <button
                    onClick={() => setTab('new')}
                    className="mt-3 text-aurora-400 text-sm hover:text-aurora-300 transition-colors"
                  >
                    Create your first project →
                  </button>
                </div>
              ) : projects.map(p => (
                <div
                  key={p.name}
                  className="group flex items-center justify-between px-4 py-3 rounded-xl
                             border border-border/80 hover:border-aurora-500/40 hover:bg-surface/60
                             cursor-pointer transition-all"
                  onClick={() => onOpen(p.name)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-aurora-600/15 border border-aurora-500/20
                                    flex items-center justify-center shrink-0">
                      <FileText size={16} className="text-aurora-400" />
                    </div>
                    <div>
                      <div className="font-medium text-ink text-sm">{p.name}</div>
                      <div className="text-xs text-muted">
                        {p.doc_count} doc{p.doc_count !== 1 ? 's' : ''} · {fmtDate(p.created)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(p.name) }}
                      disabled={deleting === p.name}
                      className="p-1.5 text-muted hover:text-red-400 rounded transition-colors"
                    >
                      {deleting === p.name
                        ? <Loader size={13} className="animate-spin" />
                        : <Trash2 size={13} />}
                    </button>
                    <FolderOpen size={14} className="text-aurora-400" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create new */}
          {tab === 'new' && (
            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="text-xs font-medium text-muted uppercase tracking-wider mb-2 block">
                  Project Name
                </label>
                <input
                  autoFocus
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="my_research_project"
                  className="w-full px-4 py-3 border border-border rounded-xl text-sm
                             bg-surface text-ink placeholder-muted/40
                             focus:outline-none focus:border-aurora-500 focus:ring-2 focus:ring-aurora-500/20
                             font-mono"
                />
                <p className="text-xs text-muted mt-1.5">
                  Spaces become underscores. Stored in <code className="text-aurora-400">~/.pia/projects/</code>
                </p>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-900/20 border border-red-500/30 rounded-xl text-red-400 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!name.trim() || loading}
                className="w-full py-3 bg-aurora-600 hover:bg-aurora-700 text-white rounded-xl
                           font-medium text-sm transition-colors disabled:opacity-40
                           flex items-center justify-center gap-2"
              >
                {loading
                  ? <><Loader size={14} className="animate-spin" /> Creating…</>
                  : <><Plus size={14} /> Create Project</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
