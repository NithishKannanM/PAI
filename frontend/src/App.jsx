import { useState, useEffect, useRef } from 'react'
import {
  Brain, FolderOpen, Settings, ChevronDown,
  CheckCircle, X, MessageSquare, LayoutDashboard, FileText,
} from 'lucide-react'
import piaLogo from './logo.png'

import { AuroraBars }    from './components/AuroraBars'
import Sidebar           from './components/Sidebar'
import ChatArea          from './components/ChatArea'
import APIModal          from './components/APIModal'
import ProjectModal      from './components/ProjectModal'
import MarkdownViewer    from './components/MarkdownViewer'
import Dashboard         from './components/Dashboard'
import Reports           from './components/Reports'
import UploadModal       from './components/UploadModal'
import { api }           from './services/api'

// ── Toast ─────────────────────────────────────────────────────── //
function Toast({ toast, onDismiss }) {
  if (!toast) return null
  const bg = toast.type === 'success' ? 'bg-emerald-600'
           : toast.type === 'error'   ? 'bg-red-600'
           : 'bg-aurora-600'
  return (
    <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3
                     rounded-xl text-white text-sm animate-slide-up shadow-xl shadow-black/50 ${bg}`}>
      {toast.type === 'success' && <CheckCircle size={14} />}
      <span>{toast.message}</span>
      <button onClick={onDismiss} className="ml-2 opacity-60 hover:opacity-100">
        <X size={12} />
      </button>
    </div>
  )
}

// ── Nav tabs ──────────────────────────────────────────────────── //
const PANELS = [
  { id: 'chat',      label: 'Chat',      icon: MessageSquare },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'reports',   label: 'Reports',   icon: FileText },
]

function NavTabs({ active, onChange }) {
  return (
    <div className="shrink-0 flex items-center gap-0.5 px-3 h-9"
         style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(8,8,15,0.7)' }}>
      {PANELS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium
                      transition-all duration-150 cursor-pointer ${
            active === id
              ? 'bg-aurora-600/20 text-aurora-300'
              : 'text-muted/60 hover:text-ink hover:bg-white/[0.04]'
          }`}
        >
          <Icon size={12} strokeWidth={active === id ? 2.5 : 1.75} />
          {label}
        </button>
      ))}
    </div>
  )
}

