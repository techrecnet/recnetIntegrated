import { Paper, Stack, Typography, Chip } from '@mui/material'

type ProblemData = {
  title: string
  description: string
  difficulty: 'easy' | 'medium' | 'hard'
  totalMarks: number
  timeLimit: number
}

type ProblemDescriptionProps = {
  problem: ProblemData | null
}

export default function ProblemDescription({ problem }: ProblemDescriptionProps) {
  if (!problem) return null

  return (
    <Paper sx={{ p: 3 }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="h5" fontWeight={700}>{problem.title}</Typography>
        <Chip size="small" color="primary" label={`Difficulty: ${problem.difficulty}`} />
        <Chip size="small" variant="outlined" label={`Total Marks: ${problem.totalMarks}`} />
        <Chip size="small" variant="outlined" label={`Time Limit: ${problem.timeLimit}s`} />
      </Stack>
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
        {problem.description}
      </Typography>
    </Paper>
  )
}
