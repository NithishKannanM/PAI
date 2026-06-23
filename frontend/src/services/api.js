import axios from 'axios'

const http = axios.create({ baseURL: '/api' })

export const api = {
  // ── Projects ──────────────────────────────────────────────────── //
  listProjects: () =>
    http.get('/project/list').then(r => r.data),

  createProject: (name) =>
    http.post('/project/create', { name }).then(r => r.data),

  openProject: (name) =>
    http.get(`/project/open/${name}`).then(r => r.data),

  deleteProject: (name) =>
    http.delete(`/project/${name}`).then(r => r.data),

  saveContext: (projectName, chatHistory, modelInfo) =>
    http.post('/project/save-context', {
      project_name: projectName,
      chat_history: chatHistory,
      model_info: modelInfo,
    }).then(r => r.data),

  readMD: (projectName, filePath) =>
    http.get(`/project/md/${projectName}/${filePath}`).then(r => r.data),

  writeMD: (projectName, filePath, content) =>
    http.put(`/project/md/${projectName}/${filePath}`, { content }).then(r => r.data),

  // ── Files ─────────────────────────────────────────────────────── //
  listFiles: (projectName) =>
    http.get(`/files/list/${projectName}`).then(r => r.data),

  uploadFile: (projectName, file, category) => {
    const fd = new FormData()
    fd.append('file', file)
    if (category) fd.append('category', category)
    return http.post(`/files/upload/${projectName}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },

  deleteFile: (projectName, category, filename) =>
    http.delete(`/files/delete/${projectName}/${category}/${filename}`).then(r => r.data),

  // ── Chat ──────────────────────────────────────────────────────── //
  chat: (projectName, messages, useRag = true) =>
    http.post('/chat/', {
      project_name: projectName,
      messages,
      use_rag: useRag,
    }).then(r => r.data),

  // ── Models ────────────────────────────────────────────────────── //
  configureModel: (cfg) =>
    http.post('/models/configure', cfg).then(r => r.data),

  currentModel: () =>
    http.get('/models/current').then(r => r.data),

  availableModels: () =>
    http.get('/models/available').then(r => r.data),

  ollamaModels: (url = 'http://localhost:11434') =>
    http.get(`/models/ollama-models?ollama_url=${encodeURIComponent(url)}`).then(r => r.data),

  testModel: () =>
    http.post('/models/test').then(r => r.data),
}
