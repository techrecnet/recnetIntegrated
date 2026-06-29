import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

export interface RunSubmitPayload {
  problemId: string
  code: string
  language: 'javascript' | 'python' | 'csharp'
  studentId?: string
}

export const codingApi = {
  getProblem: (problemId: string) => apiClient.get(`/problems/${problemId}`),
  runCode: (payload: RunSubmitPayload) => apiClient.post('/code/run', payload),
  submitCode: (payload: RunSubmitPayload) => apiClient.post('/code/submit', payload),
  createProblem: (payload: unknown) => apiClient.post('/problems', payload)
}

export default apiClient
