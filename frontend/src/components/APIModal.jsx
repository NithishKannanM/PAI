import { useState, useEffect } from 'react'
import { X, Key, Cpu, TestTube, CheckCircle, XCircle, Loader } from 'lucide-react'
import { api } from '../services/api'

const PROVIDERS = [
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'openai',    label: 'OpenAI'    },
  { id: 'ollama',    label: 'Ollama'    },
]

const ANTHROPIC_MODELS = [
  'claude-3-5-sonnet-20241022',
  'claude-3-5-haiku-20241022',
  'claude-3-opus-20240229',
]
const OPENAI_MODELS = ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo']

export default function APIModal({ currentConfig, onSave, onClose }) {
  const [provider,      setProvider]      = useState(currentConfig?.provider || 'anthropic')
  const [apiKey,        setApiKey]        = useState(currentConfig?.apiKey || '')
  const [model,         setModel]         = useState(currentConfig?.model || ANTHROPIC_MODELS[0])
  const [ollamaUrl,     setOllamaUrl]     = useState(currentConfig?.ollamaUrl || 'http://localhost:11434')
  const [ollamaModels,  setOllamaModels]  = useState([])
  const [loadingOllama, setLoadingOllama] = useState(false)
  const [testState,     setTestState]     = useState(null)
  const [testMsg,       setTestMsg]       = useState('')
  const [saving,        setSaving]        = useState(false)

  useEffect(() => {
    if (provider === 'anthropic') setModel(ANTHROPIC_MODELS[0])
    else if (provider === 'openai') setModel(OPENAI_MODELS[0])
    else setModel('')
  }, [provider])

  async function fetchOllamaModels() {
    setLoadingOllama(true)
    try {
      const data = await api.ollamaModels(ollamaUrl)
      setOllamaModels(data.models || [])
      if (data.models?.length > 0 && !model) setModel(data.models[0])
    } catch {
      setOllamaModels([])
    } finally {
      setLoadingOllama(false)
    }
  }

  async function handleTest() {
    setTestState('loading')
    setTestMsg('')
    try {
      await api.configureModel({ provider, model, api_key: apiKey, ollama_url: ollamaUrl })
      const res = await api.testModel()
      if (res.status === 'ok') {
        setTestState('ok')
        setTestMsg(`Connected — Response: "${res.response}"`)
      } else {
        setTestState('error')
        setTestMsg(res.error || 'Connection failed')
      }
    } catch (e) {
      setTestState('error')
      setTestMsg(e?.response?.data?.detail || e.message)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      await api.configureModel({ provider, model, api_key: apiKey, ollama_url: ollamaUrl })
      onSave({ provider, model, apiKey, ollamaUrl })
    } catch (e) {
      alert('Save failed: ' + (e?.response?.data?.detail || e.message))
    } finally {
      setSaving(false)
    }
  }

  const modelList = provider === 'anthropic' ? ANTHROPIC_MODELS
    : provider === 'openai' ? OPENAI_MODELS
    : ollamaModels

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-[480px] bg-abyss rounded-2xl shadow-2xl shadow-black/60
                      border border-border/80 overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60">
          <div className="flex items-center gap-2">
            <Key size={16} className="text-aurora-400" />
            <span className="text-ink font-semibold text-sm tracking-wide">API Settings</span>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Provider tabs */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wider mb-2 block">
              Provider
            </label>
            <div className="flex gap-2">
              {PROVIDERS.map(p => (
                <button
                  key={p.id}
                  onClick={() => setProvider(p.id)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all ${
                    provider === p.id
                      ? 'bg-aurora-600 text-white border-aurora-600'
                      : 'bg-surface text-muted border-border hover:border-aurora-500/40 hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* API Key */}
          {provider !== 'ollama' && (
            <div>
              <label className="text-xs font-medium text-muted uppercase tracking-wider mb-2 block">
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder={provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'}
                className="w-full px-3 py-2.5 border border-border rounded-lg text-sm font-mono
                           bg-surface text-ink placeholder-muted/40
                           focus:outline-none focus:border-aurora-500 focus:ring-2 focus:ring-aurora-500/20"
              />
            </div>
          )}

          {/* Ollama URL */}
          {provider === 'ollama' && (
            <div>
              <label className="text-xs font-medium text-muted uppercase tracking-wider mb-2 block">
                Ollama URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ollamaUrl}
                  onChange={e => setOllamaUrl(e.target.value)}
                  className="flex-1 px-3 py-2.5 border border-border rounded-lg text-sm font-mono
                             bg-surface text-ink
                             focus:outline-none focus:border-aurora-500 focus:ring-2 focus:ring-aurora-500/20"
                />
                <button
                  onClick={fetchOllamaModels}
                  disabled={loadingOllama}
                  className="px-3 py-2.5 bg-surface hover:bg-border rounded-lg text-sm text-muted
                             hover:text-ink transition-colors flex items-center gap-1 disabled:opacity-50
                             border border-border"
                >
                  <Cpu size={14} />
                  {loadingOllama ? 'Loading…' : 'Fetch'}
                </button>
              </div>
              {ollamaModels.length === 0 && (
                <p className="text-xs text-muted/70 mt-1">Click Fetch to load local models</p>
              )}
            </div>
          )}

          {/* Model picker */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wider mb-2 block">
              Model
            </label>
            {provider === 'ollama' && ollamaModels.length === 0 ? (
              <input
                type="text"
                value={model}
                onChange={e => setModel(e.target.value)}
                placeholder="e.g. llama3.2, qwen2.5, deepseek-r1"
                className="w-full px-3 py-2.5 border border-border rounded-lg text-sm font-mono
                           bg-surface text-ink placeholder-muted/40
                           focus:outline-none focus:border-aurora-500 focus:ring-2 focus:ring-aurora-500/20"
              />
            ) : (
              <select
                value={model}
                onChange={e => setModel(e.target.value)}
                className="w-full px-3 py-2.5 border border-border rounded-lg text-sm
                           focus:outline-none focus:border-aurora-500 bg-surface text-ink"
              >
                {modelList.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            )}
          </div>

          {/* Test result */}
          {testState && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
              testState === 'ok'      ? 'bg-emerald-900/20 text-emerald-400 border border-emerald-500/30' :
              testState === 'error'   ? 'bg-red-900/20 text-red-400 border border-red-500/30' :
              'bg-violet-900/20 text-violet-400 border border-violet-500/30'
            }`}>
              {testState === 'loading' && <Loader size={14} className="animate-spin" />}
              {testState === 'ok'      && <CheckCircle size={14} />}
              {testState === 'error'   && <XCircle size={14} />}
              <span className="font-mono text-xs">{testState === 'loading' ? 'Testing connection…' : testMsg}</span>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleTest}
              disabled={testState === 'loading'}
              className="flex items-center gap-2 px-4 py-2.5 border border-border/80 rounded-lg text-sm
                         text-muted hover:border-aurora-500/40 hover:text-ink transition-all
                         disabled:opacity-50"
            >
              <TestTube size={14} />
              Test
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 bg-aurora-600 hover:bg-aurora-700 text-white rounded-lg
                         text-sm font-medium transition-colors disabled:opacity-50 flex items-center
                         justify-center gap-2"
            >
              {saving && <Loader size={14} className="animate-spin" />}
              Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
