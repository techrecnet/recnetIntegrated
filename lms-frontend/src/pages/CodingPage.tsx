import { useEffect, useMemo, useState } from 'react'
import { Alert, CircularProgress, Container, Paper, Stack, Typography } from '@mui/material'
import { useParams } from 'react-router-dom'
import CodingEditor, { getDefaultCode } from '@/components/CodingEditor'
import ProblemDescription from '@/components/ProblemDescription'
import TestCaseResult from '@/components/TestCaseResult'
import { codingApi } from '@/services/api'

type SupportedLanguage = 'javascript' | 'python' | 'csharp'

type ProblemData = {
  _id: string
  title: string
  description: string
  difficulty: 'easy' | 'medium' | 'hard'
  totalMarks: number
  timeLimit: number
}

type SingleTestCaseResult = {
  input: string
  expectedOutput: string
  actualOutput: string
  passed: boolean
  marks: number
  error?: string
}

type EvaluationResult = {
  totalMarks: number
  marksObtained: number
  passedTestCases: number
  totalTestCases: number
  executionTime: number
  errorMessage?: string
  testCaseResults: SingleTestCaseResult[]
}

export default function CodingPage() {
  const { id } = useParams<{ id: string }>()

  const [problem, setProblem] = useState<ProblemData | null>(null)
  const [language, setLanguage] = useState<SupportedLanguage>('javascript')
  const [code, setCode] = useState<string>(getDefaultCode('javascript'))
  const [result, setResult] = useState<EvaluationResult | null>(null)
  const [loadingProblem, setLoadingProblem] = useState(false)
  const [loadingAction, setLoadingAction] = useState(false)
  const [error, setError] = useState('')

  const studentId = useMemo(() => {
    // Submission payload prefers persisted user id and falls back to anonymous for local testing.
    try {
      const raw = localStorage.getItem('user')
      if (!raw) return 'anonymous'
      const parsed = JSON.parse(raw)
      return parsed?.id || parsed?._id || parsed?.userId || 'anonymous'
    } catch {
      return 'anonymous'
    }
  }, [])

  useEffect(() => {
    // Fetch problem details and sample testcase metadata once route param is available.
    const fetchProblem = async () => {
      if (!id) return
      setLoadingProblem(true)
      setError('')
      try {
        const response = await codingApi.getProblem(id)
        setProblem(response.data)
      } catch (fetchError: any) {
        setError(fetchError?.response?.data?.message || 'Failed to load problem')
      } finally {
        setLoadingProblem(false)
      }
    }

    fetchProblem()
  }, [id])

  const handleLanguageChange = (nextLanguage: SupportedLanguage) => {
    setLanguage(nextLanguage)
    setCode(getDefaultCode(nextLanguage))
  }

  const handleRun = async () => {
    // Run against sample testcases.
    if (!id) return
    setLoadingAction(true)
    setError('')
    try {
      const response = await codingApi.runCode({ problemId: id, code, language })
      setResult(response.data)
    } catch (runError: any) {
      const errorMessage = runError?.response?.data?.message || runError?.response?.data?.error || 'Run failed'
      setError(errorMessage)
      setResult(null)
    } finally {
      setLoadingAction(false)
    }
  }

  const handleSubmit = async () => {
    // Submit against hidden testcases and persist result on backend.
    if (!id) return
    setLoadingAction(true)
    setError('')
    try {
      const response = await codingApi.submitCode({
        studentId,
        problemId: id,
        code,
        language
      })
      setResult(response.data)
    } catch (submitError: any) {
      const errorMessage = submitError?.response?.data?.message || submitError?.response?.data?.error || 'Submit failed'
      setError(errorMessage)
      setResult(null)
    } finally {
      setLoadingAction(false)
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Typography variant="h4" fontWeight={700}>Coding Assessment</Typography>

        {error && <Alert severity="error">{error}</Alert>}

        {loadingProblem ? (
          <Paper sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress />
          </Paper>
        ) : (
          <>
            <ProblemDescription problem={problem} />

            <CodingEditor
              language={language}
              code={code}
              setLanguage={handleLanguageChange}
              setCode={setCode}
              onRun={handleRun}
              onSubmit={handleSubmit}
              loading={loadingAction}
            />

            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Result</Typography>
              <TestCaseResult result={result} />
            </Paper>
          </>
        )}
      </Stack>
    </Container>
  )
}
