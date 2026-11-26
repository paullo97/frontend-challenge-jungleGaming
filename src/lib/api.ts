import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

if (import.meta.env.DEV) {
  api.interceptors.request.use((config) => {
    const scenario = sessionStorage.getItem('kurio.test-scenario')
    if (scenario) config.headers.set('x-kurio-test-scenario', scenario)
    return config
  })
}
