import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 60000,
})

export const documentsApi = {
  upload: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/api/documents/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  list: () => api.get('/api/documents'),
  remove: (id) => api.delete(`/api/documents/${id}`),
}

export const voiceToneApi = {
  get: () => api.get('/api/voice-tone'),
  save: (content) => api.post('/api/voice-tone', { content }),
}

export const statsApi = {
  get: () => api.get('/api/stats'),
}

export const chatApi = {
  send: (message, sessionId = 'web-session') =>
    api.post('/api/chat', { message, session_id: sessionId }),
}

export default api
