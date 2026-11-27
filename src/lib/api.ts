import axios from 'axios'

let apiReady: Promise<void> = Promise.resolve()

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

export function setApiReady(ready: Promise<unknown>) {
  apiReady = ready.then(() => {
    document.documentElement.dataset.apiReady = 'true'
  })
}

api.interceptors.request.use(async (config) => {
  await apiReady
  return config
})

if (import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === 'true') {
  api.interceptors.request.use((config) => {
    const scenario = sessionStorage.getItem('kurio.test-scenario')
    if (scenario) config.headers.set('x-kurio-test-scenario', scenario)
    return config
  })
}
