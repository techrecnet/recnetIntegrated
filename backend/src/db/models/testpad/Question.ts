import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IQuestion extends Document {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  type: 'mcq' | 'single_word' | 'file_upload';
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
      enum: ['mcq', 'single_word', 'file_upload'],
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
