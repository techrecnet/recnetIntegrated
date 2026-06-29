import mongoose, { Schema, Document, Types } from 'mongoose';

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

export interface IQuestion extends Document {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  type: 'mcq' | 'single_word' | 'file_upload' | 'coding' | 'web';
  content: string; // Rich text content
  options: Array<{
    _id?: Types.ObjectId;
    label: string;
    value: string;
    isCorrect: boolean;
    explanation?: string;
  }>;
  correctAnswers: string[]; // Array of correct option values
  marks: number;
  negativeMarks?: number;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  course?: string;
  keywords?: string[];
  imageUrl?: string;
  supportedLanguages?: ICodeTemplate['language'][];
  codeTemplates?: ICodeTemplate[];
  webCodeTemplate?: {
    html: string;
    css: string;
    javascript: string;
  };
  evaluators?: Array<{
    description: string;
    evaluatorCode: string;
    marks: number;
  }>;
  testCases?: ITestCase[]; // For coding questions
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  isPublic: boolean;
  isDeleted: boolean;
  version: number;
  parentQuestionId?: Types.ObjectId; // For cloned questions
  statistics?: {
    attempts: number;
    correctAttempts: number;
    successRate: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<IQuestion>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    type: {
      type: String,
      enum: ['mcq', 'single_word', 'file_upload', 'coding', 'web'],
      default: 'mcq',
    },
    content: {
      type: String,
      required: true,
    },
    options: [
      {
        label: String,
        value: {
          type: String,
          required: true,
        },
        isCorrect: {
          type: Boolean,
          required: true,
        },
        explanation: String,
      },
    ],
    correctAnswers: [String],
    marks: {
      type: Number,
      required: true,
      min: 0,
    },
    negativeMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    tags: [String],
    course: String,
    keywords: [String],
    imageUrl: String,
    supportedLanguages: [{
      type: String,
      enum: ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'],
    }],
    codeTemplates: [
      {
        language: {
          type: String,
          enum: ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'],
          required: true,
        },
        headCode: { type: String, default: '' },
        bodyCode: { type: String, default: '' },
        tailCode: { type: String, default: '' },
      },
    ],
    webCodeTemplate: {
      html: { type: String, default: '' },
      css: { type: String, default: '' },
      javascript: { type: String, default: '' },
    },
    evaluators: [
      {
        description: { type: String, default: '' },
        evaluatorCode: { type: String, default: '' },
        marks: { type: Number, default: 0 },
      },
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    parentQuestionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
    },
    testCases: [
      {
        input: { type: String, default: '' },
        expectedOutput: { type: String, default: '' },
        marks: { type: Number, default: 0 },
        isHidden: { type: Boolean, default: false },
      },
    ],
    statistics: {
      attempts: {
        type: Number,
        default: 0,
      },
      correctAttempts: {
        type: Number,
        default: 0,
      },
      successRate: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  },
);

questionSchema.index({ createdBy: 1, isDeleted: 1 });
questionSchema.index({ difficulty: 1, tags: 1 });
questionSchema.index({ course: 1, isPublic: 1 });

export const Question = mongoose.model<IQuestion>('Question', questionSchema);
