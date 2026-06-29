import { Button, Stack, Typography } from '@mui/material'
import TestCaseRow, { TestCaseValue } from './TestCaseRow'

type TestCaseListProps = {
  sectionTitle: string
  addButtonLabel: string
  rows: TestCaseValue[]
  onAdd: () => void
  onRemove: (index: number) => void
  onChange: (index: number, field: keyof TestCaseValue, value: string | number) => void
}

export default function TestCaseList({
  sectionTitle,
  addButtonLabel,
  rows,
  onAdd,
  onRemove,
  onChange
}: TestCaseListProps) {
  return (
    <Stack spacing={1.5}>
      <Typography variant="h6">{sectionTitle}</Typography>
      {rows.map((row, index) => (
        <TestCaseRow
          key={`${sectionTitle}-${index}`}
          title={sectionTitle}
          index={index}
          value={row}
          onChange={onChange}
          onRemove={onRemove}
          canRemove={rows.length > 1}
        />
      ))}
      <Button variant="outlined" onClick={onAdd}>{addButtonLabel}</Button>
    </Stack>
  )
}
