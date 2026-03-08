import { Schema, model, Document } from 'mongoose';

export interface IOption {
  text: string;
  isCorrect: boolean;
}

export interface IQuestion extends Document {
  courseId: Schema.Types.ObjectId;
  title: string;
  description?: string;
  type: 'MCQ' | 'Subjective';
  level: 'easy' | 'medium' | 'hard';
  keywords?: string[];
  explanation?: string;
  options?: IOption[];
  sampleAnswer?: string;
  marks?: number;
  createdAt: Date;
  updatedAt: Date;
}

const questionBankSchema = new Schema<IQuestion>(
  {
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    title: { type: String, required: true },
    description: String,
    type: {
      type: String,
      enum: ['MCQ', 'Subjective'],
      required: true
    },
    level: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true
    },
    keywords: [String],
    explanation: String,
    options: [
      {
        text: String,
        isCorrect: Boolean
      }
    ],
    sampleAnswer: String,
    marks: Number
  },
  { timestamps: true }
);

// Index for common queries
questionBankSchema.index({ courseId: 1 });
questionBankSchema.index({ type: 1 });

export const QuestionBank = model<IQuestion>('QuestionBank', questionBankSchema);
