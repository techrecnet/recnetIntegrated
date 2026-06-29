import { Button, Grid, Paper, Stack, TextField, Typography } from '@mui/material'

export type TestCaseValue = {
  input: string
  expectedOutput: string
  marks: number
}

type TestCaseRowProps = {
  title: string
  index: number
  value: TestCaseValue
  onChange: (index: number, field: keyof TestCaseValue, value: string | number) => void
  onRemove: (index: number) => void
  canRemove: boolean
}

export default function TestCaseRow({
  title,
  index,
  value,
  onChange,
  onRemove,
  canRemove
}: TestCaseRowProps) {
  return (
    <Paper sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="subtitle1" fontWeight={600}>{title} #{index + 1}</Typography>
          <Button color="error" onClick={() => onRemove(index)} disabled={!canRemove}>Remove Test Case row</Button>
        </Stack>

        <Grid container spacing={1.5}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Input"
              value={value.input}
              onChange={(e) => onChange(index, 'input', e.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Expected Output"
              value={value.expectedOutput}
              onChange={(e) => onChange(index, 'expectedOutput', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              type="number"
              label="Marks"
              value={value.marks}
              onChange={(e) => onChange(index, 'marks', Number(e.target.value))}
              inputProps={{ min: 0 }}
            />
          </Grid>
        </Grid>
      </Stack>
    </Paper>
  )
}
