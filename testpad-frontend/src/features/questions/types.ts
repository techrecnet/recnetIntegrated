/**
 * Questions Feature Types
 */

export type QuestionDifficulty = "EASY" | "MEDIUM" | "HARD";

export interface IQuestionOption {
  id?: string;
  label: string;
  value: string;
  isCorrect: boolean;
  explanation?: string;
  imageUrl?: string;
}

export interface IQuestionStatistics {
  attempts: number;
  correctAttempts: number;
  successRate: number;
}

export type QuestionType = "mcq" | "single_word" | "file_upload" | "coding" | "web";

export type ProgrammingLanguage = "c" | "cpp" | "java" | "csharp" | "javascript" | "python" | "sql";

export interface ICodeTemplate {
  language: ProgrammingLanguage;
  headCode: string;
  bodyCode: string;
  tailCode: string;
}

export interface IWebCodeTemplate {
  html: string;
  css: string;
  javascript: string;
}

export interface IEvaluator {
  description: string;
  evaluatorCode: string;
  marks: number;
}

export interface ITestCase {
  input: string;
  expectedOutput: string;
  marks: number;
  isHidden: boolean;
}

export interface IQuestion {
  id: string;
  title: string;
  description?: string;
  type: QuestionType | string;
  content: string;
  options: IQuestionOption[];
  correctAnswers?: string[];
  marks: number;
  negativeMarks?: number;
  difficulty: QuestionDifficulty;
  tags: string[];
  course?: string;
  keywords?: string[];
  imageUrl?: string;
  isPublic: boolean;
  version: number;
  statistics?: IQuestionStatistics;
  supportedLanguages?: ProgrammingLanguage[];
  codeTemplates?: ICodeTemplate[];
  webCodeTemplate?: IWebCodeTemplate;
  evaluators?: IEvaluator[];
  testCases?: ITestCase[];
  solution?: {
    code: string;
    explanation: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface IQuestionsState {
  questions: IQuestion[];
  total: number;
  currentPage: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  filters: IQuestionFilters;
}

export interface IQuestionFilters {
  searchTerm?: string;
  course?: string;
  difficulty?: QuestionDifficulty | "";
  type?: QuestionType | "";
  marks?: number | "";
  isPublic?: boolean | "";
  createdByMe?: boolean;
  sortBy?: "difficulty" | "marks" | "date";
}

export interface IQuestionFormData {
  title: string;
  course?: string;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  marks: number;
  content: string;
  options: IQuestionOption[];
  correctAnswers?: string[];
  tags: string[];
  keywords?: string[];
  isPublic: boolean;
  imageUrl?: string;
  supportedLanguages: ProgrammingLanguage[];
  codeTemplates: ICodeTemplate[];
  webCodeTemplate?: IWebCodeTemplate;
  evaluators?: IEvaluator[];
  testCases?: ITestCase[];
  solution?: {
    code: string;
    explanation: string;
  };
}
