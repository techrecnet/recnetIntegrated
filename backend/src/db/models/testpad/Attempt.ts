import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAttemptAnswer {
  questionId: Types.ObjectId;
  selectedAnswer?: string;
  selectedAnswers?: string[]; // for multiple select
  markedForReview: boolean;
  timeSpentSeconds: number;
  lastUpdatedAt: Date;
  isCorrect?: boolean;
  marksObtained?: number;
}

export interface IAttempt extends Document {
  _id: Types.ObjectId;
  testId: Types.ObjectId;
  studentId: Types.ObjectId;
  batchId: Types.ObjectId;
  status: 'in-progress' | 'submitted' | 'abandoned';
  startedAt: Date;
  submittedAt?: Date;
  totalDuration: number; // in seconds
  answers: IAttemptAnswer[];
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  rank?: number;
  percentile?: number;
  sectionScores: Array<{
    sectionId: Types.ObjectId;
    marks: number;
    marksObtained: number;
    percentage: number;
  }>;
  deviceInfo?: {
    userAgent: string;
    ip: string;
  };
  activityLog: Array<{
    action: 'start' | 'submit' | 'resume' | 'tab_switch' | 'fullscreen_exit';
    timestamp: Date;
    details?: string;
  }>;
  reattemptGranted: boolean;
  extraTimeGrantedMinutes: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const attemptAnswerSchema = new Schema<IAttemptAnswer>(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedAnswer: String,
    selectedAnswers: [String],
    markedForReview: {
      type: Boolean,
      default: false,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },
    lastUpdatedAt: {
      type: Date,
      default: () => new Date(),
    },
    isCorrect: Boolean,
    marksObtained: Number,
  },
  { _id: true },
);

const attemptSchema = new Schema<IAttempt>(
  {
    testId: {
      type: Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
    },
    status: {
      type: String,
      enum: ['in-progress', 'submitted', 'abandoned'],
      default: 'in-progress',
    },
    startedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    submittedAt: Date,
    totalDuration: {
      type: Number,
      required: true,
    },
    answers: [attemptAnswerSchema],
    totalMarks: {
      type: Number,
      required: true,
    },
    marksObtained: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    rank: Number,
    percentile: Number,
    sectionScores: [
      {
        sectionId: {
          type: Schema.Types.ObjectId,
        },
        marks: Number,
        marksObtained: Number,
        percentage: Number,
      },
    ],
    deviceInfo: {
      userAgent: String,
      ip: String,
    },
    activityLog: [
      {
        action: {
          type: String,
          enum: ['start', 'submit', 'resume', 'tab_switch', 'fullscreen_exit'],
        },
        timestamp: {
          type: Date,
          default: () => new Date(),
        },
        details: String,
      },
    ],
    reattemptGranted: {
      type: Boolean,
      default: false,
    },
    extraTimeGrantedMinutes: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

attemptSchema.index({ testId: 1, studentId: 1 });
attemptSchema.index({ studentId: 1, status: 1 });
attemptSchema.index({ batchId: 1, submittedAt: 1 });
attemptSchema.index(
  { testId: 1, studentId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'in-progress', isDeleted: false } }
);

export const Attempt = mongoose.model<IAttempt>('Attempt', attemptSchema);
