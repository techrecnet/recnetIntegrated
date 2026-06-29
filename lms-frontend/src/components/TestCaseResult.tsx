import { Alert, Chip, Paper, Stack, Typography } from '@mui/material'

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

type TestCaseResultProps = {
  result: EvaluationResult | null
}

export default function TestCaseResult({ result }: TestCaseResultProps) {
  if (!result) return null

  return (
    <Stack spacing={2}>
      {result.errorMessage && <Alert severity="error">{result.errorMessage}</Alert>}
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
          <Chip color="primary" label={`Total Testcases: ${result.totalTestCases}`} />
          <Chip color="success" label={`Passed: ${result.passedTestCases}`} />
          <Chip color="secondary" label={`Marks: ${result.marksObtained}/${result.totalMarks}`} />
          <Chip variant="outlined" label={`Execution Time: ${result.executionTime}s`} />
        </Stack>
      </Paper>

      {result.testCaseResults.map((item, index) => (
        <Paper key={`${index}-${item.input}`} sx={{ p: 2 }}>
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="subtitle2">Testcase {index + 1}</Typography>
              <Chip
                size="small"
                color={item.passed ? 'success' : 'error'}
                label={item.passed ? 'Passed' : 'Failed'}
              />
              <Chip size="small" variant="outlined" label={`Marks: ${item.passed ? item.marks : 0}/${item.marks}`} />
            </Stack>
            <Typography variant="body2"><strong>Input:</strong> {item.input || '(empty)'}</Typography>
            <Typography variant="body2"><strong>Expected:</strong> {item.expectedOutput || '(empty)'}</Typography>
            <Typography variant="body2"><strong>Actual:</strong> {item.actualOutput || '(empty)'}</Typography>
            {item.error && <Alert severity="error">{item.error}</Alert>}
          </Stack>
        </Paper>
      ))}
    </Stack>
  )
}
