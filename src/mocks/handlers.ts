import { http, HttpResponse } from 'msw'

// Endpoints de demonstração serão adicionados aqui. Mantenha regras de negócio
// e fixtures nos handlers, fora dos componentes e do cliente Axios.
export const handlers = [
  http.get('/api/health', () => HttpResponse.json({ status: 'ok' })),
]
