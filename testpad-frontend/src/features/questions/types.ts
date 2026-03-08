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

export type QuestionType = "mcq" | "single_word" | "file_upload";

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
}
