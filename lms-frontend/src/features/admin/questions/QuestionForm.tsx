import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography, FormControlLabel, Radio, IconButton, Box, Divider } from '@mui/material'
import { useEffect, useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import TestCaseList from '../coding-problems/TestCaseList'
import { TestCaseValue } from '../coding-problems/TestCaseRow'

export type CodingLanguage = 'javascript' | 'python' | 'csharp'

export const LANGUAGE_OPTIONS: { value: CodingLanguage; label: string }[] = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'csharp', label: 'C#' }
]

export type QuestionFormValues = {
  courseId: string
  title: string
  description: string
  type: 'MCQ' | 'Subjective' | 'Coding'
  level: 'easy' | 'medium' | 'hard'
  keywords: string[]
  explanation: string
  options: Array<{ text: string; isCorrect: boolean }>
  sampleAnswer: string
  totalMarks: number
  timeLimit: number
  memoryLimit: number
  language: CodingLanguage
  headCode: string
  bodyCode: string
  tailCode: string
  sampleTestCases: TestCaseValue[]
  hiddenTestCases: TestCaseValue[]
  codingProblemId?: string
}

type Props = {
  title: string
  courses: any[]
  initialValues: QuestionFormValues
  submitLabel: string
  onSubmit: (values: QuestionFormValues) => Promise<void>
  onCancel?: () => void
}

