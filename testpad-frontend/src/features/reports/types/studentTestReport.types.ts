export type QuestionResult = {
  questionId: number;
  title: string;
  passed: boolean;
  feedback?: string;
};

export type TestReport = {
  testId: string;
  testTitle: string;
  score: number;
  total: number;
  passed: number;
  results: QuestionResult[];
};
