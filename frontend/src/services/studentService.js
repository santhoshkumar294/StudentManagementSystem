import { api } from './api.js'

const data = (response) => response.data

export const studentService = {
  list: (params, signal) => api.get('/students', { params, signal }).then(data),
  get: (id, signal) => api.get(`/students/${id}`, { signal }).then((r) => r.data.student),
  create: (student) => api.post('/students', student).then((r) => r.data.student),
  update: (id, student) => api.put(`/students/${id}`, student).then((r) => r.data.student),
  remove: (id) => api.delete(`/students/${id}`).then(data),
  stats: (signal) => api.get('/stats', { signal }).then(data),
}