// ── App ───────────────────────────────────────────────────────── //
export default function App() {
  const [projects,         setProjects]         = useState([])
  const [currentProject,   setCurrentProject]   = useState(null)
  const [projectData,      setProjectData]      = useState(null)
  const [chatHistory,      setChatHistory]      = useState([])
  const [isLoading,        setIsLoading]        = useState(false)
  const [modelConfig,      setModelConfig]      = useState({
    provider: 'anthropic', model: 'claude-3-5-haiku-20241022',
    apiKey: '', ollamaUrl: 'http://localhost:11434',
  })
  const [modelConfigured,  setModelConfigured]  = useState(false)
  const [showAPIModal,     setShowAPIModal]     = useState(false)
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [showUploadModal,  setShowUploadModal]  = useState(false)
  const [activePanel,      setActivePanel]      = useState('chat')
  const [activeView,       setActiveView]       = useState('chat')
  const [viewingFile,      setViewingFile]      = useState(null)
  const [uploading,        setUploading]        = useState(false)
  const [toast,            setToast]            = useState(null)
  const saveTimer = useRef(null)

  useEffect(() => { loadProjects(); checkModelConfig() }, [])

  useEffect(() => {
    if (!currentProject || chatHistory.length === 0) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => saveContext(), 5000)
    return () => clearTimeout(saveTimer.current)
  }, [chatHistory, currentProject])

  function notify(message, type = 'info') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  async function loadProjects() {
    try { setProjects(await api.listProjects()) } catch {}
  }

  async function createProject(name) {
    await api.createProject(name)
    await loadProjects()
    await openProject(name)
    setShowProjectModal(false)
    notify(`Project "${name}" created`, 'success')
  }

  async function openProject(name) {
    try {
      const data = await api.openProject(name)
      setCurrentProject(name)
      setProjectData({
        files:       data.files,
        kbFiles:     data.kb_files,
        mdFiles:     data.md_files,
        skills:      data.skills,
        vectorCount: data.vector_count,
      })
      setChatHistory([])
      setActivePanel('chat')
      setActiveView('chat')
      setShowProjectModal(false)
      notify(`Opened "${name}"`, 'success')
    } catch (e) {
      notify('Failed to open project: ' + (e?.response?.data?.detail || e.message), 'error')
    }
  }

  async function refreshProject() {
    if (!currentProject) return
    try {
      const data = await api.openProject(currentProject)
      setProjectData({
        files:       data.files,
        kbFiles:     data.kb_files,
        mdFiles:     data.md_files,
        skills:      data.skills,
        vectorCount: data.vector_count,
      })
    } catch {}
  }

  function handleProjectDeleted(name) {
    setProjects(ps => ps.filter(p => p.name !== name))
    if (currentProject === name) {
      setCurrentProject(null); setProjectData(null); setChatHistory([])
    }
  }

  async function saveContext() {
    if (!currentProject) return
    try {
      await api.saveContext(currentProject, chatHistory, {
        provider: modelConfig.provider, model: modelConfig.model,
      })
    } catch {}
  }

  async function sendMessage(content) {
    if (!currentProject || !modelConfigured) return
    const next = [...chatHistory, { role: 'user', content }]
    setChatHistory(next)
    setIsLoading(true)
    setActivePanel('chat')
    setActiveView('chat')
    try {
      const payload = next.slice(-10).filter(m => m.role !== 'error')
      const res = await api.chat(currentProject, payload)
      setChatHistory(h => [...h, { role: 'assistant', content: res.response, sources: res.sources }])
    } catch (e) {
      const msg = e?.response?.data?.detail || e.message
      setChatHistory(h => [...h, { role: 'error', content: `Error: ${msg}` }])
    } finally {
      setIsLoading(false)
    }
  }

  function chatFromViewer(prompt) {
    setActivePanel('chat'); setActiveView('chat')
    setTimeout(() => sendMessage(prompt), 100)
  }

  function handleQuickChat(prompt) {
    setActivePanel('chat')
    setTimeout(() => sendMessage(prompt), 100)
  }

  async function uploadFile(file, category) {
    if (!currentProject) return
    setUploading(true)
    try {
      const result = await api.uploadFile(currentProject, file, category)
      notify(`"${result.filename}" indexed — ${result.chunks_indexed} chunks`, 'success')
      if (result.summary) {
        setChatHistory(h => [...h, {
          role: 'assistant',
          content: `**${result.filename}** uploaded and indexed.\n\n${result.summary}`,
          sources: [],
        }])
        setActivePanel('chat')
        setActiveView('chat')
      }
      await refreshProject()
    } catch (e) {
      notify('Upload failed: ' + (e?.response?.data?.detail || e.message), 'error')
    } finally {
      setUploading(false)
    }
  }

  async function deleteFile(cat, filename) {
    if (!currentProject) return
    try {
      await api.deleteFile(currentProject, cat, filename)
      notify(`"${filename}" deleted`, 'info')
      await refreshProject()
    } catch (e) {
      notify('Delete failed: ' + e.message, 'error')
    }
  }

  async function viewMDFile(filePath) {
    if (!currentProject) return
    try {
      const data = await api.readMD(currentProject, filePath)
      setViewingFile({ path: filePath, content: data.content })
      setActiveView('mdfile')
      setActivePanel('chat')
    } catch (e) {
      notify('Could not load file: ' + e.message, 'error')
    }
  }

  async function saveMDFile(filePath, content) {
    await api.writeMD(currentProject, filePath, content)
    setViewingFile(v => v ? { ...v, content } : v)
    notify('File saved', 'success')
    await refreshProject()
  }

  async function checkModelConfig() {
    try {
      const data = await api.currentModel()
      setModelConfigured(data.configured)
      if (data.configured) setModelConfig(c => ({ ...c, provider: data.provider, model: data.model }))
    } catch {}
  }

  function handleModelSaved(cfg) {
    setModelConfig(cfg)
    setModelConfigured(true)
    setShowAPIModal(false)
    notify(`${cfg.provider} · ${cfg.model} configured`, 'success')
  }

  function changePanel(p) {
    setActivePanel(p)
    if (p !== 'chat') setActiveView('chat')
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#000' }}>

      {/* ── Aurora ───────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none">
        <AuroraBars barCount={26} speed={0.35} blur={2} />
      </div>

      {/* ── Header ───────────────────────────────── */}
      <header
        className="shrink-0 flex items-center gap-3 px-4 h-12 relative z-10"
        style={{
          background: 'rgba(5,5,12,0.88)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          backdropFilter: 'blur(16px)',
        }}
      >
        {/* Logo mark */}
        <div className="flex items-center gap-2">
          <img src={piaLogo} alt="PIA" className="w-10 h-10 object-contain" />
          <span className="text-white/20 text-[10px] font-mono">v1</span>
        </div>

        <div className="w-px h-4 bg-white/10 mx-1" />

        {/* Project picker */}
        <button
          onClick={() => setShowProjectModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg
                     hover:bg-white/[0.05] transition-colors group cursor-pointer"
        >
          <FolderOpen size={13} className="text-muted/60 group-hover:text-aurora-400 transition-colors" />
          <span className="text-ink/80 text-xs">{currentProject || 'Open Project'}</span>
          <ChevronDown size={10} className="text-muted/40" />
        </button>

        <div className="flex-1" />

        {modelConfigured && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md"
               style={{ background: 'rgba(255,255,255,0.04)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" />
            <span className="text-muted/60 text-[11px] font-mono truncate max-w-[130px]">
              {modelConfig.model}
            </span>
          </div>
        )}

        <button
          onClick={() => setShowAPIModal(true)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium
                      transition-all cursor-pointer ${
            modelConfigured
              ? 'text-muted/50 hover:text-ink hover:bg-white/[0.05]'
              : 'text-white bg-aurora-600 hover:bg-aurora-700 shadow-md shadow-aurora-900/40'
          }`}
        >
          <Settings size={12} />
          {modelConfigured ? 'API' : 'Setup API'}
        </button>
      </header>

      {/* ── Body ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative z-10">
        <Sidebar
          project={currentProject}
          files={projectData?.files}
          kbFiles={projectData?.kbFiles}
          mdFiles={projectData?.mdFiles}
          skills={projectData?.skills}
          vectorCount={projectData?.vectorCount}
          onFileView={viewMDFile}
          onFileDelete={deleteFile}
          onUpload={uploadFile}
          onUploadModal={() => setShowUploadModal(true)}
          onRefresh={refreshProject}
          uploading={uploading}
        />

        <main
          className="flex-1 flex flex-col overflow-hidden"
          style={{ background: 'rgba(4,4,10,0.82)', backdropFilter: 'blur(12px)' }}
        >
          <NavTabs active={activePanel} onChange={changePanel} />

          {activePanel === 'dashboard' && (
            <Dashboard project={currentProject} projectData={projectData} onQuickChat={handleQuickChat} />
          )}
          {activePanel === 'reports' && (
            <Reports project={currentProject} modelConfigured={modelConfigured} onNotify={notify} />
          )}
          {activePanel === 'chat' && (
            activeView === 'mdfile' && viewingFile ? (
              <MarkdownViewer
                filePath={viewingFile.path}
                content={viewingFile.content}
                onClose={() => setActiveView('chat')}
                onSave={saveMDFile}
                onChat={chatFromViewer}
              />
            ) : (
              <ChatArea
                project={currentProject}
                chatHistory={chatHistory}
                onSend={sendMessage}
                isLoading={isLoading}
                modelConfigured={modelConfigured}
              />
            )
          )}
        </main>
      </div>

      {showAPIModal    && <APIModal currentConfig={modelConfig} onSave={handleModelSaved} onClose={() => setShowAPIModal(false)} />}
      {showProjectModal && <ProjectModal projects={projects} onOpen={openProject} onCreate={createProject} onDelete={handleProjectDeleted} onClose={() => setShowProjectModal(false)} />}
      {showUploadModal  && <UploadModal onUpload={uploadFile} onClose={() => setShowUploadModal(false)} />}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
