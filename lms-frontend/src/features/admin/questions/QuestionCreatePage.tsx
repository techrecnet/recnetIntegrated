import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import QuestionForm, { QuestionFormValues } from './QuestionForm'
import { api } from '../../../core/api'

const emptyValues: QuestionFormValues = {
  courseId: '',
  title: '',
  description: '',
  type: 'MCQ',
  level: 'easy',
  keywords: [],
  explanation: '',
  options: [
    { text: '', isCorrect: false },
    { text: '', isCorrect: false }
  ],
  sampleAnswer: '',
  totalMarks: 100,
  timeLimit: 5,
  memoryLimit: 256,
  language: 'javascript',
  headCode: '',
  bodyCode: '',
  tailCode: '',
  sampleTestCases: [{ input: '', expectedOutput: '', marks: 10 }],
  hiddenTestCases: [{ input: '', expectedOutput: '', marks: 10 }]
}

export default function QuestionCreatePage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<any[]>([])

  useEffect(() => {
    api.get('/courses').then((res) => setCourses(res.data)).catch(() => setCourses([]))
  }, [])

  const create = async (values: QuestionFormValues) => {
    if (values.type === 'Coding') {
      if (!values.title.trim()) {
        throw new Error('Title is required')
      }
      if (!values.description.trim()) {
        throw new Error('Description is required')
      }
      if ((values.hiddenTestCases || []).length < 1) {
        throw new Error('At least 1 hidden testcase is required')
      }

      const problemPayload = {
        title: values.title,
        description: values.description,
        difficulty: values.level,
        language: values.language,
        headCode: values.headCode,
        bodyCode: values.bodyCode,
        tailCode: values.tailCode,
        totalMarks: values.totalMarks,
        timeLimit: values.timeLimit,
        memoryLimit: values.memoryLimit,
        testcases: [
          ...(values.sampleTestCases || []).map((item) => ({ ...item, isHidden: false })),
          ...(values.hiddenTestCases || []).map((item) => ({ ...item, isHidden: true }))
        ]
      }

      const problemRes = await api.post('/problems', problemPayload)
      const codingProblemId = problemRes.data?._id

      await api.post('/questions', {
        courseId: values.courseId,
        title: values.title,
        description: values.description,
        type: 'Coding',
        level: values.level,
        keywords: values.keywords,
        explanation: values.explanation,
        codingProblemId
      })

      navigate('/admin/questions')
      return
    }

    await api.post('/questions', {
      courseId: values.courseId,
      title: values.title,
      description: values.description,
      type: values.type,
      level: values.level,
      keywords: values.keywords,
      explanation: values.explanation,
      ...(values.type === 'MCQ' ? { options: values.options } : { sampleAnswer: values.sampleAnswer })
    })
    navigate('/admin/questions')
  }

  return (
    <QuestionForm
      title="Create Question"
      courses={courses}
      initialValues={emptyValues}
      submitLabel="Create"
      onSubmit={create}
      onCancel={() => navigate('/admin/questions')}
    />
  )
}
