import { Schema, model, Document } from 'mongoose';

export interface ITestCase {
  input: string;
  expectedOutput: string;
  marks: number;
  isHidden: boolean;
}

export interface ICodeTemplate {
  language: 'c' | 'cpp' | 'java' | 'csharp' | 'javascript' | 'python' | 'sql';
  headCode: string;
  bodyCode: string;
  tailCode: string;
}

export interface ICodingProblem extends Document {
  title: string;
  description?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  supportedLanguages: ('c' | 'cpp' | 'java' | 'csharp' | 'javascript' | 'python' | 'sql')[];
  codeTemplates: ICodeTemplate[];
  totalMarks: number;
  timeLimit: number;
  memoryLimit: number;
  testcases: ITestCase[];
  createdAt: Date;
  updatedAt: Date;
}

const testCaseSchema = new Schema<ITestCase>(
  {
    input: { type: String, default: '' },
    expectedOutput: { type: String, default: '' },
    marks: { type: Number, default: 10 },
    isHidden: { type: Boolean, default: false }
  },
  { _id: false }
);

const codeTemplateSchema = new Schema<ICodeTemplate>(
  {
    language: {
      type: String,
      enum: ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'],
      required: true
    },
    headCode: { type: String, default: '' },
    bodyCode: { type: String, default: '' },
    tailCode: { type: String, default: '' }
  },
  { _id: false }
);

const codingProblemSchema = new Schema<ICodingProblem>(
  {
    title: { type: String, required: true },
    description: String,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true
    },
    supportedLanguages: [{
      type: String,
      enum: ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql']
    }],
    codeTemplates: [codeTemplateSchema],
    totalMarks: { type: Number, default: 100 },
    timeLimit: { type: Number, default: 5 },
    memoryLimit: { type: Number, default: 256 },
    testcases: [testCaseSchema]
  },
  { timestamps: true }
);

export const CodingProblem = model<ICodingProblem>('CodingProblem', codingProblemSchema);
