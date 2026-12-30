import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const KEY = 'edumanage.session'

export const api = axios.create({ baseURL, timeout: 20000 })

export const tokenStore = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
  },
  set({ access_token, refresh_token }) {
    localStorage.setItem(KEY, JSON.stringify({ access_token, refresh_token }))
  },
  clear() { localStorage.removeItem(KEY) },
  KEY,
}

api.interceptors.request.use((config) => {
  const session = tokenStore.get()
  if (session) config.headers.Authorization = `Bearer ${session.access_token}`
  return config
})

let refreshing = null // shared, so parallel 401s cause only one refresh

function endSession() {
  tokenStore.clear()
  window.dispatchEvent(new Event('auth:expired'))
}

api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  const isSignIn = config?.url === '/auth/login' || config?.url === '/auth/refresh'
  if (response?.status !== 401 || isSignIn) throw error
  if (config.retried) { endSession(); throw error }

  const session = tokenStore.get()
  if (!session) { endSession(); throw error }
  try {
    refreshing ??= api
      .post('/auth/refresh', { refresh_token: session.refresh_token })
      .then(({ data }) => tokenStore.set(data))
      .finally(() => { refreshing = null })
    await refreshing
  } catch (refreshError) {
    // Stay signed in if the network merely dropped.
    if ([401, 403].includes(refreshError.response?.status)) endSession()
    throw refreshError
  }
  config.retried = true
  return api(config)
})

export function errorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error
  if (error.request) return 'Cannot reach the API. Is the Flask server running?'
  return 'Something went wrong.'
}
