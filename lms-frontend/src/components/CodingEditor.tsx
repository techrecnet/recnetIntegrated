import { useMemo } from 'react'
import Editor from '@monaco-editor/react'
import { Button, FormControl, InputLabel, MenuItem, Paper, Select, Stack } from '@mui/material'

type SupportedLanguage = 'javascript' | 'python' | 'csharp'

export const LANGUAGE_OPTIONS: Array<{ value: SupportedLanguage; label: string }> = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'csharp', label: 'C#' }
]

const templates: Record<SupportedLanguage, string> = {
  javascript: 'function solve(input) {\n  return input;\n}\n\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\nconsole.log(solve(input));\n',
  python: 'def solve(input_data):\n    return input_data\n\ninput_data = input().strip()\nprint(solve(input_data))\n',
  csharp: 'using System;\n\npublic class Program\n{\n    public static void Main()\n    {\n        var input = Console.ReadLine();\n        Console.WriteLine(input);\n    }\n}\n'
}

export function getDefaultCode(language: SupportedLanguage): string {
  return templates[language] || templates.javascript
}

type CodingEditorProps = {
  language: SupportedLanguage
  code: string
  setLanguage: (language: SupportedLanguage) => void
  setCode: (code: string) => void
  onRun: () => void
  onSubmit: () => void
  loading: boolean
}

export default function CodingEditor({
  language,
  code,
  setLanguage,
  setCode,
  onRun,
  onSubmit,
  loading
}: CodingEditorProps) {
  const monacoLanguage = useMemo(() => {
    if (language === 'python') return 'python'
    if (language === 'csharp') return 'csharp'
    return 'javascript'
  }, [language])

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ mb: 1.5 }}>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="language-label">Language</InputLabel>
          <Select
            labelId="language-label"
            value={language}
            label="Language"
            onChange={(event) => setLanguage(event.target.value as SupportedLanguage)}
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button variant="outlined" onClick={onRun} disabled={loading}>
          Run
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={loading}>
          Submit
        </Button>
      </Stack>

      <Editor
        height="440px"
        language={monacoLanguage}
        value={code}
        onChange={(value) => setCode(value || '')}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          wordWrap: 'on',
          automaticLayout: true
        }}
        theme="vs-dark"
      />
    </Paper>
  )
}