export default function QuestionForm({ title, courses, initialValues, submitLabel, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<QuestionFormValues>(initialValues)
  const [keywordInput, setKeywordInput] = useState('')
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    setValues(initialValues)
  }, [initialValues])

  const addKeyword = () => {
    if (keywordInput.trim() && !values.keywords.includes(keywordInput.trim())) {
      setValues({ ...values, keywords: [...values.keywords, keywordInput.trim()] })
      setKeywordInput('')
    }
  }

  const removeKeyword = (keyword: string) => {
    setValues({ ...values, keywords: values.keywords.filter((k) => k !== keyword) })
  }

  const addOption = () => {
    if (values.options.length < 4) {
      setValues({
        ...values,
        options: [...values.options, { text: '', isCorrect: false }]
      })
    }
  }

  const removeOption = (index: number) => {
    if (values.options.length > 2) {
      setValues({
        ...values,
        options: values.options.filter((_, i) => i !== index)
      })
    }
  }

  const updateOption = (index: number, text: string) => {
    const newOptions = [...values.options]
    newOptions[index].text = text
    setValues({ ...values, options: newOptions })
  }

  const setCorrectOption = (index: number) => {
    const newOptions = values.options.map((opt, i) => ({
      ...opt,
      isCorrect: i === index
    }))
    setValues({ ...values, options: newOptions })
  }

  const updateCaseList = (
    listKey: 'sampleTestCases' | 'hiddenTestCases',
    index: number,
    field: keyof TestCaseValue,
    value: string | number
  ) => {
    const next = [...values[listKey]]
    next[index] = { ...next[index], [field]: value as never }
    setValues({ ...values, [listKey]: next })
  }

  const addCase = (listKey: 'sampleTestCases' | 'hiddenTestCases') => {
    setValues((prev) => ({
      ...prev,
      [listKey]: [...prev[listKey], { input: '', expectedOutput: '', marks: 10 }]
    }))
  }

  const removeCase = (listKey: 'sampleTestCases' | 'hiddenTestCases', index: number) => {
    setValues((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async () => {
    setSubmitError('')
    try {
      await onSubmit(values)
    } catch (error: any) {
      setSubmitError(error?.response?.data?.message || error?.message || 'Failed to save question')
    }
  }

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3 }}>
        <Stack spacing={1}>
          <Typography variant="h5">{title}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Create or edit questions for your question bank.
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3 }}>
        <Stack spacing={2}>
          {submitError ? <Alert severity="error">{submitError}</Alert> : null}

          <TextField select label="Course" value={values.courseId} onChange={(e) => setValues({ ...values, courseId: e.target.value })} required fullWidth>
            <MenuItem value="">Select a course</MenuItem>
            {courses.map((c) => <MenuItem key={c._id} value={c._id}>{c.title}</MenuItem>)}
          </TextField>

          <TextField
            label="Question Title"
            value={values.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
            required
            fullWidth
          />

          <TextField
            label="Description"
            value={values.description}
            onChange={(e) => setValues({ ...values, description: e.target.value })}
            multiline
            minRows={3}
            fullWidth
          />

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField select label="Type" value={values.type} onChange={(e) => setValues({ ...values, type: e.target.value as 'MCQ' | 'Subjective' | 'Coding' })} fullWidth required>
              <MenuItem value="MCQ">MCQ</MenuItem>
              <MenuItem value="Subjective">Subjective</MenuItem>
              <MenuItem value="Coding">Coding</MenuItem>
            </TextField>

            <TextField select label="Level" value={values.level} onChange={(e) => setValues({ ...values, level: e.target.value as 'easy' | 'medium' | 'hard' })} fullWidth required>
              <MenuItem value="easy">Easy</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="hard">Hard</MenuItem>
            </TextField>
          </Stack>

          <TextField
            label="Explanation"
            value={values.explanation}
            onChange={(e) => setValues({ ...values, explanation: e.target.value })}
            multiline
            minRows={3}
            fullWidth
            placeholder="Explain the answer/concept"
          />

          {/* Keywords */}
          <Stack>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Keywords</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField
                label="Add keyword"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                fullWidth
                size="small"
              />
              <Button variant="outlined" onClick={addKeyword} sx={{ minWidth: 120 }}>Add</Button>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
              {values.keywords.map((k) => (
                <Box key={k} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, bgcolor: '#e0e0e0', px: 1.5, py: 0.5, borderRadius: 2 }}>
                  <Typography variant="body2">{k}</Typography>
                  <IconButton size="small" onClick={() => removeKeyword(k)} sx={{ p: 0 }}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Stack>
          </Stack>

          {/* MCQ Options */}
          {values.type === 'MCQ' && (
            <Stack>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Options (Min 2, Max 4)</Typography>
              <Stack spacing={1.5}>
                {values.options.map((opt, idx) => (
                  <Stack key={idx} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
                    <TextField
                      label={`Option ${idx + 1}`}
                      value={opt.text}
                      onChange={(e) => updateOption(idx, e.target.value)}
                      fullWidth
                      size="small"
                    />
                    <FormControlLabel
                      control={
                        <Radio
                          checked={opt.isCorrect}
                          onChange={() => setCorrectOption(idx)}
                        />
                      }
                      label="Correct"
                      sx={{ minWidth: 100 }}
                    />
                    <IconButton
                      color="error"
                      onClick={() => removeOption(idx)}
                      disabled={values.options.length <= 2}
                      size="small"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
              {values.options.length < 4 && (
                <Button startIcon={<AddIcon />} variant="outlined" onClick={addOption} sx={{ mt: 1, width: 'fit-content' }}>
                  Add Option
                </Button>
              )}
            </Stack>
          )}

          {/* Subjective Answer */}
          {values.type === 'Subjective' && (
            <TextField
              label="Sample Answer"
              value={values.sampleAnswer}
              onChange={(e) => setValues({ ...values, sampleAnswer: e.target.value })}
              multiline
              minRows={4}
              fullWidth
              placeholder="Enter a sample answer for reference"
            />
          )}

          {/* Coding Details */}
          {values.type === 'Coding' && (
            <Stack spacing={2}>
              <Typography variant="subtitle2">Coding Problem Details</Typography>

              {/* Language selection */}
              <TextField
                select
                label="Programming Language"
                value={values.language}
                onChange={(e) => setValues({ ...values, language: e.target.value as CodingLanguage })}
                fullWidth
                required
                helperText="Code will be compiled and output matched using this language"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </TextField>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Total Marks"
                  value={values.totalMarks}
                  onChange={(e) => setValues({ ...values, totalMarks: Number(e.target.value) })}
                  inputProps={{ min: 0 }}
                />
                <TextField
                  fullWidth
                  type="number"
                  label="Time Limit (seconds)"
                  value={values.timeLimit}
                  onChange={(e) => setValues({ ...values, timeLimit: Number(e.target.value) })}
                  inputProps={{ min: 1 }}
                />
                <TextField
                  fullWidth
                  type="number"
                  label="Memory Limit (MB)"
                  value={values.memoryLimit}
                  onChange={(e) => setValues({ ...values, memoryLimit: Number(e.target.value) })}
                  inputProps={{ min: 1 }}
                />
              </Stack>

              <Divider />

              {/* Head, Body and Tail code sections */}
              <Stack spacing={1}>
                <Typography variant="subtitle2">Head Code (runs before student's solution)</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Code placed here will execute before the student's code. Use it to define helper functions, imports, or setup logic.
                </Typography>
                <TextField
                  label="Head Code"
                  value={values.headCode}
                  onChange={(e) => setValues({ ...values, headCode: e.target.value })}
                  multiline
                  minRows={4}
                  fullWidth
                  inputProps={{ style: { fontFamily: 'monospace', fontSize: 13 } }}
                  placeholder={values.language === 'python' ? 'import sys\n# setup code here' : values.language === 'javascript' ? '// setup code here' : '// using statements, helper classes'}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2">Body Code (starter solution template)</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  This starter code is shown in the editor for students. Use it to define function signature and basic structure.
                </Typography>
                <TextField
                  label="Body Code"
                  value={values.bodyCode}
                  onChange={(e) => setValues({ ...values, bodyCode: e.target.value })}
                  multiline
                  minRows={6}
                  fullWidth
                  inputProps={{ style: { fontFamily: 'monospace', fontSize: 13 } }}
                  placeholder={values.language === 'python' ? 'def solve(input_data):\n    # write your code\n    return input_data' : values.language === 'javascript' ? 'function solve(input) {\n  // write your code\n  return input\n}' : 'public static string Solve(string input)\n{\n    // write your code\n    return input;\n}'}
                />
              </Stack>

              <Stack spacing={1}>
                <Typography variant="subtitle2">Tail Code (runs after student's solution)</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Code placed here will execute after the student's code. Use it to invoke the solution function and produce output for matching.
                </Typography>
                <TextField
                  label="Tail Code"
                  value={values.tailCode}
                  onChange={(e) => setValues({ ...values, tailCode: e.target.value })}
                  multiline
                  minRows={4}
                  fullWidth
                  inputProps={{ style: { fontFamily: 'monospace', fontSize: 13 } }}
                  placeholder={values.language === 'python' ? 'print(solve(input()))' : values.language === 'javascript' ? 'console.log(solve(require("fs").readFileSync("/dev/stdin", "utf8")));' : 'Console.WriteLine(Solve(Console.ReadLine()));'}
                />
              </Stack>

              <Divider />

              <TestCaseList
                sectionTitle="Sample Test Cases"
                addButtonLabel="Add Sample Test Case"
                rows={values.sampleTestCases}
                onAdd={() => addCase('sampleTestCases')}
                onRemove={(index) => removeCase('sampleTestCases', index)}
                onChange={(index, field, value) => updateCaseList('sampleTestCases', index, field, value)}
              />

              <TestCaseList
                sectionTitle="Hidden Test Cases"
                addButtonLabel="Add Hidden Test Case"
                rows={values.hiddenTestCases}
                onAdd={() => addCase('hiddenTestCases')}
                onRemove={(index) => removeCase('hiddenTestCases', index)}
                onChange={(index, field, value) => updateCaseList('hiddenTestCases', index, field, value)}
              />
            </Stack>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="contained" onClick={handleSubmit} disabled={!values.courseId.trim() || !values.title.trim()}>
              {submitLabel}
            </Button>
            {onCancel && (
              <Button variant="outlined" onClick={onCancel}>Cancel</Button>
            )}
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  )
}
